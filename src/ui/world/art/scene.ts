/**
 * One art-dressed map: ground baked in chunks on demand, a static shadow layer, static sprites and the drawing order. PRESENTATION ONLY. It reads the
 * compiled map and the art description; it never changes either and knows nothing about RunState. Layers, back to front:
 *   ground -> decals (flowers, bridge deck) -> shadows -> objects and actors sorted by the tile row of their feet -> overhead.
 * An actor whose tile row is north of a sprite's base row is drawn before it (it walks behind roofs, walls and canopies); in the same row or south, after.
 * Rows (not pixel offsets) decide, so a wide sprite never hides someone standing beside it.
 */
import type { CompiledMap } from '../../../systems/spatial';
import { artMapFor, hash, type ArtMap, type ArtProp } from './artMaps';
import { ENV_ANIMS, HERO_ANIMS, TILE_PX, type Atlas, type ArtPack, type Frame } from './atlas';
import { GROUNDS, bakeRegion, groundGrid, type BakeInput, type Tex } from './ground';
import { shoreDecor, type DecorSpot } from './shore';
import { DEFAULT_LIGHT, actorShadow, paintShadow, shadowMask, type Lighting, type ShadowKind } from './shadow';

type Canvas = HTMLCanvasElement | OffscreenCanvas;
type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
const make = (w: number, h: number): Canvas => { if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h); const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

export const WHEEL_MS = 170, GLINT_MS = 380, SURF_MS = 260, CHUNK = 8;
export interface Actor { sortY: number; draw: (c: Ctx) => void }
interface Drawable { f: Frame; id: string; x: number; y: number; sortY: number; layer: string; atlas?: Atlas; wheel?: { f: Frame; splash: Frame[]; x: number; y: number; sx: number; sy: number } }

/** Which hero frame to show: standing = the neutral pose; walking = a step frame in the first half of each tile step and the neutral pose in the second,
 *  with the step foot alternating every tile, so the cycle is idle, step A, idle, step B. */
export function heroFrameId(facing: string, walk: { f: number; step: number } | null): string {
  const set = HERO_ANIMS.walk[facing] ?? HERO_ANIMS.walk.s;
  return !walk ? set[0] : walk.f < 0.5 ? (walk.step % 2 ? set[3] : set[1]) : set[0];
}
/** Drawing order: objects and actors merged by sort key; at equal keys an actor is drawn after the object. */
export function drawOrder<O extends { sortY: number }, A extends { sortY: number }>(objects: O[], actors: A[]): ({ kind: 'object'; item: O } | { kind: 'actor'; item: A })[] {
  const out: ({ kind: 'object'; item: O } | { kind: 'actor'; item: A })[] = []; let i = 0;
  const objs = [...objects].sort((a, b) => a.sortY - b.sortY); const acts = [...actors].sort((a, b) => a.sortY - b.sortY);
  for (const a of acts) { while (i < objs.length && objs[i].sortY <= a.sortY) out.push({ kind: 'object', item: objs[i++] }); out.push({ kind: 'actor', item: a }); }
  while (i < objs.length) out.push({ kind: 'object', item: objs[i++] });
  return out;
}
/** The sort key of a thing standing in tile row `row` (fractional while walking): the bottom edge of that row. Sprites use the bottom edge of their base row. */
export const rowKey = (row: number, T = TILE_PX) => row * T + T;

const KIND_OF_GROUP: Record<string, ShadowKind> = { building: 'building', tree: 'tree', bush: 'prop', prop: 'prop', structure: 'none', flower: 'none', anim: 'none' };

/** One baked 8x8-tile square: the static ground picture (ground + flat dressing + decals + shadows), and, where it holds water, the moving surface layers. */
interface Chunk {
  cv: Canvas;
  /** standing shoreline dressing (reeds, rocks...), sorted with the other objects */
  tall: Drawable[];
  /** open-water reflections and ripples, animated every frame */
  glints: { f: Frame; x: number; y: number; ph: number }[];
  /** alpha mask of the water pixels and the moving current texture clipped to it (re-rendered a few times a second, only while visible) */
  mask?: Canvas; surf?: Canvas; step: number;
}
/** The moving part of the river surface: faint crests and troughs, two layers drifting at different speeds along the current. Periodic, world-aligned. */
function surfacePattern(): Canvas[] {
  const mk = (period: number, seed: number, light: string, n: number) => {
    const c = make(period, period); const x = c.getContext('2d') as Ctx; x.fillStyle = light;
    for (let i = 0; i < n; i++) { const w = 3 + Math.floor(hash(i, seed, 1) * 5), px = Math.floor(hash(i, seed, 2) * period), py = Math.floor(hash(i, seed, 3) * period); for (let k = 0; k < w; k++) x.fillRect((px + k) % period, py, 1, 1); }
    return c;
  };
  return [mk(40, 11, 'rgba(190,225,240,0.20)', 26), mk(52, 23, 'rgba(10,40,70,0.16)', 24)];
}

export class ArtScene {
  readonly art: ArtMap; private lighting: Lighting;
  private decals: Drawable[] = []; private objects: Drawable[] = []; private overhead: Drawable[] = [];
  private chunks = new Map<number, Chunk>(); private pending: number[] = []; private bakeInput: BakeInput | null = null; private decks: Drawable[] = [];
  private shadows: Canvas | null = null; private actorMask = actorShadow(7, 3);
  /** cumulative time spent baking ground (ms) and the number of chunks baked, for the performance report */
  bakeMs = 0; shadowMs = 0; setupMs = 0; bakedChunks = 0; readonly chunkCols: number; readonly chunkRows: number;
  constructor(readonly map: CompiledMap, private pack: ArtPack, art?: ArtMap, lighting: Lighting = DEFAULT_LIGHT) {
    const a = art ?? artMapFor(map.id); if (!a) throw new Error(`no art for map ${map.id}`); this.art = a; this.lighting = lighting;
    this.chunkCols = Math.ceil(map.width / CHUNK); this.chunkRows = Math.ceil(map.height / CHUNK);
    const t0 = performance.now(); this.layout(); this.setupMs = performance.now() - t0; this.buildShadows();
  }
  get totalChunks() { return this.chunkCols * this.chunkRows; }
  private tex(id: string): Tex { return this.pack.env.pixels(id); }
  private input(): BakeInput {
    if (this.bakeInput) return this.bakeInput;
    const W = this.map.width, T = this.art.tilePx; const variant = new Uint8Array(W * this.map.height); for (const v of this.art.variants) variant[v.ty * W + v.tx] = v.variant;
    const reserve = new Uint8Array(W * this.map.height); for (const r of this.art.reserve) for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) reserve[y * W + x] = 1;
    const shade = this.drawables().filter(d => d.f.group === 'tree').map(d => ({ x: d.x + d.f.ax, y: d.y + d.f.ay - 10, r: Math.min(30, Math.max(14, d.f.w * 0.36)) }));
    const tf = this.pack.terrain.doc.frames; const ids = (pre: string, n: number) => Array.from({ length: n }, (_, i) => `${pre}${i}`).filter(id => tf[id]).map(id => this.ttex(id));   // a tile rejected by the pipeline (visible seam) is simply absent from its family
    return (this.bakeInput = { cols: W, rows: this.map.height, tile: T, ground: this.groundWithOverrides(), seed: 7, variant, shade, solid: this.map.solid, reserve,
      tex: { grass: ids('g_plain_', 8), meadow: ids('g_meadow_', 4), shade: ids('g_shade_', 4), path: ids('p_dirt_', 6), worn: [...ids('p_worn_', 3), ...ids('p_trample_', 3)],
        stone: [this.ttex('s_cob_0'), this.ttex('s_flag_0'), this.ttex('s_orn_0')], soil: [this.ttex('f_plain_0'), this.ttex('f_furrow_h_0'), this.ttex('f_furrow_v_0')],
        deep: ids('w_deep_', 4), shallow: ids('w_shallow_', 4), bank: [this.ttex('p_trample_1')] } });
  }
  private ttex(id: string): Tex { return this.pack.terrain.pixels(id); }
  private drawables() { return [...this.objects, ...this.decals]; }
  private groundWithOverrides() { const g = groundGrid(this.map.rows, this.art.ground); for (const o of this.art.groundOver) g[o.ty * this.map.width + o.tx] = o.ground; return g; }
  // ---- background baking: a worker bakes chunks while the world is already playable; without one (or if it fails) chunks bake synchronously
  private worker: Worker | null = null; private starting = false; private queued: [number, number][] = []; private inflight = new Set<number>(); private flat: string = '#5a8f3e';
  /** called when a chunk arrives from the worker (the renderer redraws) */
  onChunk: (() => void) | null = null;
  /** call before the first draw so requests wait for the worker instead of baking on the main thread */
  markStarting() { if (typeof Worker !== 'undefined' && !this.worker && !this.workerFailed) this.starting = true; }
  private startP: Promise<void> | null = null; private workerFailed = false;
  startWorker(): Promise<void> {
    if (this.worker || this.workerFailed || typeof Worker === 'undefined') return Promise.resolve();
    return (this.startP ??= (async () => {
      this.starting = true;
      try {
        const mod = await import('./bake.worker?worker&inline'); const w: Worker = new mod.default(); w.onmessage = e => this.receive(e.data);
        w.onerror = () => { w.terminate(); if (this.worker === w) this.worker = null; this.workerFailed = true; const lost = [...this.inflight]; this.inflight.clear(); for (const k of lost) this.bakeChunk(k % this.chunkCols, Math.floor(k / this.chunkCols)); this.onChunk?.(); };
        w.postMessage({ type: 'init', input: this.input() }); this.worker = w;
      } catch { this.worker = null; this.workerFailed = true; }
      this.starting = false;
      const q = this.queued; this.queued = []; for (const [x, y] of q) this.request(x, y); if (!this.worker) this.onChunk?.();   // a failed start bakes what was waiting, synchronously
    })().finally(() => { this.startP = null; }));
  }
  stopWorker() { this.worker?.terminate(); this.worker = null; this.inflight.clear(); this.onChunk = null; }
  private receive(m: { cx: number; cy: number; w: number; h: number; d: Uint8ClampedArray; kind: Uint8Array; spots: DecorSpot[] }) {
    const key = m.cy * this.chunkCols + m.cx; this.inflight.delete(key); if (this.chunks.has(key)) return; const t0 = performance.now();
    this.chunks.set(key, this.toChunk(m.cx, m.cy, m.w, m.h, m.d, m.kind, m.spots)); this.bakedChunks++; this.bakeMs += performance.now() - t0; this.onChunk?.();
    if (this.complete()) { this.worker?.terminate(); this.worker = null; this.onChunk = null; }   // nothing left to bake: release the worker and the renderer reference
  }
  private toChunk(cx: number, cy: number, w: number, h: number, d: Uint8ClampedArray, kind: Uint8Array, spots: DecorSpot[]): Chunk {
    const T = this.art.tilePx, tx0 = cx * CHUNK, ty0 = cy * CHUNK; const tf = this.pack.terrain.doc.frames;
    const c = make(w, h); const x = c.getContext('2d') as Ctx; x.putImageData(new ImageData(d as Uint8ClampedArray<ArrayBuffer>, w, h), 0, 0);
    for (const o of this.art.overrides) if (o.tx >= tx0 && o.tx < tx0 + CHUNK && o.ty >= ty0 && o.ty < ty0 + CHUNK) { const f = this.pack.env.doc.frames[o.frame]; x.drawImage(this.pack.env.img, f.x, f.y, f.w, f.h, (o.tx - tx0) * T, (o.ty - ty0) * T, T, T); }
    const cx0 = tx0 * T, cy0 = ty0 * T; const tall: Drawable[] = []; const glints: Chunk['glints'] = [];
    const timg = this.pack.terrain.img;
    for (const s of spots) {
      const f = tf[s.id]; if (!f) continue;
      if (s.kind === 'flat') x.drawImage(timg, f.x, f.y, f.w, f.h, s.x - f.ax - cx0, s.y - f.ay - cy0, f.w, f.h);
      else if (s.kind === 'tall') tall.push({ f, id: s.id, x: s.x - f.ax, y: s.y - f.ay, sortY: rowKey(Math.floor(s.y / T), T), layer: 'object', atlas: this.pack.terrain });
      else glints.push({ f, x: s.x - f.ax, y: s.y - f.ay, ph: s.ph ?? 0 });
    }
    for (const g of this.art.ripples) { const tx = Math.floor(g.x / T), ty = Math.floor(g.y / T); if (tx >= tx0 && tx < tx0 + CHUNK && ty >= ty0 && ty < ty0 + CHUNK) { const f = tf[g.id]; if (f) glints.push({ f, x: g.x - f.ax, y: g.y - f.ay, ph: g.ph }); } }
    // the static layers that sit directly on the ground (decals, then shadows) are composited into the chunk once, so a frame draws one picture per chunk
    for (const dd of this.decals) if (dd.x < cx0 + w && dd.x + dd.f.w > cx0 && dd.y < cy0 + h && dd.y + dd.f.h > cy0) x.drawImage((dd.atlas ?? this.pack.env).img, dd.f.x, dd.f.y, dd.f.w, dd.f.h, dd.x - cx0, dd.y - cy0, dd.f.w, dd.f.h);
    if (this.shadows) x.drawImage(this.shadows as CanvasImageSource, cx0, cy0, w, h, 0, 0, w, h);
    const ch: Chunk = { cv: c, tall, glints, step: -1 };
    const WK = GROUNDS.indexOf('water'); let any = false; for (let i = 0; i < kind.length; i++) if (kind[i] === WK) { any = true; break; }
    if (any) {
      const m = make(w, h), mx = m.getContext('2d') as Ctx; const md = new Uint8ClampedArray(w * h * 4); for (let i = 0; i < kind.length; i++) if (kind[i] === WK) md[i * 4 + 3] = 255;
      mx.putImageData(new ImageData(md as Uint8ClampedArray<ArrayBuffer>, w, h), 0, 0); ch.mask = m; ch.surf = make(w, h);
    }
    return ch;
  }
  private request(cx: number, cy: number) {
    const key = cy * this.chunkCols + cx; if (this.chunks.has(key) || this.inflight.has(key)) return;
    if (!this.worker) { if (this.starting) { if (!this.queued.some(q => q[0] === cx && q[1] === cy)) this.queued.push([cx, cy]); return; } this.bakeChunk(cx, cy); return; }
    this.inflight.add(key); this.worker.postMessage({ type: 'bake', cx, cy, tx0: cx * CHUNK, ty0: cy * CHUNK, size: CHUNK });
  }
  /** Bake one chunk synchronously. */
  private bakeChunk(cx: number, cy: number) {
    const key = cy * this.chunkCols + cx; if (this.chunks.has(key)) return; const t0 = performance.now();
    const inp = this.input(); const tx0 = cx * CHUNK, ty0 = cy * CHUNK;
    const out = bakeRegion(inp, tx0, ty0, CHUNK, CHUNK);
    this.chunks.set(key, this.toChunk(cx, cy, out.w, out.h, out.d, out.kind, shoreDecor(out, inp, tx0, ty0))); this.bakedChunks++; this.bakeMs += performance.now() - t0;
  }
  /** Make the chunks the view needs (with the worker the first picture may show flat grass in chunks still on their way, except the middle one, which is baked at once) and, within `budgetMs`, the ring around them. */
  prepare(cx: number, cy: number, w: number, h: number, budgetMs = 6) {
    if (this.chunks.size === 0 && (this.worker || this.starting)) { const S0 = CHUNK * this.art.tilePx; this.bakeChunk(Math.min(this.chunkCols - 1, Math.floor((cx + w / 2) / S0)), Math.min(this.chunkRows - 1, Math.floor((cy + h / 2) / S0))); }   // the chunk under the middle of the first view is never flat
    const T = this.art.tilePx, S = CHUNK * T;
    const x0 = Math.max(0, Math.floor(cx / S)), x1 = Math.min(this.chunkCols - 1, Math.floor((cx + w - 1) / S)), y0 = Math.max(0, Math.floor(cy / S)), y1 = Math.min(this.chunkRows - 1, Math.floor((cy + h - 1) / S));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.request(x, y);
    if (this.worker || this.starting) { if (this.worker && this.inflight.size < 2) for (let y = Math.max(0, y0 - 1); y <= Math.min(this.chunkRows - 1, y1 + 1); y++) for (let x = Math.max(0, x0 - 1); x <= Math.min(this.chunkCols - 1, x1 + 1); x++) if (this.inflight.size < 2) this.request(x, y); return this.complete(); }
    const t0 = performance.now();
    for (let y = Math.max(0, y0 - 1); y <= Math.min(this.chunkRows - 1, y1 + 1); y++) for (let x = Math.max(0, x0 - 1); x <= Math.min(this.chunkCols - 1, x1 + 1); x++) { if (performance.now() - t0 > budgetMs) return false; this.request(x, y); }
    return this.chunks.size < this.chunkCols * this.chunkRows ? false : true;
  }
  /** Bake everything (tests and tools). */
  prepareAll() { this.stopWorker(); for (let y = 0; y < this.chunkRows; y++) for (let x = 0; x < this.chunkCols; x++) this.bakeChunk(x, y); }
  complete() { return this.chunks.size === this.chunkCols * this.chunkRows; }

  private layout() {
    const T = this.art.tilePx; const env = this.pack.env.doc.frames;
    for (const p of this.art.props(this.map) as ArtProp[]) {
      const atl = p.atlas === 'terrain' ? this.pack.terrain : this.pack.env; const f = atl.doc.frames[p.frame]; if (!f) continue;
      const ax = p.tx * T + T / 2 + (p.ox ?? 0), ay = p.ty * T + T + (p.oy ?? 0);
      const d: Drawable = { f, id: p.frame, x: ax - f.ax, y: ay - f.ay, sortY: rowKey(p.ty, T), layer: p.layer ?? f.layer ?? 'object', atlas: p.atlas === 'terrain' ? this.pack.terrain : undefined };
      if (p.wheel) d.wheel = { f: env[ENV_ANIMS.mill_wheel[0]], splash: ENV_ANIMS.splash.map(id => env[id]), x: ax + p.wheel.dx, y: ay + p.wheel.dy, sx: ax + p.wheel.splashDx, sy: ay + p.wheel.splashDy };
      (d.layer === 'decal' ? this.decals : d.layer === 'deck' ? this.decks : d.layer === 'overhead' ? this.overhead : this.objects).push(d);
    }
    this.objects.sort((a, b) => a.sortY - b.sortY || a.x - b.x);
  }
  /** Replace the lighting (a future time-of-day or weather system calls this) and rebuild the shadow layer. */
  setLighting(l: Lighting) { this.lighting = l; this.buildShadows(); this.chunks.clear(); this.bakedChunks = 0; this.onChunk?.(); }
  getLighting() { return this.lighting; }
  private buildShadows() {
    const ts = performance.now(); const T = this.art.tilePx; const W = this.map.width * T, H = this.map.height * T; const buf = new Uint8ClampedArray(W * H * 4); const cache = new Map<string, ReturnType<typeof shadowMask>>();
    for (const d of [...this.objects, ...this.decals]) {
      const kind: ShadowKind = d.layer === 'decal' ? 'none' : KIND_OF_GROUP[d.f.group ?? 'prop'] ?? 'prop'; if (kind === 'none') continue;
      let m = cache.get(d.id);
      if (!m) { const foot = d.f.footprint ? d.f.footprint[0] * T : Math.min(d.f.w, T * 2); const px = this.pack.env.pixels(d.id); m = shadowMask(px, d.f.ax, d.f.ay, kind, this.lighting, kind === 'building' ? Math.min(d.f.w * 0.9, foot) : Math.min(d.f.w * 0.8, foot)); cache.set(d.id, m); }
      paintShadow(buf, W, H, m, Math.round(d.x + d.f.ax), Math.round(d.y + d.f.ay), this.lighting);
    }
    const c = make(W, H); (c.getContext('2d') as Ctx).putImageData(new ImageData(buf as Uint8ClampedArray<ArrayBuffer>, W, H), 0, 0); this.shadows = c; this.shadowMs = performance.now() - ts;
  }

  draw(c: Ctx, cx: number, cy: number, w: number, h: number, t: number, actors: Actor[]) {
    const img = this.pack.env.img; const T = this.art.tilePx, S = CHUNK * T; this.prepare(cx, cy, w, h);
    const timg = this.pack.terrain.img; const surf = Math.floor(t / SURF_MS); const tall: Drawable[] = [];
    const x0 = Math.max(0, Math.floor(cx / S)), x1 = Math.min(this.chunkCols - 1, Math.floor((cx + w - 1) / S)), y0 = Math.max(0, Math.floor(cy / S)), y1 = Math.min(this.chunkRows - 1, Math.floor((cy + h - 1) / S));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const ch = this.chunks.get(y * this.chunkCols + x); if (!ch) { c.fillStyle = this.flat; c.fillRect(x * S - cx, y * S - cy, S, S); continue; }
      c.drawImage(ch.cv as CanvasImageSource, x * S - cx, y * S - cy);
      if (ch.mask && ch.surf) { this.renderSurface(ch, x * S, y * S, surf); c.drawImage(ch.surf as CanvasImageSource, x * S - cx, y * S - cy); }
      for (const g of ch.glints) {   // reflections: each one fades in and out on its own cycle (reduced motion shows the first state of every cycle, still)
        const s = (Math.floor(t / GLINT_MS) + g.ph) % 8, a = s === 1 || s === 2 ? 1 : s === 0 || s === 3 ? 0.5 : 0; if (!a) continue;
        c.globalAlpha = a; c.drawImage(timg, g.f.x, g.f.y, g.f.w, g.f.h, Math.round(g.x - cx), Math.round(g.y - cy), g.f.w, g.f.h);
      }
      c.globalAlpha = 1;
    }
    // tall dressing is collected from a ring one chunk wider than the view (the ring is already baked), so a reed anchored just outside still shows its top
    for (let y = Math.max(0, y0 - 1); y <= Math.min(this.chunkRows - 1, y1 + 1); y++) for (let x = Math.max(0, x0 - 1); x <= Math.min(this.chunkCols - 1, x1 + 1); x++) { const ch = this.chunks.get(y * this.chunkCols + x); if (ch) tall.push(...ch.tall); }
    const vis = (d: Drawable) => d.x + d.f.w > cx && d.x < cx + w && d.y + d.f.h > cy && d.y < cy + h;
    const blit = (d: Drawable) => { c.drawImage((d.atlas ?? this.pack.env).img, d.f.x, d.f.y, d.f.w, d.f.h, d.x - cx, d.y - cy, d.f.w, d.f.h); };
    for (const d of this.decks) if (vis(d)) blit(d);   // the bridge deck lies over the water, under everything that stands
    const objs = this.objects.filter(vis); for (const d of tall) if (vis(d)) objs.push(d);
    for (const e of drawOrder(objs, actors)) {
      if (e.kind === 'actor') { e.item.draw(c); continue; }
      const d = e.item; blit(d);
      if (d.wheel) { const wf = d.wheel.f; c.drawImage(img, wf.x, wf.y, wf.w, wf.h, d.wheel.x - wf.ax - cx, d.wheel.y - wf.ay - cy, wf.w, wf.h); const sp = d.wheel.splash[Math.floor(t / WHEEL_MS) % d.wheel.splash.length]; c.drawImage(img, sp.x, sp.y, sp.w, sp.h, d.wheel.sx - sp.ax - cx, d.wheel.sy - sp.ay - cy, sp.w, sp.h); }
    }
    for (const d of this.overhead) if (vis(d)) blit(d);
  }
  private surfPat: Canvas[] | null = null;
  /** Re-render a water chunk's moving surface when its step changes: two world-aligned crest/trough patterns drifting along the current (+y) at different speeds, clipped to the water mask. */
  private renderSurface(ch: Chunk, ox: number, oy: number, step: number) {
    if (ch.step === step || !ch.surf || !ch.mask) return; ch.step = step; this.surfPat ??= surfacePattern();
    const x = ch.surf.getContext('2d') as Ctx; const w = ch.surf.width, h = ch.surf.height; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, w, h);
    const speeds = [1, 0.6];   // px per step: a slow lowland current
    this.surfPat.forEach((p, i) => { const per = p.width, dy = Math.floor(step * speeds[i]) % per, dx = i ? -Math.floor(step * 0.15) % per : 0; for (let yy = -per + ((((-oy + dy) % per) + per) % per); yy < h; yy += per) for (let xx = -per + ((((-ox + dx) % per) + per) % per); xx < w; xx += per) x.drawImage(p as CanvasImageSource, xx, yy); });
    x.globalCompositeOperation = 'destination-in'; x.drawImage(ch.mask as CanvasImageSource, 0, 0); x.globalCompositeOperation = 'source-over';
  }
  /** Contact shadow of a moving actor at its foot point, in the current lighting. */
  drawActorShadow(c: Ctx, cx: number, cy: number, px: number, py: number) {
    const m = this.actorMask, l = this.lighting; c.fillStyle = `rgba(${l.color[0]},${l.color[1]},${l.color[2]},${l.alpha * 0.85})`;
    for (let y = 0; y < m.h; y++) { let x = 0; while (x < m.w) { if (!m.a[y * m.w + x]) { x++; continue; } let e = x; while (e < m.w && m.a[y * m.w + e]) e++; c.fillRect(Math.round(px + m.x + x - cx + l.dir.x * 1.5), Math.round(py + m.y + y - cy + 1), e - x, 1); x = e; } }
  }
  /** Draw the hero at the foot point (px, py) in map pixels. `walk` is the progress through the current tile step (0..1) or null when standing. */
  drawHero(c: Ctx, cx: number, cy: number, px: number, py: number, facing: string, walk: { f: number; step: number } | null) {
    const id = heroFrameId(facing, walk);
    const f = this.pack.hero.doc.frames[id]; if (!f) return;
    this.drawActorShadow(c, cx, cy, px, py);
    c.drawImage(this.pack.hero.img, f.x, f.y, f.w, f.h, Math.round(px - f.ax - cx), Math.round(py - f.ay - cy), f.w, f.h);
  }
  static hash = hash;
}
