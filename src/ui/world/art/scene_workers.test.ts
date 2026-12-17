/**
 * Worker-pool lifecycle of ArtScene (Stage 4A review): start-up, failure, cancellation, scene change and re-entry, duplicate arrivals. Runs with fake workers that
 * answer only when the test says so, so the awaits inside `startWorker()` can be held and interleaved deterministically.
 */
import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { deferredCtor, FakeWorker, installFakes, readyCtor, removeFakes, sceneWith, view } from './testkit';
import type { WorkerCtor } from './scene';

beforeAll(installFakes); afterAll(removeFakes); beforeEach(() => FakeWorker.reset());
const ready = readyCtor as unknown as () => Promise<WorkerCtor>;
const live = () => FakeWorker.all.filter(w => w.alive);

describe('start-up', () => {
  it('starts a pool of the requested size, each worker gets the init message once, and bake jobs go to the least loaded worker', async () => {
    const s = sceneWith(64, 64, { workerCtor: ready, workers: 2 }); s.markStarting(); await s.startWorker();
    expect(live()).toHaveLength(2); for (const w of live()) expect(w.sent.filter(m => m.type === 'init')).toHaveLength(1);
    s.prepare(...view(0, 0)); const counts = live().map(w => w.jobs.length); expect(counts[0] + counts[1]).toBeGreaterThanOrEqual(4); expect(Math.abs(counts[0] - counts[1])).toBeLessThanOrEqual(1);
  });
  it('requests made while the pool is still starting wait, then go out once it is up; nothing is baked on the main thread meanwhile', async () => {
    const d = deferredCtor(); const s = sceneWith(64, 64, { workerCtor: d.ctor, workers: 2 }); s.markStarting(); const started = s.startWorker();
    s.prepare(...view(0, 0)); expect(s.bakedChunks).toBe(0); expect(FakeWorker.all).toHaveLength(0);
    d.resolve(); await started; expect(live().reduce((n, w) => n + w.jobs.length, 0)).toBeGreaterThan(0); expect(s.bakedChunks).toBe(0);
    for (const w of live()) w.flush(); expect(s.bakedChunks).toBeGreaterThan(0);
  });
});

describe('cancellation and scene changes', () => {
  it('REPRODUCTION: leaving a scene while startWorker() awaits its import must not leave workers running (stopWorker during the await)', async () => {
    const d = deferredCtor(); const s = sceneWith(64, 64, { workerCtor: d.ctor, workers: 2 }); s.markStarting(); const started = s.startWorker();
    s.stopWorker();   // the player leaves the map while the worker module is still loading
    d.resolve(); await started;
    expect(live(), 'no worker may be alive after the scene was left').toHaveLength(0);
  });
  it('leaving and immediately re-entering starts exactly one pool and the chunks bake', async () => {
    const d = deferredCtor(); const s = sceneWith(64, 64, { workerCtor: d.ctor, workers: 2 }); s.markStarting(); const first = s.startWorker(); s.stopWorker(); const second = s.startWorker();
    d.resolve(); await Promise.all([first, second]);
    expect(live()).toHaveLength(2); s.prepare(...view(0, 0)); for (const w of live()) w.flush(); expect(s.bakedChunks).toBeGreaterThan(0);
    expect(FakeWorker.all.filter(w => !w.alive).length, 'any worker created for the abandoned start was terminated').toBe(FakeWorker.all.length - 2);
  });
  it('a scene that was left (workers stopped, map incomplete) restarts a fresh pool when entered again and keeps baking', async () => {
    const s = sceneWith(160, 160, { workerCtor: ready, workers: 2 }); s.markStarting(); await s.startWorker(); s.prepare(...view(0, 0)); live().forEach(w => w.flush());
    const before = s.bakedChunks; s.stopWorker(); expect(live()).toHaveLength(0);
    await s.startWorker(); expect(live()).toHaveLength(2); s.prepare(...view(60, 60)); live().forEach(w => w.flush()); expect(s.bakedChunks).toBeGreaterThan(before);
  });
  it('stopWorker twice, or before any start, is harmless', async () => {
    const s = sceneWith(64, 64, { workerCtor: ready, workers: 2 }); s.stopWorker(); s.stopWorker(); await s.startWorker(); expect(live()).toHaveLength(2); s.stopWorker(); s.stopWorker(); expect(live()).toHaveLength(0);
  });
});

describe('failure', () => {
  it('one worker failing hands its chunks to the other and the pool carries on', async () => {
    const s = sceneWith(64, 64, { workerCtor: ready, workers: 2 }); s.markStarting(); await s.startWorker(); s.prepare(...view(0, 0));
    const [a, b] = live(); const lost = a.jobs.length; expect(lost).toBeGreaterThan(0); a.fail();
    expect(a.alive).toBe(false); expect(live()).toHaveLength(1); b.flush(); expect(b.jobs.length).toBeGreaterThan(lost); expect(s.bakedChunks).toBeGreaterThan(0);
  });
  it('every worker failing falls back to baking on the main thread, for what was in flight and for everything after', async () => {
    const s = sceneWith(64, 64, { workerCtor: ready, workers: 2 }); s.markStarting(); await s.startWorker(); s.prepare(...view(0, 0)); expect(s.bakedChunks).toBe(0);
    for (const w of [...live()]) w.fail(); expect(live()).toHaveLength(0); expect(s.bakedChunks).toBeGreaterThan(0);   // the lost chunks were baked synchronously
    const n = s.bakedChunks; s.prepare(...view(20, 8), 1e9); expect(s.bakedChunks).toBeGreaterThan(n);
  });
  it('a worker module that fails to load falls back to main-thread baking', async () => {
    const d = deferredCtor(); const s = sceneWith(64, 64, { workerCtor: d.ctor, workers: 2 }); s.markStarting(); const started = s.startWorker(); s.prepare(...view(0, 0), 1e9);
    d.reject(new Error('blocked')); await started.catch(() => undefined); await Promise.resolve();
    expect(FakeWorker.all).toHaveLength(0); expect(s.bakedChunks).toBeGreaterThan(0);
  });
});

describe('arrivals', () => {
  it('a duplicate arrival for the same chunk is ignored (counted and stored once)', async () => {
    const s = sceneWith(64, 64, { workerCtor: ready, workers: 1 }); s.markStarting(); await s.startWorker(); s.prepare(...view(0, 0)); const [w] = live(); const j = w.jobs[0];
    w.reply(j.cx!, j.cy!); const once = s.bakedChunks; w.reply(j.cx!, j.cy!); expect(once).toBe(1); expect(s.bakedChunks).toBe(1);
  });
  it('a chunk arriving after the scene was left is still stored harmlessly (no exception, no worker revived)', async () => {
    const s = sceneWith(64, 64, { workerCtor: ready, workers: 1 }); s.markStarting(); await s.startWorker(); s.prepare(...view(0, 0)); const [w] = live(); const j = w.jobs[0]; s.stopWorker();
    expect(() => w.reply(j.cx!, j.cy!)).not.toThrow(); expect(live()).toHaveLength(0);
  });
});
