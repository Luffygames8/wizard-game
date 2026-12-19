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
const MAP: Record<string, Ground> = { g: 'grass', p: 'path', s: 'stone', w: 'water', c: 'soil' };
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
function components(mask: Uint8Array, w: number, h: number) { const seen = new Uint8Array(mask.length); let n = 0; for (let i = 0; i < mask.length; i++) { if (!mask[i] || seen[i]) continue; n++; const q = [i]; seen[i] = 1; for (let j = 0; j < q.length; j++) { const p = q[j], x = p % w, y = (p / w) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const k = Y * w + X; if (mask[k] && !seen[k]) { seen[k] = 1; q.push(k); } } } } return n; }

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
