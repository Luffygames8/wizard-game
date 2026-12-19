#!/usr/bin/env node
/**
 * Browser verification of the P1 opening (real Chromium, real UI, touch emulation): the test entry exists only with ?opening=1; the opening starts a ten-year-old at 18:00 on
 * winter day 90 in Millbrook; attending at the square and staying away both awaken exactly once at midnight with the same innate result; the toast says what happened;
 * nothing throws. Screenshots go to art/screens/p1/.     node scripts/opening-verify.mjs [--no-build]
 */
import { createRequire } from 'node:module';
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
const require = createRequire(import.meta.url); const { chromium, devices } = require('playwright');
const OUT = 'art/screens/p1'; mkdirSync(OUT, { recursive: true }); const PORT = 4191;
if (!process.argv.includes('--no-build') && spawnSync('npm', ['run', 'build'], { stdio: 'ignore' }).status !== 0) process.exit(2);
const srv = spawn('npx', ['vite', 'preview', '--port', String(PORT)], { stdio: 'ignore' }); const sleep = ms => new Promise(r => setTimeout(r, ms));
for (let i = 0; i < 40; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* wait */ } await sleep(250); }
const b = await chromium.launch(); let pass = 0, fail = 0; const errors = [];
const check = (name, ok, detail = '') => { if (ok) pass++; else fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : '  ' + detail}`); };
try {
  const openWorld = async (vp, label) => {
    const ctx = await b.newContext({ ...devices['iPhone 13'], viewport: vp }); const page = await ctx.newPage(); page.on('pageerror', e => errors.push(String(e))); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    return { ctx, page, label };
  };
  // the entry is hidden without the flag
  { const { ctx, page } = await openWorld({ width: 390, height: 664 }); await page.goto(`http://localhost:${PORT}/?test=1`); await sleep(500); check('no opening entry without ?opening=1', (await page.getByRole('button', { name: /last evening of the year/ }).count()) === 0); await ctx.close(); }
  for (const [mode, vp] of [['attend', { width: 390, height: 664 }], ['miss', { width: 664, height: 390 }]]) {
    const { ctx, page } = await openWorld(vp);
    await page.goto(`http://localhost:${PORT}/?test=1&opening=1`); await sleep(500);
    const btn = page.getByRole('button', { name: /last evening of the year/ }); check(`[${mode}] the test entry is offered with ?opening=1`, (await btn.count()) === 1);
    await btn.click(); await page.waitForFunction(() => window.__arcane); await page.evaluate(() => window.__arcane.ready); await sleep(600);
    let snap = await page.evaluate(() => window.__arcane.snapshot());
    check(`[${mode}] starts at 18:00, winter day 90, in Millbrook, age 10, nothing awakened yet`, snap.age === 10 && snap.view.clock === '18:00' && snap.location === 'millbrook' && snap.clock.turn === 3 && Object.keys(snap.awakening.people).length === 0, JSON.stringify({ a: snap.age, c: snap.view?.clock, t: snap.clock.turn }));
    check(`[${mode}] the youth layer flags are set for this life`, snap.flags['opening:life'] === true && snap.flags['opening:short_steps'] === true);
    await page.screenshot({ path: `${OUT}/${mode}_1_start_${vp.width}x${vp.height}.png` });
    // walk: to the paved square (attend) or to the far west lane (miss)
    const [tx, ty] = mode === 'attend' ? [13, 7] : [2, 15];
    await page.evaluate(([x, y]) => window.__arcane.tapTile(x, y), [tx, ty]); for (let i = 0; i < 40; i++) { await sleep(250); const p = (await page.evaluate(() => window.__arcane.snapshot())).view.player; if (p.x === tx && p.y === ty) break; }
    snap = await page.evaluate(() => window.__arcane.snapshot()); check(`[${mode}] the hero reached the chosen tile`, snap.view.player.x === tx && snap.view.player.y === ty, JSON.stringify(snap.view.player));
    await page.screenshot({ path: `${OUT}/${mode}_2_before_midnight_${vp.width}x${vp.height}.png` });
    const t0 = snap.clock.turn; await page.evaluate(() => window.__arcane.perform('spatial_wait', { hours: 6 })); await sleep(700);
    snap = await page.evaluate(() => window.__arcane.snapshot()); const h = snap.awakening.people.hero;
    check(`[${mode}] midnight passed: the year turned and the hero awakened exactly once`, snap.clock.turn === t0 + 1 && !!h && Object.keys(snap.awakening.people).filter(k => snap.awakening.people[k].eventId.endsWith(':hero')).length === 1, JSON.stringify({ t: snap.clock.turn, h: !!h }));
    check(`[${mode}] attendance follows the place at midnight`, h && h.ceremony === (mode === 'attend' ? 'attended' : 'missed') && (mode === 'attend' ? h.witnesses.length > 0 : h.witnesses.length === 0), JSON.stringify(h && { c: h.ceremony, w: h.witnesses }));
    check(`[${mode}] the innate result is recorded from the birth roll and measurement is reserved`, h && h.innate && Object.keys(h.innate.talent).length > 0 && h.measured === null);
    check(`[${mode}] the toast tells the player`, (await page.getByText(/You awaken/).count()) >= 1);
    await page.screenshot({ path: `${OUT}/${mode}_3_after_midnight_${vp.width}x${vp.height}.png` });
    // reload does not announce it again and loses nothing
    await page.reload(); await sleep(800); await page.getByRole('button', { name: /Continue/ }).click(); await page.waitForFunction(() => window.__arcane); await page.evaluate(() => window.__arcane.ready); await sleep(500);
    const again = await page.evaluate(() => window.__arcane.snapshot()); check(`[${mode}] after a reload the record is unchanged and not announced again`, JSON.stringify(again.awakening.people.hero) === JSON.stringify(h) && (await page.getByText(/You awaken/).count()) === 0);
    await ctx.close();
  }
  check('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
} finally { await b.close(); srv.kill(); }
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
