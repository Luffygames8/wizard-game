#!/usr/bin/env node
/**
 * S18: taps needed to get from the awakened child to sixteen through the VISIBLE controls, keeping the routine "until something happens" (real Chromium,
 * portrait, touch emulation). The player is automatic: it always takes the first enabled answer, and reads nothing, so elapsed time here is not human time.
 *   node scripts/s18-inputs.mjs   (after npm run build)
 */
import { createRequire } from 'node:module';
import { spawn, execFileSync } from 'node:child_process';
const require = createRequire(import.meta.url); const { chromium, devices } = require('playwright');
const PORT = 4198, sleep = ms => new Promise(r => setTimeout(r, ms));
const CHILD = execFileSync('npx', ['vite-node', 'scripts/s18-state.ts', '--', 'child'], { encoding: 'utf8', maxBuffer: 16e6 });
const srv = spawn('npx', ['vite', 'preview', '--port', String(PORT)], { stdio: 'ignore' });
for (let i = 0; i < 40; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* wait */ } await sleep(250); }
const b = await chromium.launch(); const n = { routine: 0, scene: 0, taps: 0, words: 0 };
try {
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport: { width: 390, height: 664 } }); const p = await ctx.newPage(); const errors = [];
  p.on('pageerror', e => errors.push(String(e)));
  await p.goto(`http://localhost:${PORT}/?test=1`); await sleep(500);
  await p.evaluate(t => { localStorage.clear(); localStorage.setItem('arcane.ui.v1', JSON.stringify({ hints: false })); localStorage.setItem('arcane-life:run:v2:auto', t); localStorage.setItem('arcane-life:active-slot', 'auto'); }, CHILD);
  await p.reload(); await sleep(600); await p.getByRole('button', { name: /Continue/ }).click();
  await p.waitForFunction(() => window.__arcane); await p.evaluate(() => window.__arcane.ready); await sleep(400);
  const tap = async loc => { await loc.click({ timeout: 4000 }); n.taps++; await sleep(60); };
  const start = Date.now(); let age = 10, stuck = 0;
  while (age < 16 && n.taps < 4000 && stuck < 5) {
    const dlg = p.locator('.rpg-dlg');
    if (await dlg.count()) {
      n.scene++; n.words += (await dlg.first().innerText()).split(/\s+/).length;
      const rows = dlg.first().locator('button:not([disabled]):not([aria-disabled="true"])');
      if (!(await rows.count())) { stuck++; continue; }
      await tap(rows.first());
    } else if (await p.locator('.carry-chip').isVisible()) {
      await tap(p.locator('.carry-chip')); n.routine++; await sleep(150);
    } else if (await p.getByRole('alertdialog').count()) { await tap(p.getByRole('button', { name: 'I understand' }));
    } else {
      await tap(p.getByRole('button', { name: 'Start menu' }));
      const plan = p.getByRole('menuitem', { name: 'Plan your time' });
      if (!(await plan.count())) { await p.keyboard.press('Escape'); stuck++; await sleep(300); continue; }
      await tap(plan);
      const span = p.getByRole('menuitem', { name: /^For/ });
      for (let i = 0; i < 3 && !/Until something/.test(await span.innerText()); i++) await tap(span);
      await tap(p.getByRole('menuitem', { name: 'Let the time pass' })); n.routine++; await sleep(150);
    }
    age = (await p.evaluate(() => window.__arcane?.snapshot().age)) ?? age;
  }
  console.log(JSON.stringify({ reachedAge: age, routineStarts: n.routine, sceneTaps: n.scene, totalTaps: n.taps, wordsOnSceneCards: n.words, machineSeconds: Math.round((Date.now() - start) / 1000), stuck, errors: errors.length }));
} finally { await b.close(); srv.kill(); }
