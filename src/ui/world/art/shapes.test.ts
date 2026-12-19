/**
 * Plaza lab (P0A, experimental, nothing shipped uses it): analytic ground shapes versus the tile approximation, measured on the real baker.
 * Proves: no shapes means the old bake exactly; a disc is round and a ring is one continuous loop; chunk bakes agree with the whole map across every quadrant and
 * chunk boundary; the tile approximation is measurably less round. Collision: shapes are read only inside bakeRegion (code structure, audited), and the byte-identity of
 * every shipped bake without shapes is enforced by `scripts/terrain-hashes.ts --check` (a CLI, run in the P0A verification), not by this file.
 */
import { describe, it, expect } from 'vitest';
import { bakeGround, bakeRegion, groundGrid, GROUNDS, type Tex, type TerrainTex, type GroundShape } from './ground';
import type { Ground } from './artMaps';
import { blankGrid, disc, ringRoad, toRows } from '../mapkit';

const solid = (r: number, g: number, b: number, n = 32): Tex => { const d = new Uint8ClampedArray(n * n * 4); for (let i = 0; i < n * n; i++) { d[i * 4] = r; d[i * 4 + 1] = g; d[i * 4 + 2] = b; d[i * 4 + 3] = 255; } return { w: n, h: n, d }; };
const TEX: TerrainTex = { grass: [solid(90, 150, 60)], meadow: [solid(96, 152, 66)], shade: [solid(60, 110, 45)], path: [solid(190, 140, 80)], worn: [solid(170, 124, 74)], stone: [solid(150, 150, 145)], soil: [solid(110, 70, 50)], deep: [solid(40, 100, 180)], shallow: [solid(120, 170, 190)], bank: [solid(140, 100, 60)] };
const MAP: Record<string, Ground> = { g: 'grass', p: 'path', s: 'stone', w: 'water', c: 'soil', t: 'grass', h: 'stone' };
const W = 28, H = 28, T = 32, CX = W / 2, CY = H / 2, RS = 5, RW = 2;
const idx = (g: Ground) => GROUNDS.indexOf(g);

function tileRows() { const g = blankGrid(W, H); disc(g, CX, CY, RS, 's'); ringRoad(g, CX, CY, RS, RS + RW, 'p'); return toRows(g); }
const plainRows = () => blankGrid(W, H).map(r => r.join(''));
const SHAPES: GroundShape[] = [{ kind: 'disc', cx: CX * T, cy: CY * T, r: RS * T, ground: 'stone' }, { kind: 'ring', cx: CX * T, cy: CY * T, r: RS * T, r1: (RS + RW) * T, ground: 'path' }];
const input = (rows: string[], shapes?: GroundShape[]) => ({ cols: W, rows: H, tile: T, ground: groundGrid(rows, MAP), tex: TEX, shapes });

/** radial spread of a ground's outer boundary: for each of 360 directions the farthest pixel of that ground along the ray from the centre */
function boundarySpread(kind: Uint8Array, w: number, ground: Ground) {
  const k = idx(ground), cx = CX * T, cy = CY * T, edge: number[] = [];
  for (let a = 0; a < 360; a += 2) { let far = 0; for (let r = 0; r < 14 * T; r += 0.5) { const x = Math.round(cx + Math.cos(a * Math.PI / 180) * r), y = Math.round(cy + Math.sin(a * Math.PI / 180) * r); if (x < 0 || y < 0 || x >= w || y >= kind.length / w) break; if (kind[y * w + x] === k) far = r; } edge.push(far); }
  const mean = edge.reduce((p, q) => p + q, 0) / edge.length; return { mean, sd: Math.sqrt(edge.reduce((p, q) => p + (q - mean) ** 2, 0) / edge.length), min: Math.min(...edge), max: Math.max(...edge) };
}
/** connected pieces of a mask with at least `min` pixels (edge noise can leave a lone detached pixel, which is not a gap in a road) */
function components(mask: Uint8Array, w: number, h: number, min = 1) { const seen = new Uint8Array(mask.length); let n = 0; for (let i = 0; i < mask.length; i++) { if (!mask[i] || seen[i]) continue; const q = [i]; seen[i] = 1; for (let j = 0; j < q.length; j++) { const p = q[j], x = p % w, y = (p / w) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const k = Y * w + X; if (mask[k] && !seen[k]) { seen[k] = 1; q.push(k); } } } if (q.length >= min) n++; } return n; }

describe('analytic ground shapes (experimental plaza lab)', () => {
  const whole = bakeGround(input(plainRows(), SHAPES)); const tile = bakeGround(input(tileRows()));
  it('an absent or empty shape list bakes exactly as before (shipped maps are unaffected)', () => {
    const rows = tileRows(); const a = bakeGround(input(rows)), b = bakeGround(input(rows, [])), c = bakeGround({ ...input(rows), shapes: undefined });
    expect(Buffer.from(a.d).equals(Buffer.from(b.d))).toBe(true); expect(Buffer.from(a.d).equals(Buffer.from(c.d))).toBe(true);
  });
  it('the analytic disc is round: its edge stays within a few pixels of the radius in every direction', () => {
    const s = boundarySpread(whole.kind, whole.w, 'stone'); expect(s.mean).toBeGreaterThan(RS * T - 8); expect(s.mean).toBeLessThan(RS * T + 3); expect(s.max - s.min).toBeLessThan(16);
  });
  it('the tile approximation is measurably less round (the experiment\'s finding)', () => {
    const a = boundarySpread(whole.kind, whole.w, 'stone'), t = boundarySpread(tile.kind, tile.w, 'stone'); expect(t.max - t.min).toBeGreaterThan(2 * (a.max - a.min)); expect(t.sd).toBeGreaterThan(2 * a.sd);
  });
  it('the analytic ring is one continuous loop of constant width around the whole disc', () => {
    const k = idx('path'); const mask = new Uint8Array(whole.kind.length); for (let i = 0; i < mask.length; i++) mask[i] = whole.kind[i] === k ? 1 : 0; expect(components(mask, whole.w, whole.h)).toBe(1);
    for (let a = 0; a < 360; a += 5) { let w = 0; for (let r = RS * T - 6; r < (RS + RW) * T + 10; r += 1) { const x = Math.round(CX * T + Math.cos(a * Math.PI / 180) * r), y = Math.round(CY * T + Math.sin(a * Math.PI / 180) * r); if (whole.kind[y * whole.w + x] === k) w++; } expect(w, `angle ${a}`).toBeGreaterThan(RW * T - 12); expect(w).toBeLessThan(RW * T + 12); }
  });
  it('chunks baked on their own match the whole map in every quadrant and across chunk boundaries', () => {
    const I = input(plainRows(), SHAPES);
    for (const [tx, ty, tw, th] of [[0, 0, 8, 8], [8, 0, 8, 8], [16, 0, 12, 8], [0, 8, 8, 8], [8, 8, 8, 8], [16, 8, 12, 8], [0, 16, 8, 12], [8, 16, 8, 12], [16, 16, 12, 12], [6, 6, 8, 8], [10, 10, 8, 8]]) {
      const part = bakeRegion(I, tx, ty, tw, th);
      for (let y = 0; y < part.h; y++) for (let x = 0; x < part.w; x++) { const i = (y * part.w + x) * 4, j = ((ty * T + y) * whole.w + tx * T + x) * 4; if (part.d[i] !== whole.d[j] || part.d[i + 1] !== whole.d[j + 1] || part.d[i + 2] !== whole.d[j + 2]) throw new Error(`chunk ${tx},${ty} differs at ${x},${y}`); }
    }
  });
});

import { analyticPlaza, validate } from '../mapkit';
import { coarseRegion } from './ground';

describe('analytic plaza generator (P0B): configurable sizes, continuous ring, clean road joins, centred fountain, collision', () => {
  const bakeOf = (o: Parameters<typeof analyticPlaza>[0]) => { const p = analyticPlaza(o); return { p, out: bakeGround({ cols: p.width, rows: p.height, tile: T, ground: groundGrid(p.rows, MAP), tex: TEX, shapes: p.shapes }) }; };
  it('every size validates: spawn open, one connected ring, every tile reachable, fountain footprint centred and solid', () => {
    for (const [W, H, rs, rw, sw] of [[40, 32, 3, 1, 2], [44, 36, 5, 2, 2], [48, 40, 6, 3, 2], [60, 52, 10, 4, 2], [37, 33, 5, 2, 2], [44, 36, 4, 2, 3]] as const) {
      const p = analyticPlaza({ width: W, height: H, plazaRadius: rs, ringWidth: rw, spokeWidth: sw });
      expect(validate(p), `${W}x${H} r${rs} w${rw}`).toEqual([]);
      const f = p.fountain; expect(f.x0 * T + (f.w * T) / 2, 'footprint centred on the plaza (x)').toBe(p.centre.x); expect(f.y0 * T + (f.h * T) / 2, 'footprint centred (y)').toBe(p.centre.y);
      for (let y = f.y0; y < f.y0 + f.h; y++) for (let x = f.x0; x < f.x0 + f.w; x++) expect(p.solid[y * p.width + x]).toBe(1);
      const anchorX = f.tx * T + T / 2 + f.ox; expect(anchorX, 'sprite anchor on the plaza centre (x)').toBe(p.centre.x);
    }
  });
  it('the walkable grid is the tile grid: shapes change no collision, and the plaza interior and ring are walkable', () => {
    const p = analyticPlaza({}); let solidNonBoundary = 0; for (let y = 2; y < p.height - 2; y++) for (let x = 2; x < p.width - 2; x++) if (p.solid[y * p.width + x]) solidNonBoundary++;
    expect(solidNonBoundary).toBe(p.fountain.w * p.fountain.h);
  });
  it('the baked ring is one continuous loop joined to all four spokes with no gap at the joins, for several sizes', () => {
    const PATH = idx('path');
    for (const o of [{}, { plazaRadius: 4, ringWidth: 2 }, { plazaRadius: 8, ringWidth: 3, width: 56, height: 48 }]) {
      const { p, out } = bakeOf(o); const mask = new Uint8Array(out.kind.length); for (let i = 0; i < mask.length; i++) mask[i] = out.kind[i] === PATH ? 1 : 0;
      expect(components(mask, out.w, out.h, 200), JSON.stringify(o)).toBe(1);
      const R = (p.radiusTiles + p.ringWidthTiles) * T, SWpx = 2 * T;
      for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        // cross-section of the road perpendicular to the spoke axis, from inside the ring band out to well past its outer edge: the road is never narrower than the spoke
        for (let d = R - T; d <= R + 2 * T; d += 4) {
          let w = 0; for (let o2 = -2 * T; o2 <= 2 * T; o2++) { const x = Math.round(p.centre.x + ax * d + (ay !== 0 ? o2 : 0)), y = Math.round(p.centre.y + ay * d + (ax !== 0 ? o2 : 0)); if (out.kind[y * out.w + x] === PATH) w++; }
          expect(w, `${JSON.stringify(o)} spoke (${ax},${ay}) at ${d}px`).toBeGreaterThanOrEqual(SWpx - 12);
        }
      }
    }
  });
  it('the temporary stand-in respects the analytic shapes (a stone disk and a dirt ring, not the bare tile map), and is unchanged without shapes', () => {
    const p = analyticPlaza({}); const I = { cols: p.width, rows: p.height, tile: T, ground: groundGrid(p.rows, MAP), tex: TEX };
    const withS = coarseRegion({ ...I, shapes: p.shapes }, 0, 0, p.width, p.height), without = coarseRegion(I, 0, 0, p.width, p.height), W = p.width * T;
    const at = (d: Uint8ClampedArray, x: number, y: number) => Array.from(d.subarray((y * W + x) * 4, (y * W + x) * 4 + 3)).join(',');
    const stone = TEX.stone[0].d, grass = TEX.grass[0].d; const col = (t: number[] | Uint8ClampedArray) => `${t[0]},${t[1]},${t[2]}`;
    expect(at(withS, p.centre.x + 100, p.centre.y + 100)).toBe(col(stone)); expect(at(without, p.centre.x + 100, p.centre.y + 100)).toBe(col(grass));   // inside the disk (not on the fountain), only the shapes make it stone
    expect(at(withS, p.centre.x + 5 * T + 20, p.centre.y + 5 * T - 40)).toBe(col(TEX.path[0].d));   // inside the ring band
  });
});
