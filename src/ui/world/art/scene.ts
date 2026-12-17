/**
 * One art-dressed map: ground baked in chunks on demand, a static shadow layer, static sprites and the drawing order. PRESENTATION ONLY. It reads the
 * compiled map and the art description; it never changes either and knows nothing about RunState. Layers, back to front:
 *   ground -> decals (flowers, bridge deck) -> shadows -> objects and actors sorted by the tile row of their feet -> overhead.
 * An actor whose tile row is north of a sprite's base row is drawn before it (it walks behind roofs, walls and canopies); in the same row or south, after.
 * Rows (not pixel offsets) decide, so a wide sprite never hides someone standing beside it.
 */
import type { CompiledMap } from '../../../systems/spatial';
import { artMapFor, hash, type ArtMap, type ArtProp } from './artMaps';
import { ENV_ANIMS, HERO_ANIMS, TILE_PX, type ArtPack, type Frame } from './atlas';
import { FLOW_PHASES, bakeRegion, groundGrid, repaintWater, type BakeInput, type BakeOutput, type Tex } from './ground';
import { DEFAULT_LIGHT, actorShadow, paintShadow, shadowMask, type Lighting, type ShadowKind } from './shadow';

type Canvas = HTMLCanvasElement | OffscreenCanvas;
type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
const make = (w: number, h: number): Canvas => { if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h); const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

export const WHEEL_MS = 170, WATER_MS = 420, CHUNK = 8;
export interface Actor { sortY: number; draw: (c: Ctx) => void }
interface Drawable { f: Frame; id: string; x: number; y: number; sortY: number; layer: string; wheel?: { f: Frame; splash: Frame[]; x: number; y: number; sx: number; sy: number } }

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

export class ArtScene {
  readonly art: ArtMap; private lighting: Lighting;
  private decals: Drawable[] = []; private objects: Drawable[] = []; private overhead: Drawable[] = [];
  private chunks = new Map<number, Canvas[]>(); private pending: number[] = []; private bakeInput: BakeInput | null = null;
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
    return (this.bakeInput = { cols: this.map.width, rows: this.map.height, tile: this.art.tilePx, ground: this.groundWithOverrides(), seed: 7,
      tex: { grass: this.tex('grass_plain'), path: this.tex('dirt'), stone: this.tex('cobble'), water: this.tex('water'), glint: this.tex('water_sparkle'), shallow: this.tex('water_shallow'),
        patches: ['grass_a', 'grass_b', 'grass_c', 'grass_flowers_white', 'grass_flowers_yellow'].map(id => this.tex(id)) } });
  }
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
  private receive(m: { cx: number; cy: number; w: number; h: number; phases: Uint8ClampedArray[] }) {
    const key = m.cy * this.chunkCols + m.cx; this.inflight.delete(key); if (this.chunks.has(key)) return; const t0 = performance.now();
    this.chunks.set(key, this.toCanvases(m.cx, m.cy, m.w, m.h, m.phases)); this.bakedChunks++; this.bakeMs += performance.now() - t0; this.onChunk?.();
    if (this.complete()) { this.worker?.terminate(); this.worker = null; this.onChunk = null; }   // nothing left to bake: release the worker and the renderer reference
  }
  private toCanvases(cx: number, cy: number, w: number, h: number, phases: Uint8ClampedArray[]): Canvas[] {
    const T = this.art.tilePx, tx0 = cx * CHUNK, ty0 = cy * CHUNK; const canv: Canvas[] = [];
    for (const d of phases) {
      const c = make(w, h); const x = c.getContext('2d') as Ctx; x.putImageData(new ImageData(d as Uint8ClampedArray<ArrayBuffer>, w, h), 0, 0);
      for (const o of this.art.overrides) if (o.tx >= tx0 && o.tx < tx0 + CHUNK && o.ty >= ty0 && o.ty < ty0 + CHUNK) { const f = this.pack.env.doc.frames[o.frame]; x.drawImage(this.pack.env.img, f.x, f.y, f.w, f.h, (o.tx - tx0) * T, (o.ty - ty0) * T, T, T); }
      // the static layers that sit directly on the ground (decals, then shadows) are composited into the chunk once, so a frame draws one picture per chunk
      const cx0 = tx0 * T, cy0 = ty0 * T;
      for (const dd of this.decals) if (dd.x < cx0 + w && dd.x + dd.f.w > cx0 && dd.y < cy0 + h && dd.y + dd.f.h > cy0) x.drawImage(this.pack.env.img, dd.f.x, dd.f.y, dd.f.w, dd.f.h, dd.x - cx0, dd.y - cy0, dd.f.w, dd.f.h);
      if (this.shadows) x.drawImage(this.shadows as CanvasImageSource, cx0, cy0, w, h, 0, 0, w, h);
      canv.push(c);
    }
    return canv;
  }
  private request(cx: number, cy: number) {
    const key = cy * this.chunkCols + cx; if (this.chunks.has(key) || this.inflight.has(key)) return;
    if (!this.worker) { if (this.starting) { if (!this.queued.some(q => q[0] === cx && q[1] === cy)) this.queued.push([cx, cy]); return; } this.bakeChunk(cx, cy); return; }
    this.inflight.add(key); this.worker.postMessage({ type: 'bake', cx, cy, tx0: cx * CHUNK, ty0: cy * CHUNK, size: CHUNK, phases: FLOW_PHASES });
  }
  /** Bake one chunk synchronously (all flow phases when it holds water). */
  private bakeChunk(cx: number, cy: number) {
    const key = cy * this.chunkCols + cx; if (this.chunks.has(key)) return; const t0 = performance.now();
    const inp = this.input(); const T = this.art.tilePx; const tx0 = cx * CHUNK, ty0 = cy * CHUNK;
    const base: BakeOutput = bakeRegion(inp, tx0, ty0, CHUNK, CHUNK, 0); const hasWater = base.kind.some(k => k === 4);
    const phases: Uint8ClampedArray[] = [base.d];
    if (hasWater) for (let p = 1; p < FLOW_PHASES; p++) { const copy = { ...base, d: new Uint8ClampedArray(base.d) }; repaintWater(copy, inp, tx0, ty0, p); phases.push(copy.d); }
    const canv = this.toCanvases(cx, cy, base.w, base.h, phases);
    this.chunks.set(key, canv); this.bakedChunks++; this.bakeMs += performance.now() - t0;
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
      const f = env[p.frame]; if (!f) continue;
      const ax = p.tx * T + T / 2 + (p.ox ?? 0), ay = p.ty * T + T + (p.oy ?? 0);
      const d: Drawable = { f, id: p.frame, x: ax - f.ax, y: ay - f.ay, sortY: rowKey(p.ty, T), layer: p.layer ?? f.layer ?? 'object' };
      if (p.wheel) d.wheel = { f: env[ENV_ANIMS.mill_wheel[0]], splash: ENV_ANIMS.splash.map(id => env[id]), x: ax + p.wheel.dx, y: ay + p.wheel.dy, sx: ax + p.wheel.splashDx, sy: ay + p.wheel.splashDy };
      (d.layer === 'decal' ? this.decals : d.layer === 'overhead' ? this.overhead : this.objects).push(d);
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
    const phase = Math.floor(t / WATER_MS) % FLOW_PHASES;
    for (let y = Math.max(0, Math.floor(cy / S)); y <= Math.min(this.chunkRows - 1, Math.floor((cy + h - 1) / S)); y++) for (let x = Math.max(0, Math.floor(cx / S)); x <= Math.min(this.chunkCols - 1, Math.floor((cx + w - 1) / S)); x++) {
      const cv = this.chunks.get(y * this.chunkCols + x); if (cv) c.drawImage(cv[Math.min(phase, cv.length - 1)] as CanvasImageSource, x * S - cx, y * S - cy); else { c.fillStyle = this.flat; c.fillRect(x * S - cx, y * S - cy, S, S); }
    }
    const vis = (d: Drawable) => d.x + d.f.w > cx && d.x < cx + w && d.y + d.f.h > cy && d.y < cy + h;
    const blit = (d: Drawable) => { c.drawImage(img, d.f.x, d.f.y, d.f.w, d.f.h, d.x - cx, d.y - cy, d.f.w, d.f.h); };
    for (const e of drawOrder(this.objects.filter(vis), actors)) {
      if (e.kind === 'actor') { e.item.draw(c); continue; }
      const d = e.item; blit(d);
      if (d.wheel) { const wf = d.wheel.f; c.drawImage(img, wf.x, wf.y, wf.w, wf.h, d.wheel.x - wf.ax - cx, d.wheel.y - wf.ay - cy, wf.w, wf.h); const sp = d.wheel.splash[Math.floor(t / WHEEL_MS) % d.wheel.splash.length]; c.drawImage(img, sp.x, sp.y, sp.w, sp.h, d.wheel.sx - sp.ax - cx, d.wheel.sy - sp.ay - cy, sp.w, sp.h); }
    }
    for (const d of this.overhead) if (vis(d)) blit(d);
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
