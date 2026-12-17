/**
 * Controlled pixel-density comparison on representative assets, from the SAME source crops: a tree, a building, the hero and a terrain tile.
 *   node tools/assets/analysis/compare.mjs   ->  art/contact/density_compare.png and art/manifests/density_variants.json
 * Variants: current (area, sharpen .4); sharper (area, strong sharpen, 64-colour local palette); integer (exact integer reduction, area);
 * median (exact integer reduction, median colour per block: the closest to hand-made pixel art, never blends two colours into a third).
 */
import fs from 'node:fs';
import sharp from 'sharp';
import { readImage, crop, alphaBox, resizeArea, sharpen, quantize, blank, paste, scaleNearest, checker, stats } from '../lib.mjs';

const assets = Object.fromEntries(JSON.parse(fs.readFileSync('art/manifests/assets.json', 'utf8')).map(a => [a.id, a]));
const sheets = {}; const sheet = async id => (sheets[id] ??= await readImage(`art/source/${id}.png`));
const runLen = img => { let n = 0, c = 0; for (let y = 0; y < img.h; y++) { let cur = 0, prev = null; for (let x = 0; x < img.w; x++) { const i = (y * img.w + x) * 4; if (!img.d[i + 3]) { if (cur) { n++; c += cur; cur = 0; } prev = null; continue; } const k = [img.d[i], img.d[i + 1], img.d[i + 2]]; if (prev && Math.abs(k[0] - prev[0]) + Math.abs(k[1] - prev[1]) + Math.abs(k[2] - prev[2]) < 28) cur++; else { if (cur) { n++; c += cur; } cur = 1; } prev = k; } if (cur) { n++; c += cur; } } return +(c / Math.max(1, n)).toFixed(2); };
const CASES = [
  // id, integer divisor nearest to the current scale
  ['tree_oak', 3], ['inn', 2], ['hero_s_idle', 8], ['grass_plain', 4],
];
const rows = []; const report = {};
for (const [id, div] of CASES) {
  const a = assets[id]; let src = crop(await sheet(a.sheet), a.rect); const tile = a.kind === 'tile';
  if (!tile) src = crop(src, alphaBox(src));
  const cur = a.scale; const w1 = tile ? 32 : Math.round(src.w * cur), h1 = tile ? 32 : Math.round(src.h * cur);
  const w2 = tile ? 32 : Math.round(src.w / div), h2 = tile ? 32 : Math.round(src.h / div);
  const mk = (img, label) => ({ img, label });
  const V = [
    mk(sharpen(resizeArea(src, w1, h1, { mask: !tile }), tile ? 0.24 : 0.4), `current ${w1}x${h1}`),
    mk(quantize(sharpen(resizeArea(src, w1, h1, { mask: !tile }), 1.0), 64), `sharper+64col ${w1}x${h1}`),
    mk(sharpen(resizeArea(src, w2, h2, { mask: !tile }), 0.4), `integer 1/${div} ${w2}x${h2}`),
    mk(resizeArea(src, w2, h2, { mask: !tile, median: true }), `median 1/${div} ${w2}x${h2}`),
  ];
  report[id] = V.map(v => ({ variant: v.label, size: [v.img.w, v.img.h], meanRun: runLen(v.img), colours: stats(v.img).colours }));
  rows.push({ id, V });
}
const K = 4; const cellW = Math.max(...rows.flatMap(r => r.V.map(v => v.img.w * K))) + 16;
const W = cellW * 4 + 16; const rowH = rows.map(r => Math.max(...r.V.map(v => v.img.h * K)) + 30); const H = rowH.reduce((s, h) => s + h, 8);
const sheetImg = blank(W, H); const labels = []; let y = 8;
rows.forEach((r, ri) => { r.V.forEach((v, i) => { const s = scaleNearest(v.img, K); paste(sheetImg, s, 8 + i * cellW, y); labels.push([`${r.id}: ${v.label}`, 8 + i * cellW, y + s.h + 12]); }); y += rowH[ri]; });
const flat = checker(sheetImg);
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${labels.map(([t, x, yy]) => `<text x="${x}" y="${yy}" font-size="11" font-family="sans-serif" fill="#fff" stroke="#000" stroke-width="2" paint-order="stroke">${t}</text>`).join('')}</svg>`;
await sharp(Buffer.from(flat.d.buffer), { raw: { width: W, height: H, channels: 4 } }).composite([{ input: Buffer.from(svg) }]).png().toFile('art/contact/density_compare.png');
fs.writeFileSync('art/manifests/density_variants.json', JSON.stringify(report, null, 1) + '\n');
console.log(JSON.stringify(report, null, 0));
