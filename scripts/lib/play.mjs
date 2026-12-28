/** Shared browser driving for the first-season verifiers (from scripts/s1-verify.mjs): real touch through VISIBLE controls; `__arcane.snapshot()` only READS state. */
import { createRequire } from 'node:module';
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
export async function open(OUT, PORT) {
const require = createRequire(import.meta.url); const { chromium, devices } = require('playwright');
mkdirSync(OUT, { recursive: true });
if (!process.argv.includes('--no-build') && spawnSync('npm', ['run', 'build'], { stdio: 'ignore' }).status !== 0) process.exit(2);
const srv = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore', detached: true }); const sleep = ms => new Promise(r => setTimeout(r, ms));
for (let i = 0; i < 40; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* wait */ } await sleep(250); }
process.on('exit', () => { try { process.kill(-srv.pid); } catch { /* already gone */ } });
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => process.exit(130));
const b = await chromium.launch();
// a server that could not take its port must not be mistaken for another one serving a different build
await sleep(1500); if (srv.exitCode !== null) { console.log(`FAIL  port ${PORT} is already in use`); process.exit(2); } let pass = 0, fail = 0; const errors = [];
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
/** S5: a new morning may bring a small moment (its own seeded chance); answer it so the script can go on */
const answerMoment = async p => {
  if (!/^(sm|yr)_/.test((await scene(p)) ?? '')) return;
  await p.locator('.rpg-sheet-body [role=menuitem]').first().click(); await sleep(400); await p.getByRole('menuitem', { name: 'Continue' }).or(p.getByRole('button', { name: 'Continue' })).first().click(); await sleep(400);
};
/** walk to the town bench and wait an hour at a time until the clock reaches `h` */
const waitUntil = async (p, h) => {
  await walk(p, [13, 11], [22, 11]); await press(p, 'Move down');
  for (let i = 0; i < 26; i++) { const now = await hour(p); if (Math.floor(now) === h) return true; await pressA(p); await p.getByRole('menuitem', { name: /Wait an hour/ }).click(); await sleep(500); await answerMoment(p); }
  return false;
};

  const offerChoices = async p => (await p.locator('.rpg-sheet-body [role=menuitem]').allInnerTexts()).join(' | ');
  const settle = async (p, T, shot) => { check(`${T} ${shot}: choices are not clipped and the last is reachable`, (await widthFits(p)) && (await swipeToEnd(p))); await p.screenshot({ path: `${OUT}/${shot}.png` }); };
  /** a fresh opening life in one orientation */
  const start = async vp => {
    const ctx = await b.newContext({ ...devices['iPhone 13'], viewport: vp }); const page = await ctx.newPage(); page.on('pageerror', e => errors.push(String(e))); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(`http://localhost:${PORT}/?test=1&opening=1`); await sleep(500);
    await clickTitle(page, /NEW character/); await ready(page);
    return { ctx, page };
  };
  const done = async () => { check('no page errors', errors.length === 0, errors.join(' | ')); await b.close(); console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0); };
  return { b, devices, check, sleep, errors, srv, start, done, offerChoices, settle, snap, ready, hold, walk, clickTitle, openMenu, menu, hasEntry, talk, fits, choose, reload, tapTile, mapOf, enterByPad, teacher, seat, lessonRow, takeLesson, closePanel, swipeToEnd, widthFits, flags, scene, press, pressA, onScreenChoices, toOrchard, toTown, fromGateToSchool, leaveSchool, hour, waitUntil };
}
export const ORIENTATIONS = [['portrait', { width: 390, height: 664 }], ['landscape', { width: 664, height: 390 }]];
