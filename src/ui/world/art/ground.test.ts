/** Terrain system: deterministic, seamless, region-exact (chunks equal the whole), organic edges for any layout, authored edge treatments per ground. */
import { describe, it, expect } from 'vitest';
import { bakeGround, bakeRegion, groundGrid, repaintWater, GROUNDS, type Tex, type TerrainTex } from './ground';
import type { Ground } from './artMaps';

const solid = (r: number, g: number, b: number, n = 32): Tex => { const d = new Uint8ClampedArray(n * n * 4); for (let i = 0; i < n * n; i++) { d[i * 4] = r; d[i * 4 + 1] = g; d[i * 4 + 2] = b; d[i * 4 + 3] = 255; } return { w: n, h: n, d }; };
const noisy = (seed: number, base: [number, number, number]): Tex => { const t = solid(...base); for (let i = 0; i < 1024; i++) { const v = ((i * 2654435761 + seed) >>> 0) % 21 - 10; t.d[i * 4] += v; t.d[i * 4 + 1] += v; } return t; };
const TEX: TerrainTex = { grass: noisy(1, [90, 150, 60]), path: noisy(2, [190, 140, 80]), stone: noisy(3, [150, 150, 145]), water: noisy(4, [40, 100, 180]), glint: noisy(5, [90, 150, 230]), shallow: noisy(6, [120, 170, 190]), patches: [solid(70, 130, 50)] };
const MAP: Record<string, Ground> = { g: 'grass', p: 'path', s: 'stone', w: 'water', c: 'soil' };
const inp = (rows: string[]) => ({ cols: rows[0].length, rows: rows.length, tile: 32, ground: groundGrid(rows, MAP), tex: TEX });
const px = (o: { d: Uint8ClampedArray; w: number }, x: number, y: number) => Array.from(o.d.subarray((y * o.w + x) * 4, (y * o.w + x) * 4 + 3));

describe('ground baking', () => {
  const rows = ['gggggggggggggggg', 'gppppppgggccggsg', 'gppppppgggccggsg', 'gggggggggggggssg', 'wwwwwwwwwwwwwwww', 'wwwwwwwwwwwwwwww', 'gggggggggggggggg', 'gggggggggggggggg', 'gggggggggggggggg'];
  it('is deterministic', () => { const a = bakeGround(inp(rows)), b = bakeGround(inp(rows)); expect(Buffer.from(a.d).equals(Buffer.from(b.d))).toBe(true); });
  it('every pixel is painted and opaque', () => { const a = bakeGround(inp(rows)); for (let i = 3; i < a.d.length; i += 4) expect(a.d[i]).toBe(255); expect([a.w, a.h]).toEqual([16 * 32, 9 * 32]); });
  it('a chunk baked on its own is pixel-identical to the same area of the whole map (so large maps can bake lazily)', () => {
    const I = inp(rows); const whole = bakeGround(I);
    for (const [tx, ty, tw, th] of [[0, 0, 8, 5], [8, 0, 8, 5], [4, 2, 8, 6], [0, 4, 16, 5]]) {
      const part = bakeRegion(I, tx, ty, tw, th);
      for (let y = 0; y < part.h; y += 1) for (let x = 0; x < part.w; x += 1) { const a = px(part, x, y), b = px(whole, tx * 32 + x, ty * 32 + y); if (a.join() !== b.join()) throw new Error(`chunk ${tx},${ty} differs at ${x},${y}`); }
    }
  });
  it('open grass is continuous across tile borders (no seams): the border step is no larger than the step inside a tile', () => {
    const smooth = (() => { const d = new Uint8ClampedArray(4096); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const v = 8 * Math.sin(2 * Math.PI * x / 32 + 0.9) * Math.cos(2 * Math.PI * y / 32) + 4 * Math.sin(6 * Math.PI * y / 32); const i = (y * 32 + x) * 4; d[i] = 90 + v; d[i + 1] = 150 + v; d[i + 2] = 60 + v; d[i + 3] = 255; } return { w: 32, h: 32, d }; })();
    const g = ['gggggg', 'gggggg', 'gggggg', 'gggggg']; const a = bakeGround({ ...inp(g), tex: { ...TEX, grass: smooth, patches: [] } }); let across = 0, within = 0, nA = 0, nW = 0;
    for (let y = 0; y < a.h; y++) for (let x = 1; x < a.w; x++) { const d = Math.abs(a.d[(y * a.w + x) * 4] - a.d[(y * a.w + x - 1) * 4]); if (x % 32 === 0) { across += d; nA++; } else { within += d; nW++; } }
    expect(across / nA).toBeLessThanOrEqual((within / nW) * 1.4);
  });
  it('the kinds are those of the tiles away from edges, and edges are organic: a path edge wanders by several pixels and the corner of a path area is rounded', () => {
    const a = bakeGround(inp(rows)); const W = a.w;
    for (let x = 0; x < W; x += 5) for (let y = 0; y < 14; y++) expect(GROUNDS[a.kind[y * W + x]], `${x},${y}`).toBe('grass');
    const top: number[] = []; for (let x = 60; x < 160; x++) { let t = 32; while (t > 0 && a.kind[(t - 1) * W + x] === GROUNDS.indexOf('path')) t--; let u = 32; while (u < 64 && a.kind[u * W + x] !== GROUNDS.indexOf('path')) u++; top.push(Math.min(t, u)); }
    expect(new Set(top).size).toBeGreaterThan(2); expect(Math.max(...top) - Math.min(...top)).toBeLessThanOrEqual(10);
    // convex corner of the path block (tile 1,1 top-left): the very corner pixel is rounded off, not path
    // the four outer corners of the path block (tiles 1..6 x 1..2): grass reaches into the corner pixels, so the block is rounded, not square
    let grassInCorners = 0; for (const [cx, cy] of [[32, 32], [7 * 32 - 6, 32], [32, 3 * 32 - 6], [7 * 32 - 6, 3 * 32 - 6]]) for (let dy = 0; dy < 6; dy++) for (let dx = 0; dx < 6; dx++) if (GROUNDS[a.kind[(cy + dy) * W + cx + dx]] === 'grass') grassInCorners++;
    expect(grassInCorners).toBeGreaterThan(4); expect(GROUNDS[a.kind[64 * W + 80]]).toBe('path');
  });
  it('any layout bakes (corner, 1-wide strip, isolated tile, junction, plaza against water) without error', () => {
    for (const r of [['gpg', 'ggg'], ['ggg', 'gpg', 'ggg'], ['pg', 'gg'], ['sps', 'ppp', 'sps'], ['wsw', 'wsw'], ['cgc', 'gcg']]) expect(() => bakeGround(inp(r))).not.toThrow();
  });
  it('path is a muted tan, not the saturated orange of the source texture, and stays textured (not flat)', () => {
    const a = bakeGround(inp(['pppp', 'pppp', 'pppp'])); let r = 0, g = 0, b = 0, n = 0; const lums = new Set<number>();
    for (let y = 40; y < 56; y++) for (let x = 40; x < 90; x++) { const p = px(a, x, y); r += p[0]; g += p[1]; b += p[2]; n++; lums.add(p[0]); }
    expect(r / n - b / n).toBeLessThan(85); expect(g / n / (r / n)).toBeGreaterThan(0.8); expect(lums.size).toBeGreaterThan(12);
  });
  it('water has a mud bank with a dark waterline and a foam line, and the shore is shallow while the middle is deep', () => {
    const a = bakeGround(inp(rows)); let foam = 0, bank = 0, dark = 0; const W = a.w;
    for (let i = 0; i < a.foam.length; i++) { if (a.foam[i]) foam++; const o = i * 4; if (GROUNDS[a.kind[i]] !== 'water' && a.d[o] > 60 && a.d[o] < 150 && a.d[o + 2] < 60) { bank++; if (a.d[o] < 90) dark++; } }
    expect(foam).toBeGreaterThan(150); expect(bank).toBeGreaterThan(150); expect(dark).toBeGreaterThan(40);
    let shallowish = 0, deepish = 0; for (let x = 20; x < W - 20; x++) { const y = 4 * 32 + 5; if (GROUNDS[a.kind[y * W + x]] === 'water') shallowish += px(a, x, y)[1]; const y2 = 4 * 32 + 32; if (GROUNDS[a.kind[y2 * W + x]] === 'water') deepish += px(a, x, y2)[1]; }
    expect(shallowish).not.toBe(deepish);
  });
  it('the flow phases change open water only (current), never land, banks or foam', () => {
    const I = inp(rows); const a = bakeGround(I, 0); const b = { ...a, d: new Uint8ClampedArray(a.d) }; repaintWater(b, I, 0, 0, 2);
    let changed = 0; for (let p = 0; p < a.w * a.h; p++) { const same = a.d[p * 4] === b.d[p * 4] && a.d[p * 4 + 1] === b.d[p * 4 + 1] && a.d[p * 4 + 2] === b.d[p * 4 + 2]; if (!same) { changed++; expect(GROUNDS[a.kind[p]]).toBe('water'); expect(a.foam[p]).toBe(0); } }
    expect(changed).toBeGreaterThan(1500);
  });
  it('cultivated soil is dark brown with furrow rows', () => {
    const a = bakeGround(inp(['cccc', 'cccc', 'cccc'])); const ys = new Set<number>(); for (let y = 36; y < 60; y++) ys.add(px(a, 70, y)[0]); expect(ys.size).toBeGreaterThan(3);
    const p = px(a, 70, 50); expect(p[0]).toBeLessThan(120); expect(p[2]).toBeLessThan(p[0]);
  });
});

describe('ground grid', () => {
  it('listed characters map directly; a building or mark takes the ground around it; nothing stands on water', () => {
    const g = groundGrid(['sWs', 'sMs', 'wWw'], { s: 'stone', w: 'water' } as Record<string, Ground>);
    expect(g[1]).toBe('stone'); expect(g[4]).toBe('stone'); expect(g[7]).toBe('grass');
    expect(groundGrid(['xx'], {})).toEqual(['grass', 'grass']);
  });
});
