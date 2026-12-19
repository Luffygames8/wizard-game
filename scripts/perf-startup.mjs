#!/usr/bin/env node
/**
 * Start-up performance of the art test under CPU throttling (headless Chromium, iPhone 13 profile):
 *   node scripts/perf-startup.mjs <out.json> [--no-build] [--runs 3]
 * Per throttle (1x, 4x, 6x) and orientation: time until art mode appears, allChunksMs = time until the first 6 chunks are baked (the Phase 2 and 3 definition, kept for comparison; NOT necessarily every visible chunk), viewReadyMs = time until every chunk the first view itself needs is baked, main-thread long tasks, and the scene's own
 * counters (setup, shadow and bake milliseconds). Medians over --runs. Serves `vite preview` on :4182 and stops only that server.
 */
import { createRequire } from 'node:module';
import { spawn, spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url); const { chromium, devices } = require('playwright');
const out = process.argv[2]; if (!out) { console.error('usage: perf-startup.mjs <out.json>'); process.exit(2); }
const arg = (k, d) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : d);
const runs = Number(arg('--runs', 3)) || 3; const PORT = 4182; const EXTRA = arg('--q', ''); const CORES = Number(arg('--cores', 0));   // --q 'workers=3&prewarm=0' (dev overrides), --cores N (emulated navigator.hardwareConcurrency)
if (!process.argv.includes('--no-build') && spawnSync('npm', ['run', 'build'], { stdio: 'ignore' }).status !== 0) process.exit(2);
const srv = spawn('npx', ['vite', 'preview', '--port', String(PORT)], { stdio: 'ignore' }); const sleep = ms => new Promise(r => setTimeout(r, ms));
for (let i = 0; i < 40; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* wait */ } await sleep(250); }
const med = a => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
const b = await chromium.launch({ args: ['--enable-precise-memory-info'] }); const rows = [];
try {
  for (const rate of [1, 4, 6]) for (const orient of ['portrait', 'landscape']) {
    const vp = orient === 'portrait' ? { width: 390, height: 664 } : { width: 664, height: 390 }; const rs = [];
    for (let r = 0; r < runs; r++) {
      const c = await b.newContext({ ...devices['iPhone 13'], viewport: vp }); const p = await c.newPage(); if (CORES) await p.addInitScript(n => Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => n }), CORES); const cdp = await c.newCDPSession(p);
      await p.goto(`http://localhost:${PORT}/?test=1&kit=1${EXTRA ? '&' + EXTRA : ''}`); await cdp.send('Emulation.setCPUThrottlingRate', { rate });
      await p.evaluate(() => { window.__lt = []; new PerformanceObserver(l => l.getEntries().forEach(e => window.__lt.push(e.duration))).observe({ entryTypes: ['longtask'] }); });
      const t0 = Date.now(); await p.getByRole('button', { name: /Art integration test/ }).click();
      await p.waitForFunction(() => window.__arcane && window.__arcane.renderStats().logicalW > 330, null, { timeout: 30000 }); const tMode = Date.now() - t0;
      await p.waitForFunction(() => { const a = window.__arcane.renderStats().art; return a && a.chunks >= 6; }, null, { timeout: 90000 }); const tAll = Date.now() - t0;
      await p.waitForFunction(() => { const a = window.__arcane.renderStats().art; return a && a.viewReady; }, null, { timeout: 90000 }); const tView = Date.now() - t0;
      const lt = await p.evaluate(() => ({ n: window.__lt.length, max: Math.max(0, ...window.__lt), sum: window.__lt.reduce((a, b) => a + b, 0), art: window.__arcane.renderStats().art, heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null }));
      rs.push({ tMode, tAll, tView, longest: Math.round(lt.max), blocked: Math.round(lt.sum), tasks: lt.n, art: lt.art, heap: lt.heapMB }); await c.close();
    }
    rows.push({ throttle: `${rate}x`, orient, runs, artModeMs: med(rs.map(x => x.tMode)), allChunksMs: med(rs.map(x => x.tAll)), viewReadyMs: med(rs.map(x => x.tView)), longestBlockMs: med(rs.map(x => x.longest)), totalBlockedMs: med(rs.map(x => x.blocked)), heapMB: med(rs.map(x => x.heap ?? 0)), longTasks: med(rs.map(x => x.tasks)), scene: rs[0].art });
  }
} finally { await b.close(); srv.kill(); }
writeFileSync(out, JSON.stringify({ when: new Date().toISOString(), profile: 'iPhone 13 emulation, headless Chromium', rows }, null, 1) + '\n'); console.table(rows.map(({ scene, ...r }) => r)); console.log('wrote', out);
