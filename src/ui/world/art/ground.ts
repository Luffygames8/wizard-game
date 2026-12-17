/**
 * Terrain system: ground is generated from a few seamless base textures plus rules, never from one authored tile per transition case.
 *
 * For every ground type the baker builds a per-pixel signed distance field to that ground's tiles (chamfer transform), perturbs the boundary with
 * deterministic value noise and thresholds it. That gives organic, rounded, seamless edges for ANY layout (corners, 1-wide strips, junctions). Each ground
 * then gets its own authored edge treatment: path (tan grade, speckle, grass-rooted rim), stone (outline, moss), soil (furrows), water (shallow-to-deep
 * dither, flowing current, mud bank, foam). Pure functions over typed arrays: no DOM, deterministic, and region-based so a big map bakes in chunks
 * (a region bake is pixel-identical to the same region of a full bake, which the tests assert).
 */
import type { Ground } from './artMaps';
import { hash } from './artMaps';

export interface Tex { w: number; h: number; d: Uint8ClampedArray }
export interface TerrainTex { grass: Tex; path: Tex; stone: Tex; water: Tex; glint: Tex; shallow: Tex; patches: Tex[] }
export interface BakeInput { cols: number; rows: number; tile: number; ground: Ground[]; tex: TerrainTex; seed?: number }
export interface BakeOutput {
  /** pixel size of the baked region */
  w: number; h: number; d: Uint8ClampedArray;
  /** ground kind of every pixel (index into GROUNDS) */
  kind: Uint8Array;
  /** for water pixels: pixels from the shore (0 = not water); foam pixels are listed in `foam` and do not animate */
  depth: Float32Array; foam: Uint8Array;
}

export const GROUNDS: Ground[] = ['grass', 'soil', 'path', 'stone', 'water'];
export const FLOW_PHASES = 4;
const PRIO: Record<Ground, number> = { grass: 0, soil: 1, path: 2, stone: 3, water: 4 };
const K = (g: Ground) => GROUNDS.indexOf(g);
const WATER = K('water');

/** Smooth value noise in [0,1], lattice every `cell` pixels (world coordinates, so regions agree). */
function vn(x: number, y: number, cell: number, n: number) {
  const gx = Math.floor(x / cell), gy = Math.floor(y / cell), fx = x / cell - gx, fy = y / cell - gy;
  const s = (t: number) => t * t * (3 - 2 * t);
  const a = hash(gx, gy, n), b = hash(gx + 1, gy, n), c = hash(gx, gy + 1, n), d = hash(gx + 1, gy + 1, n);
  const u = s(fx), v = s(fy); return a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v;
}
/** Chamfer 3-4 distance (in pixels) from every pixel to the nearest pixel where `set` is 1. */
function chamfer(set: Uint8Array, w: number, h: number): Float32Array {
  const INF = 1e9; const d = new Float32Array(w * h);
  for (let i = 0; i < d.length; i++) d[i] = set[i] ? 0 : INF;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; let v = d[i]; if (v === 0) continue;
    if (x > 0) v = Math.min(v, d[i - 1] + 3); if (y > 0) { v = Math.min(v, d[i - w] + 3); if (x > 0) v = Math.min(v, d[i - w - 1] + 4); if (x < w - 1) v = Math.min(v, d[i - w + 1] + 4); }
    d[i] = v;
  }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) {
    const i = y * w + x; let v = d[i]; if (v === 0) continue;
    if (x < w - 1) v = Math.min(v, d[i + 1] + 3); if (y < h - 1) { v = Math.min(v, d[i + w] + 3); if (x < w - 1) v = Math.min(v, d[i + w + 1] + 4); if (x > 0) v = Math.min(v, d[i + w - 1] + 4); }
    d[i] = v;
  }
  for (let i = 0; i < d.length; i++) d[i] = d[i] / 3;
  return d;
}

const lum = (r: number, g: number, b: number) => 0.3 * r + 0.59 * g + 0.11 * b;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const BANK = [0x8b, 0x5a, 0x2b], BANK_DARK = [0x4f, 0x30, 0x18], FOAM = [0xe8, 0xf6, 0xff];

/** Bake the tiles [tx0, tx0+tw) x [ty0, ty0+th) (clamped to the map) for one water flow phase. The result covers exactly those tiles. */
export function bakeRegion(inp: BakeInput, tx0: number, ty0: number, tw: number, th: number, phase = 0): BakeOutput {
  const { cols, rows, tile: T, tex } = inp; const seed = inp.seed ?? 7;
  tw = Math.min(tw, cols - tx0); th = Math.min(th, rows - ty0);
  const gAt = (tx: number, ty: number): Ground => inp.ground[Math.min(rows - 1, Math.max(0, ty)) * cols + Math.min(cols - 1, Math.max(0, tx))];
  // work on a window one tile larger on every side, so distances and patches near the region's edge agree with the neighbouring region
  const M = 1, ww = (tw + 2 * M) * T, wh = (th + 2 * M) * T, ox = (tx0 - M) * T, oy = (ty0 - M) * T;
  const tileG = (x: number, y: number) => gAt(Math.floor((ox + x) / T), Math.floor((oy + y) / T));
  // 1. nested land masks (prio >= p, water excluded) and the water mask, as signed distances
  const sdOf = (member: Uint8Array) => { const out = chamfer(member, ww, wh); const inv = new Uint8Array(member.length); for (let i = 0; i < inv.length; i++) inv[i] = member[i] ? 0 : 1; const ins = chamfer(inv, ww, wh); for (let i = 0; i < out.length; i++) if (member[i]) out[i] = -ins[i]; return out; };
  const gp = new Int8Array(ww * wh);
  for (let y = 0; y < wh; y++) for (let x = 0; x < ww; x++) gp[y * ww + x] = PRIO[tileG(x, y)];
  const nz = new Float32Array(ww * wh);
  for (let y = 0; y < wh; y++) for (let x = 0; x < ww; x++) nz[y * ww + x] = 2 * (0.6 * vn(ox + x, oy + y, 7, seed) + 0.4 * vn(ox + x, oy + y, 3, seed + 1)) - 1;
  const kind = new Uint8Array(ww * wh);
  for (const p of [1, 2, 3]) {
    const mem = new Uint8Array(ww * wh); for (let i = 0; i < mem.length; i++) mem[i] = gp[i] >= p && gp[i] < 4 ? 1 : 0;
    const sd = sdOf(mem);
    for (let i = 0; i < kind.length; i++) if (sd[i] < 1.0 + 4.6 * nz[i]) kind[i] = Math.max(kind[i], p);   // shared bias/amplitude: nested boundaries coincide, no halos
  }
  { // water: its own, rougher shoreline
    const mem = new Uint8Array(ww * wh); for (let i = 0; i < mem.length; i++) mem[i] = gp[i] === 4 ? 1 : 0; const sd = sdOf(mem);
    for (let i = 0; i < kind.length; i++) if (sd[i] < 0.4 + 3.4 * nz[i]) kind[i] = WATER;
  }
  // 2. one majority pass removes single-pixel speckle
  const sm = new Uint8Array(kind); const cnt = new Uint8Array(GROUNDS.length);
  for (let y = 1; y < wh - 1; y++) for (let x = 1; x < ww - 1; x++) {
    cnt.fill(0); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) cnt[kind[(y + dy) * ww + x + dx]]++;
    let best = kind[y * ww + x]; for (let k = 0; k < cnt.length; k++) if (cnt[k] >= 6 && cnt[k] > cnt[best]) best = k; sm[y * ww + x] = best;
  }
  // 3. distances used by the edge treatments, measured on the final kinds
  const isW = new Uint8Array(ww * wh), notW = new Uint8Array(ww * wh); for (let i = 0; i < sm.length; i++) { isW[i] = sm[i] === WATER ? 1 : 0; notW[i] = 1 - isW[i]; }
  const toWater = chamfer(isW, ww, wh), shore = chamfer(notW, ww, wh);
  const edgeOf = (k: number) => { const m = new Uint8Array(ww * wh); for (let i = 0; i < m.length; i++) m[i] = sm[i] !== k ? 1 : 0; return chamfer(m, ww, wh); };   // depth inside ground k
  const inPath = edgeOf(K('path')), inStone = edgeOf(K('stone')), inSoil = edgeOf(K('soil'));
  // 4. paint
  const W = tw * T, H = th * T; const d = new Uint8ClampedArray(W * H * 4); const okind = new Uint8Array(W * H); const depth = new Float32Array(W * H); const foam = new Uint8Array(W * H);
  const smp = (t: Tex, wx: number, wy: number) => { const i = ((((wy % t.h) + t.h) % t.h) * t.w + (((wx % t.w) + t.w) % t.w)) * 4; return [t.d[i], t.d[i + 1], t.d[i + 2]]; };
  const put = (o: number, c: number[]) => { d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255; };
  const mix = (a: number[], b: number[], t: number) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const patchAt = (wx: number, wy: number): number[] | null => {
    if (!tex.patches.length) return null; const tx = Math.floor(wx / T), ty = Math.floor(wy / T);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const x = tx + dx, y = ty + dy; if (x < 0 || y < 0 || x >= cols || y >= rows || gAt(x, y) !== 'grass' || hash(x, y, seed + 9) > 0.34) continue;
      const cx = x * T + T / 2 + (hash(x, y, seed + 11) - 0.5) * 12, cy = y * T + T / 2 + (hash(x, y, seed + 12) - 0.5) * 12;
      if (Math.hypot(wx - cx, wy - cy) > 11 + 6 * vn(wx, wy, 5, seed + 13)) continue;
      return smp(tex.patches[Math.floor(hash(x, y, seed + 10) * tex.patches.length)], wx, wy);
    }
    return null;
  };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const wi = (y + M * T) * ww + x + M * T; const wx = tx0 * T + x, wy = ty0 * T + y; const k = sm[wi]; const o = (y * W + x) * 4; const g = GROUNDS[k];
    okind[y * W + x] = k; const lf = vn(wx, wy, 24, seed + 20), h = hash(wx, wy, seed + 30);
    let c: number[];
    if (g === 'grass') {
      c = patchAt(wx, wy) ?? smp(tex.grass, wx, wy);
      const v = 0.95 + 0.1 * lf; c = [c[0] * v, c[1] * v, c[2] * v];
      const dl = Math.min(toWater[wi], 99); if (dl > 3.4 && dl < 6.5 && h > 0.88) c = mix(c, [0x3f, 0x7a, 0x34], 0.6);   // reeds and darker turf at the bank
    } else if (g === 'path') {
      const t0 = smp(tex.path, wx, wy); const l = lum(t0[0], t0[1], t0[2]); const tan = [l * 1.14, l * 1.0, l * 0.76];
      c = mix(t0, tan, 0.58); const v = 0.86 + 0.2 * lf; c = [c[0] * v, c[1] * v, c[2] * v];
      if (h > 0.993) c = [128, 118, 104]; else if (h > 0.985) c = [c[0] * 0.78, c[1] * 0.78, c[2] * 0.78]; else if (h < 0.006) c = [c[0] * 1.12, c[1] * 1.1, c[2] * 1.05];
      const di = inPath[wi]; if (di < 1.2) c = [c[0] * 0.7, c[1] * 0.72, c[2] * 0.6]; else if (di < 3.2 && h > 0.45) c = [c[0] * 0.9, c[1] * 0.93, c[2] * 0.82];
    } else if (g === 'stone') {
      c = smp(tex.stone, wx, wy); const di = inStone[wi];
      if (di < 1.2) c = [c[0] * 0.68, c[1] * 0.68, c[2] * 0.66]; else if (di < 3.5 && h > 0.72) c = mix(c, [0x5a, 0x8a, 0x3c], 0.45);
    } else if (g === 'soil') {
      const t0 = smp(tex.path, wx, wy); const l = lum(t0[0], t0[1], t0[2]); c = [l * 0.78, l * 0.54, l * 0.35];
      const row = ((wy % 8) + 8) % 8; if (row < 2 && hash(Math.floor(wx / 6), Math.floor(wy / 8), seed + 40) > 0.2) c = [c[0] * 0.72, c[1] * 0.72, c[2] * 0.72]; else if (row === 3) c = [c[0] * 1.18, c[1] * 1.15, c[2] * 1.1];
      const di = inSoil[wi]; if (di < 1.2) c = [c[0] * 0.7, c[1] * 0.7, c[2] * 0.7];
    } else { c = [0, 0, 0]; }
    if (g === 'water') { depth[y * W + x] = Math.min(26, Math.max(1, shore[wi])); }   // capped: farther than the window margin cannot be measured exactly
    else {
      const dw = toWater[wi];
      if (dw <= 4.6) { // bank: mud band with a dark rim at the waterline and tufts of turf on the outer edge
        c = dw < 1.4 ? BANK_DARK : (hash(wx, wy, seed + 50) > 0.72 ? [0x74, 0x4a, 0x24] : BANK);
        if (dw > 3.2 && h > 0.5) c = smp(tex.grass, wx, wy);
        if (dw < 2.2 && hash(wx >> 1, wy >> 1, seed + 60) > 0.93) c = [0x8c, 0x88, 0x80];   // pebbles on the shore
      }
    }
    if (g !== 'water') put(o, c); else { put(o, [0, 0, 0]); }
  }
  const out: BakeOutput = { w: W, h: H, d, kind: okind, depth, foam };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (okind[y * W + x] === WATER) { const wi = (y + M * T) * ww + x + M * T; if (shore[wi] <= 1.3) foam[y * W + x] = 1; }
  repaintWater(out, inp, tx0, ty0, phase);
  return out;
}

/** (Re)paint only the open-water pixels for a flow phase: shallow-to-deep dither, current scrolling along +y, glints. Foam and land are untouched. */
export function repaintWater(out: BakeOutput, inp: BakeInput, tx0: number, ty0: number, phase: number) {
  const { tex, tile: T } = inp; const seed = inp.seed ?? 7; const W = out.w, H = out.h; const d = out.d; const sh = (phase * 8) | 0;
  const smp = (t: Tex, wx: number, wy: number) => { const i = ((((wy % t.h) + t.h) % t.h) * t.w + (((wx % t.w) + t.w) % t.w)) * 4; return [t.d[i], t.d[i + 1], t.d[i + 2]]; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const p = y * W + x; if (out.kind[p] !== WATER) continue; const o = p * 4; const wx = tx0 * T + x, wy = ty0 * T + y;
    if (out.foam[p]) { const b = smp(tex.water, wx, wy); /* foam does not flow */ d[o] = b[0] * 0.35 + FOAM[0] * 0.65; d[o + 1] = b[1] * 0.35 + FOAM[1] * 0.65; d[o + 2] = b[2] * 0.35 + FOAM[2] * 0.65; d[o + 3] = 255; continue; }
    const dep = out.depth[p]; const s = Math.max(0, 1 - (dep - 1.3) / 6.5);   // 1 at the shore, 0 from about 8 px out
    let c = smp(tex.water, wx, wy - sh);
    if (s > 0 && BAYER[(y & 3) * 4 + (x & 3)] / 16 < s * 0.9) c = smp(tex.shallow, wx, wy - sh);
    else { const g = smp(tex.glint, wx, wy - sh); if (lum(g[0], g[1], g[2]) > lum(c[0], c[1], c[2]) + 34) c = g; }
    if (dep > 18) { const v = 0.9 + 0.1 * Math.max(0, 1 - (dep - 18) / 14); c = [c[0] * v, c[1] * v, c[2] * v]; }
    if (hash(wx, wy - sh, seed + 70) > 0.997) c = [235, 248, 255];
    d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
  }
}

/** The whole map in one go (tests, small maps). */
export function bakeGround(inp: BakeInput, phase = 0): BakeOutput { return bakeRegion(inp, 0, 0, inp.cols, inp.rows, phase); }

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
    res[y * w + x] = best && best[0] !== 'water' ? (best[0] as Ground) : 'grass';   // a building or object stands on land, never on water
  }
  return res;
}
