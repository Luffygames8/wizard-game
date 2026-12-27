#!/usr/bin/env node
/**
 * Browser verification of the P1/P1B opening through the VISIBLE controls only (real Chromium, touch emulation, portrait and landscape): the on-screen D-pad to walk,
 * the Start menu entries "Wait until the awakening" and "Awakening", the Title's NEW and REPLAY buttons, reloads before and after midnight. `__arcane.snapshot()` is used
 * only to READ the state; no developer command advances time or moves the hero.      node scripts/opening-verify.mjs [--no-build]
 * Checks: attend and miss with the SAME character (replay) give identical innate results; witnesses on screen equal the recorded witnesses; waiting keeps the location;
 * the result page persists; reload before and after midnight changes nothing and announces nothing twice; an ordinary life is unchanged.  Screenshots: art/screens/p1b/.
 */
import { createRequire } from 'node:module';
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
const require = createRequire(import.meta.url); const { chromium, devices } = require('playwright');
const OUT = 'art/screens/p1b'; mkdirSync(OUT, { recursive: true }); const PORT = 4191;
if (!process.argv.includes('--no-build') && spawnSync('npm', ['run', 'build'], { stdio: 'ignore' }).status !== 0) process.exit(2);
const srv = spawn('npx', ['vite', 'preview', '--port', String(PORT)], { stdio: 'ignore' }); const sleep = ms => new Promise(r => setTimeout(r, ms));
for (let i = 0; i < 40; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* wait */ } await sleep(250); }
const b = await chromium.launch(); let pass = 0, fail = 0; const errors = [];
const check = (name, ok, detail = '') => { if (ok) pass++; else fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : '  ' + String(detail).slice(0, 300)}`); };
const snap = p => p.evaluate(() => window.__arcane.snapshot());
const ready = async p => { await p.waitForFunction(() => window.__arcane); await p.evaluate(() => window.__arcane.ready); await sleep(500); };
/** a held touch on a visible control (a quick tap releases before the first step) */
const hold = async (p, loc, ms = 190) => { const bb = await loc.boundingBox(); const x = bb.x + bb.width / 2, y = bb.y + bb.height / 2; const c = await p.context().newCDPSession(p); await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await sleep(ms); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await c.detach(); await sleep(120); };
const walk = async (p, tx, ty) => {   // walk with the on-screen D-pad until the hero stands on (tx, ty)
  for (let i = 0; i < 60; i++) {
    const { x, y } = (await snap(p)).view.player; if (x === tx && y === ty) return true;
    const dir = x < tx ? 'Move right' : x > tx ? 'Move left' : y < ty ? 'Move down' : 'Move up'; await hold(p, p.getByRole('button', { name: dir }));
  } return false;
};
const clickTitle = async (p, re) => { const btn = p.getByRole('button', { name: re }); await btn.click(); if ((await p.getByRole('button', { name: /Tap again/ }).count()) > 0) await p.getByRole('button', { name: /Tap again/ }).click(); };
const menu = async (p, label) => { await p.getByRole('button', { name: 'Start menu' }).click(); await sleep(250); await p.getByRole('menuitem', { name: label }).click(); await sleep(700); };
try {
  const ctxFor = async vp => { const ctx = await b.newContext({ ...devices['iPhone 13'], viewport: vp }); const page = await ctx.newPage(); page.on('pageerror', e => errors.push(String(e))); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); return { ctx, page }; };
  const fresh = async (vp, q = '?test=1&opening=1') => { const { ctx, page } = await ctxFor(vp); await page.goto(`http://localhost:${PORT}/${q}`); await sleep(500); return { ctx, page }; };

  for (const [orient, vp] of [['portrait', { width: 390, height: 664 }], ['landscape', { width: 664, height: 390 }]]) {
    const tag = `[${orient}]`;
    // ---- run 1: a NEW character, attend through the visible controls
    const { ctx, page } = await fresh(vp);
    check(`${tag} Title offers NEW; REPLAY is not offered before any opening`, (await page.getByRole('button', { name: /NEW character/ }).count()) === 1 && (await page.getByRole('button', { name: /REPLAY the same character/ }).count()) === 0);
    await clickTitle(page, /NEW character/); await ready(page);
    const seed = await page.evaluate(() => localStorage.getItem('arcane-life:opening:last-seed')); check(`${tag} the seed is remembered for replay`, !!seed && Number.isInteger(Number(seed)), seed);
    let s0 = await snap(page); check(`${tag} 18:00 winter day 90, age 10, Millbrook, unawakened`, s0.age === 10 && s0.view.clock === '18:00' && s0.clock.turn === 3 && s0.location === 'millbrook' && Object.keys(s0.awakening.people).length === 0);
    await page.getByRole('button', { name: 'Start menu' }).click(); await sleep(300);
    check(`${tag} the Start menu offers "Awakening" and "Wait until the awakening"`, (await page.getByRole('menuitem', { name: 'Wait until the awakening' }).count()) === 1 && (await page.getByRole('menuitem', { name: 'Awakening', exact: true }).count()) === 1);
    await page.screenshot({ path: `${OUT}/${orient}_1_start_menu.png` }); await page.getByRole('menuitem', { name: 'Awakening', exact: true }).click(); await sleep(400);
    check(`${tag} before midnight the result page says it has not happened`, (await page.getByText(/Not yet/).count()) >= 1); await page.getByRole('button', { name: /Back/ }).first().click(); await sleep(300); await page.keyboard.press('Escape'); await sleep(300);
    check(`${tag} the D-pad walks the hero to the paved square`, await walk(page, 19, 8)); await sleep(300);
    const seen = (await snap(page)).view.npcs.map(n => n.id).sort(); const st1 = (await snap(page)).awakening; const expectIds = [...st1.household, ...st1.peers].sort();
    check(`${tag} the guardian and four peers are visible on the square`, JSON.stringify(seen.filter(i => expectIds.includes(i))) === JSON.stringify(expectIds) && expectIds.length === 5, JSON.stringify({ seen, expectIds }));
    await page.screenshot({ path: `${OUT}/${orient}_2_ceremony.png` });
    // reload BEFORE midnight and continue
    await page.reload(); await sleep(700); await page.getByRole('button', { name: /Continue/ }).click(); await ready(page);
    const pre = await snap(page); check(`${tag} reload before midnight: same place, time and nothing awakened`, pre.view.player.x === 19 && pre.view.player.y === 8 && pre.view.clock === '18:00' && Object.keys(pre.awakening.people).length === 0, JSON.stringify(pre.view.player));
    await menu(page, 'Wait until the awakening');
    const a1 = await snap(page); const h1 = a1.awakening.people.hero;
    check(`${tag} waiting kept the location and reached midnight (spring day 1, 00:00)`, a1.view.player.x === 19 && a1.view.player.y === 8 && a1.clock.turn === 4 && a1.view.clock === '00:00', JSON.stringify({ p: a1.view.player, t: a1.clock.turn, c: a1.view.clock }));
    check(`${tag} attended: witnesses are exactly the people who were visible`, h1 && h1.ceremony === 'attended' && JSON.stringify([...h1.witnesses].sort()) === JSON.stringify(expectIds), JSON.stringify(h1 && h1.witnesses));
    check(`${tag} the toast tells the player`, (await page.getByText(/You awaken/).count()) >= 1);
    await menu(page, 'Awakening'); const txt = await page.locator('body').innerText();
    check(`${tag} the result page persists with place, witnesses, provisional talents and the not-implemented note`, /in the square/.test(txt) && /With you/.test(txt) && /provisional/i.test(txt) && /not implemented yet/i.test(txt) && !/affinit.*:/i.test(txt.split('Not yet in the game')[0] ?? ''), txt.slice(0, 200));
    await page.screenshot({ path: `${OUT}/${orient}_3_result_attended.png` });
    check(`${tag} after midnight the Wait entry is gone`, await (async () => { await page.getByRole('button', { name: /Back/ }).first().click(); await sleep(300); await page.keyboard.press('Escape'); await sleep(200); await page.getByRole('button', { name: 'Start menu' }).click(); await sleep(250); const n = await page.getByRole('menuitem', { name: 'Wait until the awakening' }).count(); await page.keyboard.press('Escape'); return n === 0; })());
    // reload AFTER midnight: nothing repeats, the result is unchanged
    await page.reload(); await sleep(700); await page.getByRole('button', { name: /Continue/ }).click(); await ready(page);
    const post = await snap(page); check(`${tag} reload after midnight: the record is identical, no second awakening, not announced again`, JSON.stringify(post.awakening.people.hero) === JSON.stringify(h1) && Object.keys(post.awakening.people).filter(k => post.awakening.people[k].eventId.endsWith(':hero')).length === 1 && (await page.getByText(/You awaken/).count()) === 0);
    // ---- run 2: REPLAY the same character and MISS the ceremony
    await page.reload(); await sleep(700);
    check(`${tag} Title now offers REPLAY with the seed`, (await page.getByRole('button', { name: new RegExp(`REPLAY the same character \\(seed ${seed}\\)`) }).count()) === 1);
    await clickTitle(page, /REPLAY the same character/); await ready(page);
    const rs = await snap(page); check(`${tag} replay starts the same moment again`, rs.view.clock === '18:00' && rs.clock.turn === 3 && Object.keys(rs.awakening.people).length === 0 && JSON.stringify(rs.awakening.peers) === JSON.stringify(st1.peers) && rs.age === 10);
    check(`${tag} the D-pad walks away from the square (three tiles from any paving)`, await walk(page, 15, 16));
    { const v = (await snap(page)).view; const them = v.npcs.filter(n => expectIds.includes(n.id)); check(`${tag} the ceremony people stay on the square, far from the hero (so they are not with the hero)`, them.length === 5 && them.every(n => Math.max(Math.abs(n.x - v.player.x), Math.abs(n.y - v.player.y)) >= 6)); }
    await menu(page, 'Wait until the awakening'); const a2 = await snap(page); const h2 = a2.awakening.people.hero;
    check(`${tag} waiting kept the location (still away) and the awakening came`, a2.view.player.x === 15 && a2.view.player.y === 16 && a2.clock.turn === 4 && !!h2);
    check(`${tag} missed: solitary, and the innate result is IDENTICAL to the attended run`, h2.ceremony === 'missed' && h2.witnesses.length === 0 && JSON.stringify(h2.innate) === JSON.stringify(h1.innate) && h2.presentation.spectacle === h1.presentation.spectacle, JSON.stringify({ a: h1.innate, b: h2.innate }));
    await menu(page, 'Awakening'); const txt2 = await page.locator('body').innerText(); check(`${tag} the page says no one was with you`, /No one was with you/.test(txt2) && /not at the ceremony/i.test(txt2));
    await page.screenshot({ path: `${OUT}/${orient}_4_result_missed.png` }); await ctx.close();
  }

  // ---- an ordinary life is unchanged: no awakening state, no opening entries in the Start menu
  { const { ctx, page } = await fresh({ width: 390, height: 664 }, '?test=1&kit=1'); await clickTitle(page, /Art integration test/); await ready(page);
    const o = await snap(page); check('an ordinary life carries no awakening state and no opening flags', o.awakening === null && !o.flags['opening:life'] && !o.flags['opening:short_steps']);
    await page.getByRole('button', { name: 'Start menu' }).click(); await sleep(300);
    check('and its Start menu has neither opening entry', (await page.getByRole('menuitem', { name: 'Awakening', exact: true }).count()) === 0 && (await page.getByRole('menuitem', { name: 'Wait until the awakening' }).count()) === 0); await ctx.close(); }
  { const { ctx, page } = await fresh({ width: 390, height: 664 }, '?test=1'); check('no opening buttons without ?opening=1', (await page.getByRole('button', { name: /TEST:/ }).count()) === 0); await ctx.close(); }
  // S18: the ordinary New life button, no special address: a ten-year-old of the integrated rules
  { const { ctx, page } = await fresh({ width: 390, height: 664 }, '?test=1'); await clickTitle(page, /^New life/); await page.getByRole('button', { name: 'Begin this life' }).click(); await ready(page);
    const n = await snap(page); check('New life starts the integrated opening', n.awakening !== null && !!n.flags['opening:life']);
    await page.getByRole('button', { name: 'Start menu' }).click(); await sleep(300);
    check('and its Start menu offers the awakening', (await page.getByRole('menuitem', { name: 'Awakening', exact: true }).count()) === 1); await ctx.close(); }
  check('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
} finally { await b.close(); srv.kill(); }
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
