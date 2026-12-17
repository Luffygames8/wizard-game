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
    alpha: { fullyTransparent: transparent, fullyOpaque: opaque, partial: soft, topValues: top, shareAtOrAbove128: +(hi / n).toFixed(3),
      note: 'The alpha channel is a soft matte from background removal: content sits at ~248-253 (never 255) and the background at 0-2, with a halo of partial values and visibly tinted (red/pink) colour in edge pixels. Usable only with a threshold plus fringe-free colour sampling.' },
    provenance: { origin: 'generated with ChatGPT Images from the approved Arcane Life visual references', verified: false, class: 'generated', notes: 'Production-oriented generated artwork, not verified engine-ready. No native pixel grid assumed or found (see grid analysis in docs/ART_INTEGRATION_TEST.md).' },
    history: ['received from the owner as supplied (PNG, RGBA)', 'copied unchanged to art/source (read-only)'],
  });
}
fs.writeFileSync('art/manifests/sources.json', JSON.stringify(out, null, 2) + '\n');
console.log(out.map(s => `${s.id}: ${s.width}x${s.height} ${s.format} ${s.channels}ch alpha>=128 ${s.alpha.shareAtOrAbove128}`).join('\n'));
