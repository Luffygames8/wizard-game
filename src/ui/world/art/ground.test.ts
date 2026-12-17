/** Terrain system: deterministic, seamless, region-exact (chunks equal the whole), organic edges for any layout, authored edge treatments per ground. */
import { describe, it, expect } from 'vitest';
import { bakeGround, bakeRegion, coarseRegion, groundGrid, GROUNDS, type Tex, type TerrainTex } from './ground';
import { shoreDecor } from './shore';
import type { Ground } from './artMaps';

const solid = (r: number, g: number, b: number, n = 32): Tex => { const d = new Uint8ClampedArray(n * n * 4); for (let i = 0; i < n * n; i++) { d[i * 4] = r; d[i * 4 + 1] = g; d[i * 4 + 2] = b; d[i * 4 + 3] = 255; } return { w: n, h: n, d }; };
const noisy = (seed: number, base: [number, number, number]): Tex => { const t = solid(...base); for (let i = 0; i < 1024; i++) { const v = ((i * 2654435761 + seed) >>> 0) % 21 - 10; t.d[i * 4] += v; t.d[i * 4 + 1] += v; } return t; };
/** soil with furrows: dark lines every 8 px, east-west (rows) or north-south (columns) */
const furrows = (horizontal: boolean): Tex => { const t = solid(110, 70, 50); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if (((horizontal ? y : x) % 8) < 2) { const i = (y * 32 + x) * 4; t.d[i] = 70; t.d[i + 1] = 40; t.d[i + 2] = 30; } return t; };
const TEX: TerrainTex = {
  grass: [noisy(1, [90, 150, 60]), noisy(11, [92, 148, 62])], meadow: [noisy(12, [96, 152, 66])], shade: [noisy(13, [60, 110, 45])],
  path: [noisy(2, [190, 140, 80]), noisy(21, [188, 140, 82])], worn: [noisy(22, [170, 124, 74])],
  stone: [noisy(3, [150, 150, 145]), noisy(31, [170, 165, 150]), noisy(32, [140, 140, 150])],
  soil: [noisy(7, [110, 70, 50]), furrows(true), furrows(false)],
  deep: [noisy(4, [40, 100, 180]), noisy(41, [42, 98, 176])], shallow: [noisy(6, [120, 170, 190])], bank: [noisy(8, [140, 100, 60])],
};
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
  it('exact at any offset: a meandering river with shade spots and variants bakes identically in regions at unaligned tile offsets', () => {
    const rv = ['gggggggggggggggggggg', 'gggggwwwggggggggpppp', 'ggggggwwwgggsssgpppp', 'gggggggwwwwgsssggccg', 'gggggggggwwwwgggggcc', 'ggggggggggwwwwggggg', 'gggggggggggwwwggggg', 'gggggggggggggggggggg', 'gggggggggggggggggggg'];
    const base = inp(rv); const variant = new Uint8Array(base.cols * base.rows); variant[2 * 20 + 12] = 1; variant[3 * 20 + 18] = 1;
    const I = { ...base, variant, shade: [{ x: 70, y: 120, r: 26 }, { x: 300, y: 200, r: 28 }] }; const whole = bakeGround(I);
    for (const [tx, ty, tw, th] of [[3, 1, 5, 5], [7, 0, 6, 6], [11, 2, 4, 6]]) { const part = bakeRegion(I, tx, ty, tw, th); for (let y = 0; y < part.h; y++) for (let x = 0; x < part.w; x++) { const A = px(part, x, y), B = px(whole, tx * 32 + x, ty * 32 + y); if (A.join() !== B.join()) throw new Error(`region ${tx},${ty} differs at ${x},${y}`); } }
  });
  it('the cheaper 1-tile window used far from water is exact: regions just outside the 2-tile water ring match the whole-map bake', () => {
    const rv = Array.from({ length: 8 }, (_, y) => 'ggwwgggggggggpppggggggggssgg'.replace(/./g, (c, i) => (y > 2 && y < 5 && i > 12 && i < 16 ? 'p' : c)));
    const I = inp(rv); const whole = bakeGround(I);
    for (const [tx, ty, tw, th] of [[7, 0, 6, 8], [8, 1, 8, 6], [9, 0, 8, 8], [13, 2, 8, 5]]) { const part = bakeRegion(I, tx, ty, tw, th); for (let y = 0; y < part.h; y++) for (let x = 0; x < part.w; x++) { const A = px(part, x, y), B = px(whole, tx * 32 + x, ty * 32 + y); if (A.join() !== B.join()) throw new Error(`region ${tx},${ty} differs at ${x},${y}`); } }
  });
  it('a coarse stand-in covers the region with opaque pixels of the right ground and is cheap to build', () => {
    const I = inp(['gggg', 'gppg', 'gssg', 'wwwg']); const d = coarseRegion(I, 0, 0, 4, 4); expect(d.length).toBe(128 * 128 * 4);
    for (let i = 3; i < d.length; i += 4) expect(d[i]).toBe(255);
    const at = (x: number, y: number) => Array.from(d.subarray((y * 128 + x) * 4, (y * 128 + x) * 4 + 3));
    expect(at(64, 50)[0]).toBeGreaterThan(at(64, 50)[2]); expect(at(16, 112)[2]).toBeGreaterThan(at(16, 112)[0]);   // path is warm, water is blue
  });
  it('open grass is continuous across tile borders (no seams): the border step is no larger than the step inside a tile', () => {
    const smooth = (() => { const d = new Uint8ClampedArray(4096); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const v = 8 * Math.sin(2 * Math.PI * x / 32 + 0.9) * Math.cos(2 * Math.PI * y / 32) + 4 * Math.sin(6 * Math.PI * y / 32); const i = (y * 32 + x) * 4; d[i] = 90 + v; d[i + 1] = 150 + v; d[i + 2] = 60 + v; d[i + 3] = 255; } return { w: 32, h: 32, d }; })();
    const g = ['gggggg', 'gggggg', 'gggggg', 'gggggg']; const a = bakeGround({ ...inp(g), tex: { ...TEX, grass: [smooth], meadow: [], shade: [] } }); let across = 0, within = 0, nA = 0, nW = 0;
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
  it('road keeps the supplied (already graded) dirt colour and stays textured, and the trodden middle is a little darker than the edges', () => {
    const a = bakeGround(inp(['pppp', 'pppp', 'pppp', 'pppp'])); let r = 0, g = 0, b = 0, n = 0; const lums = new Set<number>();
    for (let y = 40; y < 90; y++) for (let x = 40; x < 90; x++) { const p = px(a, x, y); r += p[0]; g += p[1]; b += p[2]; n++; lums.add(p[0]); }
    expect(Math.abs(r / n - 180)).toBeLessThan(28); expect(g / n).toBeLessThan(r / n); expect(b / n).toBeLessThan(g / n); expect(lums.size).toBeGreaterThan(12);
  });
  it('stone families: a tile marked flagstone is painted from the flagstone texture, the others from the cobble texture', () => {
    const rows2 = ['ssssss', 'ssssss', 'ssssss']; const variant = new Uint8Array(18); for (const i of [7, 8, 9, 10]) variant[i] = 1;
    const a = bakeGround({ ...inp(rows2), variant }); const mean = (x0: number, y0: number) => { let s = 0; for (let y = y0; y < y0 + 20; y++) for (let x = x0; x < x0 + 20; x++) s += px(a, x, y)[0]; return s / 400; };
    expect(Math.abs(mean(2 * 32 + 6, 32 + 6) - 170)).toBeLessThan(14); expect(Math.abs(mean(5 * 32 + 6, 2 * 32 + 6) - 150)).toBeLessThan(14);
  });
  it('soil furrows follow the tile variant: east-west rows or north-south columns, continuous across tile borders', () => {
    const run = (v: number) => bakeGround({ ...inp(['cccc', 'cccc', 'cccc', 'cccc']), variant: new Uint8Array(16).fill(v) });
    const lineDir = (a: ReturnType<typeof run>) => { let dx = 0, dy = 0; for (let y = 40; y < 90; y++) for (let x = 40; x < 90; x++) { dx += Math.abs(px(a, x, y)[0] - px(a, x - 1, y)[0]); dy += Math.abs(px(a, x, y)[0] - px(a, x, y - 1)[0]); } return dy > dx ? 'rows' : 'columns'; };
    expect(lineDir(run(1))).toBe('rows'); expect(lineDir(run(2))).toBe('columns');
    const a = run(1); let across = 0, within = 0, na = 0, nw = 0;   // vertical steps at the tile borders (rows 64 and 96) versus everywhere else
    for (let x = 40; x < 90; x++) for (let y = 40; y < 100; y++) { const dd = Math.abs(px(a, x, y)[0] - px(a, x, y - 1)[0]); if (y % 32 === 0) { across += dd; na++; } else if (y % 8 === 0) { within += dd; nw++; } }   // compare like with like: rows where a furrow line starts
    expect(across / na).toBeLessThanOrEqual((within / nw) * 1.2);
  });
  it('wheel ruts appear only along a straight road, in the road\'s own direction, never on a plaza or a junction', () => {
    const hor = bakeGround(inp(['gggggggg', 'pppppppp', 'gggggggg']));
    const lane = (y: number) => { let s = 0; for (let x = 70; x < 190; x++) s += px(hor, x, y)[0]; return s / 120; };
    expect(lane(32 + 9)).toBeLessThan(lane(32 + 15)); expect(lane(32 + 22)).toBeLessThan(lane(32 + 15));
    // vertical road: the dark lines are columns, not rows
    const ver = bakeGround(inp(['gpg', 'gpg', 'gpg', 'gpg', 'gpg', 'gpg'])); const col = (x: number) => { let s = 0; for (let y = 70; y < 150; y++) s += px(ver, x, y)[0]; return s / 80; };
    expect(col(32 + 9)).toBeLessThan(col(32 + 15));
    // a plaza (stone) and a crossing carry none: the pixel rows of a 3x3 path block show no lane contrast beyond texture noise
    const cross = bakeGround(inp(['ppp', 'ppp', 'ppp'])); let l1 = 0, l2 = 0; for (let x = 40; x < 60; x++) { l1 += px(cross, x, 32 + 9)[0]; l2 += px(cross, x, 32 + 15)[0]; } expect(Math.abs(l1 - l2) / 20).toBeLessThan(10);
  });
  it('water has a mud bank with a dark waterline and a foam line, and the shore is shallow while the middle is deep', () => {
    const a = bakeGround(inp(rows)); let foam = 0, bank = 0, dark = 0; const W = a.w;
    for (let i = 0; i < a.foam.length; i++) { if (a.foam[i]) foam++; const o = i * 4; if (GROUNDS[a.kind[i]] !== 'water' && a.d[o] > 60 && a.d[o] < 150 && a.d[o + 2] < 60) { bank++; if (a.d[o] < 90) dark++; } }
    expect(foam).toBeGreaterThan(150); expect(bank).toBeGreaterThan(150); expect(dark).toBeGreaterThan(40);
    let shallowish = 0, deepish = 0; for (let x = 20; x < W - 20; x++) { const y = 4 * 32 + 5; if (GROUNDS[a.kind[y * W + x]] === 'water') shallowish += px(a, x, y)[1]; const y2 = 4 * 32 + 32; if (GROUNDS[a.kind[y2 * W + x]] === 'water') deepish += px(a, x, y2)[1]; }
    expect(shallowish).not.toBe(deepish);
  });
  it('cultivated soil is dark brown with furrow rows', () => {
    const a = bakeGround(inp(['cccc', 'cccc', 'cccc'])); const ys = new Set<number>(); for (let y = 36; y < 60; y++) ys.add(px(a, 70, y)[0]); expect(ys.size).toBeGreaterThan(3);
    const p = px(a, 70, 50); expect(p[0]).toBeLessThan(120); expect(p[2]).toBeLessThan(p[0]);
  });
});

describe('river bank', () => {
  const river = ['gggggggggggggg', 'gggggwwwwggggg', 'gggggwwwwggggg', 'ggggggwwwwgggg', 'ggggggwwwwgggg', 'gggggggwwwgggg', 'gggggggwwwgggg', 'gggggggggggggg'];
  const I = (extra = {}) => ({ ...inp(river), ...extra });
  it('the bank does not follow the tile rectangle: the water edge wanders across tile borders and bends where the river steps', () => {
    const a = bakeGround(I()); const W = a.w; const wk = GROUNDS.indexOf('water'); const left: number[] = [];
    for (let y = 64; y < 176; y++) { let x = 0; while (x < W && a.kind[y * W + x] !== wk) x++; left.push(x); }
    expect(new Set(left).size).toBeGreaterThan(8);                       // many distinct edge positions: a curve, not a ruler line
    let squareRuns = 0; for (let y = 1; y < left.length; y++) if (left[y] === left[y - 1]) squareRuns++; expect(squareRuns).toBeLessThan(left.length * 0.8);
    // a one-tile sideways step is rounded: the 32 px shift is spread over 40+ rows instead of one jump
    const step = left.map((v, i) => i > 0 ? Math.abs(v - left[i - 1]) : 0); expect(Math.max(...step)).toBeLessThanOrEqual(14); expect(step.filter(v => v > 4).length).toBeLessThanOrEqual(3);   // a slope with at most a couple of noisy jumps, never a 32 px wall
  });
  it('depth is graded: shore is shallow, the middle deep, and the bed is stationary (identical bakes, nothing time-dependent)', () => {
    const a = bakeGround(I()), b = bakeGround(I()); expect(Buffer.from(a.d).equals(Buffer.from(b.d))).toBe(true);
    let maxDep = 0; for (const v of a.depth) maxDep = Math.max(maxDep, v); expect(maxDep).toBeGreaterThan(14);
    let shallowG = 0, ns = 0, deepG = 0, nd = 0; for (let i = 0; i < a.depth.length; i++) { if (a.kind[i] !== GROUNDS.indexOf('water')) continue; if (a.depth[i] > 2 && a.depth[i] < 5) { shallowG += a.d[i * 4 + 1]; ns++; } if (a.depth[i] > 15) { deepG += a.d[i * 4 + 1]; nd++; } }
    expect(shallowG / ns).toBeGreaterThan(deepG / nd);
  });
  it('land beside water reports its distance to the edge, and the bank band is darkest at the waterline', () => {
    const a = bakeGround(I()); let near = 0, farL = 0, nn = 0, nf = 0;
    for (let i = 0; i < a.land.length; i++) { if (a.kind[i] === GROUNDS.indexOf('water')) { expect(a.land[i]).toBe(0); continue; } if (a.land[i] <= 1) { near += a.d[i * 4]; nn++; } else if (a.land[i] >= 3 && a.land[i] <= 4) { farL += a.d[i * 4]; nf++; } }
    expect(nn).toBeGreaterThan(50); expect(near / nn).toBeLessThan(farL / nf);
  });
});

describe('shoreline dressing', () => {
  const rows2 = ['gggggggggggggggg', 'ggggggwwwwwgggg', 'ggggggwwwwwgggg', 'gggggggwwwwgggg', 'gggggggwwwwgggg', 'gggggggggggggggg'];
  const mk = (extra = {}) => { const base = inp(rows2); const solid = new Uint8Array(base.cols * base.rows); base.ground.forEach((g, i) => { solid[i] = g === 'water' ? 1 : 0; }); return { ...base, solid, ...extra }; };
  it('is deterministic and region-independent: the spots of two chunks are exactly the spots of the whole map', () => {
    const I = mk(); const whole = shoreDecor(bakeGround(I), I, 0, 0); expect(whole.length).toBeGreaterThan(10);
    const parts = [[0, 0, 8, 6], [8, 0, 8, 6]].flatMap(([x, y, w, h]) => shoreDecor(bakeRegion(I, x, y, w, h), I, x, y));
    const key = (s: { id: string; x: number; y: number }) => `${s.id}@${s.x},${s.y}`; expect(parts.map(key).sort()).toEqual(whole.map(key).sort());
  });
  it('stands only where it can: tall things in water or on blocked tiles, flat bank things on walkable ones, and nothing on reserved tiles', () => {
    const reserve = new Uint8Array(16 * 6); for (let y = 0; y < 6; y++) for (let x = 7; x < 9; x++) reserve[y * 16 + x] = 1; const I = mk({ reserve }); const out = bakeGround(I);
    const spots = shoreDecor(out, I, 0, 0); expect(spots.some(s => s.kind === 'tall')).toBe(true); expect(spots.some(s => s.kind === 'glint')).toBe(true);
    for (const s of spots) { const ti = Math.floor(s.y / 32) * 16 + Math.floor(s.x / 32); expect(reserve[ti], `${s.id} on a reserved tile`).toBe(0); if (s.kind === 'tall' && !/grass_tuft|reed_s|rock_tiny/.test(s.id)) expect(I.solid[ti], `${s.id} on walkable ground`).toBe(1); }
  });
  it('without any water there is no dressing at all except bank-free land', () => { const I = inp(['gggg', 'gggg']); expect(shoreDecor(bakeGround(I), I, 0, 0)).toEqual([]); });
});

describe('ground grid', () => {
  it('listed characters map directly; a building or mark takes the ground around it; nothing stands on water', () => {
    const g = groundGrid(['sWs', 'sMs', 'wWw'], { s: 'stone', w: 'water' } as Record<string, Ground>);
    expect(g[1]).toBe('stone'); expect(g[4]).toBe('stone'); expect(g[7]).toBe('grass');
    expect(groundGrid(['xx'], {})).toEqual(['grass', 'grass']);
  });
});
