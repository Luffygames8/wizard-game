#!/usr/bin/env node
/**
 * Large synthetic map stress test (Stage 4A, A4/A5): a 150 x 150 tile map (4800 x 4800 px; the old whole-map shadow layer alone would be a 92 MB canvas, above
 * iOS Safari's canvas limit) is walked end to end and back with the real ArtScene, real artwork, the real bake worker and real canvases in Chromium.
 *   node scripts/stress-largemap.mjs [out.json] [--sync]      (--sync: no worker, main-thread baking)
 * Reports live chunks, evictions, estimated chunk bytes, JS heap, draw times, errors, and whether a chunk comes back identical after eviction.
 * Uses the Vite dev server (:4184) so the page can import the scene module directly; stops only that server.
 */
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url); const { chromium, devices } = require('playwright');
const out = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : null; const sync = process.argv.includes('--sync'); const PORT = 4184;
const srv = spawn('npx', ['vite', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' }); const sleep = ms => new Promise(r => setTimeout(r, ms));
for (let i = 0; i < 80; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* wait */ } await sleep(250); }
const b = await chromium.launch({ args: ['--enable-precise-memory-info'] }); let result;
try {
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport: { width: 390, height: 664 } }); const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(String(e))); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`http://localhost:${PORT}/?test=1`); await sleep(1500);
  result = await page.evaluate(async ({ sync }) => {
    const { ArtScene } = await import('/src/ui/world/art/scene.ts'); const { loadArt } = await import('/src/ui/world/art/atlas.ts');
    const pack = await loadArt(); if (!pack) throw new Error('art did not load');
    const W = 150, H = 150; const h = (x, y, n) => { let v = (x * 374761393 + y * 668265263 + n * 2147483647) | 0; v = (v ^ (v >>> 13)) * 1274126177; return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
    const rows = []; for (let y = 0; y < H; y++) { let r = ''; for (let x = 0; x < W; x++) { const rx = 70 + Math.round(9 * Math.sin(y / 11)); r += Math.abs(x - rx) <= 2 ? 'w' : (y % 30 === 15 || x % 40 === 20) ? 'p' : (x > 100 && x < 112 && y > 40 && y < 52) ? 's' : (x < 3 || y < 3) ? 't' : 'g'; } rows.push(r); }
    const solid = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ('wt'.includes(rows[y][x])) solid[y * W + x] = 1;
    const map = { id: 'stress', name: 'stress', width: W, height: H, rows, solid };
    const art = { mapId: 'stress', tilePx: 32, ground: { g: 'grass', p: 'path', s: 'stone', w: 'water', t: 'grass' }, overrides: [], groundOver: [], variants: [], reserve: [], ripples: [],
      props: () => { const P = []; for (let y = 6; y < H - 6; y += 9) for (let x = 6; x < W - 6; x += 8) { if (Math.abs(x - (70 + Math.round(9 * Math.sin(y / 11)))) < 5) continue; const r = h(x, y, 1); P.push({ frame: r < 0.3 ? 'inn' : r < 0.45 ? 'cottage' : r < 0.9 ? 'tree_oak' : 'well', tx: x, ty: y, layer: 'object' }); } return P; } };
    const scene = new ArtScene(map, pack, art, undefined, { maxChunks: 48, fingerprint: true });
    if (!sync) { scene.markStarting(); await scene.startWorker(); }
    const cv = document.createElement('canvas'); cv.width = 390; cv.height = 664; const c = cv.getContext('2d'); const VW = 390, VH = 664;
    const times = []; let peakLive = 0, peakBytes = 0, peakHeap = 0; const heap = () => (performance.memory ? performance.memory.usedJSHeapSize : 0);
    const path = []; const step = 24; const maxX = W * 32 - VW, maxY = H * 32 - VH;
    for (let x = 0; x < maxX; x += step) path.push([x, 0]); for (let y = 0; y < maxY; y += step) path.push([maxX, y]); for (let x = maxX; x > 0; x -= step) path.push([x, maxY]); for (let y = maxY; y > 0; y -= step) path.push([0, y]);
    const heap0 = heap(); let first = null; let backAtStart = null; let n = 0;
    for (const [x, y] of path) {
      const t0 = performance.now(); scene.draw(c, x, y, VW, VH, n * 16, []); times.push(performance.now() - t0); n++;
      if (n === 30) first = scene.chunkFingerprint(0, 0);
      peakLive = Math.max(peakLive, scene.liveChunks); peakBytes = Math.max(peakBytes, scene.estimatedBytes); peakHeap = Math.max(peakHeap, heap());
      if (n % 3 === 0) await new Promise(r => setTimeout(r, 16));
    }
    // back at the start: wait for the worker and compare the chunk that was evicted long ago with its first bake
    for (let i = 0; i < 60 && !scene.hasChunk(0, 0); i++) { scene.draw(c, 0, 0, VW, VH, 0, []); await new Promise(r => setTimeout(r, 50)); } backAtStart = scene.chunkFingerprint(0, 0);
    times.sort((a, b) => a - b); const q = p => +times[Math.min(times.length - 1, Math.floor(times.length * p))].toFixed(2);
    return { mode: sync ? 'sync (no worker)' : 'worker', mapTiles: [W, H], mapPixels: [W * 32, H * 32], wholeMapShadowCanvasWouldBeMB: +(W * 32 * H * 32 * 4 / 1048576).toFixed(0), frames: path.length, totalChunks: scene.totalChunks, maxChunks: scene.maxChunks, peakLiveChunks: peakLive, evicted: scene.evictedChunks, baked: scene.bakedChunks, peakChunkMB: +(peakBytes / 1048576).toFixed(1), jsHeapStartMB: +(heap0 / 1048576).toFixed(1), jsHeapPeakMB: +(peakHeap / 1048576).toFixed(1), drawMs: { p50: q(0.5), p95: q(0.95), p99: q(0.99), max: q(1) }, chunkAtOriginIdenticalAfterEviction: first !== null && first === backAtStart, shadowMsTotal: +scene.shadowMs.toFixed(0), bakeMsMainThread: +scene.bakeMs.toFixed(0) };
  }, { sync });
  result.pageErrors = errors; console.log(JSON.stringify(result, null, 1)); if (out) writeFileSync(out, JSON.stringify(result, null, 1) + '\n');
} finally { await b.close(); srv.kill(); }
// A4 memory is an ESTIMATE: JS heap (measured) plus chunk canvas bytes (estimated from sizes; canvas pixel memory is not visible to the JS heap)
const estTotalMB = result ? result.jsHeapPeakMB + result.peakChunkMB : 1e9; if (result) console.log(`estimated peak memory ${estTotalMB.toFixed(0)} MB (target under 150)`);
process.exit(result && !result.pageErrors.length && result.chunkAtOriginIdenticalAfterEviction && result.peakLiveChunks <= result.maxChunks + 12 && estTotalMB < 150 ? 0 : 1);
