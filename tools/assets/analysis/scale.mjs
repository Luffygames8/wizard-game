/**
 * Character-scale comparison: the hero at the current size and modestly larger alternatives, beside a door, a bench, a market stall, a tree and the cottage.
 * Uses the same source art and pipeline; nothing here changes the game.   node tools/assets/analysis/scale.mjs -> art/contact/character_scale.png
 */
import fs from 'node:fs';
import sharp from 'sharp';
import { readImage, crop, alphaBox, resizeArea, sharpen, blank, paste, scaleNearest, checker } from '../lib.mjs';
const assets = Object.fromEntries(JSON.parse(fs.readFileSync('art/manifests/assets.json', 'utf8')).map(a => [a.id, a]));
const sheets = {}; const sheet = async id => (sheets[id] ??= await readImage(`art/source/${id}.png`));
const cut = async (id, k = 1) => { const a = assets[id]; let s = crop(await sheet(a.sheet), a.rect); s = crop(s, alphaBox(s)); const w = Math.round(s.w * a.scale * k), h = Math.round(s.h * a.scale * k); return sharpen(resizeArea(s, w, h, { mask: true }), 0.4); };
const HERO_K = [1.0, 1.15, 1.3];
const heroes = []; for (const k of HERO_K) heroes.push(await cut('hero_s_idle', k));
const scene = ['cottage', 'bench', 'stall', 'tree_oak', 'well', 'barrel', 'inn'];
const props = {}; for (const id of scene) props[id] = await cut(id);
const Z = 2; const rows = []; const labels = [];
const W = 1100, rowH = 340; const H = rowH * HERO_K.length + 20; const out = blank(W, H);
HERO_K.forEach((k, r) => {
  const y0 = r * rowH + 10; const base = y0 + rowH - 40; let x = 10;
  for (const id of scene) { const p = scaleNearest(props[id], Z); paste(out, p, x, base - p.h); x += p.w + 12; if (id === 'cottage' || id === 'stall' || id === 'well') { const h = scaleNearest(heroes[r], Z); paste(out, h, x, base - h.h); x += h.w + 24; } }
  const h2 = scaleNearest(heroes[r], Z); paste(out, h2, x, base - h2.h);
  labels.push([`hero scale x${k} (figure ${heroes[r].h}px tall)`, 10, y0 + 14]);
});
const flat = checker(out);
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${labels.map(([t, x, y]) => `<text x="${x}" y="${y}" font-size="16" font-family="sans-serif" fill="#fff" stroke="#000" stroke-width="3" paint-order="stroke">${t}</text>`).join('')}</svg>`;
await sharp(Buffer.from(flat.d.buffer), { raw: { width: W, height: H, channels: 4 } }).composite([{ input: Buffer.from(svg) }]).png().toFile('art/contact/character_scale.png');
console.log(heroes.map(h => `${h.w}x${h.h}`).join(' '), 'cell heights', HERO_K.map(k => Math.round(48 * k)).join('/'));
