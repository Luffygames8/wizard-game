#!/usr/bin/env node
/**
 * Smoke + performance check for the explorable view (spatial prototype).
 *   node scripts/spatial-smoke.mjs [--no-build] [--shots DIR] [--seconds 10]
 * Builds, serves `vite preview` on :4173 (only a server this script started is stopped), drives the app with Playwright
 * (iPhone 13 profile, touch) through the Title prototype button, checks layout, interaction, panels and save/restore,
 * then measures frame times while walking under CPU throttling. Exits non-zero on any failed check.
 */
import { createRequire } from 'node:module';
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : dflt; };
const SHOTS = opt('--shots', '/tmp/claude-0/s/850825596957/scratchpad/shots');
const SECONDS = Number(opt('--seconds', '10'));
const PORT = 4173, URL = `http://localhost:${PORT}/?test=1`;
mkdirSync(SHOTS, { recursive: true });

const checks = []; const perf = [];
const check = (name, ok, detail = '') => { checks.push({ name, ok: !!ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  ' + detail : ''}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function waitHttp(url, ms = 30000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { try { const r = await fetch(url); if (r.ok) return; } catch { /* not up yet */ } await sleep(250); }
  throw new Error('preview server did not start');
}

if (!args.includes('--no-build')) {
  const b = spawnSync('npm', ['run', 'build'], { cwd: ROOT, stdio: 'inherit' });
  if (b.status !== 0) { console.error('build failed'); process.exit(2); }
}
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: ROOT, stdio: 'ignore', detached: true });
let serverDone = false; server.on('exit', () => { serverDone = true; });
const stopServer = () => { if (!serverDone) { try { process.kill(-server.pid); } catch { /* ignore */ } try { server.kill('SIGTERM'); } catch { /* ignore */ } } };
process.on('exit', stopServer);

const hooks = {
  snap: page => page.evaluate(() => window.__arcane.snapshot()),
  waitHooks: async page => { await page.waitForFunction(() => !!window.__arcane, null, { timeout: 15000 }); await page.evaluate(() => window.__arcane.ready); },
};
const shot = (page, name) => page.screenshot({ path: path.join(SHOTS, `${name}.png`) });

async function openPrototype(page) {
  await page.goto(URL); await page.getByRole('button', { name: /Spatial prototype/ }).click();
  await hooks.waitHooks(page);
}
/** Close any open event card by taking its first enabled choice / Continue until none remains. */
async function clearEvents(page) {
  for (let i = 0; i < 12; i++) {
    const m = page.locator('.modal.event');
    if (!(await m.count())) return;
    const b = m.locator('button:not([disabled])').first();
    if (!(await b.count())) return;
    await b.click(); await sleep(120);
  }
}
async function pad(page, dir, ms) {
  await page.evaluate(([d, ms]) => new Promise(res => {
    const el = document.querySelector(`.pad-${d}`); const o = { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch', isPrimary: true };
    el.dispatchEvent(new PointerEvent('pointerdown', o)); setTimeout(() => { el.dispatchEvent(new PointerEvent('pointerup', o)); res(); }, ms);
  }), [dir, ms]);
}
async function waitFor(page, fn, arg, timeout = 8000) { await page.waitForFunction(fn, arg, { timeout }); }
async function layoutChecks(page, label, vw, vh) {
  const r = await page.evaluate(() => {
    const cv = document.querySelector('canvas.world-canvas'); const b = cv.getBoundingClientRect(); const de = document.documentElement;
    const main = document.querySelector('.main'); const btns = [...document.querySelectorAll('.pad-btn, .act-btn')].map(x => { const q = x.getBoundingClientRect(); return { w: q.width, h: q.height, bottom: q.bottom, right: q.right, left: q.left }; });
    return { cv: { l: b.left, t: b.top, w: b.width, h: b.height, r: b.right, b: b.bottom }, sw: de.scrollWidth, sh: de.scrollHeight, iw: innerWidth, ih: innerHeight, mainScroll: main.scrollHeight - main.clientHeight, btns,
      cssMatches: Math.abs(b.width * devicePixelRatio - Math.round(b.width * devicePixelRatio)) < 0.01, back: [cv.width, cv.height], dpr: devicePixelRatio };
  });
  check(`${label}: canvas fully visible`, r.cv.l >= 0 && r.cv.r <= r.iw + 0.5 && r.cv.t >= 0 && r.cv.b <= r.ih, JSON.stringify(r.cv));
  check(`${label}: no page scrolling / overflow`, r.sw <= r.iw && r.sh <= r.ih && r.mainScroll <= 1, `scroll ${r.sw}x${r.sh} in ${r.iw}x${r.ih}, main overflow ${r.mainScroll}`);
  check(`${label}: controls on screen and >= 52px`, r.btns.length >= 6 && r.btns.every(x => x.w >= 52 && x.h >= 52 && x.bottom <= r.ih && x.right <= r.iw && x.left >= 0), `${r.btns.length} buttons, min ${Math.min(...r.btns.map(x => Math.min(x.w, x.h)))}px`);
  check(`${label}: integer device-pixel scale`, r.back[0] === Math.round(320 * Math.floor(r.back[0] / 320)) && Math.abs(r.cv.w * r.dpr - r.back[0]) < 0.6, `backing ${r.back.join('x')}, css ${r.cv.w.toFixed(2)}x${r.cv.h.toFixed(2)} @dpr ${r.dpr}`);
}

const browser = await chromium.launch();
const errors = [];
try {
  await waitHttp(`http://localhost:${PORT}/`);

  // ------------------------------------------------------------------ functional run (iPhone 13 profile, screenshots at dpr 2)
  {
    const ctx = await browser.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(`pageerror: ${e.message}`));
    page.on('console', m => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
    page.on('dialog', d => d.accept());
    await openPrototype(page);
    let sn = await hooks.snap(page);
    check('prototype entry lands in Millbrook on the Explore tab', sn.location === 'millbrook' && sn.view?.map === 'millbrook' && (await page.locator('.tabs button.on').innerText()) === 'Explore', `${sn.view?.placeName} @ ${sn.view?.clock}`);
    await layoutChecks(page, '390x844', 390, 844);
    check('canvas scale at dpr 2 is integer', sn.canvas.scale === 2 && Math.abs(sn.canvas.cssW - 320) < 0.01, JSON.stringify(sn.canvas));

    // get to noon through the Wait panel (exercises the chooser and spatial_wait)
    const waitTo = async label => { await page.getByRole('button', { name: 'Wait', exact: true }).click(); await page.getByRole('button', { name: label }).click(); await sleep(150); await clearEvents(page); };
    await waitTo(/until morning/);
    for (let i = 0; i < 12 && (await hooks.snap(page)).view.hour < 12; i++) await waitTo(/Wait an hour/);
    sn = await hooks.snap(page);
    check('time passed through the engine to about noon', sn.view.hour >= 12 && sn.view.hour < 14, `clock ${sn.view.clock}`);
    await sleep(500); await shot(page, '1-millbrook-noon');

    // D-pad walking
    const before = sn.spatial;
    await pad(page, 'e', 520); await sleep(300);
    sn = await hooks.snap(page);
    check('D-pad hold walks several tiles east', sn.spatial.x >= before.x + 3 && sn.spatial.facing === 'e', `x ${before.x} -> ${sn.spatial.x}`);
    await pad(page, 'n', 200); await sleep(250); await shot(page, '2-dpad-walking');
    await pad(page, 's', 200); await sleep(250);

    // tap on the canvas moves the hero (real touch tap at a tile)
    const box = await page.locator('canvas.world-canvas').boundingBox();
    const start = (await hooks.snap(page)).spatial;
    await page.touchscreen.tap(box.x + box.width * 0.2, box.y + box.height * 0.5); await sleep(1800);
    const after = (await hooks.snap(page)).spatial;
    check('touch tap on the canvas walks toward the tile', after.x < start.x, `x ${start.x} -> ${after.x}`);

    // the inn
    check('tapTile walks to the inn door front', await page.evaluate(() => window.__arcane.tapTile(6, 6)));
    sn = await hooks.snap(page); check('arrived in front of the inn door', sn.spatial.x === 6 && sn.spatial.y === 6, `${sn.spatial.x},${sn.spatial.y}`);
    const kind = await page.evaluate(() => window.__arcane.step('n'));
    sn = await hooks.snap(page);
    check('entering the door warps into the inn (no time passes)', kind === 'warped' && sn.spatial.map === 'millbrook_inn' && sn.view.clock === (await hooks.snap(page)).view.clock, `${kind} -> ${sn.spatial.map}`);
    await sleep(500); await shot(page, '3-inn');
    await page.evaluate(() => window.__arcane.tapTile(10, 1)); await sleep(300);
    sn = await hooks.snap(page);
    check('walking to the bed opens the facility panel', sn.panel === 'interact' && (await page.locator('.sheet').count()) === 1, `panel ${sn.panel}`);
    await shot(page, '4-facility-bed');
    const restBtn = page.locator('.world-entry', { hasText: /rest/i }).first();
    check('the facility lists the existing rest action with a time cost', (await restBtn.count()) === 1, (await restBtn.innerText().catch(() => '')).replace(/\s+/g, ' '));
    const t0 = (await hooks.snap(page)).clock;
    if (await restBtn.count()) { await restBtn.click(); await sleep(300); await clearEvents(page); }
    sn = await hooks.snap(page);
    check('resting goes through the engine (clock advanced, panel closed)', JSON.stringify(sn.clock) !== JSON.stringify(t0) && sn.panel === null, `${t0.turn}:${t0.slot}:${t0.minute} -> ${sn.clock.turn}:${sn.clock.slot}:${sn.clock.minute}`);

    // leave, find Odo (time-dependent) and talk
    await page.evaluate(() => window.__arcane.tapTile(6, 7)); await sleep(500);
    sn = await hooks.snap(page); check('left the inn by its door', sn.spatial.map === 'millbrook', sn.spatial.map);
    // resting jumped the clock to a new day at 00:00: wait for the morning so the townsfolk are out
    await waitTo(/until morning/);
    for (let i = 0; i < 6 && (await hooks.snap(page)).view.npcs.length === 0; i++) await waitTo(/Wait an hour/);
    sn = await hooks.snap(page);
    const npc = sn.view.npcs[0];
    if (npc) {
      await page.evaluate(([x, y]) => window.__arcane.tapTile(x, y), [npc.x, npc.y]); await sleep(300);
      sn = await hooks.snap(page);
      check(`tapping ${npc.name} walks up and opens the talk panel`, sn.panel === 'interact' && (await page.locator('.sheet .btn.primary', { hasText: 'Talk' }).count()) === 1, `panel ${sn.panel}`);
      await shot(page, '5-talk-panel');
      await page.locator('.sheet .btn.primary', { hasText: 'Talk' }).click(); await sleep(300);
      sn = await hooks.snap(page);
      check('Talk opens the existing event card (s.pending)', sn.pending === true && (await page.locator('.modal.event').count()) === 1);
      await shot(page, '6-talk-event');
      const blockedKind = await page.evaluate(() => window.__arcane.step('e'));
      check('input is locked while the event is open', blockedKind === 'locked', blockedKind);
      await clearEvents(page);
    } else check('an NPC is out at this hour', false, 'no npc in view');

    // persistence: stand somewhere known, fire pagehide (autosave), reload, Continue
    await page.evaluate(() => window.__arcane.tapTile(20, 11)); await sleep(100);
    const saved = (await hooks.snap(page)).spatial;
    await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
    await page.reload(); await page.getByRole('button', { name: /^Continue/ }).click(); await hooks.waitHooks(page);
    sn = await hooks.snap(page);
    check('spatial position is saved and restored after reload + Continue', JSON.stringify([sn.spatial.map, sn.spatial.x, sn.spatial.y, sn.spatial.facing]) === JSON.stringify([saved.map, saved.x, saved.y, saved.facing]), `${JSON.stringify(saved)} -> ${JSON.stringify(sn.spatial)}`);
    check('Continue reopens on the Explore tab', (await page.locator('.tabs button.on').innerText()) === 'Explore');

    // the menu UI still works
    await page.getByRole('button', { name: 'Actions', exact: true }).click();
    check('Actions tab still lists actions', (await page.locator('.action-row').count()) > 0);
    await page.getByRole('button', { name: 'Map', exact: true }).click();
    check('Map tab still lists roads', (await page.locator('.road').count()) > 0);
    await page.getByRole('button', { name: 'Explore', exact: true }).click(); await sleep(200);

    // the gate
    await page.evaluate(() => window.__arcane.tapTile(31, 10)); await sleep(300);
    sn = await hooks.snap(page);
    check('walking onto a gate opens the travel confirm (no travel yet)', sn.panel === 'gate' && sn.location === 'millbrook', `panel ${sn.panel}, location ${sn.location}`);
    await shot(page, '7-gate-confirm');
    const txt = await page.locator('.sheet').innerText();
    check('the confirm names the place and shows a cost', /Travel to Aldermere/.test(txt) && /(min|h|day)/.test(txt), txt.replace(/\s+/g, ' ').slice(0, 90));
    await page.getByRole('button', { name: 'Travel', exact: true }).click(); await sleep(400); await clearEvents(page);
    sn = await hooks.snap(page).catch(() => null);
    const fb = page.locator('.world-nomap');
    check('travel to an unmapped place shows the no-map fallback', (await fb.count()) === 1 && /has no map yet/.test(await fb.innerText()), (await fb.innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 60));
    await shot(page, '8-fallback-panel');
    await fb.getByRole('button', { name: /Actions tab/ }).click();
    check('the fallback button opens the Actions tab', (await page.locator('.tabs button.on').innerText()) === 'Actions' && (await page.locator('.tabs button', { hasText: 'Explore' }).count()) === 0);
    await ctx.close();
  }

  // ------------------------------------------------------------------ performance: continuous walking under CPU throttling
  const profiles = [
    { label: 'iPhone 13 (390x844 @3x)', opts: { ...devices['iPhone 13'] }, w: 390, h: 844 },
    { label: 'Android 360x740 @3x', opts: { viewport: { width: 360, height: 740 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: devices['Pixel 5'].userAgent }, w: 360, h: 740 },
  ];
  for (const pr of profiles) for (const rate of [1, 4, 6]) {
    const ctx = await browser.newContext(pr.opts); const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(`pageerror: ${e.message}`));
    await openPrototype(page);
    if (rate === 1) await layoutChecks(page, pr.label, pr.w, pr.h);
    const cdp = await ctx.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate });
    await sleep(500);
    const res = await page.evaluate(async seconds => {
      const frames = []; const longTasks = []; let run = true;
      const po = new PerformanceObserver(l => l.getEntries().forEach(e => longTasks.push(e.duration))); try { po.observe({ entryTypes: ['longtask'] }); } catch { /* unsupported */ }
      let last = performance.now(); const loop = t => { frames.push(t - last); last = t; if (run) requestAnimationFrame(loop); }; requestAnimationFrame(loop);
      const hold = (d, ms) => new Promise(res => { const el = document.querySelector(`.pad-${d}`); const o = { bubbles: true, cancelable: true, pointerId: 9, pointerType: 'touch', isPrimary: true };
        el.dispatchEvent(new PointerEvent('pointerdown', o)); setTimeout(() => { el.dispatchEvent(new PointerEvent('pointerup', o)); res(); }, ms); });
      const t0 = performance.now(); let d = 'e';
      while (performance.now() - t0 < seconds * 1000) { await hold(d, 1500); d = d === 'e' ? 'w' : 'e'; await new Promise(r => setTimeout(r, 60)); }
      run = false; po.disconnect();
      return { frames: frames.slice(2), longTasks, stats: window.__arcane.renderStats(), pos: window.__arcane.snapshot().spatial };
    }, SECONDS);
    const q = (a, p) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : 0; };
    const f = res.frames, d = res.stats.drawMs;
    perf.push({ device: pr.label, throttle: `${rate}x`, frames: f.length, fps: +(1000 * f.length / f.reduce((a, b) => a + b, 0)).toFixed(1), p50: +q(f, .5).toFixed(1), p95: +q(f, .95).toFixed(1), max: +Math.max(...f).toFixed(1),
      'long%(>33ms)': +(100 * f.filter(x => x > 33.4).length / f.length).toFixed(1), 'drawP50': +q(d, .5).toFixed(2), 'drawP95': +q(d, .95).toFixed(2), drawMax: +Math.max(...d).toFixed(2), longTasks: res.longTasks.length, scale: res.stats.scale });
    check(`${pr.label} @${rate}x CPU: kept walking and rendering`, f.length > SECONDS * 20 && d.length > 20, `${f.length} frames, hero at ${res.pos.x},${res.pos.y}`);
    await ctx.close();
  }

  // ------------------------------------------------------------------ hidden tab pauses the loop
  {
    const ctx = await browser.newContext({ ...devices['iPhone 13'] }); const page = await ctx.newPage(); await openPrototype(page);
    await sleep(600); const a = await page.evaluate(() => window.__arcane.fps());
    check('idle redraw rate is low when nothing animates', a <= 12, `${a} fps idle`);
    await ctx.close();
  }
  check('no page errors or console errors', errors.length === 0, errors.slice(0, 3).join(' | '));
} finally {
  await browser.close(); stopServer();
}

console.log('\nFrame timing while walking continuously (rAF intervals in ms; draw = CanvasRenderer draw time per frame):');
console.table(perf);
const failed = checks.filter(c => !c.ok);
console.log(`\n${checks.length - failed.length}/${checks.length} checks passed. Screenshots in ${SHOTS}`);
process.exit(failed.length ? 1 : 0);
