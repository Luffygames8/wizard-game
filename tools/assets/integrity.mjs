/**
 * Asset integrity library (development time only; nothing here ships). Pure functions over `{ w, h, d }` RGBA images (see lib.mjs) plus a few file helpers.
 * Every check returns data (numbers and verdicts), never throws on a bad asset, so the CLI (check.mjs), the vitest suite and the project skills all use it.
 * Numeric limits come from tools/assets/standards.json. Three kinds of file are kept apart:
 *   generated source  : art/source (owner-supplied, read-only, never written by any tool: `assertWritable` refuses)
 *   normalised        : art/processed (our extraction output)
 *   engine-ready      : src/art (packed atlases the game loads)
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
import { blank, paste, readImage, scaleNearest, seamAxes } from './lib.mjs';

export const STANDARDS = JSON.parse(fs.readFileSync(new URL('./standards.json', import.meta.url), 'utf8'));
const ROOT = path.resolve(new URL('../..', import.meta.url).pathname);
const rel = f => path.relative(ROOT, path.resolve(f)).split(path.sep).join('/');

/** Which of the three kinds a path is. */
export function classify(file) { const r = rel(file); if (r.startsWith(STANDARDS.sourceDirs.generated + '/')) return 'generated-source'; if (r.startsWith(STANDARDS.sourceDirs.normalized + '/')) return 'normalised'; if (r.startsWith(STANDARDS.sourceDirs.engineReady + '/')) return 'engine-ready'; return 'other'; }
/** Throws when a tool is about to write inside the generated-source folder. Original artwork is never overwritten. */
export function assertWritable(file) { if (classify(file) === 'generated-source') throw new Error(`refusing to write ${rel(file)}: generated source artwork is read-only`); return file; }

// ------------------------------------------------------------------ source verification
/** Compare a source file with its manifest entry (art/manifests/sources.json): hash, size, format, and whether a grid divides it into whole-pixel cells. */
export async function verifySource(file, entry, grid) {
  const issues = []; const meta = await sharp(file).metadata(); const sha = crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
  if (entry) { if (sha !== entry.sha256) issues.push('sha256 differs from the manifest: the original has changed'); if (meta.width !== entry.width || meta.height !== entry.height) issues.push(`dimensions ${meta.width}x${meta.height} differ from the manifest ${entry.width}x${entry.height}`); if (meta.format !== entry.format) issues.push(`format ${meta.format} differs from the manifest ${entry.format}`); } else issues.push('no manifest entry');
  const out = { file: rel(file), kind: classify(file), width: meta.width, height: meta.height, format: meta.format, hasAlpha: !!meta.hasAlpha, sha256: sha, manifestMatch: !!entry && issues.length === 0, issues };
  if (grid) { const cw = meta.width / grid.cols, ch = meta.height / grid.rows; out.cell = [+cw.toFixed(3), +ch.toFixed(3)]; out.integerCells = Number.isInteger(cw) && Number.isInteger(ch); if (!out.integerCells) out.notes = [`cells are ${cw.toFixed(2)} x ${ch.toFixed(2)} px: not whole pixels, so extraction must re-register each cell`]; }
  return out;
}

// ------------------------------------------------------------------ logical pixel grid
const diff = (d, i, j) => Math.abs(d[i] - d[j]) + Math.abs(d[i + 1] - d[j + 1]) + Math.abs(d[i + 2] - d[j + 2]);
/**
 * Detect the logical pixel block size: if the art is an enlarged low-resolution picture, colour changes only happen on block boundaries. For every candidate
 * size b and phase the share of change energy that lies on the boundaries is measured; the LARGEST b with a share of at least `minShare` wins (a divisor of the
 * true size also scores well, a multiple does not). `confidence` is that share. A generator's output that is blurred or not on an integer grid scores low.
 */
export function detectPixelGrid(img, { maxBlock = 24, minShare = STANDARDS.grid.minConfidence } = {}) {
  const { w, h, d } = img; const ex = new Float64Array(w), ey = new Float64Array(h);
  for (let y = 0; y < h; y++) for (let x = 1; x < w; x++) { const v = diff(d, (y * w + x) * 4, (y * w + x - 1) * 4); ex[x] += v; }
  for (let y = 1; y < h; y++) for (let x = 0; x < w; x++) { const v = diff(d, (y * w + x) * 4, ((y - 1) * w + x) * 4); ey[y] += v; }
  const best = (e, n) => {
    const tot = e.reduce((a, b) => a + b, 0) || 1; let res = { block: 1, phase: 0, confidence: 1 };
    for (let b = 2; b <= Math.min(maxBlock, n >> 2); b++) for (let ph = 0; ph < b; ph++) { let s = 0; for (let x = ph; x < n; x += b) s += e[x]; const share = s / tot; if (share >= minShare && b > res.block) res = { block: b, phase: ph, confidence: +share.toFixed(3) }; }
    if (res.block === 1) { let bs = 0, bb = 1, bp = 0; for (let b = 2; b <= Math.min(maxBlock, n >> 2); b++) for (let ph = 0; ph < b; ph++) { let s = 0; for (let x = ph; x < n; x += b) s += e[x]; const share = s / tot; if (share * b > bs) { bs = share * b; bb = b; bp = ph; } } res = { block: 1, phase: 0, confidence: 0, bestGuess: { block: bb, phase: bp, share: +(bs / bb).toFixed(3) } }; }
    return res;
  };
  const bx = best(ex, w), by = best(ey, h);
  return { blockX: bx.block, blockY: by.block, phaseX: bx.phase, phaseY: by.phase, confidence: Math.min(bx.confidence, by.confidence), clean: bx.block === by.block && bx.block > 1 && Math.min(bx.confidence, by.confidence) >= minShare, native: bx.block === 1 && by.block === 1 ? 'no enlargement detected (1 art pixel per image pixel, or a blurred / non-integer enlargement; see bestGuess)' : undefined, bestGuess: bx.bestGuess ?? by.bestGuess };
}

// ------------------------------------------------------------------ tile / cell boundary detection
/**
 * Find the cell structure of a sheet. Step 1: horizontal BANDS, separated by rows that are almost entirely the background colour (the magenta key of a
 * generated sheet). Step 2, per band: columns separated by background gutters when there are any; otherwise (tiles butted edge to edge, like the T5 water
 * row) the column boundaries are located from colour-change energy near the expected positions `k * w / cols`. Returns the bands, their cell columns and how far the
 * detected boundaries are from an equal division, so a sheet whose cells are not whole pixels or not evenly spaced is visible.
 */
export function detectCells(img, { cols, rows, bg, tol = 40, gutterShare = 0.97, search = 0.06 } = {}) {
  const { w, h, d } = img; if (!bg) { const cnt = new Map(); for (let i = 0; i < d.length; i += 4 * 7) { const k = (d[i] >> 3) << 10 | (d[i + 1] >> 3) << 5 | (d[i + 2] >> 3); cnt.set(k, (cnt.get(k) ?? 0) + 1); } const [k] = [...cnt.entries()].sort((a, b) => b[1] - a[1])[0]; bg = [((k >> 10) & 31) << 3 | 4, ((k >> 5) & 31) << 3 | 4, (k & 31) << 3 | 4]; }
  const isBg = i => Math.abs(d[i] - bg[0]) + Math.abs(d[i + 1] - bg[1]) + Math.abs(d[i + 2] - bg[2]) <= tol;
  const runs = flags => { const out = []; let s = -1; for (let a = 0; a <= flags.length; a++) { if (a < flags.length && !flags[a]) { if (s < 0) s = a; } else if (s >= 0) { if (a - s > 8) out.push([s, a]); s = -1; } } return out; };
  const rowGut = []; for (let y = 0; y < h; y++) { let c = 0; for (let x = 0; x < w; x++) if (isBg((y * w + x) * 4)) c++; rowGut.push(c / w >= gutterShare); }
  const bandSpans = runs(rowGut); const bands = [];
  for (const [y0, y1] of bandSpans) {
    const colGut = []; for (let x = 0; x < w; x++) { let c = 0; for (let y = y0; y < y1; y++) if (isBg((y * w + x) * 4)) c++; colGut.push(c / (y1 - y0) >= gutterShare); }
    const spans = runs(colGut);
    if (spans.length > 1) { bands.push({ y: [y0, y1], method: 'gutters', cols: spans }); continue; }
    // butted tiles: boundary energy near the expected positions
    const e = new Float64Array(w); for (let y = y0; y < y1; y++) for (let x = 1; x < w; x++) e[x] += diff(d, (y * w + x) * 4, (y * w + x - 1) * 4);
    const mean = e.reduce((a, b) => a + b, 0) / w || 1; const found = []; const strengths = [];
    for (let k = 1; k < (cols || 1); k++) { const c = Math.round(k * w / cols), r = Math.round(w / cols * search); let bx = c, bv = -1; for (let x = Math.max(1, c - r); x <= Math.min(w - 1, c + r); x++) if (e[x] > bv) { bv = e[x]; bx = x; } found.push(bx); strengths.push(+(bv / mean).toFixed(1)); }
    const edges = [0, ...found, w]; bands.push({ y: [y0, y1], method: 'edges', cols: edges.slice(0, -1).map((x, i) => [x, edges[i + 1]]), boundaryStrength: strengths, note: 'tiles are butted edge to edge; boundaries located from colour-change energy' });
  }
  const dev = (sp, n, k) => Math.max(...sp.map(([a], i) => Math.abs(a - i * (n / k))));
  // only a band of butted tiles is expected to divide evenly; bands of free-standing sprites just report how many separate cells they hold
  const tileBands = bands.filter(b => b.method === 'edges');
  return { background: bg, bands, bandCount: bands.length, colsPerBand: bands.map(b => b.cols.length), expected: cols && rows ? [cols, rows] : null, tileBandsMatchExpected: cols ? tileBands.length > 0 && tileBands.every(b => b.cols.length === cols) : null, maxOffsetFromEqualDivisionPx: cols && tileBands.length ? Math.round(Math.max(...tileBands.map(b => dev(b.cols, w, cols))) * 100) / 100 : null };
}

// ------------------------------------------------------------------ seams, transparency, palette
export function seamReport(img) {
  const [sx, sy] = seamAxes(img); const worst = Math.min(sx, sy); const S = STANDARDS.seams;
  return { x: sx, y: sy, worst, verdict: worst >= S.pass ? 'pass' : worst >= S.warn ? 'warn' : 'reject' };
}
/** Alpha audit. expect: 'opaque' (terrain tiles), 'binary' (sprites: 0 or 255 only, no matte fringe) or 'any'. */
export function alphaReport(img, expect = 'binary') {
  const { w, h, d } = img; let opaque = 0, clear = 0, partial = 0, fringe = 0, edge = 0;
  const a = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : d[(y * w + x) * 4 + 3]);
  const reddish = i => { const r = d[i], g = d[i + 1], b = d[i + 2]; return r > 170 && r > g * 1.55 && r > b * 1.5 && b > 90; }; let interior = 0, interiorRed = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, al = d[i + 3]; if (al === 255) { opaque++; if (!a(x - 1, y) || !a(x + 1, y) || !a(x, y - 1) || !a(x, y + 1)) { edge++; if (reddish(i)) fringe++; } else { interior++; if (reddish(i)) interiorRed++; } } else if (al === 0) clear++; else partial++; }
  // red or pink is only suspicious when the picture itself does not contain it (pink flowers and apples are not matte)
  if (interior && interiorRed / interior >= 0.02) fringe = 0;
  const tooSmall = opaque < 60;   // a handful of pixels has no interior to compare with: matte fringe cannot be judged
  const issues = []; const n = w * h;
  if (expect === 'opaque' && opaque !== n) issues.push(`${n - opaque} pixels are not fully opaque`);
  if (expect === 'binary' && partial / n > STANDARDS.alpha.allowedPartialShare) issues.push(`${partial} semi-transparent pixels (sprites must be 0 or 255)`);
  if (expect !== 'opaque' && !tooSmall && edge && fringe / edge > STANDARDS.alpha.fringeMaxShare) issues.push(`${(100 * fringe / edge).toFixed(1)}% of edge pixels look like red/pink matte fringe`);
  if (expect !== 'opaque' && opaque === 0) issues.push('the image is empty');
  return { opaque, clear, partial, edgePixels: edge, fringePixels: fringe, issues, ok: issues.length === 0 };
}
/** Opaque bounding box and whether opaque pixels touch the image edge (a cropped sprite). */
/** Saturated magenta/violet pixels (green far below both red and blue): the blended edge of a magenta-keyed cut-out. Pinkish-grey art (stone) does not reach this saturation. */
export function keySpillCount(img, sat = 0.5) { let n = 0; for (let i = 0; i < img.d.length; i += 4) { if (!img.d[i + 3]) continue; const m = Math.min(img.d[i], img.d[i + 2]); if (m >= 100 && (m - img.d[i + 1]) / m >= sat) n++; } return n; }
export function bbox(img, t = 128) { let x0 = img.w, y0 = img.h, x1 = -1, y1 = -1; for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) if (img.d[(y * img.w + x) * 4 + 3] >= t) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return x1 < 0 ? null : { x0, y0, x1, y1, w: x1 - x0 + 1, h: y1 - y0 + 1 }; }
export function croppedReport(img) { const b = bbox(img); if (!b) return { cropped: false, empty: true }; const sides = []; if (b.x0 === 0) sides.push('left'); if (b.y0 === 0) sides.push('top'); if (b.x1 === img.w - 1) sides.push('right'); if (b.y1 === img.h - 1) sides.push('bottom'); return { cropped: sides.length > 0, sides, bbox: b }; }

const lab = (r, g, b) => { const f = v => { v /= 255; return v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92; }; const R = f(r), G = f(g), B = f(b); const X = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047, Y = R * 0.2126 + G * 0.7152 + B * 0.0722, Z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883; const q = t => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116); return [116 * q(Y) - 16, 500 * (q(X) - q(Y)), 200 * (q(Y) - q(Z))]; };
const dE = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
/** Palette summary: distinct colours, mean colour (RGB and Lab), brightness, and the `top` most common colours (quantised to 4 bits per channel). */
export function paletteReport(img, top = 8) {
  const cnt = new Map(); let n = 0, sr = 0, sg = 0, sb = 0; const all = new Set();
  for (let i = 0; i < img.d.length; i += 4) { if (img.d[i + 3] < 128) continue; n++; sr += img.d[i]; sg += img.d[i + 1]; sb += img.d[i + 2]; all.add(img.d[i] << 16 | img.d[i + 1] << 8 | img.d[i + 2]); const k = (img.d[i] >> 4) << 8 | (img.d[i + 1] >> 4) << 4 | (img.d[i + 2] >> 4); cnt.set(k, (cnt.get(k) ?? 0) + 1); }
  const mean = n ? [sr / n, sg / n, sb / n] : [0, 0, 0];
  const common = [...cnt.entries()].sort((a, b) => b[1] - a[1]).slice(0, top).map(([k, c]) => ({ rgb: [((k >> 8) & 15) * 17, ((k >> 4) & 15) * 17, (k & 15) * 17], share: +(c / n).toFixed(3) }));
  return { pixels: n, distinct: all.size, mean: mean.map(Math.round), meanLab: lab(...mean).map(v => +v.toFixed(1)), brightness: +((0.2126 * mean[0] + 0.7152 * mean[1] + 0.0722 * mean[2]) / 255).toFixed(3), common };
}
/** How far apart two palettes are: mean-colour Lab distance, brightness ratio, and the mean Lab distance from each dominant colour of A to the nearest dominant colour of B (and back). */
export function comparePalettes(a, b) {
  const near = (from, to) => from.common.reduce((s, c) => s + c.share * Math.min(...to.common.map(o => dE(lab(...c.rgb), lab(...o.rgb)))), 0) / (from.common.reduce((s, c) => s + c.share, 0) || 1);
  const meanDE = dE(a.meanLab, b.meanLab); const ratio = b.brightness / (a.brightness || 1);
  return { meanDeltaE: +meanDE.toFixed(1), brightnessRatio: +ratio.toFixed(3), dominantColourDeltaE: +((near(a, b) + near(b, a)) / 2).toFixed(1), verdict: meanDE < 6 && Math.abs(ratio - 1) < 0.1 ? 'close' : meanDE < 15 ? 'related' : 'different' };
}
/** Variants of one material should differ by under toneFamily.maxBrightnessSpread in mean brightness. */
export function toneFamilyReport(images) { const br = images.map(i => paletteReport(i).brightness); const spread = Math.max(...br) / Math.min(...br) - 1; return { count: images.length, brightness: br, spread: +spread.toFixed(3), ok: spread <= STANDARDS.toneFamily.maxBrightnessSpread }; }

// ------------------------------------------------------------------ anchors and animation frames
/**
 * Atlas frame audit. `frames` is the atlas json's frame table, `atlas` the decoded atlas image. Per frame: the opaque bounding box, whether it is cropped by its
 * cell, whether the anchor lies inside the frame, and the anchor's offset from the bottom-centre convention. Frames named in `groups` (arrays of ids) must share
 * one anchor and a stable bounding box: the feet row (bbox bottom relative to the anchor) and the box size may differ by at most the animation tolerances.
 */
export function anchorReport(frames, atlas, groups = {}) {
  const per = {}; const issues = [];
  for (const [id, f] of Object.entries(frames)) {
    const im = crop(atlas, f.x, f.y, f.w, f.h); const b = bbox(im); const c = croppedReport(im);
    const inside = f.ax >= 0 && f.ax < f.w && f.ay >= 0 && f.ay < f.h;
    per[id] = { size: [f.w, f.h], anchor: [f.ax, f.ay], bbox: b, anchorInside: inside, offsetFromBottomCentre: [f.ax - (f.w >> 1), f.ay - (f.h - 1)], cropped: c.cropped ? c.sides : false, feetRow: b ? b.y1 - f.ay : null, centreOffset: b ? (b.x0 + b.x1) / 2 - f.ax : null };
    if (!inside) issues.push(`${id}: anchor ${f.ax},${f.ay} lies outside its ${f.w}x${f.h} frame`);
    if (!b) issues.push(`${id}: no opaque pixels`);
  }
  const T = STANDARDS.animation; const gr = {};
  for (const [g, ids] of Object.entries(groups)) {
    const rows = ids.map(i => per[i]).filter(p => p && p.bbox); if (rows.length < 2) continue;
    const spread = (k, fn) => { const v = rows.map(fn); return Math.max(...v) - Math.min(...v); };
    const feet = spread('feet', p => p.feetRow), bw = spread('w', p => p.bbox.w), bh = spread('h', p => p.bbox.h), anchors = new Set(ids.map(i => frames[i] && `${frames[i].ax},${frames[i].ay}`)).size;
    gr[g] = { frames: rows.length, feetRowSpread: feet, bboxWidthSpread: bw, bboxHeightSpread: bh, distinctAnchors: anchors, ok: feet <= T.feetRowTolerancePx && bw <= T.frameBboxTolerancePx + 1 && bh <= T.frameBboxTolerancePx && anchors === 1 };
    if (!gr[g].ok) issues.push(`${g}: frames are not registered (feet row spread ${feet}, bbox spread ${bw}x${bh}, ${anchors} anchors)`);
  }
  return { frames: per, groups: gr, issues, ok: issues.length === 0 };
}
export function crop(img, x, y, w, h) { const o = blank(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const sx = x + i, sy = y + j; if (sx < 0 || sy < 0 || sx >= img.w || sy >= img.h) continue; o.d.set(img.d.subarray((sy * img.w + sx) * 4, (sy * img.w + sx) * 4 + 4), (j * w + i) * 4); } return o; }
/** Unintended stretching: art that was resized with a non-uniform factor shows block sizes that differ between axes. */
export function stretchReport(img) { const g = detectPixelGrid(img); const both = g.blockX > 1 && g.blockY > 1; return { blockX: g.blockX, blockY: g.blockY, confidence: g.confidence, nonUniform: both && g.blockX !== g.blockY }; }

// ------------------------------------------------------------------ previews and comparisons
const stage = (img, bgA = [58, 58, 70], bgB = [74, 74, 88], cell = 4) => { const o = blank(img.w, img.h); for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) { const c = ((x / cell | 0) + (y / cell | 0)) & 1 ? bgB : bgA; const i = (y * img.w + x) * 4, a = img.d[i + 3] / 255; o.d[i] = img.d[i] * a + c[0] * (1 - a); o.d[i + 1] = img.d[i + 1] * a + c[1] * (1 - a); o.d[i + 2] = img.d[i + 2] * a + c[2] * (1 - a); o.d[i + 3] = 255; } return o; };
/** A tile repeated nx x ny (nearest-neighbour, `scale`x), with faint lines on the repeat borders so seams can be looked for. */
export function repeatPreview(tile, nx = 4, ny = 3, scale = 3, marks = true) {
  const one = scaleNearest(tile, scale); const o = blank(one.w * nx, one.h * ny); for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) paste(o, one, x * one.w, y * one.h);
  if (marks) for (let x = 1; x < nx; x++) for (let y = 0; y < o.h; y += 2) { const i = (y * o.w + x * one.w) * 4; o.d[i] = 255; o.d[i + 1] = 0; o.d[i + 2] = 255; o.d[i + 3] = 255; }
  if (marks) for (let y = 1; y < ny; y++) for (let x = 0; x < o.w; x += 2) { const i = (y * one.h * o.w + x) * 4; o.d[i] = 255; o.d[i + 1] = 0; o.d[i + 2] = 255; o.d[i + 3] = 255; }
  return o;
}
/** A strip of frames on a checkerboard, with each frame's anchor column and feet row marked (cyan / yellow), for judging registration at a glance. */
export function animationStrip(frames, anchors, scale = 4) {
  const cw = Math.max(...frames.map(f => f.w)), ch = Math.max(...frames.map(f => f.h)); const o = blank((cw + 2) * frames.length * scale, (ch + 2) * scale);
  frames.forEach((f, k) => { const cell = blank(cw + 2, ch + 2); for (let i = 0; i < cell.d.length; i += 4) { cell.d.set([40, 40, 52, 255], i); } paste(cell, f, 1 + ((cw - f.w) >> 1), 1 + (ch - f.h)); const [ax, ay] = anchors[k] ?? [f.w >> 1, f.h - 1]; const ox = 1 + ((cw - f.w) >> 1) + ax, oy = 1 + (ch - f.h) + ay; for (let y = 0; y < cell.h; y++) { const i = (y * cell.w + ox) * 4; if (cell.d[i + 3] && y % 2 === 0) cell.d.set([0, 255, 255, 255], i); } for (let x = 0; x < cell.w; x++) { const i = (oy * cell.w + x) * 4; if (x % 2 === 0) cell.d.set([255, 230, 0, 255], i); } paste(o, scaleNearest(cell, scale), k * (cw + 2) * scale, 0); });
  return o;
}
/** A self-contained HTML page (no network, no libraries) that plays frames as an animation at `fps`, with the registration strip underneath. */
export async function animationHtml(frames, fps, title) {
  const urls = []; for (const f of frames) urls.push('data:image/png;base64,' + (await sharp(Buffer.from(scaleNearest(f, 6).d.buffer), { raw: { width: f.w * 6, height: f.h * 6, channels: 4 } }).png().toBuffer()).toString('base64'));
  return `<!doctype html><meta charset="utf-8"><title>${title}</title><style>body{background:#2b2b38;color:#ddd;font:14px monospace;padding:16px}img{image-rendering:pixelated;background:repeating-conic-gradient(#3a3a46 0 25%,#4a4a58 0 50%) 0/16px 16px}</style><h3>${title}</h3><p>${frames.length} frames at ${fps} fps (local preview, no network)</p><img id="a" src="${urls[0]}"><script>const f=${JSON.stringify(urls)};let i=0;setInterval(()=>{i=(i+1)%f.length;document.getElementById('a').src=f[i]},${Math.round(1000 / fps)})</script>`;
}
/** Two images side by side plus a difference heat map and numbers: how much changed. Images of different size are compared on the overlap and flagged. */
export function compareImages(a, b) {
  const w = Math.min(a.w, b.w), h = Math.min(a.h, b.h); const diffImg = blank(w, h); let changed = 0, sum = 0, max = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * a.w + x) * 4, j = (y * b.w + x) * 4, o = (y * w + x) * 4; const dd = (Math.abs(a.d[i] - b.d[j]) + Math.abs(a.d[i + 1] - b.d[j + 1]) + Math.abs(a.d[i + 2] - b.d[j + 2]) + Math.abs(a.d[i + 3] - b.d[j + 3])) / 4; sum += dd; if (dd > max) max = dd; if (dd > 6) changed++; const v = Math.min(255, dd * 4); diffImg.d.set([v, v * 0.4, 255 - v, 255], o); }
  return { sameSize: a.w === b.w && a.h === b.h, compared: [w, h], changedShare: +(changed / (w * h)).toFixed(4), meanAbsDiff: +(sum / (w * h)).toFixed(2), maxDiff: Math.round(max), diffImage: diffImg };
}
export function sideBySide(imgs, gap = 6, scale = 1) { const s = imgs.map(i => (scale > 1 ? scaleNearest(i, scale) : i)); const W = s.reduce((a, i) => a + i.w, 0) + gap * (s.length - 1), H = Math.max(...s.map(i => i.h)); const o = blank(W, H); for (let i = 0; i < o.d.length; i += 4) o.d.set([20, 20, 28, 255], i); let x = 0; for (const i of s) { paste(o, i, x, 0); x += i.w + gap; } return o; }
export { stage, readImage };
