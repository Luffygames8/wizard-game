#!/usr/bin/env node
/**
 * World engine measurements (World Engine Foundation, section 6): (1) map-size scaling with the real ArtScene, real artwork, real bake worker and real canvases in
 * Chromium, and (2) repeated map transitions (scene dropped and rebuilt, as on entering and leaving an interior) with heap, worker and canvas retention.
 *   node scripts/world-measure.mjs [out.json]
 * Uses the Vite dev server (:4185) and stops only that server. Numbers come from headless Chromium on this machine: relative trends are meaningful, absolute
 * frame times are not a phone's.
 */
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url); const { chromium, devices } = require('playwright');
const out = process.argv[2] ?? null; const PORT = 4185;
const srv = spawn('npx', ['vite', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' }); const sleep = ms => new Promise(r => setTimeout(r, ms));
for (let i = 0; i < 80; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* wait */ } await sleep(250); }
const b = await chromium.launch({ args: ['--enable-precise-memory-info', '--js-flags=--expose-gc'] }); let result;
try {
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport: { width: 390, height: 664 } }); const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(String(e)));
  await page.goto(`http://localhost:${PORT}/?test=1`); await sleep(1500);
  result = await page.evaluate(async () => {
    const { ArtScene } = await import('/src/ui/world/art/scene.ts'); const { loadArt } = await import('/src/ui/world/art/atlas.ts');
    const pack = await loadArt(); if (!pack) throw new Error('art did not load');
    // count workers created and terminated
    const W0 = window.Worker; let created = 0, terminated = 0; window.Worker = class extends W0 { constructor(...a) { super(...a); created++; } terminate() { terminated++; return super.terminate(); } };
    const h = (x, y, n) => { let v = (x * 374761393 + y * 668265263 + n * 2147483647) | 0; v = (v ^ (v >>> 13)) * 1274126177; return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
    const make = (W, H, id) => {
      const rows = []; const rx = y => Math.round(W * 0.47 + 9 * Math.sin(y / 11));
      for (let y = 0; y < H; y++) { let r = ''; for (let x = 0; x < W; x++) r += Math.abs(x - rx(y)) <= 2 ? 'w' : (y % 30 === 15 || x % 40 === 20) ? 'p' : (x > W * 0.67 && x < W * 0.67 + 12 && y > 40 && y < 52) ? 's' : (x < 3 || y < 3) ? 't' : 'g'; rows.push(r); }
      const solid = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ('wt'.includes(rows[y][x])) solid[y * W + x] = 1;
      const map = { id, name: id, width: W, height: H, rows, solid };
      const art = { mapId: id, tilePx: 32, ground: { g: 'grass', p: 'path', s: 'stone', w: 'water', t: 'grass' }, overrides: [], groundOver: [], variants: [], reserve: [], ripples: [],
        props: () => { const P = []; for (let y = 6; y < H - 6; y += 9) for (let x = 6; x < W - 6; x += 8) { if (Math.abs(x - rx(y)) < 5) continue; const r = h(x, y, 1); P.push({ frame: r < 0.3 ? 'inn' : r < 0.45 ? 'cottage' : r < 0.9 ? 'tree_oak' : 'well', tx: x, ty: y, layer: 'object' }); } return P; } };
      return { map, art };
    };
    const heap = () => (performance.memory ? performance.memory.usedJSHeapSize : 0); const gc = async () => { window.gc?.(); await new Promise(r => setTimeout(r, 120)); window.gc?.(); };
    const VW = 390, VH = 664; const cv = document.createElement('canvas'); cv.width = VW; cv.height = VH; const c = cv.getContext('2d');
    // ---- 1. map size scaling
    const scaling = [];
    for (const N of [40, 80, 150, 300, 500]) {
      await gc(); const heap0 = heap(); const tC = performance.now(); const { map, art } = make(N, N, 'size' + N); const scene = new ArtScene(map, pack, art, undefined, { maxChunks: 48 }); const construct = performance.now() - tC;
      scene.markStarting(); await scene.startWorker();
      // first view: draw at the map centre until the viewport's chunks are baked
      const cx = Math.floor(N * 32 / 2 - VW / 2), cy = Math.floor(N * 32 / 2 - VH / 2); const t0 = performance.now(); let viewMs = null; const times = [];
      for (let i = 0; i < 400; i++) { const t1 = performance.now(); scene.draw(c, cx, cy, VW, VH, i * 16, []); times.push(performance.now() - t1); if (viewMs === null && scene.viewReady) viewMs = performance.now() - t0; if (viewMs !== null && i > 30) break; await new Promise(r => setTimeout(r, 16)); }
      // walk a diagonal, 240 frames
      let peakLive = 0, peakBytes = 0, peakHeap = 0; const walk = []; const maxX = N * 32 - VW, maxY = N * 32 - VH; for (let i = 0; i < 240; i++) walk.push([Math.round(maxX * i / 239), Math.round(maxY * i / 239)]);
      const wt = []; for (const [x, y] of walk) { const t1 = performance.now(); scene.draw(c, x, y, VW, VH, 0, []); wt.push(performance.now() - t1); peakLive = Math.max(peakLive, scene.liveChunks); peakBytes = Math.max(peakBytes, scene.estimatedBytes); peakHeap = Math.max(peakHeap, heap()); await new Promise(r => setTimeout(r, 8)); }
      wt.sort((p, q) => p - q); const q = p => +wt[Math.min(wt.length - 1, Math.floor(wt.length * p))].toFixed(2);
      scaling.push({ tiles: `${N}x${N}`, pixels: `${N * 32}x${N * 32}`, constructMs: +construct.toFixed(1), props: art.props().length, totalChunks: scene.totalChunks, viewReadyMs: viewMs === null ? null : +viewMs.toFixed(0), peakLiveChunks: peakLive, peakChunkMB: +(peakBytes / 1048576).toFixed(1), jsHeapDeltaMB: +((peakHeap - heap0) / 1048576).toFixed(1), drawMs: { p50: q(0.5), p95: q(0.95), max: q(1) }, wholeMapShadowCanvasWouldBeMB: +(N * 32 * N * 32 * 4 / 1048576).toFixed(0) });
      scene.stopWorker();
    }
    // ---- 2. repeated map transitions: build a scene, view it, drop it, build the other; 80 cycles
    await gc(); const base = heap(); const cycles = 80; const samples = []; let prev = null; const A = make(40, 40, 'a'), B = make(24, 24, 'b'); const buildTimes = [];
    const w0 = { created, terminated };
    for (let i = 0; i < cycles; i++) {
      const { map, art } = i % 2 ? B : A; const t0 = performance.now(); const s = new ArtScene(map, pack, art, undefined, { maxChunks: 48 }); s.markStarting(); await s.startWorker();
      for (let k = 0; k < 40; k++) { s.draw(c, 0, 0, VW, VH, k * 16, []); if (s.hasChunk(0, 0)) break; await new Promise(r => setTimeout(r, 16)); }
      buildTimes.push(performance.now() - t0); if (prev) prev.stopWorker(); prev = s;
      if ((i + 1) % 20 === 0) { await gc(); samples.push({ after: i + 1, heapMB: +((heap() - base) / 1048576).toFixed(2), workersLive: (created - w0.created) - (terminated - w0.terminated) }); }
    }
    prev.stopWorker(); await gc();
    buildTimes.sort((p, q) => p - q);
    const transitions = { cycles, retainedHeapSamplesMB: samples, workersCreated: created - w0.created, workersTerminated: terminated - w0.terminated, finalWorkersLive: (created - w0.created) - (terminated - w0.terminated), finalHeapDeltaMB: +((heap() - base) / 1048576).toFixed(2), buildToFirstChunkMs: { p50: +buildTimes[cycles >> 1].toFixed(0), p95: +buildTimes[Math.floor(cycles * 0.95)].toFixed(0), max: +buildTimes[cycles - 1].toFixed(0) } };
    return { scaling, transitions };
  });
  result.pageErrors = errors; console.log(JSON.stringify(result, null, 1)); if (out) writeFileSync(out, JSON.stringify(result, null, 1) + '\n');
} finally { await b.close(); srv.kill(); }
process.exit(result && !result.pageErrors.length ? 0 : 1);
