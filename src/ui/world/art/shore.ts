/**
 * Shoreline dressing: deterministic placement of the registered riverbank sprites (reeds, cattails, lily pads, river rocks, gravel, exposed earth, roots)
 * from a baked region's own water/land maps, so the dressing follows the organic bank the terrain baker produced and never a tile rectangle.
 * Rules, not hand placement: any river on any map gets the same treatment. Pure and deterministic (positions are decided on a world-pixel lattice and by
 * hashes of world coordinates), and region-independent: a spot belongs to the region that holds its pixel.
 *   tall  : stands up (sorted with objects); only in water or on blocked tiles, so nothing impassable appears on a walkable tile
 *   flat  : lies on the ground (composited under shadows)
 *   glint / ripple : animated surface sprites on open water (drawn dynamically, reduced motion shows them still)
 */
import { GROUNDS, type BakeInput, type BakeOutput } from './ground';
import { hash } from './hash';

export type SpotKind = 'tall' | 'flat' | 'glint';
export interface DecorSpot { id: string; x: number; y: number; kind: SpotKind; ph?: number }
const WATER = GROUNDS.indexOf('water');
const pickOf = <T,>(a: T[], h: number) => a[Math.min(a.length - 1, Math.floor(h * a.length))];
/** Flat sprites and glints are painted into one chunk's picture, so those whose box would cross a chunk-grid line (every 8 tiles) are not placed: deterministic and independent of the region asked for. */
const GRID = 256;
const crosses = (x: number, y: number, f: { w: number; h: number }) => Math.floor((x - (f.w >> 1)) / GRID) !== Math.floor((x - (f.w >> 1) + f.w - 1) / GRID) || Math.floor((y - f.h + 1) / GRID) !== Math.floor(y / GRID);
export const GLINTS = ['wg_1', 'wg_5', 'wg_7', 'wr_1', 'wr_3', 'wr_5', 'wr_7'];

export function shoreDecor(out: BakeOutput, inp: BakeInput, tx0: number, ty0: number): DecorSpot[] {
  const T = inp.tile, seed = (inp.seed ?? 7) + 400; const spots: DecorSpot[] = [];
  const x0 = tx0 * T, y0 = ty0 * T, S = 11;
  const tileAt = (wx: number, wy: number) => Math.min(inp.rows - 1, Math.max(0, Math.floor(wy / T))) * inp.cols + Math.min(inp.cols - 1, Math.max(0, Math.floor(wx / T)));
  for (let gy = Math.floor(y0 / S); gy <= Math.floor((y0 + out.h - 1) / S); gy++) for (let gx = Math.floor(x0 / S); gx <= Math.floor((x0 + out.w - 1) / S); gx++) {
    const wx = gx * S + Math.floor(hash(gx, gy, seed) * S), wy = gy * S + Math.floor(hash(gx, gy, seed + 1) * S);
    const x = wx - x0, y = wy - y0; if (x < 0 || y < 0 || x >= out.w || y >= out.h) continue;
    const p = y * out.w + x, ti = tileAt(wx, wy); if (inp.reserve?.[ti]) continue;
    const h = hash(gx, gy, seed + 2), h2 = hash(gx, gy, seed + 3), blocked = inp.solid ? inp.solid[ti] === 1 : true;
    if (out.kind[p] === WATER) {
      const dep = out.depth[p];
      if (dep <= 3.4) { if (h < 0.5 && blocked) spots.push({ id: h2 < 0.3 ? 'cattail_s' : h2 < 0.45 ? 'cattail_l' : h2 < 0.65 ? 'reed_m' : h2 < 0.85 ? 'reed_s' : 'reed_l', x: wx, y: wy, kind: 'tall' }); }
      else if (dep <= 10) {
        if (h < 0.10 && blocked) spots.push({ id: h2 < 0.45 ? 'lily_a' : h2 < 0.9 ? 'lily_b' : 'lily_flower', x: wx, y: wy, kind: 'flat' });
        else if (h > 0.93 && blocked) spots.push({ id: pickOf(['rock_tiny', 'rock_s', 'rock_s', 'rock_m', 'rocks_cluster', 'rock_pair'], h2), x: wx, y: wy, kind: 'tall' });
      }
      if (dep > 4 && h2 > 0.62 && h < 0.58 && blocked) spots.push({ id: pickOf(GLINTS, hash(gx, gy, seed + 4)), x: wx, y: wy, kind: 'glint', ph: Math.floor(hash(gx, gy, seed + 5) * 8) });
    } else {
      const dl = out.land[p]; if (dl < 2 || dl > 10 || blocked) continue;   // walkable bank only: low things the hero can walk through
      if (h < 0.1) spots.push({ id: pickOf(['earth_a', 'earth_b', 'earth_c', 'gravel_a', 'gravel_b', 'roots_a', 'roots_b'], h2), x: wx, y: wy, kind: 'flat' });
      else if (h < 0.18 && dl <= 7) spots.push({ id: h2 < 0.5 ? 'reed_s' : 'grass_tuft', x: wx, y: wy, kind: 'tall' });
      else if (h < 0.2) spots.push({ id: 'rock_tiny', x: wx, y: wy, kind: 'flat' });
    }
  }
  return spots.filter(p => p.kind === 'tall' || !crosses(p.x, p.y, { w: 40, h: 40 }));   // 40 px bounds every flat sprite and glint
}
