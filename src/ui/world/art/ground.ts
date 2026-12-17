/**
 * Ground baking: the whole map's ground is painted once into one picture from a few seamless base textures. Transitions between ground types are
 * generated, not tiled: a higher-priority ground (water over stone over path over grass) spreads into its lower neighbours with a ragged, noise-driven
 * edge, then gets a one-pixel outline (path, stone) or a mud bank and foam line (water). That makes every transition seamless by construction for ANY
 * layout, which a single supplied transition tile per case cannot. Pure functions over typed arrays: no DOM, deterministic, unit-tested.
 */
import type { Ground } from './artMaps';
import { hash } from './artMaps';

export interface Tex { w: number; h: number; d: Uint8ClampedArray }
export interface BakeInput {
  cols: number; rows: number; tile: number;
  /** ground of every tile, row-major */
  ground: Ground[];
  tex: { grass: Tex; path: Tex; stone: Tex; water: [Tex, Tex]; patches: Tex[] };
  /** which of the two water frames to paint */
  waterPhase?: 0 | 1;
  seed?: number;
}
export interface BakeOutput { w: number; h: number; d: Uint8ClampedArray; /** ground kind of every pixel (index into GROUNDS) */ kind: Uint8Array; /** 1 where a foam line was painted (it does not animate) */ foam: Uint8Array }

export const GROUNDS: Ground[] = ['grass', 'path', 'stone', 'water'];
const PRIO: Record<Ground, number> = { grass: 0, path: 1, stone: 2, water: 3 };
const SPILL: Record<Ground, number> = { grass: 0, path: 5, stone: 4, water: 3 };
export const BANK = [0x8b, 0x5a, 0x2b], BANK_DARK = [0x5a, 0x37, 0x1a], FOAM = [0xe8, 0xf6, 0xff];

/** Smooth value noise in [0,1], lattice every `cell` pixels. */
function noise(x: number, y: number, cell: number, n: number) {
  const gx = Math.floor(x / cell), gy = Math.floor(y / cell), fx = x / cell - gx, fy = y / cell - gy;
  const s = (t: number) => t * t * (3 - 2 * t);
  const a = hash(gx, gy, n), b = hash(gx + 1, gy, n), c = hash(gx, gy + 1, n), d = hash(gx + 1, gy + 1, n);
  const u = s(fx), v = s(fy);
  return a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v;
}

export function bakeGround(inp: BakeInput): BakeOutput {
  const { cols, rows, tile: T, ground, tex } = inp; const seed = inp.seed ?? 7;
  const W = cols * T, H = rows * T; const d = new Uint8ClampedArray(W * H * 4); const kind = new Uint8Array(W * H);
  const gAt = (tx: number, ty: number): Ground => ground[Math.min(rows - 1, Math.max(0, ty)) * cols + Math.min(cols - 1, Math.max(0, tx))];
  // 1. which ground owns each pixel: its tile's, unless a higher-priority neighbour tile reaches into it
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const tx = (x / T) | 0, ty = (y / T) | 0; let g = gAt(tx, ty); let best = PRIO[g];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue; const nx = tx + dx, ny = ty + dy; if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      const ng = gAt(nx, ny); if (PRIO[ng] <= best) continue;
      const rx0 = nx * T, ry0 = ny * T; const ddx = Math.max(rx0 - x - 0.5, 0, x + 0.5 - (rx0 + T)), ddy = Math.max(ry0 - y - 0.5, 0, y + 0.5 - (ry0 + T));
      const dist = Math.hypot(ddx, ddy); const r = SPILL[ng] * (0.45 + 1.1 * noise(x, y, 6, seed) * 0.6 + 0.55 * noise(x, y, 3, seed + 1));
      if (dist < r) { g = ng; best = PRIO[ng]; }
    }
    kind[y * W + x] = GROUNDS.indexOf(g);
  }
  // 2. paint textures (world-aligned, so same-ground neighbours always continue each other)
  const sample = (t: Tex, x: number, y: number, o: number) => { const i = (((y % t.h) * t.w) + (x % t.w)) * 4; d[o] = t.d[i]; d[o + 1] = t.d[i + 1]; d[o + 2] = t.d[i + 2]; d[o + 3] = 255; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = (y * W + x) * 4; const g = GROUNDS[kind[y * W + x]];
    sample(g === 'grass' ? tex.grass : g === 'path' ? tex.path : g === 'stone' ? tex.stone : tex.water[inp.waterPhase ?? 0], x, y, o);
  }
  // 3. grass patches: soft blobs of the other grass textures, so open meadow does not read as one repeated tile
  for (let ty = 0; ty < rows; ty++) for (let tx = 0; tx < cols; tx++) {
    if (gAt(tx, ty) !== 'grass' || hash(tx, ty, seed + 9) > 0.38 || !tex.patches.length) continue;
    const p = tex.patches[Math.floor(hash(tx, ty, seed + 10) * tex.patches.length)];
    const cx = tx * T + T / 2 + (hash(tx, ty, seed + 11) - 0.5) * 12, cy = ty * T + T / 2 + (hash(tx, ty, seed + 12) - 0.5) * 12;
    for (let y = Math.max(0, Math.floor(cy - 18)); y < Math.min(H, Math.ceil(cy + 18)); y++) for (let x = Math.max(0, Math.floor(cx - 18)); x < Math.min(W, Math.ceil(cx + 18)); x++) {
      if (kind[y * W + x] !== 0) continue;
      const rr = 12 + 6 * noise(x, y, 5, seed + 13); if (Math.hypot(x - cx, y - cy) > rr) continue;
      sample(p, x, y, (y * W + x) * 4);
    }
  }
  // 4. outlines: the higher ground's boundary pixels (path, stone) darken by a quarter
  const k = (x: number, y: number) => (x < 0 || y < 0 || x >= W || y >= H ? -1 : kind[y * W + x]);
  const outline: number[] = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const me = kind[y * W + x]; if (me !== 1 && me !== 2) continue;
    for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = k(x + ax, y + ay); if (n >= 0 && n < me) { outline.push(y * W + x); break; } }
  }
  for (const i of outline) { const o = i * 4; d[o] = d[o] * 0.74; d[o + 1] = d[o + 1] * 0.72; d[o + 2] = d[o + 2] * 0.7; }
  // 5. shore: land within three pixels of water becomes a mud bank (dark edge, textured body), water touching the bank gets a foam line
  const isWater = (x: number, y: number) => k(x, y) === 3;
  const bank: number[] = []; const foam: number[] = [];
  // only tiles next to a water tile can hold shore pixels: skip the (expensive) scan everywhere else
  const nearWater = (tx: number, ty: number) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (gAt(tx + dx, ty + dy) === 'water') return true; return false; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (isWater(x, y) || !nearWater((x / T) | 0, (y / T) | 0)) continue; let dm = 99;
    for (let dy = -3; dy <= 3 && dm > 1; dy++) for (let dx = -3; dx <= 3; dx++) { if (Math.abs(dx) + Math.abs(dy) > 3) continue; if (isWater(x + dx, y + dy)) { dm = Math.min(dm, Math.abs(dx) + Math.abs(dy)); } }
    if (dm <= 3) bank.push(y * W + x, dm);
  }
  for (let j = 0; j < bank.length; j += 2) {
    const i = bank[j], dm = bank[j + 1], x = i % W, y = (i / W) | 0; const o = i * 4;
    const c = dm === 1 ? BANK_DARK : (x + y + (hash(x, y, 3) > 0.7 ? 1 : 0)) % 2 ? BANK : [0x7a, 0x4d, 0x24];
    d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2];
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!isWater(x, y) || !nearWater((x / T) | 0, (y / T) | 0)) continue;
    let near = false; for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!isWater(x + ax, y + ay) && k(x + ax, y + ay) >= 0) near = true;
    if (near) foam.push((y * W + x) * 4);
  }
  const foamMask = new Uint8Array(W * H);
  for (const o of foam) { foamMask[o / 4] = 1; d[o] = d[o] * 0.35 + FOAM[0] * 0.65; d[o + 1] = d[o + 1] * 0.35 + FOAM[1] * 0.65; d[o + 2] = d[o + 2] * 0.35 + FOAM[2] * 0.65; }
  return { w: W, h: H, d, kind, foam: foamMask };
}

/** The same ground with the other water frame (only open water pixels change; banks, foam and land are shared). */
export function retargetWater(base: BakeOutput, water: Tex): Uint8ClampedArray {
  const d = new Uint8ClampedArray(base.d);
  for (let y = 0; y < base.h; y++) for (let x = 0; x < base.w; x++) {
    const p = y * base.w + x; if (base.kind[p] !== 3 || base.foam[p]) continue;
    const i = ((y % water.h) * water.w + (x % water.w)) * 4, o = p * 4; d[o] = water.d[i]; d[o + 1] = water.d[i + 1]; d[o + 2] = water.d[i + 2];
  }
  return d;
}

/** Ground of every tile: listed characters directly, anything else (a building's base, a mark) from its neighbours, defaulting to grass. */
export function groundGrid(rows: string[], map: Record<string, Ground>): Ground[] {
  const h = rows.length, w = rows[0].length; const out: (Ground | null)[] = new Array(w * h).fill(null);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out[y * w + x] = map[rows[y][x]] ?? null;
  const res: Ground[] = new Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const g = out[y * w + x]; if (g) { res[y * w + x] = g; continue; }
    const cnt: Record<string, number> = {};
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = out[(y + dy) * w + (x + dx)]; if (n && y + dy >= 0 && y + dy < h && x + dx >= 0 && x + dx < w) cnt[n] = (cnt[n] ?? 0) + 1; }
    const best = Object.entries(cnt).sort((a, b) => b[1] - a[1] || PRIO[a[0] as Ground] - PRIO[b[0] as Ground])[0];
    // a building or object stands on grass unless its neighbours say otherwise; never on water
    res[y * w + x] = best && best[0] !== 'water' ? (best[0] as Ground) : 'grass';
  }
  return res;
}
