/**
 * Chunk management in ArtScene (Stage 4A): bounded retention with least-recently-used eviction, identical rebakes, per-chunk shadows, no whole-map allocation,
 * stand-ins, deterministic output. Runs headless with a recording stand-in for OffscreenCanvas; the worker path is covered by the browser smoke and stress scripts.
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createHash } from 'node:crypto';
import { ArtScene, CHUNK } from './scene';
import type { ArtMap } from './artMaps';
import type { ArtPack, Atlas, AtlasDoc } from './atlas';
import type { Tex } from './ground';
import type { CompiledMap } from '../../../systems/spatial';

const g = globalThis as Record<string, unknown>;
const saved: Record<string, unknown> = {};
interface Rec { canvases: FakeCanvas[]; big: number[] }
const rec: Rec = { canvases: [], big: [] };
class FakeCtx { constructor(private c: FakeCanvas) {} putImageData(d: { data: Uint8ClampedArray }) { this.c.puts.push(createHash('sha256').update(d.data).digest('hex')); } drawImage() { this.c.draws++; } fillRect() { /* */ } clearRect() { /* */ } createPattern() { return { setTransform() { /* */ } }; } set fillStyle(_: unknown) { /* */ } set globalAlpha(_: number) { /* */ } set globalCompositeOperation(_: string) { /* */ } }
class FakeCanvas { puts: string[] = []; draws = 0; private _w: number; private _h: number; constructor(w: number, h: number) { this._w = w; this._h = h; rec.canvases.push(this); rec.big.push(w * h); } get width() { return this._w; } set width(v: number) { this._w = v; } get height() { return this._h; } set height(v: number) { this._h = v; } getContext() { return new FakeCtx(this); } }
beforeAll(() => { for (const k of ['OffscreenCanvas', 'ImageData', 'DOMMatrix']) saved[k] = g[k]; g.OffscreenCanvas = FakeCanvas; g.ImageData = class { constructor(public data: Uint8ClampedArray, public width: number, public height: number) {} }; delete g.DOMMatrix; });
afterAll(() => { for (const k of Object.keys(saved)) { if (saved[k] === undefined) delete g[k]; else g[k] = saved[k]; } });

const tex = (v: number, n = 16): Tex => { const d = new Uint8ClampedArray(n * n * 4); for (let i = 0; i < n * n; i++) { d[i * 4] = v + (i % 7); d[i * 4 + 1] = 90 + (i % 5); d[i * 4 + 2] = 60; d[i * 4 + 3] = 255; } return { w: n, h: n, d }; };
const frames: AtlasDoc['frames'] = {}; for (const id of ['g_plain_0', 'g_meadow_0', 'g_shade_0', 'p_dirt_0', 'p_worn_0', 's_cob_0', 's_flag_0', 's_orn_0', 'f_plain_0', 'f_furrow_h_0', 'f_furrow_v_0', 'w_deep_0', 'w_shallow_0', 'p_trample_1']) frames[id] = { x: 0, y: 0, w: 16, h: 16, ax: 8, ay: 15 };
frames.tree_a = { x: 0, y: 0, w: 40, h: 56, ax: 20, ay: 55, group: 'tree' }; frames.house = { x: 0, y: 0, w: 96, h: 96, ax: 48, ay: 95, group: 'building' };
const atlas = (): Atlas => ({ doc: { image: '', width: 64, height: 64, tilePx: 32, frames } as AtlasDoc, img: {} as CanvasImageSource, pixels: id => { const f = frames[id]; return tex(id.length * 13, f.w) as Tex & { w: number; h: number }; } });
const pack = (): ArtPack => ({ env: atlas(), hero: atlas(), terrain: atlas() });
/** a W x H map: grass, a river column, a road row, a few trees and houses */
function world(W: number, H: number) {
  const rows: string[] = []; for (let y = 0; y < H; y++) { let r = ''; for (let x = 0; x < W; x++) r += x > 3 && x < 7 ? 'w' : y === 5 ? 'p' : 'g'; rows.push(r); }
  const map = { id: 'stress', width: W, height: H, rows, solid: new Uint8Array(W * H) } as unknown as CompiledMap;
  const art: ArtMap = { mapId: 'stress', tilePx: 32, ground: { g: 'grass', p: 'path', w: 'water' }, overrides: [], groundOver: [], variants: [], reserve: [], ripples: [],
    props: () => { const P = []; for (let y = 2; y < H; y += 6) for (let x = 9; x < W; x += 7) P.push({ frame: (x + y) % 2 ? 'tree_a' : 'house', tx: x, ty: y, layer: 'object' as const }); return P; } };
  return { map, art };
}
const sceneOf = (W: number, H: number, max: number) => { const w = world(W, H); return new ArtScene(w.map, pack(), w.art, undefined, { maxChunks: max, fingerprint: true }); };
const view = (tx: number, ty: number) => [tx * 32, ty * 32, 12 * 32, 20 * 32] as const;   // a phone-sized window starting at a tile

describe('chunk retention', () => {
  it('a small map keeps every chunk (nothing is evicted when it all fits)', () => {
    const s = sceneOf(32, 24, 48); s.prepare(...view(0, 0), 1e9); s.prepare(...view(18, 4), 1e9); s.prepare(...view(0, 4), 1e9);
    expect(s.evictedChunks).toBe(0); expect(s.liveChunks).toBeGreaterThan(8);
  });
  it('walking across a large map keeps memory bounded: live chunks never exceed the budget plus what the current view needs', () => {
    const s = sceneOf(160, 160, 20); let peak = 0;
    for (let tx = 0; tx < 140; tx += 3) { s.prepare(...view(tx, 30), 1e9); peak = Math.max(peak, s.liveChunks); }
    for (let ty = 0; ty < 130; ty += 3) { s.prepare(...view(140, ty), 1e9); peak = Math.max(peak, s.liveChunks); }
    expect(s.evictedChunks).toBeGreaterThan(40); expect(peak).toBeLessThanOrEqual(20 + 12);   // the view and its ring (up to 5x6 = 30 chunks around a 12x20 tile window) are never evicted; peak stays within budget + 12
    expect(s.estimatedBytes).toBeLessThan(64 * 1024 * 1024);
  });
  it('the least recently used chunks go first: with three successive views, the oldest view is released before the middle one, and the current view is never touched', () => {
    const s = sceneOf(160, 160, 14); const S = CHUNK * 32; const one = (tx: number, ty: number) => [tx * 32, ty * 32, S - 1, S - 1] as const;   // a view of exactly one chunk, plus its ring of 8
    s.prepare(...one(80, 80), 1e9); s.prepare(...one(80, 80), 1e9); const A = s.liveChunks; s.prepare(...one(8 * 3 + 80, 80), 1e9); s.prepare(...one(8 * 3 + 80, 80), 1e9); s.prepare(...one(8 * 6 + 80, 80), 1e9);
    expect(A).toBeGreaterThanOrEqual(9); expect(s.liveChunks).toBeLessThanOrEqual(14 + 0);
    const cx = (t: number) => Math.floor(t / 8); const inA = [cx(80) - 1, cx(80), cx(80) + 1].flatMap(x => [cx(80) - 1, cx(80), cx(80) + 1].map(y => s.hasChunk(x, y)));
    const inB = [cx(104) - 1, cx(104), cx(104) + 1].flatMap(x => [cx(80) - 1, cx(80), cx(80) + 1].map(y => s.hasChunk(x, y))); const inC = [cx(128) - 1, cx(128), cx(128) + 1].flatMap(x => [cx(80) - 1, cx(80), cx(80) + 1].map(y => s.hasChunk(x, y)));
    expect(inC.every(Boolean), 'the current view and its ring are all present').toBe(true); expect(inA.filter(Boolean).length, 'the oldest view is gone').toBe(0);
    expect(inB.filter(Boolean).length, 'the middle view keeps what the budget allows').toBeGreaterThan(0); expect(inB.filter(Boolean).length).toBeLessThan(9);
  });
  it('a chunk that was evicted comes back with exactly the same pixels (deterministic reconstruction), final picture included', () => {
    const pic = (sc: ArtScene) => { const c = sc.chunkPicture(0, 0) as unknown as FakeCanvas; return c.puts.join('|') + '#' + c.draws; };   // ground upload(s) plus the number of composited draws (decals, dressing, shadows)
    const s = sceneOf(160, 160, 6); s.prepare(...view(0, 0), 1e9); const before = s.chunkFingerprint(0, 0)!; const picBefore = pic(s); expect(before).toMatch(/^[0-9a-f]{8}$/);
    s.prepare(...view(120, 120), 1e9); s.prepare(...view(120, 120), 1e9); expect(s.hasChunk(0, 0)).toBe(false); expect(s.evictedChunks).toBeGreaterThan(0);
    s.prepare(...view(0, 0), 1e9); expect(s.chunkFingerprint(0, 0)).toBe(before); expect(pic(s)).toBe(picBefore);
    const again = sceneOf(160, 160, 6); again.prepare(...view(0, 0), 1e9); expect(again.chunkFingerprint(0, 0)).toBe(before); expect(pic(again)).toBe(picBefore);   // and a fresh scene agrees: no hidden state
  });
  it('evicted canvases are released (their size is set to zero so the browser can free the memory)', () => {
    rec.canvases.length = 0; const s = sceneOf(160, 160, 4); s.prepare(...view(0, 0), 1e9); s.prepare(...view(120, 120), 1e9); s.prepare(...view(120, 120), 1e9);
    expect(rec.canvases.filter(c => c.width === 0 && c.height === 0).length).toBeGreaterThan(3);
  });
});

describe('per-chunk shadows and allocation', () => {
  it('no canvas or buffer is ever as large as the map: the biggest allocation is one chunk (this is what overflowed iOS canvas limits on large maps)', () => {
    rec.big.length = 0; const s = sceneOf(160, 160, 12); s.prepare(...view(40, 40), 1e9); s.prepare(...view(120, 20), 1e9);
    const S = CHUNK * 32; expect(Math.max(...rec.big)).toBeLessThanOrEqual(S * S); expect(160 * 32 * 160 * 32).toBeGreaterThan(Math.max(...rec.big) * 100);
  });
  it('constructing a scene allocates no canvas at all (the old whole-map shadow layer was built here)', () => {
    rec.canvases.length = 0; sceneOf(160, 160, 12); expect(rec.canvases.length).toBe(0);
  });
});

