/**
 * Chunk management in ArtScene (Stage 4A): bounded retention with least-recently-used eviction, identical rebakes, per-chunk shadows, no whole-map allocation,
 * stand-ins, deterministic output. Runs headless with a recording stand-in for OffscreenCanvas; the worker path is covered by the browser smoke and stress scripts.
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { CHUNK, type ArtScene } from './scene';
import { FakeCanvas, installFakes, removeFakes, rec, sceneOf, view } from './testkit';

beforeAll(installFakes); afterAll(removeFakes);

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

