/**
 * Terrain collections (T1-T6): validation, grid recovery and extraction.   node tools/assets/terrain.mjs
 * The generator's cells are not on an exact integer grid (cells are 181 or 295.67 px, art blocks 3-16 px), so every cell is analysed independently:
 * the block size and phase that minimise colour variance inside blocks are searched, then each block is reduced to its MEDIAN colour (nearest-neighbour
 * normalisation without blending), giving a true pixel-art tile at one art pixel per logical pixel. Magenta backgrounds are keyed to alpha. T6 (RGBA)
 * is thresholded and its red matte removed. Outputs: art/processed/t/<sheet>_<row>_<col>.png, art/manifests/terrain_report.json.
 */
import fs from 'node:fs';
import { readImage, writePng, blank, seamScore, stats, makeSeamlessCut, seamRamp, seamAxes, grade, crop, alphaBox, resizeArea, sharpen, paste, scaleNearest, checker } from './lib.mjs';
import sharp from 'sharp';

const SHEETS = [
  { id: 'sheet07_t1_grass', short: 't1', cols: 8, rows: 6, kind: 'rgb', est: 30, grade: { hue: 7, val: 1.06 } },
  { id: 'sheet08_t2_path', short: 't2', cols: 6, rows: 3, kind: 'rgb', est: 48, grade: { sat: 0.85, val: 0.92 } },
  { id: 'sheet09_t3_stone', short: 't3', cols: 6, rows: 3, kind: 'rgb', est: 94, grade: { hue: 22, sat: 1.0, val: 0.82 } },
  { id: 'sheet10_t4_soil', short: 't4', cols: 6, rows: 2, kind: 'rgb', est: 60, grade: { hue: 6, sat: 0.9, val: 0.95 } },
  { id: 'sheet11_t5_water', short: 't5', cols: 8, rows: 4, kind: 'rgb', est: 18 },
  { id: 'sheet12_t6_banks', short: 't6', cols: 10, rows: 5, kind: 'rgba', est: 0 },
];
const med = a => { a.sort((p, q) => p - q); return a[a.length >> 1]; };
const isMagenta = (r, g, b) => r > 200 && b > 200 && g < 90;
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
      if (key && isMagenta(img.d[i], img.d[i + 1], img.d[i + 2])) { mag++; continue; }
      if (img.d[i + 3] < 200) { mag++; continue; }
      R.push(img.d[i]); G.push(img.d[i + 1]); B.push(img.d[i + 2]);
    }
    const j = (by * n + bx) * 4; if (!R.length || (key && mag > tot * 0.5)) continue; o.d[j] = med(R); o.d[j + 1] = med(G); o.d[j + 2] = med(B); o.d[j + 3] = 255;
  }
  return o;
}
const report = []; fs.mkdirSync('art/processed/t', { recursive: true });
for (const sh of SHEETS) {
  const img = await readImage(`art/source/${sh.id}.png`); const cw = img.w / sh.cols, ch = img.h / sh.rows;
  for (let r = 0; r < sh.rows; r++) for (let c = 0; c < sh.cols; c++) {
    const x0 = c * cw, y0 = r * ch;
    // is the cell empty (all magenta / transparent)?
    let live = 0; for (let y = Math.floor(y0); y < Math.floor(y0 + ch); y += 4) for (let x = Math.floor(x0); x < Math.floor(x0 + cw); x += 4) { const i = (y * img.w + x) * 4; if (!isMagenta(img.d[i], img.d[i + 1], img.d[i + 2]) && img.d[i + 3] > 128) live++; }
    if (live < 12) continue;
    const key = sh.kind === 'rgba' || live < (cw / 4) * (ch / 4) * 0.7;   // a cell with a large magenta share is a decal cell
    let entry;
    if (sh.kind === 'rgba') { entry = { sheet: sh.short, row: r, col: c, mode: 'sprite', cell: [+cw.toFixed(2), +ch.toFixed(2)] }; }
    else if (key) {
      // decal: block size follows the sheet's tile estimate (decals share the tile's art-pixel size)
      const t = SHEETS.find(s => s.short === sh.short); const fit = fitCell(img, x0, y0, cw, t.est); const o = extract(img, x0, y0, cw, fit, true);
      entry = { sheet: sh.short, row: r, col: c, mode: 'decal', n: fit.n, blockPx: +(cw / fit.n).toFixed(2), varianceScore: +fit.score.toFixed(1) };
      let minx = o.w, maxx = -1, miny = o.h, maxy = -1; for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) if (o.d[(y * o.w + x) * 4 + 3]) { minx = Math.min(minx, x); maxx = Math.max(maxx, x); miny = Math.min(miny, y); maxy = Math.max(maxy, y); }
      if (maxx < 0) continue; const w = maxx - minx + 1, h = maxy - miny + 1, t2 = blank(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) t2.d.set(o.d.subarray(((miny + y) * o.w + minx + x) * 4, ((miny + y) * o.w + minx + x) * 4 + 4), (y * w + x) * 4);
      await writePng(t2, `art/processed/t/${sh.short}_${r}_${c}.png`); entry.size = [w, h]; entry.colours = stats(t2).colours; report.push(entry); continue;
    } else {
      const fit0 = fitCell(img, x0, y0, cw, sh.est, false); const fit = { ...fit0, n: sh.est }; { let bs = 1e18; for (let ox = 0; ox < 6; ox++) for (let oy = 0; oy < 6; oy++) { const f = { n: sh.est, dx: ox * cw / sh.est / 6, dy: oy * cw / sh.est / 6 }; const e = extract(img, x0, y0, cw, f, false); const s0 = -seamScore(e); if (s0 < bs) { bs = s0; fit.dx = f.dx; fit.dy = f.dy; } } }
      let o = extract(img, x0, y0, cw, fit, false); const rawSeam = seamScore(o);
      // candidates: as extracted; colour-step ramp over 5 px (moves nothing, duplicates nothing); ramp + a narrow min-error cut (a ~24% band, so at most that much content is repeated).
      // The candidate with the best worst-axis seam quality wins. A wide-band cut is NOT used: it repeats half the tile at half the period, which shows as banding.
      let best = o, bq = Math.min(...seamAxes(o)), how = 'as-extracted';
      const tryC = (c, name) => { const q = Math.min(...seamAxes(c)); if (q > bq + 0.02) { bq = q; best = c; how = name; } };
      tryC(seamRamp(o, 5), 'ramp');
      if (bq < 1.0) for (const ord of ['xy', 'yx']) tryC(seamRamp(makeSeamlessCut(o, ord, [0.38, 0.44]), 5), `ramp+cut-${ord}`);
      o = best;
      entry = { sheet: sh.short, row: r, col: c, mode: 'tile', n: fit.n, blockPx: +(cw / fit.n).toFixed(2), varianceScore: +fit0.score.toFixed(1), nFitted: fit0.n, seamRaw: rawSeam, seam: seamScore(o), seamCorrected: how !== 'as-extracted', seamMethod: how, seamWorstAxis: bq, size: [o.w, o.h], colours: stats(o).colours };
      let m = [0, 0, 0]; for (let i = 0; i < o.d.length; i += 4) { m[0] += o.d[i]; m[1] += o.d[i + 1]; m[2] += o.d[i + 2]; } const N = o.d.length / 4; entry.mean = m.map(q => Math.round(q / N));
      if (sh.grade) o = grade(o, sh.grade);
      await writePng(o, `art/processed/t/${sh.short}_${r}_${c}.png`); report.push(entry); continue;
    }
    report.push(entry);   // T6 sprites are handled by the sprite pass below
  }
}
fs.writeFileSync('art/manifests/terrain_report.json', JSON.stringify(report, null, 1) + '\n');
for (const e of report.filter(e => e.mode === 'tile')) console.log(`${e.sheet} r${e.row}c${e.col} n=${e.n} block=${e.blockPx} var=${e.varianceScore} seam=${e.seam} mean=${e.mean}`);
console.log(report.filter(e => e.mode === 'decal').length, 'decals');
