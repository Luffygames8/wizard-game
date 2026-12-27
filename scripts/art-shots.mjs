/**
 * Identical-camera screenshots of the art test area, for before/after comparisons:
 *   node scripts/art-shots.mjs <out-dir> [--no-build] [--reduced]
 * --overlay draws the developer collision and interaction overlay (?debug=collision).
 * --reduced emulates prefers-reduced-motion, which freezes water, reflections and the camera glide so two runs are pixel-comparable (used by the 4A baseline).
 * Each shot stands the hero on a fixed tile (the camera follows the hero) in portrait (390x664) and landscape (664x390).
 */
import { createRequire } from 'node:module';
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const out = process.argv[2]; if (!out) { console.error('usage: art-shots.mjs <out-dir>'); process.exit(2); }
mkdirSync(out, { recursive: true });
const PORT = 4190;
if (!process.argv.includes('--no-build') && spawnSync('npm', ['run', 'build'], { stdio: 'ignore' }).status !== 0) process.exit(2);
const srv = spawn('npx', ['vite', 'preview', '--port', String(PORT)], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
for (let i = 0; i < 40; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* wait */ } await sleep(250); }
const POS = { spawn: [6, 10], mill: [18, 10], stall: [12, 15], garden: [19, 13], bridge: [23, 11], southwest: [4, 15] };
const b = await chromium.launch();
try {
  const dbg = process.argv.includes('--overlay') ? '&debug=collision' : '';
  const cam = process.argv.includes('--camera') ? process.argv[process.argv.indexOf('--camera') + 1] : 'orientation';
  // name, viewport (what the page gets), screen (the device), dpr; the first two are the original baseline viewports
  const VPS = [['portrait', { width: 390, height: 664 }, { width: 390, height: 844 }, 3], ['landscape', { width: 664, height: 390 }, { width: 390, height: 844 }, 3]];
  if (process.argv.includes('--extra')) VPS.push(['landscape-browser', { width: 844, height: 340 }, { width: 390, height: 844 }, 3], ['small-portrait', { width: 320, height: 568 }, { width: 320, height: 568 }, 2], ['small-landscape', { width: 568, height: 250 }, { width: 320, height: 568 }, 2], ['tablet-landscape', { width: 1024, height: 768 }, { width: 768, height: 1024 }, 2]);
  // --vps name=WxH:SWxSH@dpr,...  replaces the viewport list (viewport as the page sees it : the physical screen : pixel ratio); --landmin N overrides the landscape rule; --only a,b limits positions
  if (process.argv.includes('--vps')) { VPS.length = 0; for (const s of process.argv[process.argv.indexOf('--vps') + 1].split(',')) { const m = /^([\w-]+)=(\d+)x(\d+):(\d+)x(\d+)@([\d.]+)$/.exec(s); VPS.push([m[1], { width: +m[2], height: +m[3] }, { width: +m[4], height: +m[5] }, +m[6]]); } }
  const landmin = process.argv.includes('--landmin') ? `&landmin=${process.argv[process.argv.indexOf('--landmin') + 1]}` : '';
  const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1].split(',') : null;
  for (const [orient, vp, screen, dpr] of VPS) {
    const ctx = await b.newContext({ ...devices['iPhone 13'], viewport: vp, screen, deviceScaleFactor: dpr, reducedMotion: process.argv.includes('--reduced') ? 'reduce' : 'no-preference' }); const page = await ctx.newPage();
    await page.goto(`http://localhost:${PORT}/?test=1&kit=1&camera=${cam}${dbg}${landmin}`); await page.getByRole('button', { name: /Art integration test/ }).click();
    await page.waitForFunction(() => window.__arcane?.ready !== undefined); await sleep(2500);
    for (const [name, [x, y]] of Object.entries(POS).filter(([n]) => !only || only.includes(n))) {
      await page.evaluate(([x, y]) => window.__arcane.tapTile(x, y), [x, y]); await sleep(4200);
      await page.screenshot({ path: `${out}/${orient}-${name}.png` });
    }
    await ctx.close();
  }
} finally { await b.close(); srv.kill(); }
console.log('shots in', out);
