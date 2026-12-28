#!/usr/bin/env node
/**
 * P2B-1 (orchard investigation) browser verification through VISIBLE controls only (touch emulation, portrait and landscape): D-pad, taps on the world, the A button,
 * dialogue choices, the bench, Continue. `__arcane.snapshot()` only READS state; the one exception is the last section, which puts earlier captured saves into storage
 * before pressing Continue.      node scripts/orchard-verify.mjs [--no-build]
 */
import { createRequire } from 'node:module';
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
const require = createRequire(import.meta.url); const { chromium, devices } = require('playwright');
const OUT = 'art/screens/p2b2'; mkdirSync(OUT, { recursive: true }); const PORT = 4194;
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
const SIGHTS = {
  road: { flag: 'orchard:seen:road', tile: [3, 6], route: [[4, 8], [4, 6]], face: 'Move left', near: [6, 6] },
  steps: { flag: 'orchard:seen:steps', tile: [9, 7], route: [[10, 6], [10, 8], [9, 8]], face: 'Move up', near: [10, 8] },
  rock: { flag: 'orchard:seen:rock', tile: [6, 10], route: [[8, 8], [8, 11], [6, 11]], face: 'Move up', near: [8, 9] },
};
const START = { road: [[10, 6]], steps: [[10, 6]], rock: [[10, 6], [8, 6]] };
const look = async (p, T, name, by, shot) => {
  const s = SIGHTS[name];
  await walk(p, ...START[name]);
  if (by === 'tap') { await walk(p, s.near); check(`${T} a tap on the ${name} walks up and looks, with no panel between`, (await tapTile(p, ...s.tile)) && /^o_look/.test((await scene(p)) ?? ''), `${await scene(p)} ${JSON.stringify((await snap(p)).view.player)}`); }
  else { await walk(p, ...s.route); await press(p, s.face); check(`${T} the prompt offers a closer look at the ${name}`, (await p.getByText('A: look closer').count()) === 1); await pressA(p); check(`${T} A looks at the ${name}`, /^o_look/.test((await scene(p)) ?? ''), await scene(p)); }
  const id = await scene(p); check(`${T} the ${name} scene fits the screen`, (await fits(p)) === '', await fits(p));
  check(`${T} the ${name} scene has no speaker tag`, (await p.locator('.rpg-sheet .rpg-tag').count()) === 0);
  if (shot) await p.screenshot({ path: `${OUT}/${shot}.png` });
  await choose(p, /Look at the last stones|Crouch beside them|Walk around it|Compare the rest/);
  check(`${T} the ${name} is recorded`, (await flags(p))[s.flag] === true); return id;
};
/** in the orchard, the route between sights keeps to rows 6, 8 and 11 */
const backToRoad = async p => { const { x, y } = (await snap(p)).view.player; if (y === 11) await walk(p, [8, 11], [8, 6]); else if (y === 8) await walk(p, [10, 8], [10, 6]); else await walk(p, [x, 6]); };
/** a new character, attending, the lesson taken and the orchard question answered */
const begin = async (p, T, button, answer) => {
  await clickTitle(p, button); await ready(p);
  await walk(p, [19, 8]); await menu(p, 'Wait until the awakening'); await menu(p, 'Go home and sleep until morning');
  await enterByPad(p, [[18, 10], [13, 10]]); await teacher(p); await choose(p, /Just say hello/); await seat(p); await takeLesson(p); await choose(p, answer);
};
const report = async p => teacher(p);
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
    // ---------------- accepted
    await begin(page, T, /NEW character/, /Yes, I would like to/);
    { const got = await report(page); check(`${T} the teacher has the materials ready`, got === 'm_teach_accepted', got); }
    await choose(page, /I am ready/); check(`${T} the copy is handed over`, (await flags(page))['orchard:materials'] === true);
    await leaveSchool(page); await walk(page, [13, 10], [6, 10], [6, 7], [2, 7]); await page.screenshot({ path: `${OUT}/${orient}_1_gate.png` });
    const money = (await snap(page)).gold, clock = (await snap(page)).view.clock, logged = JSON.stringify((await snap(page)).activity);
    check(`${T} a tap on the gate walks into the orchard`, (await tapTile(page, 1, 7)) && (await mapOf(page)) === 'millbrook_orchard', await mapOf(page));
    let s = await snap(page); check(`${T} the walk costs no time and nobody is there`, s.view.clock === clock && s.view.npcs.length === 0, JSON.stringify([clock, s.view.clock, s.view.npcs.length]));
    await page.screenshot({ path: `${OUT}/${orient}_2_orchard.png` });
    const order = orient === 'portrait' ? ['road', 'steps', 'rock'] : ['rock', 'road', 'steps'];
    for (const [i, name] of order.entries()) {
      await look(page, T, name, i === 1 ? 'tap' : 'a', `${orient}_3_${name}`);
      if (i === 0) { await reload(page); check(`${T} a partly explored orchard reloads in place`, (await mapOf(page)) === 'millbrook_orchard' && (await flags(page))[SIGHTS[name].flag] === true); }
      await backToRoad(page);
    }
    await look(page, T, 'road', 'a'); await backToRoad(page); check(`${T} looking again costs and pays nothing, and writes no Activity Log line`, (await snap(page)).gold === money && (await snap(page)).view.clock === clock && JSON.stringify((await snap(page)).activity) === logged);
    check(`${T} the way out leads back to town`, await toTown(page), await mapOf(page));
    check(`${T} back into the school`, await fromGateToSchool(page));
    { const got = await report(page); check(`${T} the teacher asks what was found`, got === 'o_report', got); }
    await page.screenshot({ path: `${OUT}/${orient}_4_report.png` }); check(`${T} the report's choices are not clipped sideways, and a swipe reaches the last one`, (await widthFits(page)) && (await swipeToEnd(page))); await page.screenshot({ path: `${OUT}/${orient}_4b_report_end.png` });
    await choose(page, /Boats may have landed/); await reload(page); check(`${T} the report survives reload`, (await flags(page))['orchard:report'] === 'landing');
    { const got = await report(page); check(`${T} the teacher remembers it`, got === 'o_again_landing', got); }
    await page.screenshot({ path: `${OUT}/${orient}_5_again.png` }); check(`${T} a swipe reaches the end of the reconsideration too`, await swipeToEnd(page));
    await choose(page, /Leave it as it is/); check(`${T} leaving it keeps the report`, (await flags(page))['orchard:report'] === 'landing' && !(await scene(page)));
    await seat(page); check(`${T} still no second lesson today`, /had your lesson today/.test(await page.locator('body').innerText())); await closePanel(page);
    // the next morning, waiting on the town bench
    await leaveSchool(page); await walk(page, [13, 7], [13, 11], [22, 11]); await press(page, 'Move down'); await pressA(page); await page.getByRole('menuitem', { name: /Wait until morning/ }).click(); await sleep(800); await answerMoment(page);
    await walk(page, [13, 11], [13, 7], [13, 6]); await press(page, 'Move up'); await seat(page); await takeLesson(page);
    check(`${T} the next lesson ends with the quiet word`, (await scene(page)) === 'o_lesson_ack', await scene(page)); await page.screenshot({ path: `${OUT}/${orient}_6_ack.png` });
    await reload(page); check(`${T} the pending word survives reload`, (await scene(page)) === 'o_lesson_ack'); await choose(page, /Thank you/);
    s = await snap(page); check(`${T} acknowledged once; nothing told to anyone, no money moved`, s.flags['orchard:ack'] === true && !s.flags['morning:told:teacher'] && s.gold === money, JSON.stringify([s.gold, money]));
    // ---------------- P2B-2: leave to mention it, then the mention, then a classmate (portrait names the hero, landscape does not)
    const how = orient === 'portrait' ? 'named' : 'unnamed';
    const nextLesson = async () => {
      await leaveSchool(page); await walk(page, [13, 7], [13, 11], [22, 11]); await press(page, 'Move down'); await pressA(page); await page.getByRole('menuitem', { name: /Wait until morning/ }).click(); await sleep(800); await answerMoment(page);
      for (let h = 0; h < 2; h++) { await pressA(page); await page.getByRole('menuitem', { name: /Wait an hour/ }).click(); await sleep(800); await answerMoment(page); }   // the class is in from eight
      await walk(page, [13, 11], [13, 7], [13, 6]); await press(page, 'Move up'); await seat(page); await takeLesson(page); return scene(page);
    };
    { const got = await nextLesson(); check(`${T} a later lesson ends with the question about the class`, got === 'o_ask_class_landing', got); }
    await page.screenshot({ path: `${OUT}/${orient}_7_ask.png` }); check(`${T} the question's choices are not clipped and the last is reachable`, (await widthFits(page)) && (await swipeToEnd(page)));
    await reload(page); check(`${T} the pending question survives reload`, (await scene(page)) === 'o_ask_class_landing'); await choose(page, how === 'named' ? /say it was me/ : /leave my name out/);
    { const got = await report(page); check(`${T} talking while leave is waiting names what was approved`, got === 'o_leave_landing', got); }
    await page.screenshot({ path: `${OUT}/${orient}_7b_leave.png` }); check(`${T} its choices are reachable`, (await widthFits(page)) && (await swipeToEnd(page)));
    await reload(page); check(`${T} it survives reload`, (await scene(page)) === 'o_leave_landing'); await choose(page, /Yes, go ahead/);
    { const got = await nextLesson(); check(`${T} then the teacher mentions it in class`, got === `o_class_${how}_landing`, got); }
    await page.screenshot({ path: `${OUT}/${orient}_8_class.png` }); check(`${T} the mention fits the screen`, (await fits(page)) === '', await fits(page));
    await reload(page); check(`${T} the mention survives reload`, (await scene(page)) === `o_class_${how}_landing`); await choose(page, /Listen/);
    {
      s = await snap(page); const heard = String(s.flags['orchard:heard'] ?? '').split(','); const near = s.view.npcs.filter(n => heard.includes(n.id));
      check(`${T} the classmates in the room are the ones who heard`, near.length > 0 && near.length === heard.length && s.gold === money, JSON.stringify([heard, s.view.npcs.map(n => n.id)]));
      let got = 'no classmate reached';
      for (const n of near) {
        if (!(await tapTile(page, n.x, n.y))) continue;
        if ((await page.getByRole('menuitem', { name: 'Talk' }).count()) > 0) { await page.getByRole('menuitem', { name: 'Talk' }).click(); await sleep(600); }
        got = await scene(page); if (got) break;
      }
      if (/^m_peer_ask/.test(got ?? '')) { check(`${T} the witness asks about the awakening first`, true); await page.getByRole('menuitem').first().click(); await sleep(400); await page.getByRole('menuitem', { name: 'Continue' }).click(); await sleep(400); got = 'asked'; const n = near[1]; await tapTile(page, n.x, n.y); if ((await page.getByRole('menuitem', { name: 'Talk' }).count()) > 0) { await page.getByRole('menuitem', { name: 'Talk' }).click(); await sleep(600); } got = await scene(page); }
      check(`${T} a classmate brings it up`, got === `o_mate_${how}`, got); await page.screenshot({ path: `${OUT}/${orient}_9_mate.png` });
      if (got === `o_mate_${how}`) await choose(page, /Nod|Say nothing/);
    }
    // ---------------- declined, then reconsidered (replay of the same character)
    await page.reload(); await sleep(600); await begin(page, T, /REPLAY the same character/, /No, not me/);
    { const got = await report(page); check(`${T} declined: the question can be reopened`, got === 'm_teach_reconsider', got); } await choose(page, /I want to find out/);
    { const got = await report(page); check(`${T} then the materials follow`, got === 'm_teach_accepted', got); } await choose(page, /I am ready/);
    { const got = await report(page); check(`${T} with nothing seen there is only a nudge`, got === 'o_nothing', got); } await choose(page, /I will go and look/);
    // ---------------- postponed
    await page.reload(); await sleep(600); await begin(page, T, /REPLAY the same character/, /Let me think/);
    await leaveSchool(page); await walk(page, [13, 10]); check(`${T} the orchard is open before accepting`, await toOrchard(page), await mapOf(page));
    await walk(page, [10, 6]); check(`${T} without the copy the rock is only a rock`, (await look(page, T, 'rock', 'a')) === 'o_look_rock' && !(await flags(page))['orchard:match']);
    await backToRoad(page); await toTown(page); await fromGateToSchool(page);
    { const got = await report(page); check(`${T} postponed: the question is still open`, got === 'm_teach_reconsider', got); } await choose(page, /I want to find out/); await report(page); await choose(page, /I am ready/);
    { const got = await report(page); check(`${T} an incomplete report is possible`, got === 'o_report', got); }
    check(`${T} the landing is not offered without the sights`, !/Boats may have landed/.test(await onScreenChoices(page))); await choose(page, /cannot tell yet/);
    // ---------------- earlier saves, put into storage as the game wrote them
    for (const name of ['accepted_scene_pending', 'declined', 'orchard_pending']) {
      const text = readFileSync(`src/core/__tests__/saves/opening/p2a2_${name}.json`, 'utf8');
      await page.goto(`http://localhost:${PORT}/?test=1`); await sleep(400); await page.evaluate(t => { localStorage.clear(); localStorage.setItem('arcane-life:run:v2:auto', t); }, text); await reload(page);
      s = await snap(page); check(`${T} the P2A-2 save "${name}" opens in the world with no error`, !!s.view?.map, JSON.stringify([s.view?.map, s.scene]));
      if (name === 'accepted_scene_pending') { check(`${T} its open conversation now hands over the copy`, s.scene === 'm_teach_accepted', s.scene); await choose(page, /I am ready/); check(`${T} and it is kept`, (await flags(page))['orchard:materials'] === true); }
    }
    await ctx.close();
  }
  check('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
} finally { await b.close(); srv.kill(); }
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
