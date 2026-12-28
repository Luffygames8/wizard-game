#!/usr/bin/env node
/**
 * S19 in a real browser (Chromium, touch emulation; simulated, not a physical device), portrait and landscape: prepare, fight by the four
 * commands, reload in the middle, finish, and the result.      node scripts/s19-verify.mjs [--no-build]
 */
import { createRequire } from 'node:module';
import { spawn, spawnSync, execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
const require = createRequire(import.meta.url); const { chromium, devices } = require('playwright');
const OUT = 'art/screens/s19'; mkdirSync(OUT, { recursive: true }); const PORT = 4199;
if (!process.argv.includes('--no-build') && spawnSync('npm', ['run', 'build'], { stdio: 'ignore' }).status !== 0) process.exit(2);
const STATE = execFileSync('npx', ['vite-node', 'scripts/s19-state.ts', '--', 'dg_wb_grave_goods'], { encoding: 'utf8', maxBuffer: 16e6 });
const srv = spawn('npx', ['vite', 'preview', '--port', String(PORT)], { stdio: 'ignore' }); const sleep = ms => new Promise(r => setTimeout(r, ms));
for (let i = 0; i < 40; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* wait */ } await sleep(250); }
const b = await chromium.launch(); let pass = 0, fail = 0; const errors = [];
const check = (name, ok, detail = '') => { if (ok) pass++; else fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : '  ' + String(detail).slice(0, 500)}`); };
const saved = p => p.evaluate(() => JSON.parse(localStorage.getItem('arcane-life:run:v2:auto')).run);
const ready = async p => { await p.waitForFunction(() => window.__arcane); await p.evaluate(() => window.__arcane.ready); await sleep(500); };
const fight = p => p.locator('.rpg.fight');
const offscreen = p => p.evaluate(() => [...document.querySelectorAll('.fight-four .fight-btn, .fight-head .fight-meter, .fight-foot .fight-meter')].filter(el => { const r = el.getBoundingClientRect(); return r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1; }).length);
try {
  for (const [orient, vp] of [['portrait', { width: 390, height: 664 }], ['landscape', { width: 664, height: 390 }]]) {
    const t = `[${orient}]`;
    const ctx = await b.newContext({ ...devices['iPhone 13'], viewport: vp }); const p = await ctx.newPage();
    p.on('pageerror', e => errors.push(String(e))); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await p.goto(`http://localhost:${PORT}/?test=1`); await sleep(600);
    await p.evaluate(text => { localStorage.setItem('arcane.ui.v1', JSON.stringify({ hints: false })); localStorage.setItem('arcane-life:run:v2:auto', text); localStorage.setItem('arcane-life:active-slot', 'auto'); }, STATE);
    const resumeGame = async () => { await p.reload(); await sleep(700); await p.getByRole('button', { name: /Continue/ }).click(); await ready(p); };
    await resumeGame();
    await p.getByText('Take the torcs').click(); await sleep(400);
    check(`${t} a fight opens on preparation`, (await p.getByRole('dialog', { name: 'Prepare for a fight' }).count()) === 1);
    await p.screenshot({ path: `${OUT}/${orient}_1_prepare.png` });
    await resumeGame();
    check(`${t} preparation survives a reload`, (await p.getByRole('dialog', { name: 'Prepare for a fight' }).count()) === 1);
    await p.locator('[data-row="go"]').click(); await sleep(400);
    check(`${t} four commands`, JSON.stringify(await p.locator('.fight-four .fight-btn b').allInnerTexts()) === JSON.stringify(['Attack', 'Abilities', 'Guard', 'More']), await p.locator('.fight-four .fight-btn b').allInnerTexts().then(String));
    check(`${t} commands and health are on screen`, (await offscreen(p)) === 0);
    await p.screenshot({ path: `${OUT}/${orient}_2_round.png` });
    await p.locator('[data-row="attack"]').click(); await sleep(300);
    const afterOne = await fight(p).innerText();
    await resumeGame();
    check(`${t} a reload after committing returns to the same round`, (await fight(p).innerText()) === afterOne, afterOne);
    await p.locator('[data-row="more"]').click(); await sleep(200);
    check(`${t} More offers escape and automatic finishing`, /Escape/.test(await fight(p).innerText()) && /Finish automatically/.test(await fight(p).innerText()));
    await p.screenshot({ path: `${OUT}/${orient}_3_more.png` });
    await p.locator('[data-row="back"]').click(); await sleep(150);
    // the keyboard drives the same rows and reaches nothing behind them
    await p.keyboard.press('m'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown'); await sleep(150);
    check(`${t} no menu opens behind a fight`, (await p.getByRole('menuitem').count()) === 0);
    check(`${t} the pad highlights a command`, (await p.locator('[data-row="guard"].padsel').count()) === 1);
    await p.keyboard.press('Enter'); await sleep(300);
    check(`${t} Enter takes it`, /guards/.test(await fight(p).innerText()));
    for (let i = 0; i < 30 && (await p.locator('[data-row="attack"]').count()); i++) { await p.locator('[data-row="attack"]').click(); await sleep(150); }
    check(`${t} the fight ends in a result`, (await p.getByRole('dialog', { name: 'How the fight ended' }).count()) === 1);
    await p.screenshot({ path: `${OUT}/${orient}_4_result.png` });
    await p.locator('[data-row="continue"]').click(); await sleep(400);
    const s = await saved(p);
    check(`${t} settled once, no fight left`, s.stats.fights === 1 && !s.sys.fight, JSON.stringify([s.stats.fights, !!s.sys.fight]));
    await resumeGame();
    check(`${t} and nothing reopens after a reload`, (await fight(p).count()) === 0 && (await saved(p)).stats.fights === 1);
    await ctx.close();
  }
  check('no page errors', errors.length === 0, errors.join(' | '));
} finally { await b.close(); srv.kill(); }
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
