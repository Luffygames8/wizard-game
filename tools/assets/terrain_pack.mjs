/**
 * Terrain atlas: packs the processed T1-T5 tiles and decals (art/processed/t, from terrain.mjs) and the T6 shoreline sprites into ONE truecolor atlas
 * (src/art/millbrook/terrain.{png,json}). No palette quantisation: the textures are smooth and a global palette would band them.
 *   node tools/assets/terrain.mjs && node tools/assets/terrain_pack.mjs
 * T6 is cut out of its genuine alpha channel: alpha >= 150 is shape, the generator's red/pink matte fringe is removed by colour-confidence averaging
 * (resizeArea mask mode), then the sprite is reduced to gameplay scale (SPRITE_SCALE) and its bottom-centre becomes the anchor.
 */
import fs from 'node:fs';
import { readImage, writePng, blank, crop, alphaBox, resizeArea, sharpen, paste, stats, uniqueColours } from './lib.mjs';

const SPRITE_SCALE = 0.25;
const frames = {}; const imgs = {}; const rejected = [];
const REPORT = JSON.parse(fs.readFileSync('art/manifests/terrain_report.json', 'utf8')); const MIN_SEAM = 0.6;   // tiles whose wrap is worse than 1.67x an ordinary pixel step on either axis are rejected, not shipped
const add = (id, img, extra = {}) => {
  if (!img) return; imgs[id] = img; frames[id] = { w: img.w, h: img.h, ax: img.w >> 1, ay: img.h, ...extra }; };
const load = async (s, r, c) => { const f = `art/processed/t/${s}_${r}_${c}.png`; if (!fs.existsSync(f)) return null; const e = REPORT.find(q => q.sheet === s && q.row === r && q.col === c); if (e?.mode === 'tile' && e.seamWorstAxis < MIN_SEAM) { rejected.push({ tile: `${s}_${r}_${c}`, reason: `wrap seam ${e.seamWorstAxis} < ${MIN_SEAM} after both correction orders` }); return null; } return readImage(f); };
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));

for (let c = 0; c < 8; c++) { const t = await load('t1', 0, c); if (t) add(`g_plain_${c}`, t, { period: t.w }); }
for (let c = 0; c < 4; c++) { add(`g_meadow_${c}`, await load('t1', 1, c)); add(`g_shade_${c}`, await load('t1', 1, c + 4)); }
for (let c = 0; c < 8; c++) { const t = await load('t1', 2, c); if (t && alphaBox(t)) add(`gd_${c}`, t); }
for (let c = 0; c < 6; c++) add(`p_dirt_${c}`, await load('t2', 0, c));
for (let c = 0; c < 3; c++) { add(`p_worn_${c}`, await load('t2', 1, c)); add(`p_trample_${c}`, await load('t2', 1, c + 3)); }
for (let c = 0; c < 6; c++) { const t = await load('t2', 2, c); if (t && alphaBox(t)) add(`pd_${c}`, t); }
for (let c = 0; c < 4; c++) add(`s_cob_${c}`, await load('t3', 0, c));
for (let c = 0; c < 2; c++) { add(`s_flag_${c}`, await load('t3', 0, c + 4)); add(`s_mcob_${c}`, await load('t3', 1, c)); add(`s_mflag_${c}`, await load('t3', 1, c + 2)); add(`s_orn_${c}`, await load('t3', 1, c + 4)); }
for (let c = 0; c < 6; c++) { const t = await load('t3', 2, c); if (t && alphaBox(t)) add(`sd_${c}`, t); }
// furrow direction is measured, not assumed: lines running east-west change brightness vertically
const orient = im => { let dx = 0, dy = 0; for (let y = 1; y < im.h; y++) for (let x = 1; x < im.w; x++) { const i = (y * im.w + x) * 4; dx += Math.abs(im.d[i + 1] - im.d[i - 3]); dy += Math.abs(im.d[i + 1] - im.d[i - im.w * 4 + 1]); } return dy > dx ? 'h' : 'v'; };
const fc = { h: 0, v: 0 };
for (let c = 0; c < 6; c++) { const f = await load('t4', 0, c); if (!f) { add(`f_plain_${c}`, await load('t4', 1, c)); continue; } const o = orient(f); add(`f_furrow_${o}_${fc[o]++}`, f); add(`f_plain_${c}`, await load('t4', 1, c)); }
for (let c = 0; c < 4; c++) { add(`w_deep_${c}`, await load('t5', 0, c)); add(`w_shallow_${c}`, await load('t5', 0, c + 4)); }
for (let r = 1; r <= 2; r++) for (let c = 0; c < 8; c++) { const t = await load('t5', r, c); if (t && alphaBox(t)) add(r === 1 ? `wg_${c}` : `wr_${c}`, t); }

// ---- tone matching inside a family: gain-only (keeps each tile's own contrast), so zone changes between variants are a change of pattern, never of brightness
const meanOf = im => { let s = [0, 0, 0], n = 0; for (let i = 0; i < im.d.length; i += 4) if (im.d[i + 3]) { s[0] += im.d[i]; s[1] += im.d[i + 1]; s[2] += im.d[i + 2]; n++; } return s.map(v => v / n); };
const match = (list, target) => { const tg = target ?? (() => { const m = list.map(i => meanOf(imgs[i])); return [0, 1, 2].map(k => m.reduce((a, b) => a + b[k], 0) / m.length); })(); for (const id of list) { const m = meanOf(imgs[id]); const im = imgs[id]; for (let i = 0; i < im.d.length; i += 4) if (im.d[i + 3]) for (let k = 0; k < 3; k++) im.d[i + k] = Math.max(0, Math.min(255, im.d[i + k] * tg[k] / m[k])); } return tg; };
const fam = pre => Object.keys(imgs).filter(k => k.startsWith(pre));
const gTarget = match([...fam('g_plain_'), ...fam('g_meadow_')]); match(fam('g_shade_'), gTarget.map(v => v * 0.72));
match(fam('p_dirt_')); match([...fam('p_worn_'), ...fam('p_trample_')], meanOf(imgs.p_dirt_0).map(v => v * 0.9));
match(fam('s_cob_')); match(fam('s_flag_')); match(fam('w_deep_')); match(fam('w_shallow_')); match(fam('f_furrow_')); match(fam('f_plain_'));

// ---- T6: genuine-alpha cut-outs
const t6 = await readImage('art/source/sheet12_t6_banks.png'); const cw = t6.w / 10, ch = t6.h / 5; const NAMES = [
  ['bank_str_a', 'bank_str_b', 'bank_v_a', 'bank_v_b', 'bank_c_nw', 'bank_c_ne', 'bank_c_sw', 'bank_c_se', 'bank_str_c', 'bank_str_d'],
  ['bankr_str_a', 'bankr_str_b', 'bankr_v_a', 'bankr_v_b', 'bankr_c_nw', 'bankr_c_ne', 'bankr_c_sw', 'bankr_c_se', 'bankr_str_c', 'rocks_big'],
  ['earth_a', 'gravel_a', 'earth_b', 'roots_a', 'roots_b', 'rocks_moss', 'gravel_b', 'earth_c', 'log_a', 'rocks_earth'],
  ['reed_s', 'reed_m', 'reed_l', 'cattail_s', 'cattail_l', 'grass_tuft', 'plant_broad', 'lily_a', 'lily_b', 'lily_flower'],
  ['rock_s', 'rock_m', 'rock_l', 'rocks_cluster', 'rock_moss', 'rocks_grass', 'rock_tiny', 'rock_pair', 'branch', 'stump']];
const t6Report = [];
for (let r = 0; r < 5; r++) for (let c = 0; c < 10; c++) {
  const cell = crop(t6, [Math.round(c * cw), Math.round(r * ch), Math.round((c + 1) * cw), Math.round((r + 1) * ch)]); const box = alphaBox(cell, 150); if (!box) continue;
  const sp = crop(cell, box); const ow = Math.max(2, Math.round(sp.w * SPRITE_SCALE)), oh = Math.max(2, Math.round(sp.h * SPRITE_SCALE));
  let o = resizeArea(sp, ow, oh, { mask: true, shapeT: 150, colourT: 235, cover: 0.45 }); o = sharpen(o, 0.35);
  const ab = alphaBox(o, 1); if (!ab) continue; o = crop(o, ab); const id = NAMES[r][c]; add(id, o, { sprite: true, from: `r${r}c${c}`, ay: o.h - 1 });
  t6Report.push({ id, src: [sp.w, sp.h], out: [o.w, o.h], colours: uniqueColours(o) });
}

// ---- shelf pack
const ids = Object.keys(imgs).sort((a, b) => imgs[b].h - imgs[a].h || a.localeCompare(b)); const W = 1024; let x = 1, y = 1, rowH = 0; const pos = {};
for (const id of ids) { const im = imgs[id]; if (x + im.w + 1 > W) { x = 1; y += rowH + 1; rowH = 0; } pos[id] = [x, y]; x += im.w + 1; rowH = Math.max(rowH, im.h); }
const H = y + rowH + 1; const atlas = blank(W, H);
for (const id of ids) { paste(atlas, imgs[id], pos[id][0], pos[id][1]); frames[id].x = pos[id][0]; frames[id].y = pos[id][1]; }
await writePng(atlas, 'src/art/millbrook/terrain.png', { compressionLevel: 9, palette: false });
const ordered = Object.fromEntries(Object.keys(frames).sort().map(k => [k, frames[k]]));
fs.writeFileSync('src/art/millbrook/terrain.json', JSON.stringify({ image: 'terrain.png', width: W, height: H, tilePx: 32, generated: 'tools/assets/terrain_pack.mjs (do not edit by hand)', frames: ordered }, null, 1) + '\n');
fs.writeFileSync('art/manifests/terrain_atlas.json', JSON.stringify({ atlas: [W, H], frames: ids.length, spriteScale: SPRITE_SCALE, rejected, t6: t6Report }, null, 1) + '\n');
console.log(`rejected tiles: ${rejected.map(r => r.tile).join(' ') || 'none'}`);
console.log(`terrain atlas ${W}x${H}, ${ids.length} frames, ${(fs.statSync('src/art/millbrook/terrain.png').size / 1024).toFixed(0)} KB`);

// ---- findings summary (independent validation of the supplied sheets, recorded next to the provenance manifest)
const rep = JSON.parse(fs.readFileSync('art/manifests/terrain_report.json', 'utf8')); const srcs = JSON.parse(fs.readFileSync('art/manifests/sources.json', 'utf8'));
const LAY = { t1: [8, 6], t2: [6, 3], t3: [6, 3], t4: [6, 2], t5: [8, 4], t6: [10, 5] }; const findings = {};
for (const [short, [cols, rows]] of Object.entries(LAY)) {
  const s = srcs.find(x => x.id.startsWith(`sheet${{ t1: '07', t2: '08', t3: '09', t4: '10', t5: '11', t6: '12' }[short]}`)); const cells = rep.filter(e => e.sheet === short && e.mode === 'tile');
  const avg = a => a.length ? +(a.reduce((p, q) => p + q, 0) / a.length).toFixed(3) : null;
  findings[short] = { source: s.id, size: [s.width, s.height], grid: [cols, rows], cellPx: [+(s.width / cols).toFixed(2), +(s.height / rows).toFixed(2)], integerCells: Number.isInteger(s.width / cols) && Number.isInteger(s.height / rows),
    artPixelsPerCellUsed: cells.length ? [Math.min(...cells.map(c => c.n)), Math.max(...cells.map(c => c.n))] : null, artPixelsPerCellBestFitSearch: cells.length ? [Math.min(...cells.map(c => c.nFitted)), Math.max(...cells.map(c => c.nFitted))] : null, blockPx: cells.length ? avg(cells.map(c => c.blockPx)) : null,
    tiles: cells.length, seamlessAsSupplied: cells.filter(c => c.seamRaw >= 0.98).length, seamCorrected: cells.filter(c => c.seamCorrected).length, meanSeamRaw: avg(cells.map(c => c.seamRaw)), meanSeamWorstAxis: avg(cells.map(c => c.seamWorstAxis)),
    decals: rep.filter(e => e.sheet === short && e.mode === 'decal').length, transparency: short === 't6' ? 'genuine alpha' : 'opaque RGB, magenta key for decal cells' };
}
fs.writeFileSync('art/manifests/terrain_findings.json', JSON.stringify(findings, null, 1) + '\n'); console.log(JSON.stringify(findings, null, 0).slice(0, 1800));
