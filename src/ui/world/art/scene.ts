/**
 * One art-dressed map: ground baked in chunks on demand, a static shadow layer, static sprites and the drawing order. PRESENTATION ONLY. It reads the
 * compiled map and the art description; it never changes either and knows nothing about RunState. Layers, back to front:
 *   ground -> decals (flowers, bridge deck) -> shadows -> objects and actors sorted by the tile row of their feet -> overhead.
 * An actor whose tile row is north of a sprite's base row is drawn before it (it walks behind roofs, walls and canopies); in the same row or south, after.
 * Rows (not pixel offsets) decide, so a wide sprite never hides someone standing beside it.
 */
import { glintSize, glintSpots, sceneryProps } from './scenery';
import type { CompiledMap } from '../../../systems/spatial';
import { artMapFor, hash, type ArtMap, type ArtProp } from './artMaps';
import { ENV_ANIMS, HERO_ANIMS, TILE_PX, type Atlas, type ArtPack, type Frame } from './atlas';
import { GROUNDS, bakeRegion, coarseRegion, groundGrid, type BakeInput, type Tex } from './ground';
import { CELL, heroTrialKey, type TrialArt, type TrialKey } from './trial96';
import { villagerPixels, type Look } from './villagers';
import { shoreDecor, type DecorSpot } from './shore';
import { targetAt as findTarget, targetRect, type ArtTarget } from './targets';
import type { OverlayGeometry } from '../overlay';
import { DEFAULT_LIGHT, actorShadow, paintShadow, shadowMask, type Lighting, type ShadowKind, type ShadowMask } from './shadow';

type Canvas = HTMLCanvasElement | OffscreenCanvas;
type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
const make = (w: number, h: number): Canvas => { if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h); const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

/** Where each sprite gives light, as [x, y, radius] in its own pixels: lanterns and lit windows. */
export const LIGHTS: Record<string, [number, number, number][]> = {
  lamp_post: [[6, 11, 44]], lamp_banner: [[6, 11, 44]], shelter: [[71, 30, 34]], hearth: [[25, 42, 40]], b2_hearth: [[40, 55, 44]], b2_bar: [[12, 10, 22]], b2_candles: [[10, 8, 22]], shrine: [[17, 36, 18], [47, 36, 18]],
  inn: [[65, 140, 28], [122, 140, 28], [44, 95, 14], [140, 95, 14], [44, 142, 14], [140, 142, 14], [92, 88, 14], [44, 71, 10], [139, 71, 10]],
  cottage: [[61, 115, 18], [105, 108, 16]], mill_body: [[57, 140, 15], [83, 140, 15], [77, 83, 13], [32, 67, 10], [123, 98, 12]],
};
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
  /** tick of the last frame that needed this chunk (least-recently-used eviction) */
  used: number;
  /** hash of the baked ground pixels (determinism checks only) */
  print?: string;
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

/** What the scene needs of a bake worker (a real `Worker` satisfies it; tests inject fakes). */
export interface WorkerLike { postMessage(m: unknown): void; terminate(): void; onmessage: ((e: { data: never }) => void) | null; onerror: (() => void) | null }
export type WorkerCtor = new () => WorkerLike;
const defaultWorkerCtor = async (): Promise<WorkerCtor> => (await import('./bake.worker?worker&inline')).default as unknown as WorkerCtor;

import { bakePoolSize, takeWarmWorker } from './prewarm';

export class ArtScene {
  readonly art: ArtMap; private lighting: Lighting;
  private decals: Drawable[] = []; private objects: Drawable[] = []; private overhead: Drawable[] = [];
  private chunks = new Map<number, Chunk>(); private pending: number[] = []; private bakeInput: BakeInput | null = null; private decks: Drawable[] = [];
  private shadowItems: { d: Drawable; kind: ShadowKind }[] = []; private maskCache = new Map<string, ShadowMask>(); private actorMask = actorShadow(7, 3);
  /** stand-ins for chunks still being baked (a few ms each, dropped when the real chunk arrives) */
  private coarse = new Map<number, Canvas>(); private tick = 0;
  /** most baked chunks kept at once; beyond it the least recently used chunks outside the current view are released and rebaked (identically) if needed again */
  readonly maxChunks: number; evictedChunks = 0; viewReady = false; private readonly fingerprint: boolean;
  /** cumulative time spent baking ground (ms) and the number of chunks baked, for the performance report */
  bakeMs = 0; shadowMs = 0; setupMs = 0; bakedChunks = 0; readonly chunkCols: number; readonly chunkRows: number;
  private wooded = false;
  constructor(readonly map: CompiledMap, private pack: ArtPack, art?: ArtMap, lighting: Lighting = DEFAULT_LIGHT, private opts: { maxChunks?: number; fingerprint?: boolean; workerCtor?: () => Promise<WorkerCtor>; workers?: number } = {}) {
    this.maxChunks = opts.maxChunks ?? 48; this.fingerprint = !!opts.fingerprint;
    const a = art ?? artMapFor(map.id); if (!a) throw new Error(`no art for map ${map.id}`); this.art = a; this.wooded = a.surround === 'forest'; this.lighting = lighting;
    this.chunkCols = Math.ceil(map.width / CHUNK); this.chunkRows = Math.ceil(map.height / CHUNK);
    const t0 = performance.now(); this.layout(); this.setupMs = performance.now() - t0; this.collectShadowItems();
  }
  get totalChunks() { return this.chunkCols * this.chunkRows; }
  /** the geometry the developer overlay draws: collision footprints (tiles), touch target regions and walkable artwork surfaces (map pixels) */
  private geo: OverlayGeometry | null = null;
  debugGeometry(): OverlayGeometry {
    if (this.geo) return this.geo; const T = this.art.tilePx; const frame = (id: string, a?: 'terrain') => (a === 'terrain' ? this.pack.terrain : this.pack.env).doc.frames[id]; const env = { tilePx: T, frame, alpha: () => 255 };
    const footprints = (this.art.props(this.map) as ArtProp[]).filter(p => p.solid).map(p => { const w = p.solid!.w, h = p.solid!.h, x0 = p.tx - Math.floor((w - 1) / 2); return { x0, y0: p.ty - h + 1, x1: x0 + w, y1: p.ty + 1 }; });
    const targets = this.art.targets.flatMap(t => { const r = targetRect(t, env); return r ? [{ id: t.id, mark: t.mark, x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1 }] : []; });
    const surfaces = this.art.surfaces.flatMap(s => { const f = frame(s.frame); if (!f) return []; const ax = s.tx * T + T / 2 + (s.ox ?? 0), ay = s.ty * T + T + (s.oy ?? 0); const left = ax - f.ax, top = ay - f.ay; return [{ frame: s.frame, x0: left, x1: left + f.w, y0: top + s.band.y0, y1: top + s.band.y1 }]; });
    return (this.geo = { footprints, targets, surfaces });
  }
  private alphaCache = new Map<string, Tex>();
  /** The artwork target region under a map-pixel point (see targets.ts), or null. Uses the sprites' own opaque pixels, read once per sprite. */
  targetAt(px: number, py: number): ArtTarget | null {
    if (!this.art.targets.length) return null; const T = this.art.tilePx;
    return findTarget(this.art.targets, {
      tilePx: T, frame: (id, atlas) => (atlas === 'terrain' ? this.pack.terrain : this.pack.env).doc.frames[id],
      alpha: (id, atlas, x, y) => { const k = `${atlas ?? 'env'}:${id}`; let t = this.alphaCache.get(k); if (!t) { t = (atlas === 'terrain' ? this.pack.terrain : this.pack.env).pixels(id); this.alphaCache.set(k, t); } return x < 0 || y < 0 || x >= t.w || y >= t.h ? 0 : t.d[(y * t.w + x) * 4 + 3]; },
    }, px, py);
  }
  /** test and tool helpers: is a chunk baked, and a fingerprint of its ground picture (hash of the pixels put into it; null when not baked) */
  hasChunk(cx: number, cy: number) { return this.chunks.has(cy * this.chunkCols + cx); }
  /** the chunk's final composited picture (tests inspect what was drawn into it) */
  chunkPicture(cx: number, cy: number) { return this.chunks.get(cy * this.chunkCols + cx)?.cv ?? null; }
  chunkFingerprint(cx: number, cy: number): string | null { return this.chunks.get(cy * this.chunkCols + cx)?.print ?? null; }
  /** chunks currently held, and the rough bytes they cost (ground canvas, plus mask and surface for water chunks) */
  get liveChunks() { return this.chunks.size; }
  get estimatedBytes() { const S = CHUNK * this.art.tilePx; let n = 0; for (const c of this.chunks.values()) n += S * S * 4 * (c.mask ? 3 : 1); return n; }
  private tex(id: string): Tex { return this.pack.env.pixels(id); }
  private input(): BakeInput {
    if (this.bakeInput) return this.bakeInput;
    const W = this.map.width, T = this.art.tilePx; const variant = new Uint8Array(W * this.map.height); for (const v of this.art.variants) variant[v.ty * W + v.tx] = v.variant;
    const reserve = new Uint8Array(W * this.map.height); for (const r of this.art.reserve) for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) reserve[y * W + x] = 1;
    const shade = this.drawables().filter(d => d.f.group === 'tree').map(d => ({ x: d.x + d.f.ax, y: d.y + d.f.ay - 10, r: Math.min(30, Math.max(14, d.f.w * 0.36)) }));
    const tf = this.pack.terrain.doc.frames; const ids = (pre: string, n: number) => Array.from({ length: n }, (_, i) => `${pre}${i}`).filter(id => tf[id]).map(id => this.ttex(id));   // a tile rejected by the pipeline (visible seam) is simply absent from its family
    return (this.bakeInput = { cols: W, rows: this.map.height, tile: T, ground: this.groundWithOverrides(), shapes: this.art.shapes, seed: 7, variant, shade, solid: this.map.solid, reserve,
      tex: { grass: ids('g_plain_', 8), meadow: ids('g_meadow_', 4), shade: ids('g_shade_', 4), path: ids('p_dirt_', 6), worn: [...ids('p_worn_', 3), ...ids('p_trample_', 3)],
        stone: [this.ttex('s_cob_0'), this.ttex('s_flag_0'), this.ttex('s_orn_0')], soil: [this.ttex('f_plain_0'), this.ttex('f_furrow_h_0'), this.ttex('f_furrow_v_0')],
        deep: ids('w_deep_', 4), shallow: ids('w_shallow_', 4), bank: [this.ttex('p_trample_1')] } });
  }
  private ttex(id: string): Tex { return this.pack.terrain.pixels(id); }
  private drawables() { return [...this.objects, ...this.decals]; }
  private groundWithOverrides() { const g = groundGrid(this.map.rows, this.art.ground); for (const o of this.art.groundOver) g[o.ty * this.map.width + o.tx] = o.ground; return g; }
  // ---- background baking: a worker bakes chunks while the world is already playable; without one (or if it fails) chunks bake synchronously
  /** one worker per spare core (at most 2): chunks are independent, so two bake the first view in about half the time */
  private pool: WorkerLike[] = []; private owner = new Map<number, WorkerLike>(); private get worker(): WorkerLike | null { return this.pool[0] ?? null; } private get canWork() { return !!this.opts.workerCtor || typeof Worker !== 'undefined'; } private starting = false; private queued: [number, number][] = []; private inflight = new Set<number>(); private flat: string = '#5a8f3e';
  /** called when a chunk arrives from the worker (the renderer redraws) */
  onChunk: (() => void) | null = null;
  /** call before the first draw so requests wait for the worker instead of baking on the main thread */
  markStarting() { if (this.canWork && !this.worker && !this.workerFailed) this.starting = true; }
  private startP: Promise<void> | null = null; private workerFailed = false;
  /** bumped by every stopWorker(): a start that finds the number changed after its await was cancelled and creates nothing */
  private epoch = 0;
  startWorker(): Promise<void> {
    if (this.worker || this.workerFailed || !this.canWork) return Promise.resolve();
    if (this.startP) return this.startP;
    const epoch = this.epoch;
    const p: Promise<void> = (async () => {
      this.starting = true;
      try {
        const Ctor = await (this.opts.workerCtor ?? defaultWorkerCtor)();
        if (epoch !== this.epoch) return;   // the scene was left while the worker module was loading: create nothing (a new start, if any, owns the state)
        const n = this.opts.workers ?? bakePoolSize(); const input = this.input(); const useWarm = !this.opts.workerCtor;   // injected constructors (tests) never use the shared warm pool
        for (let i = 0; i < n; i++) {
          const w: WorkerLike = (useWarm ? takeWarmWorker() : undefined) ?? new Ctor(); w.onmessage = e => this.receive(e.data as never);
          w.onerror = () => {   // a failed worker is dropped; the chunks it held are baked here, and if none is left the scene bakes synchronously from now on
            w.terminate(); this.pool = this.pool.filter(x => x !== w); if (!this.pool.length) this.workerFailed = true;
            const lost = [...this.owner.entries()].filter(([, o]) => o === w).map(([k]) => k); for (const k of lost) { this.owner.delete(k); this.inflight.delete(k); } for (const k of lost) this.request(k % this.chunkCols, Math.floor(k / this.chunkCols)); this.onChunk?.();
          };
          w.postMessage({ type: 'init', input }); this.pool.push(w);
        }
      } catch { if (epoch !== this.epoch) return; for (const w of this.pool) w.terminate(); this.pool = []; this.workerFailed = true; }
      if (epoch !== this.epoch) return;
      this.starting = false;
      const q = this.queued; this.queued = []; for (const [x, y] of q) this.request(x, y); if (!this.worker) this.onChunk?.();   // a failed start bakes what was waiting, synchronously
    })().finally(() => { if (this.startP === p) this.startP = null; });
    this.startP = p; return p;
  }
  stopWorker() { this.epoch++; this.startP = null; this.starting = false; for (const w of this.pool) w.terminate(); this.pool = []; this.owner.clear(); this.inflight.clear(); this.onChunk = null; }
  private receive(m: { cx: number; cy: number; w: number; h: number; d: Uint8ClampedArray; kind: Uint8Array; spots: DecorSpot[] }) {
    const key = m.cy * this.chunkCols + m.cx; this.inflight.delete(key); this.owner.delete(key); if (this.chunks.has(key)) return; const t0 = performance.now();
    this.chunks.set(key, this.toChunk(m.cx, m.cy, m.w, m.h, m.d, m.kind, m.spots)); this.bakedChunks++; this.dropCoarse(key); this.trim(); this.bakeMs += performance.now() - t0; this.onChunk?.();
    if (this.complete() && this.fitsInMemory) this.stopWorker();   // nothing left to bake: release the worker and the renderer reference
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
    const sh = this.chunkShadow(cx0, cy0, w, h); if (sh) x.drawImage(sh as CanvasImageSource, 0, 0);
    const ch: Chunk = { cv: c, tall, glints, step: -1, used: this.tick };
    if (this.fingerprint) { let hsh = 2166136261; for (let i = 0; i < d.length; i++) hsh = Math.imul(hsh ^ d[i], 16777619); ch.print = (hsh >>> 0).toString(16).padStart(8, '0'); }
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
    // the worker with the fewest chunks in flight takes the job
    let w = this.pool[0]; let best = 1e9; for (const cand of this.pool) { let n = 0; for (const o of this.owner.values()) if (o === cand) n++; if (n < best) { best = n; w = cand; } }
    this.inflight.add(key); this.owner.set(key, w); w.postMessage({ type: 'bake', cx, cy, tx0: cx * CHUNK, ty0: cy * CHUNK, size: CHUNK });
  }
  /** Bake one chunk synchronously. */
  private bakeChunk(cx: number, cy: number) {
    const key = cy * this.chunkCols + cx; if (this.chunks.has(key)) return; const t0 = performance.now();
    const inp = this.input(); const tx0 = cx * CHUNK, ty0 = cy * CHUNK;
    const out = bakeRegion(inp, tx0, ty0, CHUNK, CHUNK);
    this.chunks.set(key, this.toChunk(cx, cy, out.w, out.h, out.d, out.kind, shoreDecor(out, inp, tx0, ty0))); this.bakedChunks++; this.bakeMs += performance.now() - t0; this.dropCoarse(key); this.trim();
  }
  /** Request the chunks the view needs, nearest the middle of the view first (the one under the hero is baked first), and, within `budgetMs` (or in the worker's spare capacity), the ring around them.
   *  Nothing is baked on the main thread while a worker is starting or running: chunks still on their way show a cheap stand-in (see `draw`). */
  prepare(cx: number, cy: number, w: number, h: number, budgetMs = 6) {
    const T = this.art.tilePx, S = CHUNK * T; this.tick++; this.viewReady = false;
    const x0 = Math.max(0, Math.floor(cx / S)), x1 = Math.min(this.chunkCols - 1, Math.floor((cx + w - 1) / S)), y0 = Math.max(0, Math.floor(cy / S)), y1 = Math.min(this.chunkRows - 1, Math.floor((cy + h - 1) / S));
    const mx = (cx + w / 2) / S - 0.5, my = (cy + h / 2) / S - 0.5; const want: [number, number][] = [];
    for (let y = Math.max(0, y0 - 1); y <= Math.min(this.chunkRows - 1, y1 + 1); y++) for (let x = Math.max(0, x0 - 1); x <= Math.min(this.chunkCols - 1, x1 + 1); x++) { const c = this.chunks.get(y * this.chunkCols + x); if (c) c.used = this.tick; want.push([x, y]); }
    want.sort((p, q) => Math.hypot(p[0] - mx, p[1] - my) - Math.hypot(q[0] - mx, q[1] - my));
    const inView = (p: [number, number]) => p[0] >= x0 && p[0] <= x1 && p[1] >= y0 && p[1] <= y1;
    for (const p of want) if (inView(p)) this.request(p[0], p[1]);
    this.viewReady = want.every(p => !inView(p) || this.chunks.has(p[1] * this.chunkCols + p[0]));   // every chunk the view itself needs is baked (the ring may still be on its way)
    if (this.worker || this.starting) { if (this.worker) for (const p of want) { if (this.inflight.size >= this.pool.length + 1) break; if (!inView(p)) this.request(p[0], p[1]); } return this.complete(); }
    const t0 = performance.now();
    for (const p of want) { if (inView(p)) continue; if (performance.now() - t0 > budgetMs) return false; this.request(p[0], p[1]); }
    return this.complete();
  }
  private dropCoarse(key: number) { const c = this.coarse.get(key); if (c) { c.width = c.height = 0; this.coarse.delete(key); } }
  private texCanvas = new Map<Tex, Canvas>();
  private asCanvas(tx: Tex): Canvas { let c = this.texCanvas.get(tx); if (!c) { c = make(tx.w, tx.h); (c.getContext('2d') as Ctx).putImageData(new ImageData(tx.d as Uint8ClampedArray<ArrayBuffer>, tx.w, tx.h), 0, 0); this.texCanvas.set(tx, c); } return c; }
  /** A cheap picture of a chunk that is not baked yet, built on first need: every tile filled with its ground's first texture as a repeating pattern aligned to the world (a few tile-sized fills, no per-pixel work). */
  private coarseFor(cx: number, cy: number): Canvas {
    const key = cy * this.chunkCols + cx; let c = this.coarse.get(key); if (c) return c;
    const inp = this.input(); const T = this.art.tilePx, tw = Math.min(CHUNK, this.map.width - cx * CHUNK), th = Math.min(CHUNK, this.map.height - cy * CHUNK);
    c = make(tw * T, th * T); const x = c.getContext('2d') as Ctx;
    if (typeof DOMMatrix !== 'undefined') {
      const pats = new Map<Tex, CanvasPattern>(); const ox = cx * CHUNK * T, oy = cy * CHUNK * T;
      for (let ty = 0; ty < th; ty++) for (let tx = 0; tx < tw; tx++) {
        const q = (cy * CHUNK + ty) * this.map.width + cx * CHUNK + tx; const g = inp.ground[q], v = inp.variant?.[q] ?? 0; const tex = inp.tex;
        const s = g === 'water' ? tex.deep[0] : g === 'path' ? tex.path[0] : g === 'stone' ? tex.stone[Math.min(v, tex.stone.length - 1)] : g === 'soil' ? tex.soil[Math.min(v, tex.soil.length - 1)] : tex.grass[0];
        let pat = pats.get(s); if (!pat) { pat = x.createPattern(this.asCanvas(s) as CanvasImageSource, 'repeat')!; pat.setTransform(new DOMMatrix([1, 0, 0, 1, -ox, -oy])); pats.set(s, pat); }
        x.fillStyle = pat; x.fillRect(tx * T, ty * T, T, T);
      }
    } else x.putImageData(new ImageData(coarseRegion(inp, cx * CHUNK, cy * CHUNK, CHUNK, CHUNK) as Uint8ClampedArray<ArrayBuffer>, tw * T, th * T), 0, 0);
    this.coarse.set(key, c); return c;
  }
  /** Keep at most `maxChunks` baked chunks: release the least recently used ones that the current view and its ring do not need. They are rebaked, identically, if the player comes back. */
  private trim() {
    if (this.chunks.size <= this.maxChunks) return;
    const old = [...this.chunks.entries()].filter(([, c]) => c.used < this.tick).sort((a, b) => a[1].used - b[1].used);
    for (const [k, c] of old) { if (this.chunks.size <= this.maxChunks) break; c.cv.width = c.cv.height = 0; if (c.mask) c.mask.width = c.mask.height = 0; if (c.surf) c.surf.width = c.surf.height = 0; this.chunks.delete(k); this.evictedChunks++; }
  }
  /** Bake everything (tests and tools). */
  prepareAll() { this.stopWorker(); for (let y = 0; y < this.chunkRows; y++) for (let x = 0; x < this.chunkCols; x++) this.bakeChunk(x, y); }
  complete() { return this.chunks.size === this.chunkCols * this.chunkRows; }
  /** true when every chunk fits in memory at once; only then is the worker released after the last chunk (otherwise it stays for rebakes) */
  private get fitsInMemory() { return this.totalChunks <= this.maxChunks; }

  private layout() {
    const T = this.art.tilePx; const env = this.pack.env.doc.frames;
    for (const p of this.art.props(this.map) as ArtProp[]) {
      const d = this.drawable(p); if (!d) continue; const ax = d.x + d.f.ax, ay = d.y + d.f.ay;
      if (p.wheel) d.wheel = { f: env[ENV_ANIMS.mill_wheel[0]], splash: ENV_ANIMS.splash.map(id => env[id]), x: ax + p.wheel.dx, y: ay + p.wheel.dy, sx: ax + p.wheel.splashDx, sy: ay + p.wheel.splashDy };
      (d.layer === 'decal' ? this.decals : d.layer === 'deck' ? this.decks : d.layer === 'overhead' ? this.overhead : this.objects).push(d);
    }
    this.objects.sort((a, b) => a.sortY - b.sortY || a.x - b.x);
  }
  private drawable(p: ArtProp): Drawable | null {
    const T = this.art.tilePx; const atl = p.atlas ? this.pack[p.atlas] : this.pack.env; const f = atl.doc.frames[p.frame]; if (!f) return null;
    const ax = p.tx * T + T / 2 + (p.ox ?? 0), ay = p.ty * T + T + (p.oy ?? 0);
    return { f, id: p.frame, x: ax - f.ax, y: ay - f.ay, sortY: rowKey(p.ty, T), layer: p.layer ?? f.layer ?? 'object', atlas: p.atlas ? this.pack[p.atlas] : undefined };
  }
  /** pieces added by what has happened in this life (scenery.ts): drawn live with the standing objects, never baked, not solid */
  private extra: Drawable[] = []; private extraKey = ''; private glints: { x: number; y: number }[] = [];
  setScenery(keys: readonly string[]) {
    const key = keys.join(); if (key === this.extraKey) return; this.extraKey = key;
    this.extra = sceneryProps(this.map, keys).flatMap(p => this.drawable(p) ?? []);
    this.glints = glintSpots(this.map, keys);
  }
  /** Replace the lighting (a future time-of-day or weather system calls this): shadow masks depend on it, so they and the baked chunks are rebuilt. */
  setLighting(l: Lighting) { this.lighting = l; this.maskCache.clear(); for (const c of this.chunks.values()) c.cv.width = c.cv.height = 0; this.chunks.clear(); this.bakedChunks = 0; this.onChunk?.(); }
  getLighting() { return this.lighting; }
  /** Which sprites cast a static shadow (cheap; the masks themselves are built when a chunk first needs them). */
  private collectShadowItems() {
    this.shadowItems = [];
    for (const d of [...this.objects, ...this.decals]) { const kind: ShadowKind = d.layer === 'decal' ? 'none' : KIND_OF_GROUP[d.f.group ?? 'prop'] ?? 'prop'; if (kind !== 'none') this.shadowItems.push({ d, kind }); }
  }
  private maskFor(d: Drawable, kind: ShadowKind): ShadowMask {
    let m = this.maskCache.get(d.id); if (m) return m; const T = this.art.tilePx;
    const foot = d.f.footprint ? d.f.footprint[0] * T : Math.min(d.f.w, T * 2); const px = (d.atlas ?? this.pack.env).pixels(d.id);
    m = shadowMask(px, d.f.ax, d.f.ay, kind, this.lighting, kind === 'building' ? Math.min(d.f.w * 0.9, foot) : Math.min(d.f.w * 0.8, foot)); this.maskCache.set(d.id, m); return m;
  }
  /** The static shadows that fall inside one chunk, painted in the same order as the old whole-map layer (chunk origins are even, so the half-tone rim parity is unchanged). */
  private chunkShadow(cx0: number, cy0: number, w: number, h: number): Canvas | null {
    const ts = performance.now(); let buf: Uint8ClampedArray | null = null;
    for (const it of this.shadowItems) {
      const gx = Math.round(it.d.x + it.d.f.ax), gy = Math.round(it.d.y + it.d.f.ay);
      // exact bounds from the (cached, once per frame id) mask: no assumption about the light's direction or length
      const m = this.maskFor(it.d, it.kind); if (gx + m.x + m.w <= cx0 || gx + m.x >= cx0 + w || gy + m.y + m.h <= cy0 || gy + m.y >= cy0 + h) continue;
      buf ??= new Uint8ClampedArray(w * h * 4); paintShadow(buf, w, h, m, gx - cx0, gy - cy0, this.lighting);
    }
    this.shadowMs += performance.now() - ts; if (!buf) return null;
    const c = make(w, h); (c.getContext('2d') as Ctx).putImageData(new ImageData(buf as Uint8ClampedArray<ArrayBuffer>, w, h), 0, 0); return c;
  }

  /** where each character was drawn in this frame, in logical screen pixels (recorded for the separate character layer of the ?hd=1 trial) */
  boxes: { x: number; y: number; w: number; h: number }[] = [];
  /** With `chars`, the characters are drawn on that separate (sharper) layer instead, and anything standing in front of them is rubbed out of it. */
  draw(c: Ctx, cx: number, cy: number, w: number, h: number, t: number, actors: Actor[], chars?: Ctx) {
    this.boxes = [];
    const img = this.pack.env.img; const T = this.art.tilePx, S = CHUNK * T; this.prepare(cx, cy, w, h);
    const timg = this.pack.terrain.img; const surf = Math.floor(t / SURF_MS); const tall: Drawable[] = [];
    if (this.wooded) this.drawSurround(c, cx, cy, w, h);
    const x0 = Math.max(0, Math.floor(cx / S)), x1 = Math.min(this.chunkCols - 1, Math.floor((cx + w - 1) / S)), y0 = Math.max(0, Math.floor(cy / S)), y1 = Math.min(this.chunkRows - 1, Math.floor((cy + h - 1) / S));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const ch = this.chunks.get(y * this.chunkCols + x); if (!ch) { c.drawImage(this.coarseFor(x, y) as CanvasImageSource, x * S - cx, y * S - cy); continue; }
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
    const objs = this.objects.filter(vis); for (const d of this.extra) if (d.layer !== 'overhead' && vis(d)) objs.push(d); for (const d of tall) if (vis(d)) objs.push(d);
    const rub = (img2: CanvasImageSource, f: { x: number; y: number; w: number; h: number }, x: number, y: number) => {
      if (!chars || !this.boxes.some(b => x < b.x + b.w && x + f.w > b.x && y < b.y + b.h && y + f.h > b.y)) return;
      chars.globalCompositeOperation = 'destination-out'; chars.drawImage(img2, f.x, f.y, f.w, f.h, x, y, f.w, f.h); chars.globalCompositeOperation = 'source-over';
    };
    const stand = (d: Drawable) => {
      blit(d); rub((d.atlas ?? this.pack.env).img, d.f, d.x - cx, d.y - cy);
      if (d.wheel) { const wf = d.wheel.f; const sp = d.wheel.splash[Math.floor(t / WHEEL_MS) % d.wheel.splash.length];
        for (const [f, x, y] of [[wf, d.wheel.x - wf.ax - cx, d.wheel.y - wf.ay - cy], [sp, d.wheel.sx - sp.ax - cx, d.wheel.sy - sp.ay - cy]] as const) { c.drawImage(img, f.x, f.y, f.w, f.h, x, y, f.w, f.h); rub(img, f, x, y); } }
    };
    for (const e of drawOrder(objs, actors)) { if (e.kind === 'actor') e.item.draw(chars ?? c); else stand(e.item); }
    if (this.wooded) this.softenEdges(c, cx, cy, w, h);
    for (const d of [...this.overhead, ...this.extra.filter(e => e.layer === 'overhead')]) if (vis(d)) { blit(d); rub((d.atlas ?? this.pack.env).img, d.f, d.x - cx, d.y - cy); }
  }
  /** Woodland past the edge of a small map, so a wide screen shows more country and not a black bar. Scenery only: nothing there can be walked to. */
  private drawSurround(c: Ctx, cx: number, cy: number, w: number, h: number) {
    const T = this.art.tilePx, mw = this.map.width * T, mh = this.map.height * T;
    if (cx >= 0 && cy >= 0 && cx + w <= mw && cy + h <= mh) return;
    c.fillStyle = '#24452a'; c.fillRect(0, 0, w, h);
    const env = this.pack.env, SX = 34, SY = 26; const trees = ['tree_oak', 'tree_medium', 'tree_conifer', 'tree_oak'];
    for (let gy = Math.floor(cy / SY) - 1; gy <= Math.ceil((cy + h) / SY) + 3; gy++) for (let gx = Math.floor(cx / SX) - 2; gx <= Math.ceil((cx + w) / SX) + 2; gx++) {
      const x = gx * SX + (gy & 1 ? SX / 2 : 0) + Math.round((hash(gx, gy, 71) - 0.5) * 12), y = gy * SY + Math.round((hash(gx, gy, 72) - 0.5) * 8);
      if (x > 8 && x < mw - 8 && y > 8 && y < mh) continue;   // under the map
      const f = env.doc.frames[trees[Math.floor(hash(gx, gy, 73) * trees.length)]]; if (f) c.drawImage(env.img, f.x, f.y, f.w, f.h, x - f.ax - cx, y - f.ay - cy, f.w, f.h);
    }
    c.fillStyle = 'rgba(8,24,18,0.4)'; c.fillRect(0, 0, w, h);   // the map is painted over this, so only the surround is shaded
  }
  /** The woodland's shade reaches a little way into the map in flat steps, so there is no ruled line where the walkable map ends. */
  private softenEdges(c: Ctx, cx: number, cy: number, w: number, h: number) {
    const T = this.art.tilePx, mw = this.map.width * T, mh = this.map.height * T, STEP = 7;
    if (cx >= 0 && cy >= 0 && cx + w <= mw && cy + h <= mh) return;   // no surround in view
    [0.3, 0.22, 0.14, 0.07].forEach((a, i) => {
      const o = i * STEP; c.fillStyle = `rgba(8,24,18,${a})`;
      c.fillRect(o - cx, o - cy, mw - 2 * o, STEP); c.fillRect(o - cx, mh - o - STEP - cy, mw - 2 * o, STEP);
      c.fillRect(o - cx, o + STEP - cy, STEP, mh - 2 * o - 2 * STEP); c.fillRect(mw - o - STEP - cx, o + STEP - cy, STEP, mh - 2 * o - 2 * STEP);
    });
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
    this.boxes.push({ x: Math.round(px - cx) - 22, y: Math.round(py - cy) - 58, w: 44, h: 66 });
    const m = this.actorMask, l = this.lighting; c.fillStyle = `rgba(${l.color[0]},${l.color[1]},${l.color[2]},${l.alpha * 0.85})`;
    for (let y = 0; y < m.h; y++) { let x = 0; while (x < m.w) { if (!m.a[y * m.w + x]) { x++; continue; } let e = x; while (e < m.w && m.a[y * m.w + e]) e++; c.fillRect(Math.round(px + m.x + x - cx + l.dir.x * 1.5), Math.round(py + m.y + y - cy + 1), e - x, 1); x = e; } }
  }
  /** Draw the hero at the foot point (px, py) in map pixels. `walk` is the progress through the current tile step (0..1) or null when standing. */
  drawHero(c: Ctx, cx: number, cy: number, px: number, py: number, facing: string, walk: { f: number; step: number } | null, young = false) {
    const hd = heroTrialKey(facing, walk, young); if (hd && this.drawTrial(c, cx, cy, px, py, hd)) return;
    const id = heroFrameId(facing, walk);
    const f = this.pack.hero.doc.frames[id]; if (!f) return;
    this.drawActorShadow(c, cx, cy, px, py);
    c.drawImage(this.pack.hero.img, f.x, f.y, f.w, f.h, Math.round(px - f.ax - cx), Math.round(py - f.ay - cy), f.w, f.h);
  }
  /** The 96x144 characters (trial96.ts), once loaded; until then, and with ?hd=0, the small art is drawn. */
  trial: TrialArt | null = null;
  private drawTrial(c: Ctx, cx: number, cy: number, px: number, py: number, key: TrialKey): boolean {
    if (!this.trial) return false;
    this.drawActorShadow(c, cx, cy, px, py);
    c.drawImage(this.trial[key], Math.round(px - CELL.ax - cx), Math.round(py - CELL.ay - cy), CELL.w, CELL.h);
    return true;
  }
  /** A villager. There is no villager artwork yet, so this is a stand-in made from the hero's sprite (villagers.ts). */
  drawVillager(c: Ctx, cx: number, cy: number, px: number, py: number, facing: string, look: Look, trialAs: TrialKey | null = null) {
    if (facing === 's' && trialAs && this.drawTrial(c, cx, cy, px, py, trialAs)) return;
    const id = heroFrameId(facing, null); const f = this.pack.hero.doc.frames[id]; if (!f) return;
    const key = `${id}:${look.dye}:${look.hair}:${look.tall}:${look.wide}`; let cv = this.villagers.get(key);
    if (!cv) { const src = this.pack.hero.pixels(id); const v = villagerPixels(src.d, src.w, src.h, look); cv = make(v.w, v.h); (cv.getContext('2d') as Ctx).putImageData(new ImageData(v.d as Uint8ClampedArray<ArrayBuffer>, v.w, v.h), 0, 0); this.villagers.set(key, cv); }
    this.drawActorShadow(c, cx, cy, px, py);
    c.drawImage(cv as CanvasImageSource, Math.round(px - f.ax - cx - (cv.width - f.w) / 2), Math.round(py - f.ay - cy - look.tall));
  }
  private villagers = new Map<string, Canvas>();
  /** After the day/night tint: lamps and windows glow as it gets dark, butterflies visit the flowers by day and fireflies by night. */
  drawLife(c: Ctx, cx: number, cy: number, w: number, h: number, tint: number, t: number, hero?: { x: number; y: number }) {
    const dark = Math.min(1, Math.max(0, (tint - 0.1) / 0.4));
    const seen = (x: number, y: number, r: number) => x + r > cx && x - r < cx + w && y + r > cy && y - r < cy + h;
    if (dark > 0) {
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = dark;
      for (const d of [...this.objects, ...this.extra]) for (const [lx, ly, r] of LIGHTS[d.id] ?? []) {
        const x = d.x + lx, y = d.y + ly; if (seen(x, y, r)) c.drawImage(this.glow(r) as CanvasImageSource, Math.round(x - r - cx), Math.round(y - r - cy));
      }
      // a little light goes with the hero, so they can still be picked out on a small screen at night
      if (hero) { c.globalAlpha = dark * 0.45; c.drawImage(this.glow(34) as CanvasImageSource, Math.round(hero.x - 34 - cx), Math.round(hero.y - 52 - cy)); }
      c.restore();
    }
    // something small catching the light where a find lies; with reduced motion it is a still speck
    for (const g of this.glints) {
      const T = this.art.tilePx, x = g.x * T + T - 8 - cx, y = g.y * T + T - 10 - cy, n = t ? glintSize(t, g.x, g.y) : 1;
      if (!n || x < -4 || y < -4 || x > w + 4 || y > h + 4) continue;
      c.fillStyle = 'rgba(255,236,150,0.85)'; c.fillRect(x - n - 1, y, n * 2 + 3, 1); c.fillRect(x, y - n - 1, 1, n * 2 + 3);
      c.fillStyle = '#fffdf0'; c.fillRect(x - 1, y, 3, 1); c.fillRect(x, y - 1, 1, 3);
    }
    if (!t) return;   // reduced motion: no drifting things
    const night = dark > 0.6; if (!night && dark > 0) return;
    for (const d of this.decals) {
      if (d.f.group !== 'flower' || !seen(d.x, d.y, 40)) continue;
      const k = hash(d.x, d.y, 41); if (k > (night ? 0.45 : 0.14)) continue;
      const p = t / (night ? 1400 : 700) + k * 90;
      const x = Math.round(d.x + d.f.w / 2 + Math.sin(p) * 12 + Math.sin(p * 2.3) * 4 - cx), y = Math.round(d.y - 4 + Math.cos(p * 1.4) * 7 - cy);
      if (night) { if (Math.sin(p * 3) > -0.3) { c.fillStyle = 'rgba(210,255,120,0.35)'; c.fillRect(x - 1, y - 1, 3, 3); c.fillStyle = '#f2ffb0'; c.fillRect(x, y, 1, 1); } }
      else { const open = Math.floor(t / 130 + k * 7) % 2; c.fillStyle = k < 0.07 ? '#fff4d0' : '#ffb545'; c.fillRect(x - 1 - open, y, 1 + open, 2); c.fillRect(x + 1, y, 1 + open, 2); c.fillStyle = '#4a3020'; c.fillRect(x, y, 1, 2); }
    }
  }
  /** The lamp and hero light as it falls on the characters of the separate layer (only where something is already drawn there). */
  lightCharacters(c: Ctx, cx: number, cy: number, w: number, h: number, tint: number, hero: { x: number; y: number }) {
    const dark = Math.min(1, Math.max(0, (tint - 0.1) / 0.4)); if (!(dark > 0)) return;
    c.save(); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = dark * 0.6;
    for (const d of this.objects) for (const [lx, ly, r] of LIGHTS[d.id] ?? []) { const x = d.x + lx, y = d.y + ly; if (x + r > cx && x - r < cx + w && y + r > cy && y - r < cy + h) c.drawImage(this.glow(r) as CanvasImageSource, Math.round(x - r - cx), Math.round(y - r - cy)); }
    c.globalAlpha = dark * 0.3; c.drawImage(this.glow(34) as CanvasImageSource, Math.round(hero.x - 34 - cx), Math.round(hero.y - 52 - cy));
    c.restore();
  }
  private glows = new Map<number, Canvas>();
  /** A warm pool of light in a few flat bands, so it stays crisp like the rest of the artwork. */
  private glow(r: number): Canvas {
    let cv = this.glows.get(r); if (cv) return cv; cv = make(r * 2, r * 2); const x = cv.getContext('2d') as Ctx; const d = new Uint8ClampedArray(r * r * 16);
    for (let py = 0; py < r * 2; py++) for (let px = 0; px < r * 2; px++) {
      const q = Math.hypot(px + 0.5 - r, py + 0.5 - r) / r; if (q >= 1) continue;
      const i = (py * r * 2 + px) * 4; d[i] = 255; d[i + 1] = 176; d[i + 2] = 72; d[i + 3] = q < 0.25 ? 120 : q < 0.5 ? 68 : q < 0.75 ? 36 : 16;
    }
    x.putImageData(new ImageData(d as Uint8ClampedArray<ArrayBuffer>, r * 2, r * 2), 0, 0); this.glows.set(r, cv); return cv;
  }
  static hash = hash;
}
