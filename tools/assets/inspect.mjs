/** Records what each ORIGINAL source sheet really is (dimensions, format, alpha behaviour, hash) in art/manifests/sources.json. Never assumes a valid alpha channel. */
import fs from 'node:fs';
import sharp from 'sharp';
import { readImage, sha256 } from './lib.mjs';

const SHEETS = [
  ['sheet01_terrain', 'Terrain tileset', 'A 9x6 grid of ~155 px tiles inside dashed generated frames, on a blurred coloured background.'],
  ['sheet02_architecture', 'Modular architecture', 'Windows, doors, roof sets, five complete buildings, signs, lamps, flower boxes.'],
  ['sheet03_vegetation', 'Trees and vegetation', 'Trees, bushes, flowers, mushrooms, crops.'],
  ['sheet04_objects', 'Environmental objects', 'Fences, walls, benches, wells, barrels, crates, signposts, hay, banners, rocks.'],
  ['sheet05_structures', 'Heartlands specialised structures', 'Watermill (with and without wheel), eight wheel frames, bridges, market stalls, shrine, fountain.'],
  ['sheet06_character', 'Starting character spritesheet', '3 columns x 4 rows (S, W, E, N): step A, neutral, step B.'],
  // Phase 3 terrain collections (owner-supplied; analysed by tools/assets/terrain.mjs, findings in art/manifests/terrain_report.json)
  ['sheet07_t1_grass', 'T1 grass collection', '8x6 grid: row 0 eight plain grass tiles, row 1 four meadow and four shaded tiles, row 2 vegetation decals on flat magenta; rows 3-5 unused.'],
  ['sheet08_t2_path', 'T2 dirt and path collection', '6x3 grid: row 0 six compacted-dirt tiles, row 1 three worn and three trampled tiles, row 2 six decals (pebbles, worn patches, wheel scratches) on flat magenta.'],
  ['sheet09_t3_stone', 'T3 cobblestone and flagstone collection', '6x3 grid: row 0 four cobble and two flagstone tiles, row 1 mossy cobble, mossy flagstone and two decorative paving tiles, row 2 six decals on flat magenta.'],
  ['sheet10_t4_soil', 'T4 agricultural soil collection', '6x2 grid: row 0 six furrowed soils (alternating east-west and north-south), row 1 six plain tilled soils.'],
  ['sheet11_t5_water', 'T5 deep and shallow water collection', '8x4 grid: row 0 four deep and four shallow water tiles, row 1 glint overlays and row 2 ripple/foam overlays on flat magenta, row 3 unused.'],
  ['sheet12_t6_banks', 'T6 riverbank and shoreline objects', '10x5 grid of cut-out sprites with genuine alpha: bank strips and corners (with and without rocks), earth/gravel/root patches, reeds, cattails, lily pads, river rocks, logs and a stump.'],
];
const out = [];
for (const [id, title, content] of SHEETS) {
  const file = `art/source/${id}.png`; const img = await readImage(file); const meta = await sharp(file).metadata();
  const hist = new Map(); let transparent = 0, opaque = 0, soft = 0;
  for (let i = 3; i < img.d.length; i += 4) { const a = img.d[i]; hist.set(a, (hist.get(a) ?? 0) + 1); if (a === 0) transparent++; else if (a === 255) opaque++; else soft++; }
  const top = [...hist.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([a, n]) => `${a}:${n}`);
  const n = img.w * img.h; const hi = [...hist.entries()].filter(([a]) => a >= 128).reduce((s, [, c]) => s + c, 0);
  out.push({
    id, title, content, file, bytes: fs.statSync(file).size, sha256: sha256(file), width: img.w, height: img.h, format: meta.format, channels: meta.channels, density: meta.density ?? null,
    alpha: { hasAlphaChannel: meta.hasAlpha, fullyTransparent: transparent, fullyOpaque: opaque, partial: soft, topValues: top, shareAtOrAbove128: +(hi / n).toFixed(3),
      note: !meta.hasAlpha ? 'Opaque RGB (no alpha channel): the background of decal cells is flat magenta and is keyed out by colour, not by alpha.' : id === 'sheet12_t6_banks' ? 'Genuine PNG alpha (not a JPEG conversion): fully transparent background and a soft matte around the sprites with red/pink tinted fringe pixels. Cut with alpha >= 150 and colour sampled only from confident pixels.' : 'The alpha channel is a soft matte from background removal: content sits at ~248-253 (never 255) and the background at 0-2, with a halo of partial values and visibly tinted (red/pink) colour in edge pixels. Usable only with a threshold plus fringe-free colour sampling.' },
    provenance: { origin: 'generated with ChatGPT Images from the approved Arcane Life visual references', verified: false, class: 'generated', notes: 'Production-oriented generated artwork, not verified engine-ready. No native pixel grid assumed or found (see grid analysis in docs/ART_INTEGRATION_TEST.md and, for the terrain sheets, docs/VISUAL_REFINEMENT_PHASE3.md).' },
    history: [`received from the owner as supplied (PNG, ${meta.hasAlpha ? 'RGBA' : 'RGB'})`, 'copied unchanged to art/source (read-only)'],
  });
}
fs.writeFileSync('art/manifests/sources.json', JSON.stringify(out, null, 2) + '\n');
console.log(out.map(s => `${s.id}: ${s.width}x${s.height} ${s.format} ${s.channels}ch alpha>=128 ${s.alpha.shareAtOrAbove128}`).join('\n'));
