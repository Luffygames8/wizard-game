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
import { hash } from './hash';

export interface Tex { w: number; h: number; d: Uint8ClampedArray }
/**
 * The texture families (each a list of interchangeable seamless variants at one art pixel per logical pixel; their periods differ, so each is sampled with
 * its own wrap). `stone` is indexed by the tile variant: 0 weathered cobblestone, 1 flagstone, 2 decorative paving. `soil` : 0 plain, 1 furrows running
 * east-west, 2 furrows running north-south.
 */
export interface TerrainTex { grass: Tex[]; meadow: Tex[]; shade: Tex[]; path: Tex[]; worn: Tex[]; stone: Tex[]; soil: Tex[]; deep: Tex[]; shallow: Tex[]; bank: Tex[] }
export interface ShadeSpot { x: number; y: number; r: number }
/**
 * EXPERIMENTAL (plaza lab, not used by any shipped map): an analytic ground shape in MAP PIXELS, painted over the tile materials before the baker rounds and textures
 * the edges. `disc`: every pixel whose centre is within `r` of (cx, cy). `ring`: within [r, r1]. Pure geometry, so chunk bakes agree on shared pixels with no extra state.
 * Collision never reads this: the tile grid stays the walkable authority.
 */
export interface GroundShape { kind: 'disc' | 'ring'; cx: number; cy: number; r: number; r1?: number; /** water is excluded: the window margin is chosen from water TILES, so a water shape would break chunk agreement */ ground: Exclude<Ground, 'water'> }
export interface BakeInput {
  cols: number; rows: number; tile: number; ground: Ground[]; tex: TerrainTex; seed?: number;
  /** analytic shapes painted over the tile materials (experimental; absent for every shipped map, which then bakes exactly as before) */
  shapes?: GroundShape[];
  /** per-tile material variant (stone family, soil furrow direction); missing = 0 */
  variant?: Uint8Array;
  /** places where tall things shade the grass (tree canopies), in map pixels */
  shade?: ShadeSpot[];
  /** per-tile collision (1 = blocked) and tiles reserved for built things (bridge, mill wheel): shoreline decoration respects both */
  solid?: Uint8Array; reserve?: Uint8Array;
}
export interface BakeOutput {
  /** pixel size of the baked region */
  w: number; h: number; d: Uint8ClampedArray;
  /** ground kind of every pixel (index into GROUNDS) */
  kind: Uint8Array;
  /** for water pixels: pixels from the shore (0 = not water) */
  depth: Float32Array; foam: Uint8Array;
  /** for land pixels: pixels from the water's edge, capped at 15 (0 for water) */
  land: Uint8Array;
}

export const GROUNDS: Ground[] = ['grass', 'soil', 'path', 'stone', 'water'];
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
void vn;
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
/** Separable box blur (radius r, clamped at the borders). Smoothing a signed distance field rounds its contour: a one-tile step becomes a gentle bend. */
function boxBlur(a: Float32Array, w: number, h: number, r: number): Float32Array {
  const tmp = new Float32Array(a.length), out = new Float32Array(a.length), k = 2 * r + 1;
  for (let y = 0; y < h; y++) { let s = 0; for (let x = -r; x <= r; x++) s += a[y * w + Math.min(w - 1, Math.max(0, x))]; for (let x = 0; x < w; x++) { tmp[y * w + x] = s / k; s += a[y * w + Math.min(w - 1, x + r + 1)] - a[y * w + Math.max(0, x - r)]; } }
  for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y <= r; y++) s += tmp[Math.min(h - 1, Math.max(0, y)) * w + x]; for (let y = 0; y < h; y++) { out[y * w + x] = s / k; s += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x]; } }
  return out;
}

const lum = (r: number, g: number, b: number) => 0.3 * r + 0.59 * g + 0.11 * b;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const BANK = [0x8b, 0x5a, 0x2b], BANK_MID = [0x74, 0x4a, 0x24], BANK_DARK = [0x4f, 0x30, 0x18], FOAM = [0xe8, 0xf6, 0xff], PEBBLE = [0x8c, 0x88, 0x80];

/** Value noise sampled on a lattice once per region (cell px), so per-pixel noise costs two lookups instead of four hashes. Returns a function of window pixel coordinates. */
function noiseGrid(ox: number, oy: number, w: number, h: number, cell: number, n: number) {
  const gx0 = Math.floor(ox / cell), gy0 = Math.floor(oy / cell), gw = Math.ceil(w / cell) + 2, gh = Math.ceil(h / cell) + 2; const g = new Float32Array(gw * gh);
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) g[y * gw + x] = hash(gx0 + x, gy0 + y, n);
  return (x: number, y: number) => {
    const fx = (ox + x) / cell - gx0, fy = (oy + y) / cell - gy0, ix = Math.floor(fx), iy = Math.floor(fy), u = fx - ix, v = fy - iy, su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v); const i = iy * gw + ix;
    return (g[i] * (1 - su) + g[i + 1] * su) * (1 - sv) + (g[i + gw] * (1 - su) + g[i + gw + 1] * su) * sv;
  };
}

/** Bake the tiles [tx0, tx0+tw) x [ty0, ty0+th) (clamped to the map). The result covers exactly those tiles. Static only: water motion is a separate layer. */
export function bakeRegion(inp: BakeInput, tx0: number, ty0: number, tw: number, th: number): BakeOutput {
  const { cols, rows, tile: T, tex } = inp; const seed = inp.seed ?? 7;
  tw = Math.min(tw, cols - tx0); th = Math.min(th, rows - ty0);
  const tcl = (tx: number, ty: number) => Math.min(rows - 1, Math.max(0, ty)) * cols + Math.min(cols - 1, Math.max(0, tx));
  const gAt = (tx: number, ty: number): Ground => inp.ground[tcl(tx, ty)];
  // work on a window two tiles larger on every side, so distances and patches near the region's edge agree with the neighbouring region
  // Window margin: 2 tiles when water lies within 2 tiles of the region (the water mask and the distance passes that follow reach ~60 px), otherwise 1 tile. Exact, not an
  // approximation: without water in the 2-tile ring nothing water-related can reach the region, and every other effect reaches under 32 px. Chunks without nearby water bake ~35% cheaper.
  let M = 1; for (let ty = ty0 - 2; ty < ty0 + th + 2 && M === 1; ty++) for (let tx = tx0 - 2; tx < tx0 + tw + 2; tx++) if (gAt(tx, ty) === 'water') { M = 2; break; }
  const ww = (tw + 2 * M) * T, wh = (th + 2 * M) * T, ox = (tx0 - M) * T, oy = (ty0 - M) * T, N = ww * wh;
  const gp = new Int8Array(N); const present = [false, false, false, false, false];
  for (let ty = 0; ty < th + 2 * M; ty++) for (let tx = 0; tx < tw + 2 * M; tx++) {
    const pr = PRIO[gAt(tx0 - M + tx, ty0 - M + ty)]; present[pr] = true;
    for (let y = ty * T; y < (ty + 1) * T; y++) gp.fill(pr, y * ww + tx * T, y * ww + (tx + 1) * T);
  }
  if (inp.shapes?.length) {
    for (const sh of inp.shapes) {
      const pr = PRIO[sh.ground], r0 = sh.r * sh.r, r1 = (sh.r1 ?? sh.r) ** 2, reach = (sh.kind === 'disc' ? sh.r : (sh.r1 ?? sh.r)) + 1;
      if (sh.cx + reach < ox || sh.cx - reach > ox + ww || sh.cy + reach < oy || sh.cy - reach > oy + wh) continue;   // wholly outside this window
      for (let y = 0; y < wh; y++) { const dy = oy + y + 0.5 - sh.cy; for (let x = 0; x < ww; x++) {
        const dx = ox + x + 0.5 - sh.cx, d2 = dx * dx + dy * dy;
        if (sh.kind === 'disc' ? d2 <= r0 : d2 >= r0 && d2 <= r1) { gp[y * ww + x] = pr; present[pr] = true; }
      } }
    }
  }
  const sdOf = (member: Uint8Array) => { const out = chamfer(member, ww, wh); const inv = new Uint8Array(N); for (let i = 0; i < N; i++) inv[i] = member[i] ? 0 : 1; const ins = chamfer(inv, ww, wh); for (let i = 0; i < N; i++) if (member[i]) out[i] = -ins[i]; return out; };
  const n7 = noiseGrid(ox, oy, ww, wh, 7, seed), n3 = noiseGrid(ox, oy, ww, wh, 3, seed + 1), n26 = noiseGrid(ox, oy, ww, wh, 26, seed + 2);
  const nz = new Float32Array(N); for (let y = 0; y < wh; y++) for (let x = 0; x < ww; x++) nz[y * ww + x] = 2 * (0.6 * n7(x, y) + 0.4 * n3(x, y)) - 1;
  const kind = new Uint8Array(N);
  // 1. nested land masks (prio >= p, water excluded) and the water mask; a level is skipped when the window holds none of that ground
  for (const p of [1, 2, 3]) {
    if (!present.slice(p, 4).some(Boolean)) continue;
    const mem = new Uint8Array(N); for (let i = 0; i < N; i++) mem[i] = gp[i] >= p && gp[i] < 4 ? 1 : 0;
    // opening: erode by R then dilate by R (+ bias and noise), which rounds convex corners with radius ~R and leaves concave ones; shared by all levels, so nested boundaries coincide (no halos)
    // erosion needs only the distance to the nearest non-member (a pixel survives when that exceeds R), so one chamfer pass instead of the two a signed distance takes
    const R = 5; const inv = new Uint8Array(N); for (let i = 0; i < N; i++) inv[i] = mem[i] ? 0 : 1; const ins = chamfer(inv, ww, wh); const er = new Uint8Array(N); for (let i = 0; i < N; i++) er[i] = mem[i] && ins[i] > R ? 1 : 0; const dE = chamfer(er, ww, wh);
    for (let i = 0; i < N; i++) if (dE[i] < R + 1.0 + 4.6 * nz[i]) kind[i] = Math.max(kind[i], p);
  }
  if (present[4]) {
    // water: the signed distance to the water tiles is clamped and blurred (rounds every corner and turns a one-tile step into a bend), then thresholded with
    // low-frequency noise so the banks meander instead of following the tile grid. The distance passes that follow (depth to 26 px, bank band to ~14 px) read the water mask, so the 2-tile (64 px) margin must hold clamp + blur + those reaches: chunks then agree exactly (tested at unaligned offsets).
    const mem = new Uint8Array(N); for (let i = 0; i < N; i++) mem[i] = gp[i] === 4 ? 1 : 0; const sd = sdOf(mem); for (let i = 0; i < N; i++) sd[i] = Math.max(-16, Math.min(16, sd[i]));
    // the blur runs on a half-resolution copy (radius 8 there = 16 px here): a quarter of the work, and a smooth field loses nothing to it
    const hw = ww >> 1, hh = wh >> 1, half = new Float32Array(hw * hh); for (let y = 0; y < hh; y++) for (let x = 0; x < hw; x++) { const i = 2 * y * ww + 2 * x; half[y * hw + x] = (sd[i] + sd[i + 1] + sd[i + ww] + sd[i + ww + 1]) * 0.25; }
    const bh = boxBlur(half, hw, hh, 8);
    for (let y = 0; y < wh; y++) { const fy = Math.min(hh - 1.001, Math.max(0, (y - 0.5) / 2)), iy = Math.floor(fy), vy = fy - iy; for (let x = 0; x < ww; x++) {
      const fx = Math.min(hw - 1.001, Math.max(0, (x - 0.5) / 2)), ix = Math.floor(fx), vx = fx - ix, j = iy * hw + ix;
      const bl = (bh[j] * (1 - vx) + bh[j + 1] * vx) * (1 - vy) + (bh[j + hw] * (1 - vx) + bh[j + hw + 1] * vx) * vy; const i = y * ww + x;
      if (bl < 1.5 + 8 * (n26(x, y) - 0.5) + 2.2 * nz[i]) kind[i] = WATER;
    } }
  }
  // 2. one majority pass removes single-pixel speckle (only where something other than grass exists)
  let sm = kind;
  if (present.slice(1).some(Boolean)) {
    sm = new Uint8Array(kind); const cnt = new Uint8Array(GROUNDS.length);
    for (let y = 1; y < wh - 1; y++) for (let x = 1; x < ww - 1; x++) {
      const k0 = kind[y * ww + x]; cnt.fill(0); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) cnt[kind[(y + dy) * ww + x + dx]]++;
      if (cnt[k0] >= 6) continue; let best = k0; for (let k = 0; k < cnt.length; k++) if (cnt[k] >= 6 && cnt[k] > cnt[best]) best = k; sm[y * ww + x] = best;
    }
  }
  // 3. distances used by the edge treatments, measured on the final kinds (skipped for grounds that are absent)
  const FAR: Float32Array = new Float32Array(N).fill(99);
  let toWater: Float32Array = FAR, shore: Float32Array = FAR;
  if (present[4]) { const isW = new Uint8Array(N), notW = new Uint8Array(N); for (let i = 0; i < N; i++) { isW[i] = sm[i] === WATER ? 1 : 0; notW[i] = 1 - isW[i]; } toWater = chamfer(isW, ww, wh); shore = chamfer(notW, ww, wh); }
  const edgeOf = (k: number, on: boolean): Float32Array => { if (!on) return FAR; const m = new Uint8Array(N); for (let i = 0; i < N; i++) m[i] = sm[i] !== k ? 1 : 0; return chamfer(m, ww, wh); };   // depth inside ground k
  const inPath = edgeOf(2, present[2]), inStone = edgeOf(3, present[3]), inSoil = edgeOf(1, present[1]);
  // per-tile variant lookup: a pixel takes the variant of the tile it belongs to; one spilling into a neighbour tile (rounded edges) takes the nearest tile of its own ground
  const vtab = (g: number) => { const tab = new Uint8Array((tw + 2 * M) * (th + 2 * M)); for (let ty = 0; ty < th + 2 * M; ty++) for (let tx = 0; tx < tw + 2 * M; tx++) { const wx = tx0 - M + tx, wy = ty0 - M + ty; let best = 0, bd = 9; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const q = tcl(wx + dx, wy + dy); if (PRIO[inp.ground[q]] !== g) continue; const dd = Math.abs(dx) + Math.abs(dy) * 1.01; if (dd < bd) { bd = dd; best = inp.variant?.[q] ?? 0; } } tab[ty * (tw + 2 * M) + tx] = best; } return tab; };
  const stoneV = present[3] ? vtab(3) : null, soilV = present[1] ? vtab(1) : null;
  const tstride = tw + 2 * M;
  // 4. shade spots in this window
  const spots = (inp.shade ?? []).filter(s => s.x + s.r >= ox && s.x - s.r < ox + ww && s.y + s.r >= oy && s.y - s.r < oy + wh);
  // 5. paint (scalar colour maths: no per-pixel allocations)
  const W = tw * T, H = th * T;
  const nlf = noiseGrid(tx0 * T, ty0 * T, W, H, 24, seed + 20), zg = noiseGrid(tx0 * T, ty0 * T, W, H, 70, seed + 21), zm = noiseGrid(tx0 * T, ty0 * T, W, H, 54, seed + 22), zp = noiseGrid(tx0 * T, ty0 * T, W, H, 64, seed + 23), zw = noiseGrid(tx0 * T, ty0 * T, W, H, 60, seed + 24), nw = noiseGrid(tx0 * T, ty0 * T, W, H, 20, seed + 25);
  const d = new Uint8ClampedArray(W * H * 4); const okind = new Uint8Array(W * H); const depth = new Float32Array(W * H); const foam = new Uint8Array(W * H); const land = new Uint8Array(W * H);
  const off = (t: Tex, wx: number, wy: number) => ((((wy % t.h) + t.h) % t.h) * t.w + (((wx % t.w) + t.w) % t.w)) * 4;
  /** Wheel ruts: only on straight road runs, and only along the road's own direction. Two lanes (or one on the near side of a wider road), broken by low-frequency gaps. */
  const isP = (tx: number, ty: number) => inp.ground[tcl(tx, ty)] === 'path';
  const rutAt = (wx: number, wy: number) => {
    const tx = Math.floor(wx / T), ty = Math.floor(wy / T); const e = isP(tx + 1, ty), w2 = isP(tx - 1, ty), n = isP(tx, ty - 1), s = isP(tx, ty + 1); const lx = wx - tx * T, ly = wy - ty * T;
    const hor = e && w2 && !(n && s), ver = n && s && !(e && w2); if (!hor && !ver) return false;
    const along = hor ? wx : wy, across = hor ? ly : lx, lane = hor ? (n ? 1 : s ? 2 : 0) : (w2 ? 1 : e ? 2 : 0);
    const inLane = lane === 0 ? (across >= 9 && across <= 10) || (across >= 21 && across <= 22) : lane === 1 ? across >= 7 && across <= 8 : across >= 24 && across <= 25;
    return inLane && hash(Math.floor(along / 9), hor ? ty : tx, seed + 80) > 0.28;
  };
  /** zone-chosen variant: low-frequency noise stretched to the list, with an ordered-dither band so zone borders are organic, never a straight seam */
  const pick = (list: Tex[], z: number, bay: number) => list[Math.max(0, Math.min(list.length - 1, Math.floor(((z - 0.5) * 2.4 + 0.5) * list.length + (bay - 0.5) * 0.5)))];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const wi = (y + M * T) * ww + x + M * T; const wx = tx0 * T + x, wy = ty0 * T + y; const k = sm[wi]; const p = y * W + x, o = p * 4; okind[p] = k;
    const h = hash(wx, wy, seed + 30); const bay = BAYER[(wy & 3) * 4 + (wx & 3)] / 15; let r = 0, g = 0, b = 0;
    const dw = toWater[wi];
    if (k === WATER) {
      const dep = Math.min(26, Math.max(1, shore[wi])); depth[p] = dep; d[o + 3] = 255;
      // stationary bed and depth colouring: the deep texture chosen by zone, shading to the shallow texture towards the bank (ordered dither over ~11 px), a little sediment from the bank earth
      const dt = pick(tex.deep, zw(x, y), bay), i = off(dt, wx, wy); r = dt.d[i]; g = dt.d[i + 1]; b = dt.d[i + 2];
      const s = Math.max(0, 1 - (dep - 1.2) / 11); if (s > 0 && bay < s * 0.95) { const st = pick(tex.shallow, zw(x, y), bay), j = off(st, wx, wy); r = st.d[j]; g = st.d[j + 1]; b = st.d[j + 2]; }
      if (s > 0.35) { const be = tex.bank[0], j = off(be, wx, wy); const m = (s - 0.35) * 0.3; r += (be.d[j] * 0.8 - r) * m; g += (be.d[j + 1] * 0.8 - g) * m; b += (be.d[j + 2] * 0.8 - b) * m; }
      if (dep > 16) { const v = 0.92 + 0.08 * Math.max(0, 1 - (dep - 16) / 10); r *= v; g *= v; b *= v; }
      if (shore[wi] <= 1.3) { foam[p] = 1; if (h > 0.35) { r = r * 0.45 + FOAM[0] * 0.55; g = g * 0.45 + FOAM[1] * 0.55; b = b * 0.45 + FOAM[2] * 0.55; } else { r *= 0.85; g *= 0.9; b *= 0.95; } }
      d[o] = r; d[o + 1] = g; d[o + 2] = b; continue;
    }
    if (dw <= 6.5) land[p] = Math.min(15, Math.round(dw)); else land[p] = 15;
    const lf = nlf(x, y);
    if (dw <= 11 + 3 * nw(x, y)) {   // bank: exposed wet earth, darkest at the waterline and drying outwards, then giving way to turf in a wide dithered edge
      const be = tex.bank[0], i = off(be, wx, wy); r = be.d[i]; g = be.d[i + 1]; b = be.d[i + 2];
      const wet = dw < 2 ? 0.55 : dw < 4.5 ? 0.72 : dw < 7 ? 0.86 : 0.97; r *= wet; g *= wet; b *= wet;
      const grassP = (dw - 6.5) / 5 + (h - 0.5) * 0.5;   // 0 at the water, 1 well inland
      if (dw > 6.5 && bay * 1.2 < grassP) { const gt = tex.grass[0], j = off(gt, wx, wy); r = gt.d[j]; g = gt.d[j + 1]; b = gt.d[j + 2]; }
      else if (dw < 2.6 && hash(wx >> 1, wy >> 1, seed + 60) > 0.93) { r = PEBBLE[0]; g = PEBBLE[1]; b = PEBBLE[2]; }
      d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 255; continue;
    }
    if (k === 0) {
      let t = pick(tex.grass, zg(x, y), bay);
      const zmv = zm(x, y); if (tex.meadow.length && zmv > 0.6 + (bay - 0.5) * 0.12) t = pick(tex.meadow, zg(x, y), bay);
      if (spots.length) { let sd = 9; for (const s of spots) { const q = Math.hypot(wx - s.x, wy - s.y) / s.r; if (q < sd) sd = q; } const sv = Math.max(0, Math.min(1, (1 - sd) * 1.5)); if (sv > 0 && bay < sv * 0.9 && tex.shade.length) t = pick(tex.shade, zg(x, y), bay); }
      const i = off(t, wx, wy); const v = 0.97 + 0.06 * lf; r = t.d[i] * v; g = t.d[i + 1] * v; b = t.d[i + 2] * v;
      if (dw > 12 && dw < 15 && h > 0.9) { r = r * 0.6 + 0x3f * 0.4; g = g * 0.6 + 0x7a * 0.4; b = b * 0.6 + 0x34 * 0.4; }   // darker, damper turf behind the bank
    } else if (k === 2) {
      const di = inPath[wi]; let t = pick(tex.path, zp(x, y), bay);
      if (tex.worn.length && di > 7 && zp(x + 31, y + 17) > 0.42 + (bay - 0.5) * 0.2) t = pick(tex.worn, zp(x, y), bay);   // the trodden middle of a road
      const i = off(t, wx, wy); r = t.d[i]; g = t.d[i + 1]; b = t.d[i + 2]; const v = 0.95 + 0.1 * lf; r *= v; g *= v; b *= v;
      if (h > 0.996) { r = 128; g = 118; b = 104; } else if (h > 0.99) { r *= 0.8; g *= 0.8; b *= 0.8; }
      if (di > 3.5 && rutAt(wx, wy)) { r *= 0.86; g *= 0.85; b *= 0.8; }
      if (di < 1.2) { r *= 0.78; g *= 0.78; b *= 0.72; } else if (di < 3.2 && h > 0.45) { r *= 0.92; g *= 0.94; b *= 0.88; }
    } else if (k === 3) {
      const v = stoneV![((Math.floor(wy / T) - (ty0 - M)) * tstride) + (Math.floor(wx / T) - (tx0 - M))] ?? 0; const fam = tex.stone[Math.min(v, tex.stone.length - 1)];
      const i = off(fam, wx, wy); r = fam.d[i]; g = fam.d[i + 1]; b = fam.d[i + 2]; const di = inStone[wi];
      if (di < 1.2) { r *= 0.7; g *= 0.7; b *= 0.68; } else if (di < 3.5 && h > 0.72) { r = r * 0.6 + 0x5a * 0.4; g = g * 0.6 + 0x8a * 0.4; b = b * 0.6 + 0x3c * 0.4; }
    } else {
      const v = soilV![((Math.floor(wy / T) - (ty0 - M)) * tstride) + (Math.floor(wx / T) - (tx0 - M))] ?? 0; const t = tex.soil[Math.min(v, tex.soil.length - 1)];
      const i = off(t, wx, wy); r = t.d[i]; g = t.d[i + 1]; b = t.d[i + 2];
      if (inSoil[wi] < 1.2) { r *= 0.72; g *= 0.72; b *= 0.72; }
    }
    d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 255;
  }
  return { w: W, h: H, d, kind: okind, depth, foam, land };
}

/** A cheap stand-in for a chunk that is still being baked (a few ms, no distance fields): every pixel takes the first texture of its tile's ground, with the tile's variant. Replaced by the real bake when it arrives. */
export function coarseRegion(inp: BakeInput, tx0: number, ty0: number, tw: number, th: number): Uint8ClampedArray {
  const { cols, rows, tile: T, tex } = inp; tw = Math.min(tw, cols - tx0); th = Math.min(th, rows - ty0); const W = tw * T, H = th * T; const d = new Uint8ClampedArray(W * H * 4);
  const shapes = inp.shapes?.length ? inp.shapes : null;
  const texOf = (g: Ground, v: number) => (g === 'water' ? tex.deep[0] : g === 'path' ? tex.path[0] : g === 'stone' ? tex.stone[Math.min(v, tex.stone.length - 1)] : g === 'soil' ? tex.soil[Math.min(v, tex.soil.length - 1)] : tex.grass[0]);
  for (let ty = 0; ty < th; ty++) for (let tx = 0; tx < tw; tx++) {
    const q = (ty0 + ty) * cols + tx0 + tx; const g = inp.ground[q], v = inp.variant?.[q] ?? 0;
    const t0 = texOf(g, v);
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      const wx = (tx0 + tx) * T + x, wy = (ty0 + ty) * T + y;
      let t = t0;
      if (shapes) { let sg: Ground | null = null; for (const sh of shapes) { const dx = wx + 0.5 - sh.cx, dy = wy + 0.5 - sh.cy, d2 = dx * dx + dy * dy; if (sh.kind === 'disc' ? d2 <= sh.r * sh.r : d2 >= sh.r * sh.r && d2 <= (sh.r1 ?? sh.r) ** 2) sg = sh.ground; } if (sg) t = texOf(sg, 0); }
      const i = (((wy % t.h) * t.w) + (wx % t.w)) * 4, o = ((ty * T + y) * W + tx * T + x) * 4; d[o] = t.d[i]; d[o + 1] = t.d[i + 1]; d[o + 2] = t.d[i + 2]; d[o + 3] = 255;
    }
  }
  return d;
}

/** The whole map in one go (tests, small maps). */
export function bakeGround(inp: BakeInput): BakeOutput { return bakeRegion(inp, 0, 0, inp.cols, inp.rows); }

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
