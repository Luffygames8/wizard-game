/**
 * Comparison sheets for the terrain collections:  node tools/assets/terrain_sheets.mjs
 *  art/contact/terrain_repeat_<material>.png : the ORIGINAL cell (area-reduced to the logical size, tiled naively 4x3) beside the PROCESSED tile (4x3), both shown 2x nearest
 *  art/contact/terrain_atlas.png             : the whole terrain atlas on a checkerboard (T6 sprites show their alpha)
 *  art/contact/terrain_t6_sprites.png        : the cut-out shoreline sprites at 3x on a mid-grey ground, with their source cell beside them
 */
import fs from 'node:fs';
import sharp from 'sharp';
const doc = JSON.parse(fs.readFileSync('src/art/millbrook/terrain.json', 'utf8')); const SRC = { t1: ['sheet07_t1_grass', 8, 6], t2: ['sheet08_t2_path', 6, 3], t3: ['sheet09_t3_stone', 6, 3], t4: ['sheet10_t4_soil', 6, 2], t5: ['sheet11_t5_water', 8, 4] };
const MATS = [['grass_plain', 'g_plain_0', 't1', 0, 0], ['grass_meadow', 'g_meadow_1', 't1', 1, 1], ['grass_shade', 'g_shade_1', 't1', 1, 5], ['dirt', 'p_dirt_0', 't2', 0, 0], ['dirt_worn', 'p_worn_0', 't2', 1, 0], ['cobblestone', 's_cob_0', 't3', 0, 0], ['flagstone', 's_flag_0', 't3', 0, 4], ['paving', 's_orn_0', 't3', 1, 4], ['soil_furrows', 'f_furrow_h_0', 't4', 0, 0], ['soil_plain', 'f_plain_0', 't4', 1, 0], ['water_deep', 'w_deep_0', 't5', 0, 0], ['water_shallow', 'w_shallow_1', 't5', 0, 5]];
const atlas = await sharp('src/art/millbrook/terrain.png').ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const frame = async id => { const f = doc.frames[id]; return sharp(atlas.data, { raw: { width: atlas.info.width, height: atlas.info.height, channels: 4 } }).extract({ left: f.x, top: f.y, width: f.w, height: f.h }).png().toBuffer(); };
const tile = async (buf, w, h, nx, ny, k) => { const one = await sharp(buf).resize(w * k, h * k, { kernel: 'nearest' }).png().toBuffer(); const comps = []; for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) comps.push({ input: one, left: x * w * k, top: y * h * k }); return sharp({ create: { width: w * k * nx, height: h * k * ny, channels: 4, background: '#000' } }).composite(comps).png().toBuffer(); };
const label = async (buf, text, w) => sharp({ create: { width: w, height: 18, channels: 4, background: '#222' } }).composite([{ input: Buffer.from(`<svg width="${w}" height="18"><text x="4" y="13" font-family="monospace" font-size="11" fill="#ddd">${text}</text></svg>`), left: 0, top: 0 }]).png().toBuffer();
fs.mkdirSync('art/contact', { recursive: true }); const rows = [];
for (const [name, id, sh, r, c] of MATS) {
  const f = doc.frames[id]; if (!f) continue; const [sid, cols, rws] = SRC[sh]; const meta = await sharp(`art/source/${sid}.png`).metadata(); const cw = meta.width / cols, ch = meta.height / rws;
  // the original, cropped to the central 86% of the cell (inside the generator's frame), reduced to the processed tile's logical size
  const m = 0.07; const orig = await sharp(`art/source/${sid}.png`).extract({ left: Math.round(c * cw + cw * m), top: Math.round(r * ch + ch * m), width: Math.round(cw * (1 - 2 * m)), height: Math.round(ch * (1 - 2 * m)) }).resize(f.w, f.h, { kernel: 'lanczos3' }).png().toBuffer();
  const k = Math.max(1, Math.round(192 / f.w / 2)), nx = Math.max(2, Math.ceil(300 / (f.w * k))), ny = Math.max(2, Math.ceil(200 / (f.h * k))); const W = f.w * k * nx;
  const A = await tile(orig, f.w, f.h, nx, ny, k), B = await tile(await frame(id), f.w, f.h, nx, ny, k); const H = f.h * k * ny;
  const img = await sharp({ create: { width: W * 2 + 8, height: H + 18, channels: 4, background: '#111' } }).composite([{ input: await label(null, `${name}: original cell, tiled as supplied`, W), left: 0, top: 0 }, { input: await label(null, `${name}: processed ${f.w}px tile (${id})`, W), left: W + 8, top: 0 }, { input: A, left: 0, top: 18 }, { input: B, left: W + 8, top: 18 }]).png().toBuffer();
  await sharp(img).toFile(`art/contact/terrain_repeat_${name}.png`); rows.push({ name, img, w: W * 2 + 8, h: H + 18 });
}
const total = rows.reduce((a, r) => a + r.h + 6, 0); const wmax = Math.max(...rows.map(r => r.w)); let y = 0;
await sharp({ create: { width: wmax, height: total, channels: 4, background: '#000' } }).composite(rows.map(r => { const o = { input: r.img, left: 0, top: y }; y += r.h + 6; return o; })).png().toFile('art/contact/terrain_repeat_all.png');
// atlas on checkerboard
const chk = Buffer.alloc(doc.width * doc.height * 4); for (let yy = 0; yy < doc.height; yy++) for (let x = 0; x < doc.width; x++) { const v = ((x >> 3) + (yy >> 3)) & 1 ? 74 : 58; chk.set([v, v, v + 12, 255], (yy * doc.width + x) * 4); }
await sharp(chk, { raw: { width: doc.width, height: doc.height, channels: 4 } }).composite([{ input: await sharp('src/art/millbrook/terrain.png').png().toBuffer(), left: 0, top: 0 }]).png().toFile('art/contact/terrain_atlas.png');
// T6 sprites 3x on grey
const ids = Object.keys(doc.frames).filter(k => doc.frames[k].sprite); const cells = []; let cx = 6, cy = 6, rowH = 0; const Wd = 1500;
for (const id of ids) { const f = doc.frames[id]; const b = await sharp(await frame(id)).resize(f.w * 3, f.h * 3, { kernel: 'nearest' }).png().toBuffer(); if (cx + f.w * 3 + 6 > Wd) { cx = 6; cy += rowH + 10; rowH = 0; } cells.push({ input: b, left: cx, top: cy }); cx += f.w * 3 + 6; rowH = Math.max(rowH, f.h * 3); }
await sharp({ create: { width: Wd, height: cy + rowH + 8, channels: 4, background: '#6a7a52' } }).composite(cells).png().toFile('art/contact/terrain_t6_sprites.png');
console.log(`${rows.length} repeat sheets, atlas sheet, ${ids.length} T6 sprites`);
