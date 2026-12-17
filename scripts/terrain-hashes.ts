/**
 * Terrain regression hashes: sha256 of every 8x8-tile chunk's baked ground (and shoreline dressing) for the art test map, using the real textures.
 *   npx vite-node scripts/terrain-hashes.ts [out.json]            write
 *   npx vite-node scripts/terrain-hashes.ts --check <baseline>    compare (exit 1 on any difference)
 * Stage 4A changes how chunks are produced; the ground pixels themselves must not change (A1, A8).
 */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { bakeRegion, groundGrid, type Tex, type BakeInput } from '../src/ui/world/art/ground';
import { shoreDecor } from '../src/ui/world/art/shore';
import { boot } from '../src/core/boot';
import { all } from '../src/core';
import { compileMap } from '../src/systems/spatial/maps';
import { artMapFor } from '../src/ui/world/art/artMaps';

boot();
const req = createRequire(import.meta.url); const sharp = req('sharp');
const doc = JSON.parse(readFileSync('src/art/millbrook/terrain.json', 'utf8'));
const { data, info } = await sharp('src/art/millbrook/terrain.png').ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const tex = (id: string): Tex => { const f = doc.frames[id]; const d = new Uint8ClampedArray(f.w * f.h * 4); for (let y = 0; y < f.h; y++) d.set(data.subarray(((f.y + y) * info.width + f.x) * 4, ((f.y + y) * info.width + f.x + f.w) * 4), y * f.w * 4); return { w: f.w, h: f.h, d }; };
const ids = (p: string, n: number) => Array.from({ length: n }, (_, i) => `${p}${i}`).filter(id => doc.frames[id]).map(tex);
const def = all('map').find(m => m.id === 'millbrook_mill')!; const map = compileMap(def); const art = artMapFor('millbrook_mill')!;
const W = map.width, H = map.height; const variant = new Uint8Array(W * H); for (const v of art.variants) variant[v.ty * W + v.tx] = v.variant;
const reserve = new Uint8Array(W * H); for (const r of art.reserve) for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) reserve[y * W + x] = 1;
const g = groundGrid(map.rows, art.ground); for (const o of art.groundOver) g[o.ty * W + o.tx] = o.ground;
// shade spots need the sprite frames (tree canopies): taken from the env atlas json, the same numbers the scene uses
const env = JSON.parse(readFileSync('src/art/millbrook/env.json', 'utf8'));
const shade = art.props(map).filter(p => env.frames[p.frame]?.group === 'tree' && !p.atlas).map(p => { const f = env.frames[p.frame]; const ax = p.tx * 32 + 16 + (p.ox ?? 0), ay = p.ty * 32 + 32 + (p.oy ?? 0); return { x: ax - f.ax + f.ax, y: ay - f.ay + f.ay - 10, r: Math.min(30, Math.max(14, f.w * 0.36)) }; });
const inp: BakeInput = { cols: W, rows: H, tile: 32, ground: g, seed: 7, variant, shade, solid: map.solid, reserve,
  tex: { grass: ids('g_plain_', 8), meadow: ids('g_meadow_', 4), shade: ids('g_shade_', 4), path: ids('p_dirt_', 6), worn: [...ids('p_worn_', 3), ...ids('p_trample_', 3)], stone: [tex('s_cob_0'), tex('s_flag_0'), tex('s_orn_0')], soil: [tex('f_plain_0'), tex('f_furrow_h_0'), tex('f_furrow_v_0')], deep: ids('w_deep_', 4), shallow: ids('w_shallow_', 4), bank: [tex('p_trample_1')] } };
const chunks: Record<string, { ground: string; decor: string; spots: number }> = {};
for (let cy = 0; cy < Math.ceil(H / 8); cy++) for (let cx = 0; cx < Math.ceil(W / 8); cx++) {
  const o = bakeRegion(inp, cx * 8, cy * 8, 8, 8); const spots = shoreDecor(o, inp, cx * 8, cy * 8);
  chunks[`${cx},${cy}`] = { ground: createHash('sha256').update(o.d).digest('hex'), decor: createHash('sha256').update(JSON.stringify(spots)).digest('hex'), spots: spots.length };
}
const result = { map: 'millbrook_mill', chunk: 8, tile: 32, note: 'terrain-only hashes (no shadows, decals or sprites); shade spots from the env atlas tree frames', chunks };
const ci = process.argv.indexOf('--check');
if (ci >= 0) {
  const base = JSON.parse(readFileSync(process.argv[ci + 1], 'utf8')).chunks as typeof chunks; const bad: string[] = [];
  for (const k of Object.keys(base)) { if (base[k].ground !== chunks[k]?.ground) bad.push(`${k} ground`); if (base[k].decor !== chunks[k]?.decor) bad.push(`${k} decor`); }
  console.log(bad.length ? `DIFFERENT: ${bad.join(', ')}` : `identical: ${Object.keys(base).length} chunks (ground and shoreline dressing)`); process.exit(bad.length ? 1 : 0);
}
const out = process.argv[2] ?? 'art/manifests/baseline_terrain_hashes.json'; writeFileSync(out, JSON.stringify(result, null, 1) + '\n'); console.log(`wrote ${out}: ${Object.keys(chunks).length} chunks`);
