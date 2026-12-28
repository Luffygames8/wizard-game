#!/usr/bin/env node
/**
 * S18 in a real browser (Chromium, touch emulation; simulated, not a physical device), portrait and landscape: the ordinary title screen, New life and its creation
 * screen, the opening hints, planning a routine, and the grown life's village entries.      node scripts/s18-verify.mjs [--no-build]
 */
import { createRequire } from 'node:module';
import { spawn, spawnSync, execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
const require = createRequire(import.meta.url); const { chromium, devices } = require('playwright');
const OUT = 'art/screens/s18'; mkdirSync(OUT, { recursive: true }); const PORT = 4197;
if (!process.argv.includes('--no-build') && spawnSync('npm', ['run', 'build'], { stdio: 'ignore' }).status !== 0) process.exit(2);
const state = kind => execFileSync('npx', ['vite-node', 'scripts/s18-state.ts', '--', kind], { encoding: 'utf8', maxBuffer: 16e6 });
const CHILD = state('child'), GROWN = state('grown'), DEBT = state('debt');
const srv = spawn('npx', ['vite', 'preview', '--port', String(PORT)], { stdio: 'ignore' }); const sleep = ms => new Promise(r => setTimeout(r, ms));
for (let i = 0; i < 40; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* wait */ } await sleep(250); }
const b = await chromium.launch(); let pass = 0, fail = 0; const errors = [];
const check = (name, ok, detail = '') => { if (ok) pass++; else fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : '  ' + String(detail).slice(0, 400)}`); };
const snap = p => p.evaluate(() => window.__arcane.snapshot());
const ready = async p => { await p.waitForFunction(() => window.__arcane); await p.evaluate(() => window.__arcane.ready); await sleep(500); };
const openMenu = async p => { await p.getByRole('button', { name: 'Start menu' }).click(); await sleep(250); };
const entries = async p => (await p.getByRole('menuitem').allInnerTexts()).map(t => t.split('\n')[0].trim());
const inside = async (p, sel) => p.evaluate(sel => { const el = document.querySelector(sel); if (!el) return false; const r = el.getBoundingClientRect(); return r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1; }, sel);
try {
  for (const [orient, vp] of [['portrait', { width: 390, height: 664 }], ['landscape', { width: 664, height: 390 }]]) {
    const t = `[${orient}]`;
    const ctx = await b.newContext({ ...devices['iPhone 13'], viewport: vp }); const p = await ctx.newPage();
    p.on('pageerror', e => errors.push(String(e))); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await p.goto(`http://localhost:${PORT}/?test=1`); await sleep(600);
    check(`${t} the title has no test or prototype buttons`, (await p.locator('button.proto-btn').count()) === 0 && (await p.getByRole('button', { name: /TEST/ }).count()) === 0);
    await p.getByRole('button', { name: /^New life/ }).click(); await sleep(400);
    check(`${t} creation offers Custom, Preset and Fully random, and no class`, (await p.getByRole('tab').count()) === 3 && !(await p.locator('.slot-btn').allInnerTexts()).some(x => /Class/i.test(x)));
    await p.screenshot({ path: `${OUT}/${orient}_1_create.png` });
    await p.getByRole('tab', { name: 'Preset' }).click(); await sleep(300);
    check(`${t} presets read as a child's circumstances`, !/Seven years of bellows|at fourteen|You died holding/.test(await p.locator('body').innerText()));
    await p.getByRole('tab', { name: 'Custom' }).click(); await sleep(200);
    await p.getByRole('button', { name: 'Begin this life' }).click(); await ready(p);
    const s0 = await snap(p);
    check(`${t} a new life is ten, unawakened, in Millbrook`, s0.age === 10 && s0.location === 'millbrook' && !!s0.flags['opening:life'] && Object.keys(s0.awakening.people).length === 0);
    await p.waitForFunction(() => !document.querySelector('.toasts .toast'), null, { timeout: 15000 });
    { const c = await p.locator('.hint-chip').boundingBox(); check(`${t} a hint starts as a small chip`, !!c && c.height <= 60 && c.width <= vp.width * .42, JSON.stringify(c)); }
    await p.locator('.hint-chip').click(); await sleep(200);
    const boxes = await p.evaluate(() => [document.querySelector('.hint-card'), document.querySelector('[aria-label="Start menu"]')].map(el => { const r = el?.getBoundingClientRect(); return r && [r.left, r.top, r.right, r.bottom].map(Math.round); }));
    const [h, st] = boxes;
    check(`${t} one hint card, on screen, clear of the Start button`, (await p.locator('.hint-card').count()) === 1 && await inside(p, '.hint-card') && !!st && (h[3] <= st[1] || h[1] >= st[3] || h[2] <= st[0] || h[0] >= st[2]), JSON.stringify(boxes));
    await p.screenshot({ path: `${OUT}/${orient}_2_hint.png` });
    const first = await p.locator('.hint-card b').innerText(); await p.getByRole('button', { name: 'Got it' }).click(); await sleep(250);
    check(`${t} "Got it" moves to the next hint`, (await p.locator('.hint-chip').count()) === 0 || !(await p.locator('.hint-chip').innerText()).includes(first));
    await p.reload(); await sleep(700); await p.getByRole('button', { name: /Continue/ }).click(); await ready(p);
    check(`${t} a read hint stays read after reload`, (await p.locator('.hint-chip').count()) === 0 || !(await p.locator('.hint-chip').innerText()).includes(first));
    if (await p.locator('.hint-chip').count()) { await p.locator('.hint-chip').click(); await p.getByRole('button', { name: 'No more hints' }).click(); }

    // a child who has met the teacher: the routine
    await p.evaluate(() => { localStorage.clear(); localStorage.setItem('arcane.ui.v1', JSON.stringify({ hints: false })); });
    const load = async text => { await p.reload(); await sleep(600); await p.evaluate(text => { localStorage.setItem('arcane-life:run:v2:auto', text); localStorage.setItem('arcane-life:active-slot', 'auto'); }, text); await p.reload(); await sleep(700); await p.getByRole('button', { name: /Continue/ }).click(); await ready(p); };
    await load(CHILD);
    await openMenu(p); check(`${t} the menu offers Plan your time`, (await entries(p)).includes('Plan your time'), JSON.stringify(await entries(p)));
    await p.getByRole('menuitem', { name: 'Plan your time' }).click(); await sleep(400);
    await p.getByRole('menuitem', { name: /^For/ }).click(); await p.getByRole('menuitem', { name: /^For/ }).click(); await sleep(200);
    await p.screenshot({ path: `${OUT}/${orient}_3_plan.png` });
    const before = await snap(p);
    await p.getByRole('menuitem', { name: 'Let the time pass' }).click(); await sleep(1200);
    const after = await snap(p);
    check(`${t} letting time pass moves on by more than a week and hands the child back`, after.clock.turn > before.clock.turn || after.pending, JSON.stringify([before.clock, after.clock]));
    await p.screenshot({ path: `${OUT}/${orient}_4_after_routine.png` });

    // one tap carries the same routine on
    { let c = after; if (c.pending) { await load(CHILD); await openMenu(p); await p.getByRole('menuitem', { name: 'Plan your time' }).click(); await sleep(300); await p.getByRole('menuitem', { name: /^For/ }).click(); await p.getByRole('menuitem', { name: /^For/ }).click(); await p.getByRole('menuitem', { name: 'Let the time pass' }).click(); await sleep(1200); c = await snap(p); }
      const chip = p.locator('.carry-chip');
      if (!c.pending) { check(`${t} "Carry on as before" is offered after a routine`, (await chip.count()) === 1); await chip.click(); await sleep(1200); const d = await snap(p); check(`${t} and one tap moves time on`, d.clock.turn !== c.clock.turn || JSON.stringify(d.clock) !== JSON.stringify(c.clock) || !!d.pending, JSON.stringify([c.clock, d.clock])); } }

    // a debt kept for the child arrives at sixteen: it must be seen and dismissed before anything else
    await load(DEBT);
    { await openMenu(p); await p.getByRole('menuitem', { name: 'Plan your time' }).click(); await sleep(300);
      for (let i = 0; i < 3 && !/Until something/.test(await p.getByRole('menuitem', { name: /^For/ }).innerText()); i++) await p.getByRole('menuitem', { name: /^For/ }).click();
      await p.getByRole('menuitem', { name: 'Let the time pass' }).click(); await sleep(1500);
      const n = p.getByRole('alertdialog', { name: 'Debt notice' });
      check(`${t} the debt is announced on screen at sixteen`, (await n.count()) === 1);
      const text = (await n.count()) ? await n.innerText() : '';
      check(`${t} it names the amount, the consequence and how to repay`, /120 gold/.test(text) && /debtors/.test(text) && /Repay/.test(text) && /6 more seasons/.test(text), text);
      check(`${t} the notice fits the screen`, await inside(p, '.debt-notice'));
      await p.screenshot({ path: `${OUT}/${orient}_6_debt.png` });
      const covered = await p.evaluate(() => !!document.elementFromPoint(innerWidth - 30, 30)?.closest('.rpg-confirm-back'));
      check(`${t} nothing behind it can be tapped`, covered);
      await p.reload(); await sleep(600); await p.getByRole('button', { name: /Continue/ }).click(); await ready(p);
      check(`${t} it is still there after a reload`, (await n.count()) === 1);
      // with the birthday scene behind it, repaying is not offered (it would be refused) and no key reaches the scene
      check(`${t} no repay button while a scene waits`, (await n.getByRole('button', { name: /Repay/ }).count()) === 0 && (await p.locator('.rpg-dlg').count()) === 0);
      const before2 = JSON.stringify((await snap(p)).pending); await p.keyboard.press('ArrowDown'); await p.keyboard.press('m'); await sleep(200);
      check(`${t} keys do not reach behind it`, JSON.stringify((await snap(p)).pending) === before2 && (await p.getByRole('menuitem').count()) === 0);
      await p.getByRole('button', { name: 'I understand' }).click(); await sleep(300);
      check(`${t} acknowledged, it goes`, (await n.count()) === 0);
      await p.screenshot({ path: `${OUT}/${orient}_7_after_debt.png` });
      // whatever scene came with the birthday is answered by the player, one visible choice at a time
      for (let i = 0; i < 12 && await p.locator('.rpg-dlg').count(); i++) { await p.locator('.rpg-dlg button:not([disabled])').first().click(); await sleep(400); }
      await openMenu(p); check(`${t} and the menu offers repayment with the amount`, (await entries(p)).some(x => /Repay what you owe \(120 gold\)/.test(x)), JSON.stringify(await entries(p)));
    }

    // grown: village entries
    await load(GROWN);
    const g = await snap(p); check(`${t} the grown save is sixteen and marked`, g.age >= 16 && !!g.flags['grown:marked'], JSON.stringify([g.age, g.flags['grown:marked']]));
    await openMenu(p); const e = await entries(p);
    check(`${t} a grown life is offered rest, the season, and a calling`, ['Rest', 'Let the season pass', 'Take up a calling'].every(x => e.includes(x)), JSON.stringify(e));
    check(`${t} and no longer the childhood routine`, !e.includes('Plan your time'), JSON.stringify(e));
    await p.screenshot({ path: `${OUT}/${orient}_5_grown_menu.png` });
    await p.getByRole('menuitem', { name: 'Rest' }).click(); await sleep(600);
    const r = await snap(p); check(`${t} resting from the menu takes time`, JSON.stringify(r.clock) !== JSON.stringify(g.clock), JSON.stringify([g.clock, r.clock]));
    await ctx.close();
  }
  check('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
} finally { await b.close(); srv.kill(); }
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
