#!/usr/bin/env node
/**
 * S1 "After school" browser verification through VISIBLE controls only (touch emulation, portrait and landscape). `__arcane.snapshot()` only READS state.
 *      node scripts/s1-verify.mjs [--no-build]
 */
import { createRequire } from 'node:module';
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
const require = createRequire(import.meta.url); const { chromium, devices } = require('playwright');
const OUT = 'art/screens/s1'; mkdirSync(OUT, { recursive: true }); const PORT = 4197;
if (!process.argv.includes('--no-build') && spawnSync('npm', ['run', 'build'], { stdio: 'ignore' }).status !== 0) process.exit(2);
const srv = spawn('npx', ['vite', 'preview', '--port', String(PORT)], { stdio: 'ignore' }); const sleep = ms => new Promise(r => setTimeout(r, ms));
for (let i = 0; i < 40; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* wait */ } await sleep(250); }
const b = await chromium.launch(); let pass = 0, fail = 0; const errors = [];
const check = (name, ok, detail = '') => { if (ok) pass++; else fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : '  ' + String(detail).slice(0, 300)}`); };
const snap = p => p.evaluate(() => window.__arcane.snapshot());
const ready = async p => { await p.waitForFunction(() => window.__arcane); await p.evaluate(() => window.__arcane.ready); await sleep(500); };
const hold = async (p, loc, ms = 190) => { const bb = await loc.boundingBox(); const x = bb.x + bb.width / 2, y = bb.y + bb.height / 2; const c = await p.context().newCDPSession(p); await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await sleep(ms); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await c.detach(); await sleep(120); };
const walk = async (p, ...points) => { for (const [tx, ty] of points) { let ok = false; for (let i = 0; i < 100; i++) { const { x, y } = (await snap(p)).view.player; if (x === tx && y === ty) { ok = true; break; } await hold(p, p.getByRole('button', { name: x < tx ? 'Move right' : x > tx ? 'Move left' : y < ty ? 'Move down' : 'Move up' }), Math.abs(x - tx) + Math.abs(y - ty) > 2 ? 190 : (i % 2 ? 110 : 70)); } if (!ok) return false; } return true; };
const clickTitle = async (p, re) => { await p.getByRole('button', { name: re }).click(); if ((await p.getByRole('button', { name: /Tap again/ }).count()) > 0) await p.getByRole('button', { name: /Tap again/ }).click(); };
const openMenu = async p => { await p.getByRole('button', { name: 'Start menu' }).click(); await sleep(250); };
const menu = async (p, label) => { await openMenu(p); await p.getByRole('menuitem', { name: label }).click(); await sleep(700); };
const hasEntry = async (p, label) => { await openMenu(p); const n = await p.getByRole('menuitem', { name: label }).count(); await p.getByRole('button', { name: 'Close menu' }).click(); await sleep(250); return n > 0; };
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
/** tap the middle of a map tile with a real touch; false if it is off screen or under a control */
const tapTile = async (p, tx, ty) => {
  const [x, y] = await p.evaluate(([tx, ty]) => { const st = window.__arcane.renderStats(); const cv = document.querySelector('canvas.world-canvas').getBoundingClientRect(); const k = cv.width / st.logicalW; return [cv.left + ((tx + .5) * (st.tilePx ?? 16) - st.cam.x) * k, cv.top + ((ty + .5) * (st.tilePx ?? 16) - st.cam.y) * k]; }, [tx, ty]);
  const on = await p.evaluate(([x, y]) => x >= 0 && y >= 0 && x < innerWidth && y < innerHeight && document.elementFromPoint(x, y)?.tagName === 'CANVAS', [x, y]);
  if (on) { await p.touchscreen.tap(x, y); await sleep(2600); } return on;
};
const mapOf = async p => (await snap(p)).view.map;
/** from outdoors, through the door with the D-pad */
const enterByPad = async (p, via = []) => { await walk(p, ...via, [13, 7], [13, 6]); await hold(p, p.getByRole('button', { name: 'Move up' }), 120); await sleep(600); return (await mapOf(p)) === 'millbrook_school'; };
/** in the room: talk to the teacher from the tile below them */
const teacher = async p => talk(p, [5, 3], 'Move up', [[5, 6]]);
/** face the seat from below and press A */
const seat = async p => { await walk(p, [5, 6], [4, 6]); await hold(p, p.getByRole('button', { name: 'Move up' }), 120); await p.getByRole('button', { name: 'Interact (A)' }).click(); await sleep(500); };
const lessonRow = p => p.getByRole('menuitem', { name: /Lessons/ });
const takeLesson = async p => { await lessonRow(p).click(); await sleep(800); };
const closePanel = async p => { await p.getByRole('button', { name: 'Close', exact: true }).click(); await sleep(300); };

/** a real finger swipe up over the dialogue's scrolling body, then whether the last choice is wholly on screen */
const swipeToEnd = async p => {
  const bb = await p.locator('.rpg-sheet-body').boundingBox(); const x = bb.x + bb.width / 2;
  const c = await p.context().newCDPSession(p);
  let y = bb.y + bb.height - 30;
  await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  for (let i = 0; i < 14; i++) { y -= (bb.height - 60) / 14; await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] }); await sleep(30); }
  await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(800);
  await c.detach();
  return p.evaluate(() => { const rows = [...document.querySelectorAll('.rpg-sheet-body [role=menuitem]')]; const body = document.querySelector('.rpg-sheet-body').getBoundingClientRect(); const r = rows.at(-1).getBoundingClientRect(); return rows.length > 0 && r.top >= body.top - 1 && r.bottom <= Math.min(body.bottom, innerHeight) + 1; });
};
const widthFits = async p => p.evaluate(() => [...document.querySelectorAll('[role=menuitem]')].every(e => { const r = e.getBoundingClientRect(); return r.left >= -1 && r.right <= innerWidth + 1; }));
const flags = async p => (await snap(p)).flags;
const scene = async p => (await snap(p)).scene;
const press = async (p, dir, ms = 120) => { await hold(p, p.getByRole('button', { name: dir }), ms); await sleep(500); };
const pressA = async p => { await p.getByRole('button', { name: 'Interact (A)' }).click(); await sleep(600); };
const onScreenChoices = async p => p.locator("body").innerText();
/** from the square to the tile east of the orchard gate, then through it */
const toOrchard = async p => { await walk(p, [18, 10], [6, 10], [6, 7], [2, 7]); await press(p, 'Move left'); return (await mapOf(p)) === 'millbrook_orchard'; };
const toTown = async p => { await walk(p, [10, 8], [10, 6], [16, 6]); await press(p, 'Move right'); return (await mapOf(p)) === 'millbrook'; };
const fromGateToSchool = async p => { await walk(p, [6, 7], [6, 10], [13, 10], [13, 7], [13, 6]); await press(p, 'Move up'); return (await mapOf(p)) === 'millbrook_school'; };
const leaveSchool = async p => { await walk(p, [5, 5], [5, 7], [4, 7]); await press(p, 'Move down'); return (await mapOf(p)) === 'millbrook'; };
/** walk next to a sight and use it: by the A button, or by tapping the thing */
const hour = async p => (await snap(p)).view.hour;
/** walk to the town bench and wait an hour at a time until the clock reaches `h` */
const waitUntil = async (p, h) => {
  await walk(p, [13, 11], [22, 11]); await press(p, 'Move down');
  for (let i = 0; i < 26; i++) { const now = await hour(p); if (Math.floor(now) === h) return true; await pressA(p); await p.getByRole('menuitem', { name: /Wait an hour/ }).click(); await sleep(500); await answerMoment(p); }
  return false;
};
const CUR = { at: [13, 18], stand: [13, 17], route: [[14, 11], [14, 17]] }, CHE = { at: [8, 12], stand: [8, 11], route: [] };
const npcAt = async (p, [x, y]) => (await snap(p)).view.npcs.find(n => n.x === x && n.y === y);
const visit = async (p, who) => { const { x, y } = (await snap(p)).view.player; return talk(p, who.stand, 'Move down', x === who.stand[0] && y === who.stand[1] ? [] : who.route); };
/** back to the path along the top, from either classmate or the stone */
const home = async p => { const { x, y } = (await snap(p)).view.player; if (y > 11) await walk(p, [x < 8 ? x : 14, y < 16 ? y : 16], [14, 16], [14, 11]); await walk(p, [13, 11]); };
const offerChoices = async p => (await p.locator('.rpg-sheet-body [role=menuitem]').allInnerTexts()).join(' | ');
const settle = async (p, T, shot) => { check(`${T} ${shot}: choices are not clipped and the last is reachable`, (await widthFits(p)) && (await swipeToEnd(p))); await p.screenshot({ path: `${OUT}/${shot}.png` }); };
const rel = async p => (await snap(p)).flags;
/** S5: a new morning may bring a small moment (seeded chance); it is answered so the script can go on */
const answerMoment = async p => {
  if (!/^(sm|yr)_/.test((await snap(p)).scene ?? '')) return;
  await p.locator('.rpg-sheet-body [role=menuitem]').first().click(); await sleep(400); await p.getByRole('menuitem', { name: 'Continue' }).or(p.getByRole('button', { name: 'Continue' })).first().click(); await sleep(400);
};
try {
  for (const [orient, vp] of [['portrait', { width: 390, height: 664 }], ['landscape', { width: 664, height: 390 }]]) {
    const T = `[${orient}]`;
    const ctx = await b.newContext({ ...devices['iPhone 13'], viewport: vp }); const page = await ctx.newPage(); page.on('pageerror', e => errors.push(String(e))); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(`http://localhost:${PORT}/?test=1&opening=1`); await sleep(500);
    await clickTitle(page, /NEW character/); await ready(page);
    await walk(page, [19, 8]); await menu(page, 'Wait until the awakening'); await menu(page, 'Go home and sleep until morning');
    await enterByPad(page, [[18, 10], [13, 10]]); await teacher(page); await choose(page, /Just say hello/); await seat(page); await takeLesson(page); await choose(page, /No, not me/); await leaveSchool(page);
    check(`${T} waiting on the bench reaches two in the afternoon`, await waitUntil(page, 14), await hour(page));
    check(`${T} both classmates are out`, !!(await npcAt(page, CUR.at)) && !!(await npcAt(page, CHE.at)), JSON.stringify((await snap(page)).view.npcs.map(n => [n.name, n.x, n.y])));
    // ---------------- the wheel, with a reload in the middle
    let got = await visit(page, CUR); if (got === 'm_peer_ask') { await choose(page, /No\. Keep/); got = await visit(page, CUR); }
    check(`${T} the curious one offers their afternoon`, got === 'as_offer_curious', got); check(`${T} two activities and a way out`, /The mill wheel.*The marked stone.*Not today/s.test(await offerChoices(page)), await offerChoices(page)); await settle(page, T, `${orient}_1_offer_curious`);
    const t0 = await hour(page); await choose(page, /Not today/); check(`${T} declining costs no time`, (await hour(page)) === t0);
    await visit(page, CUR);
    await choose(page, /The mill wheel/); check(`${T} the wheel begins`, (await scene(page)) === 'as_wheel_guess', await scene(page)); await settle(page, T, `${orient}_2_wheel_guess`);
    await reload(page); check(`${T} a reload keeps the guess open`, (await scene(page)) === 'as_wheel_guess', await scene(page));
    await choose(page, /Longer paddles/); check(`${T} then the second look`, (await scene(page)) === 'as_wheel_look_paddles', await scene(page)); await settle(page, T, `${orient}_3_wheel_look`);
    await choose(page, /something else/); check(`${T} the conclusion is remembered and two hours pass`, (await rel(page))['after:mem:wheel'] === 'paddles_changed' && (await hour(page)) === t0 + 2, `${await hour(page)}`);
    // ---------------- a game on the green
    await home(page); got = await visit(page, CHE); if (got === 'm_peer_ask') { await choose(page, /No\. Keep/); got = await visit(page, CHE); }
    check(`${T} the cheery one offers two others`, got === 'as_offer_cheery' && /A game on the green.*A tall tale/s.test(await offerChoices(page)), got); await settle(page, T, `${orient}_4_offer_cheery`);
    await choose(page, /A game on the green/); await settle(page, T, `${orient}_5_game`); await choose(page, /I will run/); check(`${T} the game has a choice in the middle`, (await scene(page)) === 'as_game_mid_runner', await scene(page)); await choose(page, /woodpile/);
    check(`${T} the part played is remembered`, (await rel(page))['after:mem:game'] === 'runner_b');
    // ---------------- the next day: they bring it up, the errand, the tale
    check(`${T} waiting through to the next afternoon`, (await waitUntil(page, 6)) && (await waitUntil(page, 14)), await hour(page));
    got = await visit(page, CUR); check(`${T} the curious one brings up the wheel`, got === 'as_ack_wheel_paddles_changed' && /longer paddles/.test(await page.locator('body').innerText()), got); await settle(page, T, `${orient}_6_ack`);
    await choose(page, /Go on/); check(`${T} and carries on to the offer`, (await scene(page)) === 'as_offer_curious', await scene(page)); await choose(page, /The marked stone/); await choose(page, /I will go/);
    await home(page); await walk(page, [1, 11], [1, 13], [3, 13], [3, 18]); await press(page, 'Move down'); check(`${T} the stone can be looked at`, (await page.getByText('A: look closer').count()) === 1, JSON.stringify((await snap(page)).view.player)); await pressA(page); await settle(page, T, `${orient}_7_stone`); await choose(page, /Trace/);
    await walk(page, [3, 13], [1, 13], [1, 11], [13, 11]); got = await visit(page, CUR); check(`${T} they ask what was found`, got === 'as_stone_report_traced', got); await settle(page, T, `${orient}_8_report`); await choose(page, /Tell exactly/);
    check(`${T} the report is remembered`, (await rel(page))['after:mem:stone'] === 'traced_exact');
    await home(page); got = await visit(page, CHE); check(`${T} the cheery one brings up the game`, got === 'as_ack_game_runner_b', got); await choose(page, /Go on/); await choose(page, /A tall tale/); await choose(page, /mule/); await settle(page, T, `${orient}_9_tale`); await choose(page, /further than anyone/);
    check(`${T} the tale is remembered`, (await rel(page))['after:mem:tale'] === 'mule_onward');
    await reload(page); check(`${T} everything survives a reload`, (await rel(page))['after:mem:tale'] === 'mule_onward' && (await rel(page))['after:mem:wheel'] === 'paddles_changed');
    await page.screenshot({ path: `${OUT}/${orient}_10_town.png` });
    await ctx.close();
  }
  check('no page errors', errors.length === 0, errors.join(' | '));
} finally { await b.close(); srv.kill(); }
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
