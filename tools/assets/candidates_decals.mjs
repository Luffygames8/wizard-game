/**
 * Candidate correction for the magenta key spill on the T1 grass and T3 stone decals. NOTHING in art/processed, art/manifests or src/art is touched; candidates go to
 * art/candidates/decal_despill/ with before/after sheets and a metrics file.   node tools/assets/candidates_decals.mjs
 *
 * Cause: the generator's background is flat magenta, but antialiasing and compression leave blended edge pixels (e.g. 200,100,190) that the extractor's strict
 * key (r>200, b>200, g<90) does not recognise. They stay in the block median or become edge pixels of their own, and show as pink rims.
 * Correction (same cells, same grid fit, same trimming; only the colour decision changes): (1) a pixel that leans magenta (r and b both above g by a margin) is treated
 * as key when it is gathered for a block median; (2) any packed edge pixel that still leans magenta takes the median colour of its non-magenta neighbours, or is
 * removed when it has none.  Parity: with the strict key and no despill this module reproduces the current processed decals byte for byte (tested).
 */
import fs from 'node:fs';
import path from 'node:path';
import { readImage, writePng, blank, paste, scaleNearest, stats } from './lib.mjs';
import { assertWritable, compareImages } from './integrity.mjs';

const OUT = 'art/candidates/decal_despill';
const SHEETS = [{ id: 'sheet08_t2_path', short: 't2', cols: 6, rows: 3, est: 48, row: 2, atlasPrefix: 'pd' }, { id: 'sheet07_t1_grass', short: 't1', cols: 8, rows: 6, est: 30, row: 2, atlasPrefix: 'gd' }, { id: 'sheet09_t3_stone', short: 't3', cols: 6, rows: 3, est: 94, row: 2, atlasPrefix: 'sd' }];
const med = a => { a.sort((p, q) => p - q); return a[a.length >> 1]; };
const isMagenta = (r, g, b) => r > 200 && b > 200 && g < 90;
/**
 * Magenta spill: a SATURATED magenta/violet, i.e. green far below both red and blue (a blend of the key with a little content). It must not match the stone decals' own
 * colour, which is a pinkish grey (e.g. 192,128,160: green is ~20% below blue, spill is 50%+ below). `sat` is how far green sits below the lower of red and blue.
 */
export const spillSat = (r, g, b) => { const m = Math.min(r, b); return m < 100 ? 0 : (m - g) / m; };
export const leansMagenta = (r, g, b, sat = 0.5) => spillSat(r, g, b) >= sat;
let KEY = isMagenta;
/** Best (n, dx, dy) for a cell: smallest mean within-block variance over the central part of each block. */
function fitCell(img, x0, y0, cw, est, seamAware = false) {
  let best = null; const cands = [];
  for (let n = Math.max(8, est - (est > 60 ? 6 : 3)); n <= est + (est > 60 ? 6 : 3); n++) {
    const s = cw / n;
    for (let ox = 0; ox < 4; ox++) for (let oy = 0; oy < 4; oy++) {
      const dx = (ox / 4) * s - s / 2 * 0, dy = (oy / 4) * s; let v = 0, c = 0;
      for (let by = 1; by < n - 1; by += 2) for (let bx = 1; bx < n - 1; bx += 2) {
        const sx = x0 + dx + bx * s, sy = y0 + dy + by * s; const r0 = Math.max(1, Math.floor(s * 0.25));
        let m = [0, 0, 0], k = 0; const px = [];
        for (let y = Math.floor(sy + s * 0.2); y < Math.floor(sy + s * 0.8); y++) for (let x = Math.floor(sx + s * 0.2); x < Math.floor(sx + s * 0.8); x++) { if (x < 0 || y < 0 || x >= img.w || y >= img.h) continue; const i = (y * img.w + x) * 4; px.push([img.d[i], img.d[i + 1], img.d[i + 2]]); m[0] += img.d[i]; m[1] += img.d[i + 1]; m[2] += img.d[i + 2]; k++; }
        if (!k) continue; m = m.map(q => q / k); for (const p of px) v += (p[0] - m[0]) ** 2 + (p[1] - m[1]) ** 2 + (p[2] - m[2]) ** 2; c += k;
      }
      const score = v / Math.max(1, c) / (1 + 0 * n); const cand = { n, dx, dy, score }; cands.push(cand);
      if (!best || score < best.score) best = cand;
    }
  }
  if (seamAware) { let bs = -1, pick = best; for (const c of cands) { if (c.score > best.score * 1.6 + 2) continue; const s = seamScore(extract(img, x0, y0, cw, c, false)); c.seam = s; if (s > bs) { bs = s; pick = c; } } return pick; }
  return best;
}
/** Reduce a cell to n x n art pixels by block median. `key` turns magenta into transparency. */
function extract(img, x0, y0, cw, fit, key) {
  const n = fit.n, s = cw / n, o = blank(n, n);
  for (let by = 0; by < n; by++) for (let bx = 0; bx < n; bx++) {
    const sx = x0 + fit.dx + bx * s, sy = y0 + fit.dy + by * s; const R = [], G = [], B = []; let mag = 0, tot = 0;
    for (let y = Math.floor(sy + s * 0.2); y < Math.floor(sy + s * 0.8) + 1; y++) for (let x = Math.floor(sx + s * 0.2); x < Math.floor(sx + s * 0.8) + 1; x++) {
      if (x < 0 || y < 0 || x >= img.w || y >= img.h) continue; const i = (y * img.w + x) * 4; tot++;
      if (key && KEY(img.d[i], img.d[i + 1], img.d[i + 2])) { mag++; continue; }
      if (img.d[i + 3] < 200) { mag++; continue; }
      R.push(img.d[i]); G.push(img.d[i + 1]); B.push(img.d[i + 2]);
    }
    const j = (by * n + bx) * 4; if (!R.length || (key && mag > tot * 0.5)) continue; o.d[j] = med(R); o.d[j + 1] = med(G); o.d[j + 2] = med(B); o.d[j + 3] = 255;
  }
  return o;
}

/** Reduce one decal cell exactly as terrain.mjs does (fit, extract, trim); `mode` picks the key. */
export function decalFor(img, sh, c, mode) {
  const cw = img.w / sh.cols, ch = img.h / sh.rows, x0 = c * cw, y0 = sh.row * ch; KEY = mode === 'strict' ? isMagenta : (r, g, b) => isMagenta(r, g, b) || leansMagenta(r, g, b);
  const fit = fitCell(img, x0, y0, cw, sh.est); const o = extract(img, x0, y0, cw, fit, true); KEY = isMagenta;
  if (mode === 'despill') {
    const at = (x, y) => (x < 0 || y < 0 || x >= o.w || y >= o.h) ? -1 : (y * o.w + x) * 4;
    for (let pass = 0; pass < 2; pass++) { const edits = [];
      for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) { const i = at(x, y); if (!o.d[i + 3] || !leansMagenta(o.d[i], o.d[i + 1], o.d[i + 2])) continue;
        const R = [], G = [], B = []; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const j = at(x + dx, y + dy); if (j >= 0 && o.d[j + 3] && !leansMagenta(o.d[j], o.d[j + 1], o.d[j + 2])) { R.push(o.d[j]); G.push(o.d[j + 1]); B.push(o.d[j + 2]); } }
        edits.push([i, R.length ? [med(R), med(G), med(B), 255] : [0, 0, 0, 0]]); }
      for (const [i, v] of edits) o.d.set(v, i); }
  }
  let minx = o.w, maxx = -1, miny = o.h, maxy = -1; for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) if (o.d[(y * o.w + x) * 4 + 3]) { minx = Math.min(minx, x); maxx = Math.max(maxx, x); miny = Math.min(miny, y); maxy = Math.max(maxy, y); }
  if (maxx < 0) return null; const w = maxx - minx + 1, h = maxy - miny + 1, t2 = blank(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) t2.d.set(o.d.subarray(((miny + y) * o.w + minx + x) * 4, ((miny + y) * o.w + minx + x) * 4 + 4), (y * w + x) * 4);
  return t2;
}
/** Metrics of one decal: opaque pixels, magenta-leaning pixels, and how many of those are on the edge. */
export function spillMetrics(im) {
  let opaque = 0, lean = 0, edge = 0, edgeLean = 0;
  for (let y = 0; y < im.h; y++) for (let x = 0; x < im.w; x++) { const i = (y * im.w + x) * 4; if (!im.d[i + 3]) continue; opaque++;
    const isEdge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const X = x + dx, Y = y + dy; return X < 0 || Y < 0 || X >= im.w || Y >= im.h || !im.d[(Y * im.w + X) * 4 + 3]; });
    const l = leansMagenta(im.d[i], im.d[i + 1], im.d[i + 2]); if (isEdge) edge++; if (l) { lean++; if (isEdge) edgeLean++; } }
  return { opaque, lean, edge, edgeLean };
}

if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) {
  fs.mkdirSync(OUT, { recursive: true }); const rows = [], metrics = [];
  for (const sh of SHEETS) {
    const img = await readImage(`art/source/${sh.id}.png`);
    for (let c = 0; c < sh.cols; c++) {
      const cur = fs.existsSync(`art/processed/t/${sh.short}_${sh.row}_${c}.png`) ? await readImage(`art/processed/t/${sh.short}_${sh.row}_${c}.png`) : null; if (!cur) continue;
      const cand = decalFor(img, sh, c, 'despill'); const id = `${sh.atlasPrefix}_${c}`;
      await writePng(cand, `${OUT}/${id}.png`);
      metrics.push({ id, before: spillMetrics(cur), after: spillMetrics(cand), sizeBefore: [cur.w, cur.h], sizeAfter: [cand.w, cand.h], opaqueChange: stats(cand).opaque - stats(cur).opaque });
      const k = sh.short === 't3' ? 6 : sh.short === 't2' ? 8 : 14; const cmp = compareImages(pad(cur, cand), pad(cand, cur));
      const bg = (im, col) => { const o = blank(im.w, im.h); for (let i = 0; i < o.d.length; i += 4) o.d.set([...col, 255], i); paste(o, im, 0, 0); return o; };
      const row = [scaleNearest(bg(cur, [56, 120, 60]), k), scaleNearest(bg(cand, [56, 120, 60]), k), scaleNearest(bg(cur, [110, 104, 98]), k), scaleNearest(bg(cand, [110, 104, 98]), k)];
      rows.push({ id, row }); void cmp;
    }
  }
  for (const grp of ['gd', 'pd', 'sd']) {
    const rs = rows.filter(r => r.id.startsWith(grp)).map(r => r.row); const W = Math.max(...rs.map(r => r.reduce((a, i) => a + i.w + 10, 0))), H = rs.reduce((a, r) => a + Math.max(...r.map(i => i.h)) + 10, 0);
    const sheet = blank(W, H); for (let i = 0; i < sheet.d.length; i += 4) sheet.d.set([20, 22, 30, 255], i); let y = 0;
    for (const r of rs) { let x = 0; for (const im of r) { paste(sheet, im, x, y); x += im.w + 10; } y += Math.max(...r.map(i => i.h)) + 10; }
    assertWritable(`${OUT}/compare_${grp}.png`); await writePng(sheet, `${OUT}/compare_${grp}.png`);
  }
  fs.writeFileSync(`${OUT}/metrics.json`, JSON.stringify(metrics, null, 1) + '\n');
  fs.writeFileSync(`${OUT}/index.html`, `<!doctype html><meta charset=utf-8><title>Decal despill candidates</title><body style="background:#14161e;color:#ddd;font:14px sans-serif;padding:12px"><h2>T1 grass (gd_0..7) and T3 stone (sd_0..5) decals: current vs candidate (production unchanged)</h2><p>Each row: current on grass-green | candidate on green | current on stone-grey | candidate on grey.</p><h3>T1</h3><img src=compare_gd.png style="image-rendering:pixelated;max-width:100%"><h3>T2 dirt decals (pd)</h3><img src=compare_pd.png style="image-rendering:pixelated;max-width:100%"><h3>T3</h3><img src=compare_sd.png style="image-rendering:pixelated;max-width:100%"></body>`);
  for (const m of metrics) console.log(m.id.padEnd(5), 'lean', m.before.lean, '->', m.after.lean, ' edgeLean', m.before.edgeLean, '->', m.after.edgeLean, ' size', m.sizeBefore.join('x'), '->', m.sizeAfter.join('x'), ' opaque', m.before.opaque, '->', m.after.opaque);
}
function pad(a, b) { const w = Math.max(a.w, b.w), h = Math.max(a.h, b.h), o = blank(w, h); paste(o, a, 0, 0); return o; }
