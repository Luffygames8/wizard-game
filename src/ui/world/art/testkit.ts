/**
 * Test kit for ArtScene without a browser: a recording stand-in for OffscreenCanvas, a synthetic artwork pack and a synthetic map. Test-only (never imported by the game).
 */
import { createHash } from 'node:crypto';
import { ArtScene } from './scene';
import type { ArtMap } from './artMaps';
import type { ArtPack, Atlas, AtlasDoc } from './atlas';
import type { Tex } from './ground';
import type { CompiledMap } from '../../../systems/spatial';

const g = globalThis as Record<string, unknown>;
const saved: Record<string, unknown> = {};
export interface Rec { canvases: FakeCanvas[]; big: number[] }
export const rec: Rec = { canvases: [], big: [] };
export class FakeCtx { constructor(private c: FakeCanvas) {} putImageData(d: { data: Uint8ClampedArray }) { this.c.puts.push(createHash('sha256').update(d.data).digest('hex')); } drawImage() { this.c.draws++; } fillRect() { /* */ } clearRect() { /* */ } createPattern() { return { setTransform() { /* */ } }; } set fillStyle(_: unknown) { /* */ } set globalAlpha(_: number) { /* */ } set globalCompositeOperation(_: string) { /* */ } }
export class FakeCanvas { puts: string[] = []; draws = 0; private _w: number; private _h: number; constructor(w: number, h: number) { this._w = w; this._h = h; rec.canvases.push(this); rec.big.push(w * h); } get width() { return this._w; } set width(v: number) { this._w = v; } get height() { return this._h; } set height(v: number) { this._h = v; } getContext() { return new FakeCtx(this); } }
export function installFakes() { for (const k of ['OffscreenCanvas', 'ImageData', 'DOMMatrix']) saved[k] = g[k]; g.OffscreenCanvas = FakeCanvas; g.ImageData = class { constructor(public data: Uint8ClampedArray, public width: number, public height: number) {} }; delete g.DOMMatrix; }
export function removeFakes() { for (const k of Object.keys(saved)) { if (saved[k] === undefined) delete g[k]; else g[k] = saved[k]; } }

export const tex = (v: number, n = 16): Tex => { const d = new Uint8ClampedArray(n * n * 4); for (let i = 0; i < n * n; i++) { d[i * 4] = v + (i % 7); d[i * 4 + 1] = 90 + (i % 5); d[i * 4 + 2] = 60; d[i * 4 + 3] = 255; } return { w: n, h: n, d }; };
export const frames: AtlasDoc['frames'] = {}; for (const id of ['g_plain_0', 'g_meadow_0', 'g_shade_0', 'p_dirt_0', 'p_worn_0', 's_cob_0', 's_flag_0', 's_orn_0', 'f_plain_0', 'f_furrow_h_0', 'f_furrow_v_0', 'w_deep_0', 'w_shallow_0', 'p_trample_1']) frames[id] = { x: 0, y: 0, w: 16, h: 16, ax: 8, ay: 15 };
frames.tree_a = { x: 0, y: 0, w: 40, h: 56, ax: 20, ay: 55, group: 'tree' }; frames.house = { x: 0, y: 0, w: 96, h: 96, ax: 48, ay: 95, group: 'building' };
export const atlas = (): Atlas => ({ doc: { image: '', width: 64, height: 64, tilePx: 32, frames } as AtlasDoc, img: {} as CanvasImageSource, pixels: id => { const f = frames[id]; return tex(id.length * 13, f.w) as Tex & { w: number; h: number }; } });
export const pack = (): ArtPack => ({ env: atlas(), hero: atlas(), terrain: atlas(), interior: atlas() });
/** a W x H map: grass, a river column, a road row, a few trees and houses */
export function world(W: number, H: number) {
  const rows: string[] = []; for (let y = 0; y < H; y++) { let r = ''; for (let x = 0; x < W; x++) r += x > 3 && x < 7 ? 'w' : y === 5 ? 'p' : 'g'; rows.push(r); }
  const map = { id: 'stress', width: W, height: H, rows, solid: new Uint8Array(W * H) } as unknown as CompiledMap;
  const art: ArtMap = { mapId: 'stress', tilePx: 32, ground: { g: 'grass', p: 'path', w: 'water' }, overrides: [], groundOver: [], variants: [], reserve: [], ripples: [], targets: [], surfaces: [],
    props: () => { const P = []; for (let y = 2; y < H; y += 6) for (let x = 9; x < W; x += 7) P.push({ frame: (x + y) % 2 ? 'tree_a' : 'house', tx: x, ty: y, layer: 'object' as const }); return P; } };
  return { map, art };
}
export const sceneOf = (W: number, H: number, max: number) => { const w = world(W, H); return new ArtScene(w.map, pack(), w.art, undefined, { maxChunks: max, fingerprint: true }); };
export const view = (tx: number, ty: number) => [tx * 32, ty * 32, 12 * 32, 20 * 32] as const;   // a phone-sized window starting at a tile


/** A bake worker that does no work: it records messages and lets a test deliver (or fail) results at chosen moments. */
export class FakeWorker {
  static all: FakeWorker[] = []; static reset() { FakeWorker.all = []; }
  sent: { type: string; cx?: number; cy?: number; tx0?: number; ty0?: number; size?: number }[] = []; alive = true; done = 0;
  onmessage: ((e: { data: never }) => void) | null = null; onerror: (() => void) | null = null;
  constructor() { FakeWorker.all.push(this); }
  postMessage(m: FakeWorker['sent'][number]) { this.sent.push(m); }
  terminate() { this.alive = false; }
  get jobs() { return this.sent.filter(m => m.type === 'bake'); }
  /** answer every bake request not yet answered */
  flush() { const jobs = this.jobs; while (this.done < jobs.length) { const j = jobs[this.done++]; this.reply(j.cx!, j.cy!); } }
  reply(cx: number, cy: number, w = 256, h = 256) { this.onmessage?.({ data: { type: 'chunk', cx, cy, w, h, d: new Uint8ClampedArray(w * h * 4), kind: new Uint8Array(w * h), spots: [] } as never }); }
  fail() { this.onerror?.(); }
}
/** a worker constructor that resolves only when the test says so (to hold `startWorker()` at its await) */
export function deferredCtor() {
  let resolve!: () => void; let reject!: (e: Error) => void; const p = new Promise<void>((res, rej) => { resolve = res; reject = rej; });
  return { ctor: async () => { await p; return FakeWorker as unknown as new () => FakeWorker; }, resolve, reject };
}
export const readyCtor = async () => FakeWorker as unknown as new () => FakeWorker;
export const sceneWith = (W: number, H: number, opts: ConstructorParameters<typeof ArtScene>[4]) => { const w = world(W, H); return new ArtScene(w.map, pack(), w.art, undefined, opts); };
