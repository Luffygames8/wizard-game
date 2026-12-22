#!/usr/bin/env node
/**
 * P2A-1 browser verification through VISIBLE controls only (touch emulation, portrait and landscape): on-screen D-pad, the A button, the Talk entry, dialogue choices,
 * the Start menu, the Title buttons. `__arcane.snapshot()` only READS state.      node scripts/morning-verify.mjs [--no-build]
 * Paths (same character seed for public and private): public (witness allowed to tell), private (away, disclosed later), confidential (witnessed, kept, told later).
 */
import { createRequire } from 'node:module';
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
const require = createRequire(import.meta.url); const { chromium, devices } = require('playwright');
const OUT = 'art/screens/p2a1'; mkdirSync(OUT, { recursive: true }); const PORT = 4193;
if (!process.argv.includes('--no-build') && spawnSync('npm', ['run', 'build'], { stdio: 'ignore' }).status !== 0) process.exit(2);
const srv = spawn('npx', ['vite', 'preview', '--port', String(PORT)], { stdio: 'ignore' }); const sleep = ms => new Promise(r => setTimeout(r, ms));
for (let i = 0; i < 40; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* wait */ } await sleep(250); }
const b = await chromium.launch(); let pass = 0, fail = 0; const errors = [];
const check = (name, ok, detail = '') => { if (ok) pass++; else fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : '  ' + String(detail).slice(0, 300)}`); };
const snap = p => p.evaluate(() => window.__arcane.snapshot());
const ready = async p => { await p.waitForFunction(() => window.__arcane); await p.evaluate(() => window.__arcane.ready); await sleep(500); };
const hold = async (p, loc, ms = 190) => { const bb = await loc.boundingBox(); const x = bb.x + bb.width / 2, y = bb.y + bb.height / 2; const c = await p.context().newCDPSession(p); await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await sleep(ms); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await c.detach(); await sleep(120); };
const walk = async (p, ...points) => { for (const [tx, ty] of points) { let ok = false; for (let i = 0; i < 60; i++) { const { x, y } = (await snap(p)).view.player; if (x === tx && y === ty) { ok = true; break; } await hold(p, p.getByRole('button', { name: x < tx ? 'Move right' : x > tx ? 'Move left' : y < ty ? 'Move down' : 'Move up' }), Math.abs(x - tx) + Math.abs(y - ty) > 2 ? 190 : (i % 2 ? 110 : 70)); } if (!ok) return false; } return true; };
const clickTitle = async (p, re) => { await p.getByRole('button', { name: re }).click(); if ((await p.getByRole('button', { name: /Tap again/ }).count()) > 0) await p.getByRole('button', { name: /Tap again/ }).click(); };
const openMenu = async p => { await p.getByRole('button', { name: 'Start menu' }).click(); await sleep(250); };
const menu = async (p, label) => { await openMenu(p); await p.getByRole('menuitem', { name: label }).click(); await sleep(700); };
const hasEntry = async (p, label) => { await openMenu(p); const n = await p.getByRole('menuitem', { name: label }).count(); await p.getByRole('button', { name: 'Cancel (B)' }).click(); await sleep(250); return n > 0; };
/** face the person from the neighbouring tile with the D-pad, press A, choose Talk; returns the pending scene id */
const talk = async (p, standAt, towards, via = []) => {
  if (!(await walk(p, ...via, standAt))) { const v = (await snap(p)).view; return `could not walk to ${standAt}: at ${v.player.x},${v.player.y} npcs ${JSON.stringify(v.npcs.map(n => [n.x, n.y]))}`; }
  await hold(p, p.getByRole('button', { name: towards }), 120); await p.getByRole('button', { name: 'Interact (A)' }).click(); await sleep(400);
  if ((await p.getByRole('menuitem', { name: 'Talk' }).count()) === 0) { const v = await snap(p); await p.screenshot({ path: `${OUT}/debug_talk.png` }); return `no Talk entry: hero ${JSON.stringify(v.view.player)} npcs ${JSON.stringify(v.view.npcs.map(n => [n.x, n.y, n.id]))}`; }
  await p.getByRole('menuitem', { name: 'Talk' }).click(); await sleep(600);
  const v = await snap(p); return v.scene ?? `no scene after Talk: ${JSON.stringify(v.view.player)} ${v.panel}`;
};
const fits = async p => p.evaluate(() => { const bad = [...document.querySelectorAll('[role=menuitem],[role=dialog] button')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.left < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.top < -1); }); return bad.map(e => e.textContent).join(' | '); });
const choose = async (p, text) => { await p.getByRole('menuitem', { name: text }).or(p.getByRole('button', { name: text })).first().click(); await sleep(400); await p.getByRole('menuitem', { name: 'Continue' }).or(p.getByRole('button', { name: 'Continue' })).first().click(); await sleep(400); };
const reload = async p => { await p.reload(); await sleep(700); await p.getByRole('button', { name: /Continue/ }).click(); await ready(p); };
const PEER = [[14, 13], 'Move left', [[18, 10], [14, 10]]], TEACHER = [[17, 13], 'Move right'], GUARD = [[18, 8], 'Move right'];
try {
  for (const [orient, vp] of [['portrait', { width: 390, height: 664 }], ['landscape', { width: 664, height: 390 }]]) {
    const T = `[${orient}]`;
    const ctx = await b.newContext({ ...devices['iPhone 13'], viewport: vp }); const page = await ctx.newPage(); page.on('pageerror', e => errors.push(String(e))); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(`http://localhost:${PORT}/?test=1&opening=1`); await sleep(500);
    // ---------------- public path
    await clickTitle(page, /NEW character/); await ready(page);
    check(`${T} the D-pad reaches the square`, await walk(page, [19, 8]));
    await openMenu(page); check(`${T} the wait entry says this spot is at the ceremony`, /at the ceremony/.test(await page.getByRole('menuitem', { name: 'Wait until the awakening' }).innerText())); await page.getByRole('button', { name: 'Cancel (B)' }).click(); await sleep(200);
    await menu(page, 'Wait until the awakening'); const talents = JSON.stringify((await snap(page)).awakening.people.hero.innate);
    await menu(page, 'Go home and sleep until morning'); let s = await snap(page);
    check(`${T} morning is 06:00, hero not moved, three people outdoors`, s.view.clock === '06:00' && s.view.player.x === 19 && s.view.player.y === 8 && s.view.npcs.length >= 3, JSON.stringify([s.view.clock, s.view.npcs.length]));
    await page.screenshot({ path: `${OUT}/${orient}_1_morning.png` });
    { const got = await talk(page, ...PEER); check(`${T} talking to the witness asks permission`, got === 'm_peer_ask', got); } check(`${T} choices fit the screen`, (await fits(page)) === '', await fits(page));
    await page.screenshot({ path: `${OUT}/${orient}_2_permission.png` }); await choose(page, /Yes, tell them/); await reload(page);
    s = await snap(page); check(`${T} permission survives reload`, s.flags['morning:permission'] === 'allowed' && s.flags['morning:told:teacher'] === 'relayed');
    check(`${T} the teacher acknowledges what was relayed`, (await talk(page, ...TEACHER, [[14, 13]])) === 'm_teach_first_relayed'); await choose(page, /It is true/);
    await menu(page, 'Attend the free lesson'); s = await snap(page); check(`${T} the lesson is followed by the orchard question`, s.scene === 'm_orchard', s.scene); check(`${T} the question fits the screen`, (await fits(page)) === '', await fits(page));
    await page.screenshot({ path: `${OUT}/${orient}_3_orchard.png` }); await reload(page); check(`${T} the question survives a reload`, (await snap(page)).scene === 'm_orchard');
    await choose(page, /Yes, I would like to/); await reload(page); check(`${T} the answer survives reload`, (await snap(page)).flags['morning:orchard'] === 'accepted');
    check(`${T} no second lesson today`, !(await hasEntry(page, 'Attend the free lesson')));
    await walk(page, [14, 10], [18, 10]); check(`${T} returning to the teacher, they remember`, (await talk(page, ...TEACHER, [[14, 13]])) === 'm_teach_accepted'); await choose(page, /I am ready/);
    // ---------------- private path, same character
    await page.reload(); await sleep(600); await clickTitle(page, /REPLAY the same character/); await ready(page);
    await walk(page, [15, 16]); await openMenu(page); check(`${T} away from the square the entry says so`, /away from the ceremony/.test(await page.getByRole('menuitem', { name: 'Wait until the awakening' }).innerText())); await page.getByRole('button', { name: 'Cancel (B)' }).click(); await sleep(200);
    await menu(page, 'Wait until the awakening'); check(`${T} same character: identical innate result`, JSON.stringify((await snap(page)).awakening.people.hero.innate) === talents);
    await menu(page, 'Go home and sleep until morning'); s = await snap(page); check(`${T} no classmate appears when none saw it`, !s.view.npcs.some(n => s.awakening.peers.includes(n.id)));
    check(`${T} the guardian asks, knowing nothing`, (await talk(page, ...GUARD, [[15, 10], [18, 10]])) === 'm_guard_unknown'); await choose(page, /Quiet\. Nothing to tell/);
    check(`${T} the teacher gives a neutral introduction`, (await talk(page, ...TEACHER, [[18, 10], [14, 10], [14, 13]])) === 'm_teach_first'); await choose(page, /Just say hello/);
    await menu(page, 'Attend the free lesson'); await choose(page, /No, not me/); await reload(page);
    s = await snap(page); check(`${T} declined, and the teacher still knows nothing`, s.flags['morning:orchard'] === 'declined' && !s.flags['morning:told:teacher']);
    check(`${T} the declined question can be reconsidered`, (await talk(page, ...TEACHER, [[14, 13]])) === 'm_teach_reconsider'); await choose(page, /Tell them that you awakened/); await reload(page);
    s = await snap(page); check(`${T} later disclosure is remembered`, s.flags['morning:told:teacher'] === 'told');
    check(`${T} they then accept`, (await talk(page, ...TEACHER)) === 'm_teach_reconsider'); await choose(page, /I want to find out/); check(`${T} accepted after declining`, (await snap(page)).flags['morning:orchard'] === 'accepted');
    check(`${T} an empty or small wallet never blocked anything`, (await snap(page)).gold <= 6);
    // ---------------- confidential path (witnessed, kept, told later)
    await page.reload(); await sleep(600); await clickTitle(page, /REPLAY the same character/); await ready(page);
    await walk(page, [19, 8]); await menu(page, 'Wait until the awakening'); await menu(page, 'Go home and sleep until morning');
    await talk(page, ...PEER); await choose(page, /No\. Keep it between us/); await reload(page);
    check(`${T} confidentiality survives reload`, (await snap(page)).flags['morning:permission'] === 'confidential');
    check(`${T} the teacher does not know`, (await talk(page, ...TEACHER, [[14, 13]])) === 'm_teach_first'); await choose(page, /Tell them that you awakened/);
    s = await snap(page); check(`${T} telling them yourself is remembered`, s.flags['morning:told:teacher'] === 'told' && s.flags['morning:permission'] === 'confidential');
    await ctx.close();
  }
  check('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
} finally { await b.close(); srv.kill(); }
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
