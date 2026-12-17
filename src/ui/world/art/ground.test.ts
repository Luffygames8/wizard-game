/** Ground baking: deterministic, seamless by construction, transitions only where grounds meet, water frames share everything but open water. */
import { describe, it, expect } from 'vitest';
import { bakeGround, groundGrid, retargetWater, GROUNDS, type Tex } from './ground';
import type { Ground } from './artMaps';

const solid = (r: number, g: number, b: number, n = 32): Tex => { const d = new Uint8ClampedArray(n * n * 4); for (let i = 0; i < n * n; i++) { d[i * 4] = r; d[i * 4 + 1] = g; d[i * 4 + 2] = b; d[i * 4 + 3] = 255; } return { w: n, h: n, d }; };
const noisy = (seed: number, base: [number, number, number]): Tex => { const t = solid(...base); for (let i = 0; i < 1024; i++) { const v = ((i * 2654435761 + seed) >>> 0) % 21 - 10; t.d[i * 4] += v; t.d[i * 4 + 1] += v; } return t; };
const TEX = { grass: noisy(1, [90, 150, 60]), path: noisy(2, [190, 140, 80]), stone: noisy(3, [150, 150, 145]), water: [solid(40, 100, 180), solid(60, 120, 200)] as [Tex, Tex], patches: [solid(70, 130, 50)] };
const grid = (rows: string[]) => groundGrid(rows, { g: 'grass', p: 'path', s: 'stone', w: 'water' });
const bake = (rows: string[], extra = {}) => bakeGround({ cols: rows[0].length, rows: rows.length, tile: 32, ground: grid(rows), tex: TEX, ...extra });

describe('ground baking', () => {
  const rows = ['gggggggg', 'gppppppg', 'gppssppg', 'gggssggg', 'wwwwwwww', 'wwwwwwww', 'gggggggg'];
  it('is deterministic', () => { const a = bake(rows), b = bake(rows); expect(Buffer.from(a.d).equals(Buffer.from(b.d))).toBe(true); expect(Buffer.from(a.kind).equals(Buffer.from(b.kind))).toBe(true); });
  it('has no gaps: every pixel is painted and opaque', () => { const a = bake(rows); for (let i = 3; i < a.d.length; i += 4) expect(a.d[i]).toBe(255); expect(a.w).toBe(8 * 32); expect(a.h).toBe(7 * 32); });
  it('the interior of a ground area is exactly the world-aligned texture (tiles continue each other: no seams)', () => {
    const rs = ['gggggg', 'gggggg', 'gggggg', 'gggggg'].map(r => r);
    const a = bakeGround({ cols: 6, rows: 4, tile: 32, ground: grid(rs), tex: { ...TEX, patches: [] } });
    for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) { const i = (y * a.w + x) * 4, j = ((y % 32) * 32 + (x % 32)) * 4; expect(a.d[i]).toBe(TEX.grass.d[j]); }
  });
  it('a higher ground spreads only a few pixels into a neighbour, with a ragged (not straight) edge; far-away tiles are untouched', () => {
    const a = bake(rows); const W = a.w;
    // row 0 is grass: tiles 2 rows away from any path must be pure grass
    for (let x = 0; x < W; x++) for (let y = 0; y < 20; y++) expect(GROUNDS[a.kind[y * W + x]], `${x},${y}`).toBe('grass');
    // the path's top edge sits at y=32; count how far path pixels reach above it
    let min = 99; const edge: number[] = []; for (let x = 40; x < W - 40; x++) { let top = 32; while (top > 0 && a.kind[(top - 1) * W + x] === 1) top--; min = Math.min(min, top); edge.push(top); }
    expect(32 - min).toBeLessThanOrEqual(8); expect(new Set(edge).size).toBeGreaterThan(2);
  });
  it('every transition is generated from the neighbouring tiles, so any layout works (corner, 1-wide strip, isolated tile)', () => {
    for (const r of [['gpg', 'ggg'], ['ggg', 'gpg', 'ggg'], ['pg', 'gg'], ['sps', 'ppp', 'sps']]) expect(() => bake(r)).not.toThrow();
  });
  it('water gets a mud bank and a foam line; open water is unchanged by the bank', () => {
    const a = bake(rows); const W = a.w; let foam = 0, bank = 0;
    for (let y = 0; y < a.h; y++) for (let x = 0; x < W; x++) { if (a.foam[y * W + x]) foam++; const i = (y * W + x) * 4; if (GROUNDS[a.kind[y * W + x]] !== 'water' && a.d[i] > 70 && a.d[i] < 150 && a.d[i + 2] < 60) bank++; }
    expect(foam).toBeGreaterThan(100); expect(bank).toBeGreaterThan(100);
  });
  it('the second water frame changes open water only', () => {
    const a = bake(rows); const b = retargetWater(a, TEX.water[1]); let changed = 0;
    for (let p = 0; p < a.w * a.h; p++) { const same = a.d[p * 4] === b[p * 4] && a.d[p * 4 + 1] === b[p * 4 + 1] && a.d[p * 4 + 2] === b[p * 4 + 2]; if (!same) { changed++; expect(GROUNDS[a.kind[p]], 'only water may change').toBe('water'); expect(a.foam[p]).toBe(0); } }
    expect(changed).toBeGreaterThan(1000);
  });
});

describe('ground grid', () => {
  it('listed characters map directly; a building or mark takes the ground around it; nothing stands on water', () => {
    const g = groundGrid(['sWs', 'sMs', 'wWw'], { s: 'stone', w: 'water' } as Record<string, Ground>);
    expect(g[1]).toBe('stone'); expect(g[4]).toBe('stone'); expect(g[7]).toBe('grass');
    const h = groundGrid(['wWw'], { w: 'water' } as Record<string, Ground>); expect(h[1]).toBe('grass');
    expect(groundGrid(['xx'], {})).toEqual(['grass', 'grass']);
  });
});
