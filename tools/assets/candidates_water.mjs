/**
 * Candidate corrections for the T5 water overlays (glints wg_*, ripples wr_*). NOTHING in art/processed, art/manifests or src/art is touched: candidates are written
 * to art/candidates/t5_overlays/ with a comparison sheet and an HTML index, and the owner decides.   node tools/assets/candidates_water.mjs
 *
 * Why the current extraction loses them (reproduced in docs/TOOLING_EVALUATION.md section 7): the extractor reduces every cell to the TILE's art-pixel grid
 * (18 per cell, 12.3 source px per art pixel) and leaves a block empty when more than half of it is magenta. The glints are thin strokes (5-6 source px tall),
 * so each block holds at most ~45% ink and is dropped; only the blocks the stroke happens to fill survive, as 1-3 pixel dots (wg_0, wg_6) or not at all (wg_2-4).
 *
 * Candidate rule: same tile grid (so the overlay keeps the water's pixel size, standards.json), but a block is opaque when INK COVERAGE >= threshold, with the
 * median of the INK pixels as its colour (the magenta key and its compression noise never enter the colour), and the grid phase is chosen to keep strokes crisp.
 */
import fs from 'node:fs';
import path from 'node:path';
import { readImage, writePng, blank, paste, scaleNearest, sha256 } from './lib.mjs';
import { assertWritable } from './integrity.mjs';

const OUT = 'art/candidates/t5_overlays'; const SRC = 'art/source/sheet11_t5_water.png'; const N = 18;
/** Candidate variants. tile*: the water tile's pixel grid (18 per cell), coverage thresholds. native: the grid the overlay itself was drawn on (found per cell), blocks mostly ink. */
const VARIANTS = [{ name: 'tile15', n: N, t: 0.15 }, { name: 'tile30', n: N, t: 0.3 }, { name: 'native', n: 'auto', t: 0.5 }];
const CAND_INK = 150;   // looser than the audit's 240: the candidates must keep the anti-aliased rim of a stroke
const isInk = (d, i) => d[i + 3] > 128 && Math.hypot(d[i] - 255, d[i + 1], d[i + 2] - 255) > CAND_INK;
const med = a => { a.sort((p, q) => p - q); return a[a.length >> 1]; };

/** Reduce one overlay cell to the tile grid by ink coverage. Returns the trimmed image and facts. */
export function extractOverlay(sheet, cols, rows, r, c, threshold, n = N) {
  if (n === 'auto') { let pick = null; for (let k = 30; k <= 48; k++) { const e = extractOverlay(sheet, cols, rows, r, c, threshold, k); if (e.img && (!pick || e.crispScore > pick.crispScore)) pick = { ...e, n: k }; } return pick ?? { img: null, opaque: 0 }; }
  const cw = sheet.w / cols, ch = sheet.h / rows, s = cw / n, x0 = c * cw, y0 = r * ch; let best = null;
  for (let ox = 0; ox < 6; ox++) for (let oy = 0; oy < 6; oy++) {
    const dx = (ox / 6) * s - s, dy = (oy / 6) * s - s; const o = blank(n + 2, n + 2); let crisp = 0, amb = 0;
    for (let by = 0; by < n + 2; by++) for (let bx = 0; bx < n + 2; bx++) {
      const sx = x0 + dx + bx * s, sy = y0 + dy + by * s; const R = [], G = [], B = []; let tot = 0;
      for (let y = Math.floor(sy); y < Math.floor(sy + s); y++) for (let x = Math.floor(sx); x < Math.floor(sx + s); x++) {
        if (x < Math.ceil(x0) + 3 || y < Math.ceil(y0) + 3 || x >= Math.floor(x0 + cw) - 3 || y >= Math.floor(y0 + ch) - 3) continue;
        tot++; const i = (y * sheet.w + x) * 4; if (isInk(sheet.d, i)) { R.push(sheet.d[i]); G.push(sheet.d[i + 1]); B.push(sheet.d[i + 2]); }
      }
      if (!tot) continue; const cov = R.length / tot; if (cov >= 0.6 || (cov <= 0.1)) crisp++; else amb++;
      if (cov >= threshold) { const j = (by * o.w + bx) * 4; o.d[j] = med(R); o.d[j + 1] = med(G); o.d[j + 2] = med(B); o.d[j + 3] = 255; }
    }
    const score = crisp - amb * 2; if (!best || score > best.score) best = { o, score, dx, dy, crisp, amb };
  }
  const o = best.o; let x0b = o.w, y0b = o.h, x1b = -1, y1b = -1, op = 0;
  for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) if (o.d[(y * o.w + x) * 4 + 3]) { op++; x0b = Math.min(x0b, x); y0b = Math.min(y0b, y); x1b = Math.max(x1b, x); y1b = Math.max(y1b, y); }
  if (!op) return { img: null, opaque: 0 };
  const w = x1b - x0b + 1, h = y1b - y0b + 1, t = blank(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) t.d.set(o.d.subarray(((y0b + y) * o.w + x0b + x) * 4, ((y0b + y) * o.w + x0b + x) * 4 + 4), (y * w + x) * 4);
  return { img: t, opaque: op, size: [w, h], crispScore: best.crisp / Math.max(1, best.crisp + best.amb) };
}

const fillBg = (img, c) => { for (let i = 0; i < img.d.length; i += 4) img.d.set([...c, 255], i); return img; };
function compose(bg, over, k) {   // a 3x3 repeat of the water tile with the overlay placed in the middle, at game scale, enlarged k times
  const T = bg.w, o = blank(T * 3, T * 3); for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) paste(o, bg, x * T, y * T);
  if (over) { for (let y = 0; y < over.h; y++) for (let x = 0; x < over.w; x++) { const i = (y * over.w + x) * 4; if (over.d[i + 3]) { const px = T + (T >> 1) - (over.w >> 1) + x, py = T + (T >> 1) - (over.h >> 1) + y; o.d.set(over.d.subarray(i, i + 4), (py * o.w + px) * 4); } } }
  return scaleNearest(o, k);
}

if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) {
  const sheet = await readImage(SRC); const doc = JSON.parse(fs.readFileSync('src/art/millbrook/terrain.json', 'utf8')); const atlas = await readImage('src/art/millbrook/terrain.png');
  const frameOf = id => { const f = doc.frames[id]; if (!f) return null; const o = blank(f.w, f.h); for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) o.d.set(atlas.d.subarray(((f.y + y) * atlas.w + f.x + x) * 4, ((f.y + y) * atlas.w + f.x + x) * 4 + 4), (y * f.w + x) * 4); return o; };
  const deepF = doc.frames.w_deep_0; const deep = blank(18, 18); for (let y = 0; y < 18; y++) for (let x = 0; x < 18; x++) deep.d.set(atlas.d.subarray(((deepF.y + y) * atlas.w + deepF.x + x) * 4, ((deepF.y + y) * atlas.w + deepF.x + x) * 4 + 4), (y * 18 + x) * 4);
  fs.mkdirSync(OUT, { recursive: true }); const manifest = { source: SRC, sourceSha256: sha256(SRC), tileGrid: N, variants: VARIANTS, note: 'candidates only; production untouched', overlays: [] };
  const ids = [...Array.from({ length: 8 }, (_, c) => ['wg', 1, c]), ...Array.from({ length: 8 }, (_, c) => ['wr', 2, c])];
  const K = 6; const rowsOut = [];
  for (const [pre, row, c] of ids) {
    const id = `${pre}_${c}`; const cur = frameOf(id); const cands = VARIANTS.map(v => ({ v, t: v.name, ...extractOverlay(sheet, 8, 4, row, c, v.t, v.n) }));
    // source crop around the ink, nearest-neighbour to a comparable scale (1 art pixel = 12.3 source px, so shown at 1/12.3 -> use area average via the tile-grid view)
    const entry = { id, current: cur ? { size: [cur.w, cur.h] } : null, candidates: cands.map(q => ({ variant: q.t, grid: q.n ?? q.v.n, threshold: q.v.t, size: q.size ?? null, opaque: q.opaque })) }; manifest.overlays.push(entry);
    for (const q of cands) if (q.img) { const f = `${OUT}/${id}_${q.t}.png`; assertWritable(f); await writePng(q.img, f); }
    // one comparison row: [context current][context cov15][context cov25][context cov35], each a 3x3 water repeat at game scale x K
    const cells = [compose(deep, cur, K), ...cands.map(q => compose(deep, q.img, K))]; const rowImg = blank(cells.length * (cells[0].w + 8), cells[0].h); cells.forEach((cimg, i) => paste(rowImg, cimg, i * (cimg.w + 8), 0)); rowsOut.push(rowImg);
  }
  const half = 8; for (const [name, part] of [['glints', rowsOut.slice(0, half)], ['ripples', rowsOut.slice(half)]]) {
    const W = part[0].w, H = part[0].h; const sheetOut = blank(W * 2 + 12, H * 4 + 3 * 8); fillBg(sheetOut, [20, 22, 30]);
    part.forEach((r, i) => paste(sheetOut, r, (i % 2) * (W + 12), Math.floor(i / 2) * (H + 8)));
    assertWritable(`${OUT}/compare_${name}.png`); await writePng(sheetOut, `${OUT}/compare_${name}.png`);
  }
  fs.writeFileSync(`${OUT}/manifest.json`, JSON.stringify(manifest, null, 1) + '\n');
  fs.writeFileSync(`${OUT}/index.html`, `<!doctype html><meta charset=utf-8><title>T5 overlay candidates</title><body style="background:#14161e;color:#ddd;font:14px sans-serif;padding:12px"><h2>T5 water overlay candidates (production unchanged)</h2><p>Each cell is a 3x3 repeat of the deep water tile at game scale (6x), the overlay in the centre tile. Columns: current atlas frame | tile grid, coverage 0.15 | tile grid, coverage 0.30 | native grid of the overlay (about 2x finer than the tile). Row order, left to right then down: ${ids.map(i => i.join('').replace(/(\w+?)(\d)(\d)$/, '$1_$3')).join(', ')}. Glints first, then ripples.</p><h3>Glints wg_0..wg_7 (two per row)</h3><img src=compare_glints.png style="image-rendering:pixelated;max-width:100%"><h3>Ripples wr_0..wr_7</h3><img src=compare_ripples.png style="image-rendering:pixelated;max-width:100%"></body>`);
  console.log(JSON.stringify(manifest.overlays.map(o => [o.id, o.current?.size?.join('x') ?? 'none', ...o.candidates.map(q => (q.size?.join('x') ?? 'none') + '(' + q.opaque + ')')])));
}
