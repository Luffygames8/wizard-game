/**
 * Builds the processed asset set from the preserved source sheets, driven entirely by art/manifests/assets.json:
 *   node tools/assets/build.mjs [--colours 128] [--sharpen 0.4]
 * Outputs: art/processed/*.png (one file per asset, unquantized), src/art/millbrook/{env,hero}.{png,json} (packed, palette-quantized atlases and frame tables),
 * art/contact/*.png (contact and comparison sheets), art/manifests/report.json (what every asset became). Deterministic: no randomness anywhere.
 */
import fs from 'node:fs';
import sharp from 'sharp';
import { readImage, writePng, crop, alphaBox, resizeArea, sharpen, makeSeamless, seamScore, stats, blank, paste, scaleNearest, checker, quantize } from './lib.mjs';

const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? Number(process.argv[i + 1]) : d; };
const COLOURS = arg('colours', 128), SHARP = arg('sharpen', 0.4);
const assets = JSON.parse(fs.readFileSync('art/manifests/assets.json', 'utf8'));
for (const d of ['art/processed', 'art/contact', 'src/art/millbrook']) fs.mkdirSync(d, { recursive: true });
const sheets = {};
const sheet = async id => (sheets[id] ??= await readImage(`art/source/${id}.png`));

// ---------------------------------------------------------------- per-asset processing
async function processTile(a) {
  const src = crop(await sheet(a.sheet), a.rect);
  let img = resizeArea(src, a.out[0], a.out[1]); img = sharpen(img, SHARP * 0.6);
  const before = seamScore(img); let after = before;
  if (a.seamless) { img = makeSeamless(img); after = seamScore(img); }
  return { img, extra: { seamBefore: before, seamAfter: after } };
}
async function processSprite(a) {
  let src = crop(await sheet(a.sheet), a.rect); const box = alphaBox(src); if (!box) throw new Error(`${a.id}: nothing opaque in rect`);
  src = crop(src, box);
  const w = Math.max(1, Math.round(src.w * a.scale)), h = Math.max(1, Math.round(src.h * a.scale));
  let img = resizeArea(src, w, h, { mask: true }); img = sharpen(img, SHARP);
  return { img, extra: { sourceBox: box.join(','), srcSize: [src.w, src.h] } };
}
/** The 12 character frames share one scale; frames are placed in 32x48 cells with the feet on a fixed baseline and the torso on a fixed column. */
async function processHero(list) {
  const CELL = [32, 48], BASE = 46; const out = {};
  const cut = {};
  for (const a of list) { let s = crop(await sheet(a.sheet), a.rect); const b = alphaBox(s); s = crop(s, b); cut[a.id] = { s, a, srcBox: b }; }
  // identical output scale for every frame so proportions and clothing stay consistent
  for (const id of Object.keys(cut)) {
    const { s, a } = cut[id]; const w = Math.max(1, Math.round(s.w * a.scale)), h = Math.max(1, Math.round(s.h * a.scale));
    let img = resizeArea(s, w, h, { mask: true }); img = sharpen(img, SHARP * 0.8);
    // torso column: mean x of opaque pixels in the upper half; baseline: lowest opaque row
    let sx = 0, n = 0; for (let y = 0; y < Math.floor(h * 0.5); y++) for (let x = 0; x < w; x++) if (img.d[(y * w + x) * 4 + 3]) { sx += x; n++; }
    out[id] = { img, torsoX: sx / Math.max(1, n), a };
  }
  const placed = {};
  for (const dn of ['s', 'w', 'e', 'n']) {
    const ref = out[`hero_${dn}_idle`]; const colX = 16;
    for (const cn of ['stepA', 'idle', 'stepB']) {
      const id = `hero_${dn}_${cn}`; const f = out[id]; const cell = blank(CELL[0], CELL[1]);
      const ox = Math.round(colX - ref.torsoX), oy = BASE + 1 - f.img.h;   // same x shift for the whole direction (no jitter between its frames), feet on the baseline
      paste(cell, f.img, ox, oy); placed[id] = { img: cell, extra: { dir: dn, col: cn, figure: [f.img.w, f.img.h], offset: [ox, oy] } };
    }
  }
  return placed;
}

const results = {};
for (const a of assets.filter(a => a.kind === 'tile')) results[a.id] = { a, ...(await processTile(a)) };
for (const a of assets.filter(a => a.kind === 'sprite')) results[a.id] = { a, ...(await processSprite(a)) };
Object.assign(results, Object.fromEntries(Object.entries(await processHero(assets.filter(a => a.kind === 'frame'))).map(([k, v]) => [k, { a: assets.find(x => x.id === k), ...v }])));

// ---------------------------------------------------------------- stable waterwheel: ONE source wheel, fixed rim and axle, spokes rotated
// The eight supplied wheel frames drift in perspective, so they wobble. Instead frame 0 is kept as the registered base; for frame i only the spoke disc
// (inside the rim, outside the hub) is turned by i * 45/8 degrees about the hub, in the wheel's own foreshortened plane (x compressed by WHEEL.sx).
// The rim, paddles, thickness and hub never move, so nothing wobbles. The original supplied frames are kept as art/processed/mill_wheel_src_*.png.
const WHEEL = { cx: 41, cy: 36, sx: 0.92, R: 24, hub: 6.5 };
{
  const base = results.mill_wheel_0.img;
  for (let i = 0; i < 8; i++) await writePng(results[`mill_wheel_${i}`].img, `art/processed/mill_wheel_src_${i}.png`);
  for (let i = 1; i < 8; i++) {
    const ang = (i * Math.PI / 4) / 8, c = Math.cos(ang), s = Math.sin(ang); const o = { w: base.w, h: base.h, d: new Uint8ClampedArray(base.d) };
    for (let y = 0; y < base.h; y++) for (let x = 0; x < base.w; x++) {
      const dx = (x - WHEEL.cx) / WHEEL.sx, dy = y - WHEEL.cy, r = Math.hypot(dx, dy); if (r > WHEEL.R || r < WHEEL.hub) continue;
      const sx = Math.round((c * dx + s * dy) * WHEEL.sx + WHEEL.cx), sy = Math.round(-s * dx + c * dy + WHEEL.cy); if (sx < 0 || sy < 0 || sx >= base.w || sy >= base.h) continue;
      const k = (sy * base.w + sx) * 4, j = (y * base.w + x) * 4; if (base.d[k + 3]) o.d.set(base.d.subarray(k, k + 4), j);
    }
    results[`wheel_rot_${i}`] = { a: { id: `wheel_rot_${i}`, sheet: 'derived', kind: 'sprite', group: 'study', scale: 1, rect: [0, 0, 0, 0] }, img: o, extra: { derivedFrom: 'mill_wheel_0', angle: +(i * 45 / 8).toFixed(3) } };
  }
}

// ---------------------------------------------------------------- write individual files + report
const report = [];
for (const [id, r] of Object.entries(results)) {
  await writePng(r.img, `art/processed/${id}.png`);
  const st = stats(r.img);
  report.push({ id, sheet: r.a.sheet, kind: r.a.kind, group: r.a.group, rect: r.a.rect, scale: r.a.scale, size: [r.img.w, r.img.h], colours: st.colours, opaque: +(st.opaque / st.total).toFixed(3), ...r.extra });
}

// ---------------------------------------------------------------- atlas packing (shelf packer, 1 px gap, deterministic order)
function pack(ids, W) {
  const items = ids.map(id => results[id]).sort((p, q) => q.img.h - p.img.h || p.a.id.localeCompare(q.a.id));
  let x = 1, y = 1, rowH = 0; const pos = {};
  for (const it of items) { if (x + it.img.w + 1 > W) { x = 1; y += rowH + 1; rowH = 0; } pos[it.a.id] = [x, y]; x += it.img.w + 1; rowH = Math.max(rowH, it.img.h); }
  return { pos, H: y + rowH + 1 };
}
async function atlas(name, ids, W) {
  const { pos, H } = pack(ids, W); const img = blank(W, H); const frames = {};
  for (const id of ids) {
    const r = results[id]; const [x, y] = pos[id]; paste(img, r.img, x, y);
    const anchor = r.a.anchor === 'center' ? [Math.floor(r.img.w / 2), Math.floor(r.img.h / 2)] : r.a.kind === 'frame' ? [16, 46] : r.a.kind === 'tile' ? [0, 0] : [Math.floor(r.img.w / 2), r.img.h - 1];
    frames[id] = { x, y, w: r.img.w, h: r.img.h, ax: anchor[0], ay: anchor[1], ...(r.a.layer ? { layer: r.a.layer } : {}), ...(r.a.footprint ? { footprint: r.a.footprint } : {}), ...(r.a.group ? { group: r.a.group } : {}) };
  }
  await writePng(img, `art/processed/_atlas_${name}_full.png`);
  const q = quantize(img, name === 'hero' ? Math.min(COLOURS, 96) : COLOURS); await writePng(q, `src/art/millbrook/${name}.png`, { palette: true, dither: 0, effort: 10 });
  return { frames, W, H, colours: stats(q).colours };
}
const heroIds = Object.keys(results).filter(k => k.startsWith('hero_'));
const envIds = Object.keys(results).filter(k => !k.startsWith('hero_') && results[k].a.group !== 'study');
const env = await atlas('env', envIds, 512);
const hero = await atlas('hero', heroIds, 128);
const anims = {
  hero_walk: Object.fromEntries(['s', 'w', 'e', 'n'].map(d => [d, [`hero_${d}_idle`, `hero_${d}_stepA`, `hero_${d}_idle`, `hero_${d}_stepB`]])),
  hero_idle: Object.fromEntries(['s', 'w', 'e', 'n'].map(d => [d, [`hero_${d}_idle`]])),
  mill_wheel: ['mill_wheel_0'], splash: ['splash_0', 'splash_1', 'splash_2'],
  water: ['water', 'water_sparkle'],
};
const doc = (a, extra) => JSON.stringify({ image: `${a === env ? 'env' : 'hero'}.png`, width: a.W, height: a.H, tilePx: 32, heroCell: [32, 48], generated: 'tools/assets/build.mjs (do not edit by hand)', frames: a.frames, ...extra }, null, 1) + '\n';
fs.writeFileSync('src/art/millbrook/env.json', doc(env, { anims: { mill_wheel: anims.mill_wheel, splash: anims.splash, water: anims.water } }));
fs.writeFileSync('src/art/millbrook/hero.json', doc(hero, { anims: { walk: anims.hero_walk, idle: anims.hero_idle }, walkFrameMs: 140 }));

// ---------------------------------------------------------------- contact sheets
async function contact(file, ids, { k = 3, W = 1100, label = true, bg = true } = {}) {
  const items = ids.map(id => ({ id, img: scaleNearest(results[id].img, k) }));
  let x = 8, y = 8, rowH = 0; const pos = [];
  for (const it of items) { if (x + it.img.w + 8 > W) { x = 8; y += rowH + 22; rowH = 0; } pos.push([x, y]); x += it.img.w + 12; rowH = Math.max(rowH, it.img.h); }
  const H = y + rowH + 22; const sheetImg = blank(W, H); sheetImg.d.fill(0);
  items.forEach((it, i) => paste(sheetImg, it.img, pos[i][0], pos[i][1]));
  const flat = bg ? checker(sheetImg) : sheetImg;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${items.map((it, i) => `<text x="${pos[i][0]}" y="${pos[i][1] + it.img.h + 13}" font-size="11" font-family="sans-serif" fill="#fff" stroke="#000" stroke-width="2" paint-order="stroke">${it.id} ${results[it.id].img.w}x${results[it.id].img.h}</text>`).join('')}</svg>`;
  await sharp(Buffer.from(flat.d.buffer), { raw: { width: W, height: H, channels: 4 } }).composite(label ? [{ input: Buffer.from(svg) }] : []).png().toFile(file);
}
const grp = g => Object.keys(results).filter(k => results[k].a.group === g);
await contact('art/contact/terrain.png', [...grp('ground'), ...grp('transition')], { k: 3 });
await contact('art/contact/buildings.png', [...grp('building'), ...grp('structure')], { k: 2 });
await contact('art/contact/nature.png', [...grp('tree'), ...grp('bush'), ...grp('flower')], { k: 3 });
await contact('art/contact/props.png', grp('prop'), { k: 4 });
await contact('art/contact/hero.png', heroIds, { k: 4, W: 560 });
await contact('art/contact/mill_wheel.png', [...Array.from({ length: 8 }, (_, i) => `mill_wheel_${i}`), ...Array.from({ length: 7 }, (_, i) => `wheel_rot_${i + 1}`)], { k: 3, W: 800 });

// side by side: original generated crop (smoothly scaled) vs the processed asset at the same display size
async function compare(file, ids, k) {
  const rows = []; let W = 0, H = 8;
  for (const id of ids) {
    const r = results[id]; const a = r.a; let src = crop(await sheet(a.sheet), a.rect);
    if (a.kind !== 'tile') { const b = alphaBox(src); if (b) src = crop(src, b); }
    const proc = scaleNearest(r.img, k);
    const orig = await sharp(Buffer.from(src.d.buffer, src.d.byteOffset, src.d.length), { raw: { width: src.w, height: src.h, channels: 4 } }).resize(proc.w, proc.h, { kernel: 'lanczos3', fit: 'fill' }).raw().toBuffer();
    rows.push({ id, orig: { w: proc.w, h: proc.h, d: new Uint8ClampedArray(orig) }, proc }); W = Math.max(W, proc.w * 2 + 24); H += proc.h + 20;
  }
  const img = blank(W, H); let y = 8; const labels = [];
  for (const r of rows) { paste(img, r.orig, 8, y); paste(img, r.proc, 16 + r.orig.w, y); labels.push([r.id, 8, y + r.orig.h + 12]); y += r.proc.h + 20; }
  const flat = checker(img);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${labels.map(([t, x, yy]) => `<text x="${x}" y="${yy}" font-size="11" font-family="sans-serif" fill="#fff" stroke="#000" stroke-width="2" paint-order="stroke">${t}: original (left) vs processed ${results[t].img.w}x${results[t].img.h} (right)</text>`).join('')}</svg>`;
  await sharp(Buffer.from(flat.d.buffer), { raw: { width: W, height: H, channels: 4 } }).composite([{ input: Buffer.from(svg) }]).png().toFile(file);
}
await compare('art/contact/compare_buildings.png', ['inn', 'cottage', 'mill'], 3);
await compare('art/contact/compare_nature.png', ['tree_oak', 'tree_birch', 'bush_large', 'flowers_white'], 4);
await compare('art/contact/compare_terrain.png', ['grass_plain', 'path_cross', 'cobble', 'water', 'bank_a'], 6);
await compare('art/contact/compare_props.png', ['bench', 'fence_a', 'signpost', 'well', 'barrel'], 5);
await compare('art/contact/compare_hero.png', ['hero_s_idle', 'hero_w_idle', 'hero_n_stepA'], 6);

fs.writeFileSync('art/manifests/report.json', JSON.stringify({ colours: COLOURS, sharpen: SHARP, atlases: { env: { w: env.W, h: env.H, colours: env.colours, frames: Object.keys(env.frames).length }, hero: { w: hero.W, h: hero.H, colours: hero.colours, frames: Object.keys(hero.frames).length } }, assets: report }, null, 1) + '\n');
console.log(`processed ${report.length} assets; env atlas ${env.W}x${env.H} (${Object.keys(env.frames).length} frames), hero atlas ${hero.W}x${hero.H}`);
