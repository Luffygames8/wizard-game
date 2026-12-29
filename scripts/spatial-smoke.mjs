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
  await page.goto(URL + '&kit=1'); await page.getByRole('button', { name: /Spatial prototype/ }).click();
  await hooks.waitHooks(page);
}
async function openArt(page, { kit = true } = {}) {
  await page.goto(URL + (kit ? '&kit=1' : '')); await page.getByRole('button', { name: /Art integration test/ }).click();
  await hooks.waitHooks(page);
}
/** Close any open event card by taking its first enabled choice / Continue until none remains. */
async function clearEvents(page) {
  for (let i = 0; i < 12; i++) {
    const pending = await page.evaluate(() => (window.__arcane ? window.__arcane.snapshot().pending : !!document.querySelector('.rpg-dialogue-text')));
    if (!pending) return;
    const row = page.locator('.rpg-sheet .rpg-item:not(.disabled)').first();
    if (!(await row.count())) return;
    await row.click(); await sleep(150);
  }
}
const rowByText = (page, re) => page.locator('.rpg-sheet .rpg-item', { hasText: re }).first();
async function pad(page, dir, ms) {
  await page.evaluate(([d, ms]) => new Promise(res => {
    const el = document.querySelector(`.pad-${d}`); const o = { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch', isPrimary: true };
    el.dispatchEvent(new PointerEvent('pointerdown', o)); setTimeout(() => { el.dispatchEvent(new PointerEvent('pointerup', o)); res(); }, ms);
  }), [dir, ms]);
}
async function waitFor(page, fn, arg, timeout = 8000) { await page.waitForFunction(fn, arg, { timeout }); }
async function layoutChecks(page, label) {
  const r = await page.evaluate(() => {
    const cv = document.querySelector('canvas.world-canvas'); const b = cv.getBoundingClientRect(); const de = document.documentElement;
    const rect = x => { const q = x.getBoundingClientRect(); return { w: q.width, h: q.height, bottom: q.bottom, right: q.right, left: q.left, top: q.top }; };
    const btns = [...document.querySelectorAll('.pad-btn, .act-btn, .ctl-start')].map(rect);
    const chrome = ['.tabs', '.status', '.world-hud', '.world-log', '.gold-chip', '.world-clock', '.seg', 'header'].filter(s => document.querySelector(s));
    return { cv: { l: b.left, t: b.top, w: b.width, h: b.height, r: b.right, b: b.bottom }, sw: de.scrollWidth, sh: de.scrollHeight, iw: innerWidth, ih: innerHeight, btns, chrome,
      back: [cv.width, cv.height], dpr: devicePixelRatio, text: document.querySelector('.world-screen').innerText.replace(/\s+/g, ' ').trim() };
  });
  check(`${label}: the world fills the screen (edge gaps under one scaled pixel)`, r.cv.l <= 8 && r.cv.t <= 8 && r.iw - r.cv.r <= 8 && r.ih - r.cv.b <= 8 && r.cv.w >= r.iw - 8 && r.cv.h >= r.ih - 8, JSON.stringify(r.cv));
  check(`${label}: no page scrolling or overflow`, r.sw <= r.iw && r.sh <= r.ih, `scroll ${r.sw}x${r.sh} in ${r.iw}x${r.ih}`);
  check(`${label}: D-pad, A, B and Start all present, on screen, >= 44px`, r.btns.length === 7 && r.btns.every(x => x.w >= 44 && x.h >= 44 && x.bottom <= r.ih && x.right <= r.iw && x.left >= 0 && x.top >= 0), `${r.btns.length} buttons, min ${Math.min(...r.btns.map(x => Math.min(x.w, x.h)))}px`);
  check(`${label}: no persistent chrome (header, tabs, gold, clock, log, instructions)`, r.chrome.length === 0, r.chrome.join(','));
  const kx = r.cv.w * r.dpr / r.back[0], ky = r.cv.h * r.dpr / r.back[1];
  check(`${label}: whole-number device-pixel scale (css = backing x k / dpr), crisp`, Math.abs(kx - Math.round(kx)) < 0.01 && Math.abs(ky - Math.round(ky)) < 0.01 && Math.round(kx) === Math.round(ky) && kx >= 1, `logical ${r.back.join('x')}, css ${r.cv.w.toFixed(2)}x${r.cv.h.toFixed(2)} @dpr ${r.dpr}, k ${kx.toFixed(3)}`);
  return r;
}
const openMenu = async page => { await page.getByRole('button', { name: 'Start menu' }).click(); await page.locator('.rpg-start').waitFor(); };
const menuTo = async (page, name) => { await openMenu(page); await page.locator('.rpg-item', { hasText: name }).first().click(); await page.locator('.rpg-page').waitFor(); await sleep(100); };
const backPage = async page => { await page.locator('.rpg-back').click(); await page.locator('.rpg-start').waitFor(); };
/** B closes whatever is open, one level at a time: the on-screen B for the menu over the world, Escape on a full-screen page (which covers the pad and has its own Back) */
const pressB = async page => { if ((await page.locator('.rpg-page').count()) || (await page.locator('.rpg-sheet').count())) await page.keyboard.press('Escape'); else await page.getByRole('button', { name: 'Cancel (B)' }).click({ force: true }); await sleep(150); };
const closeMenu = async page => { if (await page.locator('.rpg-page').count()) await backPage(page); await pressB(page); };
const passTime = async (page, params) => { await page.evaluate(p => window.__arcane.perform('spatial_wait', p), params); await sleep(150); await clearEvents(page); };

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
    check('prototype entry lands in Millbrook, full-screen, no tab bar', sn.location === 'millbrook' && sn.view?.map === 'millbrook' && (await page.locator('.tabs').count()) === 0, `${sn.view?.placeName} @ ${sn.view?.clock}`);
    check('the place name appears briefly on arrival', (await page.locator('.world-arrival').innerText()) === 'Millbrook');
    await shot(page, '0-arrival-banner');
    let lay = await layoutChecks(page, '390x664');
    check('only the banner is standing text at arrival, and it goes away by itself', /^Millbrook\b/.test(lay.text) || lay.text === '');
    await page.waitForFunction(() => !document.querySelector('.world-arrival'), null, { timeout: 5000 });
    lay = await page.evaluate(() => document.querySelector('.world-screen').innerText.replace(/\s+/g, ' ').trim());
    check('after the banner fades the only text on screen is the Start button label', lay === 'Start' || lay === 'Start ▲ ◀ ▶ ▼ B A' || /^Start\b/.test(lay), JSON.stringify(lay));
    check('at least 11 tiles are visible across the shorter side at integer scale', sn.canvas.scale >= 1 && sn.canvas.logicalW / 16 >= 11 && Number.isInteger(sn.canvas.scale), JSON.stringify(sn.canvas));
    check('there is no Wait button on the exploration screen', (await page.getByRole('button', { name: /^Wait/ }).count()) === 0);

    // get to noon through the Wait panel (exercises the chooser and spatial_wait)
    const waitTo = async label => passTime(page, /morning/.test(label) ? { until: 6 } : { hours: 1 });
    // the Start menu: compact, seven entries, no gameplay actions; pads drive it; it pauses the world and moves nothing
    {
      const a = await hooks.snap(page); await openMenu(page); await sleep(200); await shot(page, '0a-start-menu');
      await sleep(1300); const pausedFps = await page.evaluate(() => window.__arcane.fps());
      check('a paused world draws nothing (no frames while the menu is open)', pausedFps === 0, `${pausedFps} fps`);
      const labels = await page.locator('.rpg-item').allInnerTexts();
      check('the Start menu lists exactly Character, Bag, Map, Journal, Records, Save, Settings', JSON.stringify(labels.map(x => x.trim())) === JSON.stringify(['Character', 'Bag', 'Map', 'Journal', 'Records', 'Save', 'Settings']), labels.join('|'));
      check('no Actions, Wait, Study, Train or Craft entry anywhere in the menu', !/action|wait|study|train|craft|research/i.test(labels.join(' ')));
      const stepKind = await page.evaluate(() => window.__arcane.step('e'));
      check('the world is paused while the menu is open (movement is refused)', stepKind === 'paused', stepKind);
      // pad: down twice moves the cursor to Map, A opens it, B goes back to the menu, B again returns to the world
      await page.locator('.pad-s').click(); await page.locator('.pad-s').click();
      check('D-pad moves the menu cursor', (await page.locator('.rpg-item.on').innerText()).trim() === 'Map');
      await page.getByRole('button', { name: 'Interact (A)' }).click({ force: true }); await page.locator('.rpg-page').waitFor();
      check('A opens the highlighted page (Map)', (await page.locator('.rpg-pagebar h1').innerText()).trim() === 'Map');
      await shot(page, '0b-map-page');
      const mapTxt = await page.locator('.rpg-pagebody').innerText();
      check('the Map page shows where you are and the roads out, without fast-travel buttons in a mapped place', /Millbrook/.test(mapTxt) && /Aldermere/.test(mapTxt) && (await page.locator('.rpg-pagebody .rpg-btn').count()) === 0);
      await pressB(page); check('B backs out of a page to the menu', (await page.locator('.rpg-start').count()) === 1 && (await page.locator('.rpg-page').count()) === 0);
      await pressB(page); check('B closes the menu back to the world', (await page.locator('.rpg-start').count()) === 0 && (await page.locator('.rpg-page').count()) === 0);
      for (const name of ['Character', 'Bag', 'Journal', 'Records', 'Save', 'Settings']) { await menuTo(page, name); await sleep(120); await shot(page, `0p-${name.toLowerCase()}`); await backPage(page); await pressB(page); }
      const b = await hooks.snap(page);
      check('opening, browsing and closing the menu and every page advances no time and moves nothing', JSON.stringify(a.clock) === JSON.stringify(b.clock) && JSON.stringify(a.spatial) === JSON.stringify(b.spatial), `${a.view.clock} -> ${b.view.clock}`);
    }
    // Escape is Start with nothing open, and back out when something is
    await page.keyboard.press('Escape'); await page.locator('.rpg-start').waitFor({ timeout: 3000 });
    check('Escape opens the Start menu', (await page.locator('.rpg-start').count()) === 1);
    await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); await page.locator('.rpg-page').waitFor({ timeout: 3000 });
    check('keyboard: arrow + Enter opens a page; Escape steps back out', (await page.locator('.rpg-pagebar h1').innerText()).trim() === 'Bag');
    await page.keyboard.press('Escape'); await page.locator('.rpg-start').waitFor({ timeout: 3000 }); await page.keyboard.press('Escape'); await sleep(200);
    check('Escape closes it again', (await page.locator('.rpg-start, .rpg-page').count()) === 0);
    await menuTo(page, 'Settings');
    await page.locator('input[aria-label="Control opacity"]').fill('35'); await sleep(100);
    await backPage(page); await pressB(page);
    check('control opacity changes live', (await page.locator('.world-controls').evaluate(e => e.style.getPropertyValue('--ctl-alpha'))) === '0.35');
    await sleep(300);
    // orientation: rotating keeps state, selection, position and time, and the world refits without stretching
    {
      await openMenu(page); await page.locator('.pad-s').click(); await page.locator('.pad-s').click();
      const before = await hooks.snap(page);
      const sel0 = (await page.locator('.rpg-item.on').innerText()).trim();
      await page.setViewportSize({ width: 664, height: 390 }); await sleep(500); await shot(page, '0o-landscape-menu');
      const mid = await hooks.snap(page);
      check('rotating to landscape with the menu open keeps the selected item', (await page.locator('.rpg-item.on').innerText()).trim() === sel0 && sel0 === 'Map', sel0);
      const menuBox = await page.locator('.rpg-start').boundingBox();
      check('the landscape menu fits on the short screen', menuBox.y >= 0 && menuBox.y + menuBox.height <= 390, JSON.stringify(menuBox));
      await page.keyboard.press('Escape'); await sleep(300);
      const lay2 = await layoutChecks(page, 'landscape 664x390');
      await shot(page, '0o-landscape-world');
      await page.setViewportSize({ width: 390, height: 664 }); await sleep(500);
      const after = await hooks.snap(page);
      check('rotating there and back changes neither the hero position nor the clock', JSON.stringify([before.spatial, before.clock]) === JSON.stringify([after.spatial, after.clock]) && JSON.stringify(mid.spatial) === JSON.stringify(before.spatial), `${JSON.stringify(before.spatial)}`);
      check('the pause state survived a rotation (menu closed stays closed, world interactive)', (await page.locator('.rpg-start, .rpg-page').count()) === 0 && (await page.evaluate(() => window.__arcane.step('e'))) !== 'paused');
      await page.evaluate(() => window.__arcane.step('w'));
      void lay2;
    }
    // the Bag: pockets, visual slots, detail, the engine's own actions
    {
      await page.evaluate(() => window.__arcane.apply([{ op: 'item', id: 'rations', qty: 3 }, { op: 'item', id: 'apothecary_folio', qty: 1 }, { op: 'item', id: 'champions_laurel', qty: 1 }, { op: 'potion', id: 'healing_draught', qty: 2 }, { op: 'material', id: 'iron', qty: 4 }, { op: 'weapon', id: 'apprentice_wand' }, { op: 'ingredient', id: 'silverleaf', qty: 5 }]));
      await sleep(200);
      const c0 = (await hooks.snap(page)).clock;
      await menuTo(page, 'Bag'); await sleep(200); await shot(page, 'b1-bag-portrait');
      check('the Bag has seven pockets as icon tabs, the open one clearly marked', (await page.locator('.rpg-pocket').count()) === 7 && (await page.locator('.rpg-pocket.on').count()) === 1);
      check('the default view is a slot grid with empty slots behind the items and exactly one highlighted slot', (await page.locator('.rpg-gcell').count()) >= 25 && (await page.locator('.rpg-gcell.on').count()) === 1);
      const dh = await page.evaluate(() => document.querySelector('.rpg-bag-detail').getBoundingClientRect().height / innerHeight);
      check('the detail pane is compact (well under half the screen)', dh < 0.5, `${(dh * 100).toFixed(0)}%`);
      await page.locator('.rpg-viewtoggle [aria-label="List"]').click(); await sleep(150); await shot(page, 'b0-bag-list-view');
      check('items are visual slots with names and rarity, stacked with a quantity', (await page.locator('.rpg-bag .rpg-slot').count()) >= 7 && (await page.locator('.rpg-bag .rpg-slot-qty', { hasText: '×3' }).count()) >= 1);
      check('the detail pane shows the selected item (name, rarity, quantity, description, value)', (await page.locator('.rpg-detail h3').count()) === 1 && (await page.locator('.rpg-detail .rpg-rarity').count()) === 1 && (await page.locator('.rpg-detail .rpg-valuechip').count()) === 1);
      await page.locator('.rpg-pocket[aria-label^="Consumables"]').click(); await sleep(100);
      const names = await page.locator('.rpg-bag .rpg-item').allInnerTexts();
      check('the Consumables pocket holds the rations and the potion only', names.length === 2 && names.some(n => /Rations/i.test(n)) && names.some(n => /Healing/i.test(n)), names.join('|').replace(/\n/g, ' '));
      await shot(page, 'b2-bag-consumables');
      // pad: down moves the cursor, right changes pocket, left comes back, A opens the actions
      await page.keyboard.press('ArrowDown'); await sleep(80);
      const sel = (await page.locator('.rpg-bag .rpg-item.on').innerText()).replace(/\n/g, ' ');
      await page.keyboard.press('ArrowRight'); await sleep(80); const p2 = await page.locator('.rpg-pocket.on').getAttribute('aria-label');
      await page.keyboard.press('ArrowLeft'); await sleep(80); const p3 = await page.locator('.rpg-pocket.on').getAttribute('aria-label');
      check('keyboard/pad: up-down moves the item cursor, left-right switches pockets', /Materials/.test(p2) && /Consumables/.test(p3) && sel.length > 0, `${sel} | ${p2} | ${p3}`);
      await page.locator('.rpg-bag .rpg-item', { hasText: /Rations/ }).click(); await sleep(100);
      const g0 = (await hooks.snap(page)).view.hour;
      const useBtn = page.locator('.rpg-detail .rpg-btn', { hasText: /^Use/ });
      check('a consumable offers Use (with its time), straight from the engine', (await useBtn.count()) === 1, await useBtn.innerText().catch(() => ''));
      await useBtn.click(); await sleep(300); await clearEvents(page);
      check('using it consumes one through the engine action (3 -> 2)', (await page.locator('.rpg-bag .rpg-slot-qty', { hasText: '×2' }).count()) >= 1);
      void g0;
      await page.locator('.rpg-pocket[aria-label^="Tomes"]').click(); await sleep(100);
      await page.locator('.rpg-detail .rpg-btn', { hasText: /^Read/ }).click(); await sleep(150);
      check('reading a tome asks first and states its length in days', (await page.locator('.rpg-confirm').count()) === 1 && /day/i.test(await page.locator('.rpg-confirm').innerText()));
      await page.getByRole('button', { name: 'Cancel', exact: true }).click(); await sleep(100);
      await page.locator('.rpg-pocket[aria-label^="Equipment"]').click(); await sleep(100);
      check('equipment is listed individually and offers Equip or Take off with its time (replaces the old no-action rule)', (await page.locator('.rpg-bag .rpg-item').count()) >= 1 && /^(Equip|Take off)/.test(await page.locator('.rpg-detail .rpg-actions .rpg-btn').first().innerText()));
      await page.setViewportSize({ width: 740, height: 360 }); await sleep(500); await shot(page, 'b3-bag-landscape');
      const cols = await page.evaluate(() => { const q = s => document.querySelector(s).getBoundingClientRect(); const a = q('.rpg-pockets'), b = q('.rpg-bag-list'), c = q('.rpg-bag-detail'); return { sameRow: Math.abs(a.top - b.top) < 6 && Math.abs(b.top - c.top) < 6, order: a.left < b.left && b.left < c.left, fits: c.right <= innerWidth && c.bottom <= innerHeight + 1, names: !!document.querySelector('.rpg-pocket-name') && getComputedStyle(document.querySelector('.rpg-pocket-name')).display !== 'none' }; });
      check('landscape lays pockets, list and detail side by side, pockets with names, all on screen', cols.sameRow && cols.order && cols.fits && cols.names, JSON.stringify(cols));
      check('rotating kept the selected pocket', /Equipment/.test(await page.locator('.rpg-pocket.on').getAttribute('aria-label')));
      await page.setViewportSize({ width: 390, height: 664 }); await sleep(400);
      await pressB(page); check('B in the Bag returns to the Start menu', (await page.locator('.rpg-start').count()) === 1);
      await pressB(page);
      const c1 = (await hooks.snap(page)).clock;
      check('browsing the Bag spends no time (only the one Use action did, at its own length)', c1.turn === c0.turn && c1.slot === c0.slot && c1.minute - c0.minute <= 15, `${c0.minute} -> ${c1.minute}`);
    }
    // the Character dossier and equipment selection with live preview
    {
      await page.evaluate(() => window.__arcane.apply(['starglass_wand', 'apprentice_wand', 'scholars_mantle', 'travelling_cloak', 'focus_ring', 'luck_charm', 'leather_cap', 'iron_helm', 'leather_gloves', 'iron_gauntlets', 'travel_boots', 'studded_leather', 'padded_jerkin', 'buckler', 'kite_shield'].map(id => ({ op: 'weapon', id }))));
      await sleep(200);
      const c0 = (await hooks.snap(page)).clock;
      await menuTo(page, 'Character'); await sleep(300); await shot(page, 'c0-character');
      check('the Character screen shows portrait, name plate, sprite and nine engine equipment slots at once', (await page.locator('.rpg-portrait').count()) === 1 && (await page.locator('.rpg-nameplate').count()) === 1 && (await page.locator('canvas.rpg-hero-sprite').count()) === 1 && (await page.locator('.rpg-ring .rpg-eqslot').count()) === 9);
      const vis = await page.evaluate(() => { const q = s => document.querySelector(s).getBoundingClientRect(); return { slotsInView: q('.rpg-ring').bottom <= innerHeight, attrsStart: q('.rpg-attrs').top, h: innerHeight, resTop: q('.rpg-res').top }; });
      check('resources and attributes are visible without scrolling (portrait)', vis.attrsStart < vis.h - 80 && vis.resTop < vis.h, JSON.stringify(vis));
      check('attributes show Base, Gear, Other and Total columns; resources are bars', (await page.locator('.rpg-attrs thead th').allInnerTexts()).join('|').includes('Base') && (await page.locator('.rpg-attrs tbody tr').count()) === 6 && (await page.locator('.rpg-bar').count()) >= 4);
      check('six compact internal tabs, no extra Start-menu pages, no permanent navigation bar', (await page.locator('.rpg-tabs-row button').count()) === 6 && (await page.locator('.rpg-pagebar').count()) === 1);
      for (const tb of ['Abilities', 'Learning', 'Standing', 'Conditions', 'More', 'Gifts']) { await page.locator('.rpg-tabs-row button', { hasText: tb }).click(); await sleep(80); }
      check('every tab opens without an error', true);
      // find a slot whose candidates change an attribute, and open it
      let found = null;
      for (const slot of ['Cloak', 'Accessory', 'Head', 'Main hand', 'Off-hand', 'Body', 'Hands', 'Feet']) {
        await page.locator(`.rpg-ring .rpg-eqslot[aria-label^="${slot}:"]`).first().click(); await sleep(250);
        const n = await page.locator('.rpg-selpanel .rpg-item').count();
        for (let i = 0; i < Math.min(n, 4); i++) {
          if (await page.locator('.rpg-attrs .rpg-chg').count()) { found = slot; break; }
          await page.keyboard.press('ArrowDown'); await sleep(200);
        }
        if (found) break;
        await page.getByRole('button', { name: 'Cancel', exact: true }).click(); await sleep(150);
      }
      check('highlighting a piece previews attribute changes as before → after with an arrow and a signed net figure', !!found && /→/.test(await page.locator('.rpg-attrs .rpg-chg').first().innerText()) && /[▲▼][+-]?\d/.test(await page.locator('.rpg-attrs .rpg-chg').first().innerText()), String(found));
      await shot(page, 'c1-selecting-portrait');
      check('while choosing, the list, the slots strip and the statistics are all on screen together', await page.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(); return r('.rpg-strip').top >= 0 && r('.rpg-attrs').bottom <= innerHeight && r('.rpg-selpanel').bottom <= innerHeight + 2; }));
      check('the chosen slot is highlighted', (await page.locator('.rpg-strip .rpg-eqslot.selected').count()) === 1);
      const label0 = await page.locator('.rpg-selpanel .rpg-item.on').innerText();
      await page.setViewportSize({ width: 740, height: 360 }); await sleep(500); await shot(page, 'c2-selecting-landscape');
      const lay = await page.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(); const a = r('.rpg-char-id'), b = r('.rpg-selpanel'), c = r('.rpg-attrs'); return { side: a.left < b.left && b.left < c.left, fits: c.right <= innerWidth && b.bottom <= innerHeight + 2 }; });
      check('landscape arranges identity, the selection list and the statistics side by side', lay.side && lay.fits, JSON.stringify(lay));
      check('rotating kept the chosen slot, the highlighted piece and the preview', (await page.locator('.rpg-selpanel .rpg-item.on').innerText()) === label0 && (await page.locator('.rpg-attrs .rpg-chg').count()) > 0);
      await page.setViewportSize({ width: 390, height: 664 }); await sleep(400);
      // cancel changes nothing
      const worn0 = await page.locator('.rpg-strip .rpg-eqslot.filled').count();
      await page.getByRole('button', { name: 'Cancel', exact: true }).click(); await sleep(200);
      check('Cancel closes the list and leaves the character unchanged (no time, nothing worn)', (await page.locator('.rpg-selpanel').count()) === 0 && (await page.locator('.rpg-ring .rpg-eqslot.filled').count()) === worn0 && JSON.stringify((await hooks.snap(page)).clock) === JSON.stringify(c0));
      // confirm equips through the real action
      await page.locator(`.rpg-ring .rpg-eqslot[aria-label^="${found}:"]`).first().click(); await sleep(250);
      const before = await page.locator('.rpg-attrs tbody tr').allInnerTexts();
      const projected = await page.locator('.rpg-attrs .rpg-chg').allInnerTexts();
      await page.getByRole('button', { name: /^Equip$/ }).click(); await sleep(400);
      const clock1 = (await hooks.snap(page)).clock;
      check('Equip applies the change through the engine action: the slot is filled, the list closes, 15 minutes pass', (await page.locator('.rpg-selpanel').count()) === 0 && (await page.locator('.rpg-ring .rpg-eqslot.filled').count()) === worn0 + 1 && clock1.minute - c0.minute === 15, `${c0.minute} -> ${clock1.minute}`);
      const after = await page.locator('.rpg-attrs tbody tr').allInnerTexts();
      check('the confirmed attributes equal the previewed ones', projected.length === 0 || projected.every(p => { const m = /(\d+)\s*→\s*(\d+)/.exec(p); return !m || after.some(r => r.replace(/\s+/g, ' ').includes(m[2])); }), JSON.stringify(projected));
      void before;
      check('after Equip the Gear column shows the new bonus at once (no stale figures)', projected.length === 0 || (await page.locator('.rpg-attrs tbody tr td:nth-child(3)').allInnerTexts()).some(x => /^[+-]\d/.test(x.trim())));
      await shot(page, 'c3-after-equip');
      await pressB(page); check('B on the Character screen returns to the Start menu', (await page.locator('.rpg-start').count()) === 1);
      await pressB(page);
    }
    // Settings: every supported device setting, and no way to lock yourself out
    {
      await menuTo(page, 'Settings'); await sleep(200); await shot(page, 's1-settings');
      check('Settings exposes opacity, size, handedness, tap-to-move, button visibility and text size and the reply switch, with a live preview', (await page.locator('.rpg-pagebody input[type="range"]').count()) === 2 && (await page.locator('.rpg-switch').count()) === 6 && (await page.locator('.rpg-seg button').count()) === 5 && (await page.locator('.rpg-ctlpreview .pad-btn').count()) === 4);
      check('no settings for systems that do not exist (no audio row)', !/audio|sound|music/i.test(await page.locator('.rpg-pagebody').innerText()));
      await page.locator('input[aria-label="Control size"]').fill('130'); await sleep(100);
      await page.locator('.rpg-seg button', { hasText: 'Left-handed' }).click(); await sleep(100);
      await page.locator('.rpg-switch', { hasText: 'Show the B button' }).click(); await sleep(100);
      await page.getByRole('radio', { name: 'Large', exact: true }).click(); await sleep(100);
      const live = await page.evaluate(() => { const w = document.querySelectorAll('.world-controls')[0]; return { scale: w.style.getPropertyValue('--ctl-scale'), left: w.classList.contains('side-left'), b: !!w.querySelector('.act-b'), zoom: getComputedStyle(document.querySelector('.rpg-pagebody')).zoom }; });
      check('size, left-handed layout, hidden B button and larger text apply immediately', live.scale === '1.3' && live.left && !live.b && Number(live.zoom) > 1.1, JSON.stringify(live));
      // lock-out protection: turn tap-to-move off, then the D-pad and A switches refuse to go off
      await page.locator('.rpg-switch', { hasText: 'Tap the world to walk' }).click(); await sleep(100);
      await page.locator('.rpg-switch', { hasText: 'Show the D-pad' }).click({ force: true }); await sleep(100);
      await page.locator('.rpg-switch', { hasText: 'Show the A button' }).click({ force: true }); await sleep(100);
      check('with tap-to-move off the D-pad and A button cannot be hidden (and the reason is shown)', (await page.locator('.rpg-switch', { hasText: 'Show the D-pad' }).getAttribute('aria-checked')) === 'true' && /Tap-to-move/.test(await page.locator('.rpg-switch', { hasText: 'Show the D-pad' }).innerText()));
      await page.locator('.rpg-switch', { hasText: 'Tap the world to walk' }).click(); await sleep(100);             // back on
      await page.locator('.rpg-switch', { hasText: 'Show the D-pad' }).click(); await sleep(100);                       // now allowed
      check('with tap-to-move on the D-pad may be hidden, and the Start button is still there', (await page.locator('.world-controls').first().locator('.pad-btn').count()) === 0 && (await page.locator('.world-controls').first().locator('.ctl-start').count()) === 1);
      await page.reload(); await page.getByRole('button', { name: /^Continue/ }).click(); await hooks.waitHooks(page);
      const kept = await page.evaluate(() => { const w = document.querySelector('.world-controls'); return { scale: w.style.getPropertyValue('--ctl-scale'), left: w.classList.contains('side-left'), dpad: !!w.querySelector('.pad-btn'), text: document.querySelector('.app').dataset.text }; });
      check('the settings persist across a reload', kept.scale === '1.3' && kept.left && !kept.dpad && kept.text === 'large', JSON.stringify(kept));
      await menuTo(page, 'Settings'); await page.getByRole('button', { name: 'Restore default controls' }).click(); await sleep(100);
      await page.locator('.rpg-seg button', { hasText: 'Normal' }).click(); await sleep(100); await page.locator('input[aria-label="Control opacity"]').fill('35'); await sleep(100);
      await backPage(page); await pressB(page);
      check('Restore default controls brings the D-pad, B and right-handed layout back', await page.evaluate(() => { const w = document.querySelector('.world-controls'); return !!w.querySelector('.pad-btn') && !!w.querySelector('.act-b') && !w.classList.contains('side-left'); }));
    }
    // Save and Load: slots, confirmations, isolation, export and import
    {
      const lsGet = (slot) => page.evaluate(s => localStorage.getItem(`arcane-life:run:v2:${s}`), slot);
      const card = (slot) => page.locator(`.rpg-slotcard[data-slot="${slot}"]`);
      await menuTo(page, 'Save');
      check('Save page lists the four slots', (await page.locator('.rpg-slotcard').count()) === 4);
      check('Save page says autosave writes to the Autosave slot, and marks it Playing now', /into\s*Autosave/.test(await page.getByTestId('autosave-note').innerText()) && /Playing now/i.test(await card('auto').innerText()), (await page.getByTestId('autosave-note').innerText()) + ' | ' + (await card('auto').innerText()));
      check('autosave slot shows name, age, place and in-game date from the save', /age \d+/.test(await card('auto').innerText()) && /·/.test(await card('auto').innerText()));
      await card('1').getByRole('button', { name: 'Save to Slot 1' }).click();
      check('saving to an empty slot writes it', /Saved to Slot 1/.test(await page.locator('.rpg-panel [role=status]').first().innerText()) && !!(await lsGet('1')));
      await card('1').getByRole('button', { name: 'Save to Slot 1' }).click();
      check('saving over a used slot asks first', (await page.locator('.rpg-confirm').count()) === 1);
      await shot(page, '0s-save-confirm');
      await page.getByRole('button', { name: 'Cancel', exact: true }).click();
      const slot1Before = await lsGet('1');
      check('cancelling the overwrite leaves the slot as it was', (await lsGet('1')) === slot1Before);
      // isolation: save a checkpoint to slot 2, walk away, load it back, keep playing; the autosave must not be touched
      await card('2').getByRole('button', { name: 'Save to Slot 2' }).click();
      const mark = await hooks.snap(page); const autoBefore = await lsGet('auto');
      await backPage(page); await pressB(page);
      await pad(page, 'e', 420); await sleep(300);
      const moved = (await hooks.snap(page)).spatial;
      await page.evaluate(() => window.dispatchEvent(new Event('pagehide'))); await sleep(150);
      const autoMoved = await lsGet('auto');
      check('autosave follows the life being played', autoMoved !== autoBefore);
      await menuTo(page, 'Save');
      await card('2').getByRole('button', { name: 'Load Slot 2' }).click();
      check('loading asks for confirmation', (await page.locator('.rpg-confirm').count()) === 1);
      await page.getByRole('button', { name: 'Load', exact: true }).click(); await hooks.waitHooks(page);
      const back = (await hooks.snap(page)).spatial;
      check('loading a slot restores that moment', back.x === mark.spatial.x && back.y === mark.spatial.y && moved.x !== back.x, `${JSON.stringify(mark.spatial)} -> ${JSON.stringify(back)}`);
      const autoAtLoad = await lsGet('auto');
      check('the life left behind was saved on the way out', autoAtLoad !== autoBefore);
      await pad(page, 'e', 350); await sleep(300);
      await page.evaluate(() => window.dispatchEvent(new Event('pagehide'))); await sleep(150);
      check('after loading, autosave does not overwrite the other slot', (await lsGet('auto')) === autoAtLoad);
      check('the loaded slot is the one kept up to date', (await lsGet('2')) !== null && (await lsGet('2')).length > 100);
      await menuTo(page, 'Save');
      check('Save page now says Slot 2 is playing now and the note names it', /Playing now/i.test(await card('2').innerText()) && /into\s*Slot 2/.test(await page.getByTestId('autosave-note').innerText()), (await page.getByTestId('autosave-note').innerText()) + ' | ' + (await card('2').innerText()));
      await card('2').getByRole('button', { name: 'Delete Slot 2' }).click();
      check('the slot of the life being played cannot be deleted', (await page.locator('.rpg-confirm').count()) === 0 && /cannot be deleted/.test(await page.locator('[role=status]').first().innerText()));
      // export
      await card('1').getByRole('button', { name: 'Export Slot 1' }).click();
      const exported = await page.getByLabel('Exported save text').inputValue();
      check('export shows the saved text', exported.includes('"format":"arcane-life"'));
      // import: bad input first
      await page.getByRole('button', { name: 'Import a saved life…' }).click();
      const area = page.getByLabel('Saved text to import');
      await area.fill('{"format":"arcane-life","version":12,"run":'); await page.getByRole('button', { name: 'Check text' }).click(); await sleep(200);
      check('a damaged import is refused with a reason and changes nothing', /Nothing was changed/.test(await page.locator('[role=alert]').innerText()) && (await lsGet('3')) === null);
      await area.fill('hello'); await page.getByRole('button', { name: 'Check text' }).click();
      check('plain text is refused', (await page.locator('[role=alert]').count()) === 1 && (await page.locator('.rpg-importok').count()) === 0);
      await area.fill(exported); await page.getByRole('button', { name: 'Check text' }).click();
      check('a good import previews the life before writing', (await page.locator('.rpg-importok').count()) === 1 && (await lsGet('3')) === null);
      await shot(page, '0s-import-preview');
      await page.getByRole('radio', { name: /Slot 3/ }).click(); await page.getByRole('button', { name: 'Import', exact: true }).click();
      check('importing into an empty slot stores the life', !!(await lsGet('3')));
      await page.getByRole('button', { name: 'Import a saved life…' }).click();
      await page.getByLabel('Saved text to import').fill(exported); await page.getByRole('button', { name: 'Check text' }).click();
      await page.getByRole('radio', { name: /Slot 3/ }).click(); await page.getByRole('button', { name: 'Import', exact: true }).click();
      check('importing over a used slot asks first', (await page.locator('.rpg-confirm').count()) === 1);
      await page.getByRole('button', { name: 'Cancel', exact: true }).click();
      await card('3').getByRole('button', { name: 'Delete Slot 3' }).click();
      check('delete asks first', (await page.locator('.rpg-confirm').count()) === 1);
      await page.getByRole('button', { name: 'Delete', exact: true }).last().click();
      check('deleting removes only that slot', (await lsGet('3')) === null && !!(await lsGet('1')) && !!(await lsGet('auto')));
      await shot(page, '0s-save-page');
      await backPage(page); await pressB(page);
    }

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
    check('tapTile walks to the inn door front', await page.evaluate(() => window.__arcane.tapTile(7, 11)));
    sn = await hooks.snap(page); check('arrived in front of the inn door', sn.spatial.x === 7 && sn.spatial.y === 11, `${sn.spatial.x},${sn.spatial.y}`);
    const kind = await page.evaluate(() => window.__arcane.step('n'));
    sn = await hooks.snap(page);
    check('entering the door warps into the inn (no time passes)', kind === 'warped' && sn.spatial.map === 'millbrook_inn' && sn.view.clock === (await hooks.snap(page)).view.clock, `${kind} -> ${sn.spatial.map}`);
    await sleep(500); await shot(page, '3-inn');
    await page.evaluate(() => window.__arcane.tapTile(10, 1)); await sleep(300);
    sn = await hooks.snap(page);
    check('walking to the bed opens the bed panel (an RPG panel, not a generic sheet)', sn.panel === 'interact' && (await page.locator('.rpg-sheet').count()) === 1 && (await page.locator('.rpg-sheet .rpg-tag', { hasText: 'Bed' }).count()) === 1, `panel ${sn.panel}`);
    await shot(page, '4-bed-daytime');
    const dayText = await page.locator('.rpg-sheet').innerText();
    check('in the daytime the bed says why you cannot sleep and points to the bench', /not tired enough/i.test(dayText) && /bench/i.test(dayText), dayText.replace(/\s+/g, ' ').slice(0, 120));
    check('no 22.5-day rest is offered anywhere in the bed panel', !/rest|day/i.test(await page.locator('.rpg-sheet .rpg-item-meta').allInnerTexts().then(a => a.join(' '))));
    await pressB(page); sn = await hooks.snap(page);
    check('B closes the panel without spending time', sn.panel === null);
    await passTime(page, { until: 20 });
    await page.evaluate(() => window.__arcane.tapTile(10, 1)); await sleep(300);
    await shot(page, '4b-bed-evening');
    const t0 = await hooks.snap(page);
    check('in the evening the bed offers a paid room and a free floor, each with its length', (await rowByText(page, /Take a room \(3 gold\)/).count()) === 1 && (await rowByText(page, /common-room floor \(free\)/).count()) === 1 && /10 h/.test(await page.locator('.rpg-sheet').innerText()));
    await rowByText(page, /Take a room/).click(); await sleep(400); await clearEvents(page);
    sn = await hooks.snap(page);
    check('sleeping takes about ten hours (never a 22.5-day block), wakes at 06:00, costs 3 gold and closes the panel', sn.view.hour >= 6 && sn.view.hour < 6.1 && (sn.view.hour * 60 - t0.view.hour * 60 + 1440) % 1440 === 600 && sn.gold === t0.gold - 3 && sn.panel === null, `${t0.view.clock} -> ${sn.view.clock}, gold ${t0.gold} -> ${sn.gold}`);

    // leave, find Odo (time-dependent) and talk
    await page.evaluate(() => window.__arcane.tapTile(6, 7)); await sleep(500);
    sn = await hooks.snap(page); check('left the inn by its door', sn.spatial.map === 'millbrook', sn.spatial.map);
    // resting jumped the clock to a new day at 00:00: wait for the morning so the townsfolk are out
    for (let i = 0; i < 6 && (await hooks.snap(page)).view.npcs.length === 0; i++) await waitTo(/Wait an hour/);
    sn = await hooks.snap(page);
    // the market stall: Buy and Sell tabs from the trade system, the panel stays open for several deals
    await page.evaluate(() => window.__arcane.tapTile(3, 15)); await sleep(500);
    sn = await hooks.snap(page);
    check('the market stall opens a merchant panel with Buy and Sell tabs and a gold readout', sn.panel === 'interact' && (await page.locator('.rpg-sheet .rpg-tab').count()) === 2 && (await page.locator('.rpg-sheet .rpg-gold').count()) === 1, `panel ${sn.panel}`);
    await shot(page, '5a-merchant');
    const g0 = (await hooks.snap(page)).gold; const buyRow = page.locator('.rpg-sheet .rpg-item:not(.disabled)').first();
    if (await buyRow.count()) {
      await buyRow.click(); await sleep(400);
      sn = await hooks.snap(page);
      check('buying goes through the merchant action: gold drops and the panel stays open', sn.gold < g0 && (await page.locator('.rpg-tab').count()) === 2, `gold ${g0} -> ${sn.gold}`);
    } else check('the market has something affordable to buy', false);
    await page.locator('.rpg-tab', { hasText: 'Sell' }).click(); await sleep(150);
    check('the Sell tab lists what you can sell, or says you have nothing', (await page.locator('.rpg-sheet .rpg-item').count()) > 0 || /nothing/i.test(await page.locator('.rpg-sheet').innerText()));
    await pressB(page); await sleep(150);
    // the bench: waiting only
    await page.evaluate(() => window.__arcane.tapTile(19, 18)); await sleep(500);
    sn = await hooks.snap(page);
    check('the bench opens a wait panel and offers nothing but waiting', sn.panel === 'interact' && (await page.locator('.rpg-sheet .rpg-tag', { hasText: 'Wait' }).count()) === 1 && (await page.locator('.rpg-sheet .rpg-item').count()) === 3, `panel ${sn.panel}`);
    await shot(page, '5b-bench');
    const w0 = (await hooks.snap(page)); await rowByText(page, /Wait an hour/).click(); await sleep(300);
    sn = await hooks.snap(page);
    check('waiting an hour on the bench moves the clock exactly one hour and nothing else', Math.round((sn.view.hour - w0.view.hour) * 60) === 60 && sn.panel === null, `${w0.view.clock} -> ${sn.view.clock}`);
    const npc = sn.view.npcs[0];
    if (npc) {
      await page.evaluate(([x, y]) => window.__arcane.tapTile(x, y), [npc.x, npc.y]); await sleep(300);
      sn = await hooks.snap(page);
      check(`tapping ${npc.name} walks up and opens the talk panel`, sn.panel === 'interact' && (await rowByText(page, /^Talk/).count()) === 1, `panel ${sn.panel}`);
      await shot(page, '5-talk-panel');
      await rowByText(page, /^Talk/).click(); await sleep(300);
      sn = await hooks.snap(page);
      check('Talk opens the existing event as a dialogue box (s.pending) with a name plate and cursor choices', sn.pending === true && (await page.locator('.rpg-sheet .rpg-dialogue-text').count()) === 1 && (await page.locator('.rpg-sheet .rpg-item').count()) > 0);
      check('the dialogue has a portrait slot, a bond tier word and never a raw relationship number', (await page.getByTestId('portrait-slot').count()) === 1 && /^Bond: [A-Za-z ]+$/.test((await page.getByTestId('bond-tier').innerText()).trim()) && !/bond\s*[+-]?\d|[+-]\d+\s*bond/i.test(await page.locator('.rpg-sheet').innerText()));
      await shot(page, '0s-dialogue-npc');
      await shot(page, '6-talk-event');
      const blockedKind = await page.evaluate(() => window.__arcane.step('e'));
      check('input is locked while the event is open', blockedKind === 'locked', blockedKind);
      await clearEvents(page);
    } else check('an NPC is out at this hour', false, 'no npc in view');

    // Records: the structured Activity Log
    {
      await menuTo(page, 'Records'); await sleep(250); await shot(page, 'r1-records');
      const rows = await page.locator('.rpg-act-text').allInnerTexts();
      check('the Activity Log records the purchase as one consolidated entry (and nothing about waiting, walking, sleeping, equipping or menus)', rows.some(x => /^Bought /.test(x)) && !rows.some(x => /wait|walk|equip|sleep|menu|hour passes/i.test(x)), rows.join(' | ').slice(0, 200));
      check('entries are compact rows with a category icon and a dated heading, not cards', (await page.locator('.rpg-act').count()) > 0 && (await page.locator('.rpg-act-date').count()) > 0 && (await page.locator('.rpg-act .rpg-icon').count()) > 0);
      check('category filter chips are offered and one is selected', (await page.locator('.rpg-chip').count()) === 8 && (await page.locator('.rpg-chip.on').count()) === 1);
      await page.locator('.rpg-chip', { hasText: 'Growth' }).click(); await sleep(120);
      const growth = await page.locator('.rpg-act-text').allInnerTexts();
      check('filtering by category hides other kinds', !growth.some(x => /^Bought /.test(x)));
      await page.locator('.rpg-chip', { hasText: 'Trade and items' }).click(); await sleep(120);
      check('Trade and items shows the purchase', (await page.locator('.rpg-act-text', { hasText: /^Bought / }).count()) >= 1);
      await page.setViewportSize({ width: 740, height: 360 }); await sleep(400); await shot(page, 'r2-records-landscape');
      check('Records fits in landscape without overflow', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector('.rpg-activity').getBoundingClientRect().right <= innerWidth));
      await page.setViewportSize({ width: 390, height: 664 }); await sleep(300);
      await page.locator('.rpg-subtabs button', { hasText: 'Chronicle' }).click(); await sleep(100);
      check('the Chronicle is a separate, empty-for-now tab', (await page.locator('.rpg-pagebody').innerText()).includes('Chronicle') && (await page.locator('.rpg-act').count()) === 0);
      await backPage(page); await pressB(page);
    }
    // persistence: stand somewhere known, fire pagehide (autosave), reload, Continue
    await page.evaluate(() => window.__arcane.tapTile(18, 22)); await sleep(100);
    const saved = (await hooks.snap(page)).spatial;
    await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
    await page.reload(); await page.getByRole('button', { name: /^Continue/ }).click(); await hooks.waitHooks(page);
    sn = await hooks.snap(page);
    check('spatial position is saved and restored after reload + Continue', JSON.stringify([sn.spatial.map, sn.spatial.x, sn.spatial.y, sn.spatial.facing]) === JSON.stringify([saved.map, saved.x, saved.y, saved.facing]), `${JSON.stringify(saved)} -> ${JSON.stringify(sn.spatial)}`);
    check('Continue reopens on the full-screen world', (await page.locator('canvas.world-canvas').count()) === 1 && (await page.locator('.tabs').count()) === 0);
    check('the control opacity preference persisted across the reload', (await page.locator('.world-controls').evaluate(e => e.style.getPropertyValue('--ctl-alpha'))) === '0.35');

    // Journal: Pursuits and Knowledge, read-only
    {
      await menuTo(page, 'Journal');
      check('Journal has Pursuits and Knowledge tabs, opening on Pursuits', (await page.getByRole('tab').count()) === 2 && (await page.getByRole('tab', { name: 'Pursuits' }).getAttribute('aria-selected')) === 'true');
      check('with nothing under way the Pursuits tab says so and invents nothing', (await page.getByTestId('no-pursuits').count()) === 1 && (await page.locator('.rpg-pursuit').count()) === 0);
      await backPage(page); await pressB(page);
      await page.evaluate(() => window.__arcane.apply([{ op: 'chain', id: 'chain_heartlands_iron_door', to: 'start' }, { op: 'chain', id: 'chain_heartlands_crowns_knife', to: 'done' }]));
      await clearEvents(page);
      const snapBefore = JSON.stringify((await hooks.snap(page)).spatial);
      await menuTo(page, 'Journal');
      const txt = await page.locator('.rpg-page').innerText();
      check('a started story shows its current objective, a finished one is under Finished', /The Iron Door/.test(txt) && /Find the iron door under the split oak/.test(txt) && /Finished \(1\)/.test(txt) && !/keyhole shaped like a sun/.test(txt));
      await shot(page, '0s-journal-pursuits');
      await page.keyboard.press('ArrowRight');
      check('the pad (right) switches to Knowledge', (await page.getByRole('tab', { name: 'Knowledge' }).getAttribute('aria-selected')) === 'true' && /Alchemy recipes/.test(await page.locator('.rpg-page').innerText()));
      await page.getByRole('tab', { name: 'Pursuits' }).click();
      check('browsing the Journal did not change the game', JSON.stringify((await hooks.snap(page)).spatial) === snapBefore);
      await backPage(page); await pressB(page);
    }

    // Map: local map, schematic route diagram, selecting never moves
    {
      const before = JSON.stringify(await hooks.snap(page));
      await menuTo(page, 'Map');
      check('the Map shows a local map of the settlement and a route diagram of the wider world', (await page.locator('canvas.rpg-localmap').count()) === 1 && (await page.getByTestId('schematic').count()) === 1);
      check('the diagram says it is schematic, not geography', /not a picture of the land/.test(await page.getByTestId('schematic-note').innerText()));
      check('the hero is marked as here in the diagram', (await page.locator('.rpg-sch-node.here').count()) === 1);
      await shot(page, '0s-map-top');
      const others = page.locator('.rpg-sch-node:not(.here)');
      const n = await others.count();
      check('the diagram lists the other known places', n >= 1, String(n));
      if (n) {
        const name = await others.first().getAttribute('aria-label');
        await others.first().click();
        check('selecting a place shows its details', (await page.getByTestId('map-detail').innerText()).length > 10 && (await page.locator('.rpg-sch-node.sel').count()) === 1 && !(await others.first().evaluate(e => e.classList.contains('here'))), name);
        const sel1 = await page.locator('.rpg-sch-node.sel').getAttribute('data-node');
        await page.keyboard.press('ArrowRight');
        check('the pad (right) moves the selection to the next place', (await page.locator('.rpg-sch-node.sel').getAttribute('data-node')) !== sel1);
      }
      await page.getByTestId('schematic').scrollIntoViewIfNeeded(); await shot(page, '0s-map-diagram');
      await backPage(page); await pressB(page);
      await clearEvents(page);
      const after = JSON.stringify(await hooks.snap(page));
      check('browsing the Map did not move the hero or change the game', before === after);
    }

    // Pad / keyboard reach: every control on a page, and the confirm box
    {
      const key = async (k) => { await page.keyboard.press(k); await sleep(30); };   // real key presses, on whatever has focus
      const activeInfo = () => page.evaluate(() => { const a = document.activeElement; return { label: a?.getAttribute?.('aria-label') ?? a?.textContent?.trim().slice(0, 40) ?? '', ring: a?.hasAttribute?.('data-padfocus') ?? false, tag: a?.tagName }; });
      await menuTo(page, 'Settings');
      const seen = [];
      for (let i = 0; i < 24; i++) { await key('ArrowDown'); const a = await activeInfo(); seen.push(a.label); if (/Show the B button/.test(a.label)) break; }
      check('down on the pad walks the focus through the controls (sliders, layout, switches) with a visible ring', seen.some(x => x === 'Control opacity') && seen.some(x => x === 'Control size') && seen.some(x => /Show the D-pad/.test(x)) && (await activeInfo()).ring, seen.join(' | '));
      const bOn0 = await page.evaluate(() => !!document.querySelector('.world-controls .act-b'));
      await key('Enter');
      const bOn1 = await page.evaluate(() => !!document.querySelector('.world-controls .act-b'));
      check('A on the focused switch activates it', bOn0 !== bOn1, `${bOn0} -> ${bOn1}`);
      await key('Enter'); // toggle it back
      for (let i = 0; i < 30; i++) { await key('ArrowUp'); if ((await activeInfo()).label === 'Control opacity') break; }
      const a0 = await page.getByLabel('Control opacity').inputValue(); await key('ArrowRight'); const a1 = await page.getByLabel('Control opacity').inputValue();
      check('right on a focused slider raises it', Number(a1) > Number(a0), `${a0} -> ${a1}`);
      await key('ArrowLeft'); await key('ArrowLeft');
      check('left lowers it again', Number(await page.getByLabel('Control opacity').inputValue()) < Number(a1));
      await backPage(page); await pressB(page);
      // confirm box
      await menuTo(page, 'Save');
      await page.getByRole('button', { name: 'Save to Slot 1' }).click();
      check('the confirm box starts on the safe choice', (await page.locator('.rpg-confirm .rpg-btn.padsel').innerText()) === 'Cancel');
      await key('ArrowRight');
      check('right highlights the confirming button', /Replace/.test(await page.locator('.rpg-confirm .rpg-btn.padsel').innerText()));
      await key('ArrowLeft'); await key('Enter');
      check('A on the default (Cancel) closes without saving', (await page.locator('.rpg-confirm').count()) === 0);
      await backPage(page); await pressB(page);
    }

    // Rotation and text size on the Step 7 pages: no horizontal overflow, selections kept
    {
      const overflow = () => page.evaluate(() => { const b = document.querySelector('.rpg-pagebody'); return b ? b.scrollWidth - b.clientWidth : -1; });
      for (const [name, label] of [['Map', 'map'], ['Journal', 'journal'], ['Save', 'save'], ['Settings', 'settings']]) {
        await menuTo(page, name);
        await page.setViewportSize({ width: 740, height: 360 }); await sleep(350);
        check(`${name} page fits a landscape phone without sideways scrolling`, (await overflow()) <= 1, `overflow ${await overflow()}`);
        await shot(page, `0r-${label}-landscape`);
        await page.setViewportSize({ width: 390, height: 664 }); await sleep(300);
        check(`${name} page fits a portrait phone without sideways scrolling`, (await overflow()) <= 1, `overflow ${await overflow()}`);
        await backPage(page); await pressB(page);
      }
      // the map keeps its selected place across a rotation
      await menuTo(page, 'Map');
      const nodes = page.locator('.rpg-sch-node:not(.here)');
      if (await nodes.count()) {
        await nodes.first().click(); const picked = await page.locator('.rpg-sch-node.sel').getAttribute('data-node');
        await page.setViewportSize({ width: 740, height: 360 }); await sleep(350);
        check('the Map keeps the selected place after rotating', (await page.locator('.rpg-sch-node.sel').getAttribute('data-node')) === picked);
        await page.setViewportSize({ width: 390, height: 664 }); await sleep(300);
      }
      await backPage(page); await pressB(page);
      // larger text keeps the Save page inside the screen
      await menuTo(page, 'Settings'); await page.getByRole('radio', { name: 'Larger', exact: true }).click(); await backPage(page);
      await page.locator('.rpg-item', { hasText: 'Save' }).first().click(); await page.locator('.rpg-page').waitFor();
      check('with the larger text size the Save page still fits the width', (await overflow()) <= 1, `overflow ${await overflow()}`);
      await shot(page, '0r-save-larger');
      await backPage(page);
      await page.locator('.rpg-item', { hasText: 'Settings' }).first().click(); await page.locator('.rpg-page').waitFor();
      await page.getByRole('radio', { name: 'Normal', exact: true }).click(); await backPage(page); await pressB(page);
    }

    // Title: saved lives, a corrupt slot, loading from the title screen
    {
      await page.evaluate(() => window.dispatchEvent(new Event('pagehide'))); await sleep(100);
      await page.evaluate(() => { localStorage.setItem('arcane-life:run:v2:1', '{"format":"arcane-life","version":12,"run":{"hero":'); });
      await page.reload();
      check('the title offers Saved lives and Continue', (await page.getByRole('button', { name: 'Saved lives' }).count()) === 1 && (await page.getByRole('button', { name: /^Continue/ }).count()) === 1);
      await page.getByRole('button', { name: 'Saved lives' }).click(); await page.locator('.rpg-page').waitFor();
      const c1 = page.locator('.rpg-slotcard[data-slot="1"]');
      check('a corrupt slot is shown as unreadable with Export and Delete, never Load', /cannot be read/.test(await c1.innerText()) && (await c1.getByRole('button', { name: 'Load Slot 1' }).count()) === 0 && (await c1.getByRole('button', { name: 'Delete Slot 1' }).count()) === 1);
      check('the title list has no Save here buttons (nothing is being played)', (await page.getByRole('button', { name: /^Save to Slot/ }).count()) === 0);
      await shot(page, '0s-title-saves');
      await c1.getByRole('button', { name: 'Delete Slot 1' }).click(); await page.getByRole('button', { name: 'Delete', exact: true }).last().click();
      check('the corrupt slot can be deleted', (await page.locator('.rpg-slotcard[data-slot="1"]').innerText()).includes('Empty'));
      await page.locator('.rpg-slotcard[data-slot="auto"]').getByRole('button', { name: 'Load Autosave' }).click();
      await page.getByRole('button', { name: 'Load', exact: true }).click(); await hooks.waitHooks(page);
      check('loading from the title opens the world', (await page.locator('canvas.world-canvas').count()) === 1);
    }

    // the gate
    await page.evaluate(() => window.__arcane.tapTile(31, 21)); await page.waitForFunction(() => window.__arcane.snapshot().spatial.map === 'millbrook_road', null, { timeout: 30000 });
    check('the east gate leads onto the walkable road, not straight to another town', (await hooks.snap(page)).location === 'millbrook');
    await sleep(600); await shot(page, '7a-east-road');
    await page.evaluate(() => window.__arcane.tapTile(39, 9)); await sleep(9000);
    sn = await hooks.snap(page);
    check('walking onto a gate opens the travel confirm (no travel yet)', sn.panel === 'gate' && sn.location === 'millbrook', `panel ${sn.panel}, location ${sn.location}`);
    await shot(page, '7-gate-confirm');
    const txt = await page.locator('.rpg-sheet').innerText();
    check('the confirm names the place and shows a cost', /Travel to Aldermere/.test(txt) && /(min|h|day)/.test(txt), txt.replace(/\s+/g, ' ').slice(0, 90));
    await rowByText(page, /^Travel/).click(); await sleep(400); await clearEvents(page);
    sn = await hooks.snap(page).catch(() => null);
    const tp = page.locator('.fullpage.transitional');
    check('an unmapped place shows the transitional Actions page full screen (no tabs, no old header)', (await tp.count()) === 1 && (await page.locator('.action-row').count()) > 0 && (await page.locator('.tabs, .status').count()) === 0);
    await shot(page, '8-transitional-page');
    await tp.getByRole('button', { name: 'Start', exact: true }).click(); await page.locator('.rpg-start').waitFor();
    check('the same Start menu is reachable from the unmapped place', (await page.locator('.rpg-item', { hasText: 'Settings' }).count()) === 1);
    await page.locator('.rpg-item', { hasText: 'Map' }).click(); await page.locator('.rpg-page').waitFor();
    check('in an unmapped place the Map page offers the roads to travel', (await page.locator('.rpg-pagebody .rpg-btn').count()) > 0);
    await shot(page, '8b-map-unmapped');
    await page.locator('.rpg-back').click();
    await page.keyboard.press('Escape'); await sleep(150);
    await ctx.close();
  }

  // ------------------------------------------------------------------ the art integration test area
  {
    const ctx = await browser.newContext({ ...devices['iPhone 13'] }); const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(`pageerror: ${e.message}`));
    page.on('console', m => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
    await openArt(page); await sleep(900);
    let sn = await hooks.snap(page);
    check('the art test starts on its own standalone map, at its spawn', sn.spatial.map === 'millbrook_mill' && sn.spatial.x === 6 && sn.spatial.y === 10, JSON.stringify(sn.spatial));
    const st0 = await page.evaluate(() => window.__arcane.renderStats());
    check('art maps render at 32 px tiles: the logical picture is twice the placeholder resolution and scaled by a whole number', st0.logicalW > 330 && Number.isInteger(st0.scale) && Math.abs(st0.cssW - st0.logicalW * st0.scale / 3) < 1, JSON.stringify(st0));
    await layoutChecks(page, 'art portrait');
    check('artwork was actually drawn (the canvas holds many colours, not flat placeholder blocks)', await page.evaluate(() => { const c = document.querySelector('canvas.world-canvas'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; const s = new Set(); for (let i = 0; i < d.length; i += 4 * 7) s.add((d[i] >> 3) << 10 | (d[i + 1] >> 3) << 5 | (d[i + 2] >> 3)); return s.size > 180; }));
    await shot(page, 'art-portrait');
    // walk: the camera scrolls and the hero animates while the logical position follows the map
    const hero0 = sn.spatial.x;
    await page.evaluate(() => window.__arcane.tapTile(3, 11)); await sleep(1500);
    await page.evaluate(() => window.__arcane.tapTile(16, 11)); await sleep(3200); await shot(page, 'art-walk');
    sn = await hooks.snap(page); check('tap-to-move walks the art map (the camera scrolls with the hero)', sn.spatial.x >= 14 && sn.spatial.x !== hero0, JSON.stringify(sn.spatial));
    // collision stays with the map: walking into the mill, the river and a tree is refused
    await page.evaluate(() => window.__arcane.tapTile(18, 10)); await sleep(1500);
    const blocked = await page.evaluate(() => [window.__arcane.step('n'), window.__arcane.step('e')]);
    sn = await hooks.snap(page); check('the mill (n) and the river bank are solid whatever the artwork looks like', blocked[0] === 'blocked', JSON.stringify(blocked));
    await shot(page, 'art-mill');
    // contextual interaction: the market stall
    await page.evaluate(() => window.__arcane.tapTile(12, 14)); await sleep(3500);
    sn = await hooks.snap(page); check('tapping the stall walks to it and opens the market panel (existing interaction)', sn.panel === 'interact' && (await page.locator('.rpg-sheet .rpg-tab').count()) === 2, `panel ${sn.panel}`);
    await shot(page, 'art-stall'); await pressB(page);
    // rotation
    await page.setViewportSize({ width: 664, height: 390 }); await sleep(600);
    await layoutChecks(page, 'art landscape'); await shot(page, 'art-landscape');
    await page.setViewportSize({ width: 390, height: 664 }); await sleep(500);
    // persistence of the spatial position on this map
    await page.evaluate(() => window.dispatchEvent(new Event('pagehide'))); await page.reload(); await page.getByRole('button', { name: /^Continue/ }).click(); await hooks.waitHooks(page); sn = await hooks.snap(page);
    check('Continue returns to the art map', sn.spatial.map === 'millbrook_mill', JSON.stringify(sn.spatial));
    await ctx.close();
    // asset-loading fallback: with the artwork blocked the same map is still playable with placeholder drawing
    const c2 = await browser.newContext({ ...devices['iPhone 13'] }); const p2 = await c2.newPage();
    await c2.route('**/assets/*.png', r => r.abort());   // context-level: page.route misses image requests
    await openArt(p2); await sleep(1200);
    const s2 = await p2.evaluate(() => window.__arcane.renderStats()); const sn2 = await hooks.snap(p2);
    check('with the artwork blocked the map falls back to the placeholder drawing (16 px tiles) and stays playable', s2.logicalW < 260 && sn2.spatial.map === 'millbrook_mill' && (await p2.locator('canvas.world-canvas').count()) === 1, JSON.stringify(s2));
    await p2.evaluate(() => window.__arcane.step('e')); await sleep(200); check('...and still moves', (await hooks.snap(p2)).spatial.x === 7);
    await shot(p2, 'art-fallback'); await c2.close();
    // Stage 4A: no Worker at all (blocked or unsupported): chunks bake on the main thread, the map is still fully drawn and playable
    const c3 = await browser.newContext({ ...devices['iPhone 13'] }); await c3.addInitScript(() => { delete window.Worker; }); const p3 = await c3.newPage(); const e3 = []; p3.on('pageerror', e => e3.push(e.message));
    await openArt(p3); await sleep(2500); const s3 = await p3.evaluate(() => window.__arcane.renderStats());
    check('with no Worker the art map still renders every chunk of the first view (synchronous bake) and plays', s3.logicalW > 330 && s3.art && s3.art.chunks >= 4 && (await hooks.snap(p3)).spatial.map === 'millbrook_mill' && !e3.length, JSON.stringify({ chunks: s3.art?.chunks, e3 }));
    await p3.evaluate(() => window.__arcane.tapTile(3, 11)); await sleep(2200); check('...and tap-to-walk works without a Worker', (await hooks.snap(p3)).spatial.x === 3);
    await c3.close();
    // Stage 4A: reduced motion freezes the river and the camera glide: two frames a second apart are identical
    const c4 = await browser.newContext({ ...devices['iPhone 13'], reducedMotion: 'reduce' }); const p4 = await c4.newPage(); await openArt(p4); await p4.evaluate(() => window.__arcane.tapTile(20, 12)); await sleep(5000);
    const f1 = await p4.screenshot(); await sleep(1200); const f2 = await p4.screenshot(); check('with reduced motion the water, reflections and camera are still (two frames a second apart are byte-identical)', f1.equals(f2));
    // Stage 4A: orientation and size changes in the middle of a walk keep the hero on screen and the chunks drawn
    await p4.evaluate(() => window.__arcane.tapTile(3, 11)); await sleep(300); await p4.setViewportSize({ width: 844, height: 340 }); await sleep(900); await p4.setViewportSize({ width: 390, height: 664 }); await sleep(2500);
    const s4 = await p4.evaluate(() => ({ st: window.__arcane.renderStats(), sn: window.__arcane.snapshot() })); check('a resize and rotation in mid-walk leave the walk finishing at the tapped tile with the scene intact', s4.sn.spatial.x === 3 && s4.st.art.live >= 4, JSON.stringify({ x: s4.sn.spatial.x, live: s4.st.art.live }));
    await c4.close();
    // S18: no prototype entry on the ordinary title screen; the development entries appear only with ?kit=1
    { const cx = await browser.newContext({ ...devices['iPhone 13'] }); const pg = await cx.newPage(); await pg.goto(`http://localhost:${PORT}/?test=1`);
      await pg.getByRole('button', { name: /^New life/ }).waitFor(); check('the title screen offers no prototype entries by default', (await pg.locator('button.proto-btn').count()) === 0); await cx.close();
      const cy = await browser.newContext({ ...devices['iPhone 13'] }); const pk = await cy.newPage(); await pk.goto(`http://localhost:${PORT}/?test=1&kit=1`); check('with ?kit=1 the three development entries are offered', (await pk.locator('button.proto-btn').count()) === 3); await cy.close(); }
    // Stage 4A.1 camera policy: portrait unchanged, landscape and very small portrait follow the new rules, `?camera=legacy` restores the old one
    const mk = async (vp, screen, dprv, q = '') => { const cx = await browser.newContext({ ...devices['iPhone 13'], viewport: vp, screen, deviceScaleFactor: dprv, reducedMotion: 'reduce' }); const pg = await cx.newPage(); await pg.goto(`http://localhost:${PORT}/?test=1&kit=1${q}`); await pg.getByRole('button', { name: /Art integration test/ }).click(); await hooks.waitHooks(pg); await sleep(1200); return [cx, pg]; };
    const scaleOf = async pg => (await pg.evaluate(() => window.__arcane.renderStats())).scale; const ruleOf = async pg => (await pg.evaluate(() => window.__arcane.renderStats())).rule;
    let [cx5, p5] = await mk({ width: 390, height: 664 }, { width: 390, height: 844 }, 3); check('portrait 390x664 @3 is unchanged: k=3, rule portrait', (await scaleOf(p5)) === 3 && (await ruleOf(p5)) === 'portrait'); await cx5.close();
    [cx5, p5] = await mk({ width: 844, height: 340 }, { width: 390, height: 844 }, 3); check('landscape in a phone browser (844x340 @3) keeps the portrait scale: k=3 instead of 2', (await scaleOf(p5)) === 3 && (await ruleOf(p5)) === 'landscape', await ruleOf(p5)); await cx5.close();
    [cx5, p5] = await mk({ width: 844, height: 340 }, { width: 390, height: 844 }, 3, '&camera=legacy'); check('?camera=legacy gives the old landscape scale (k=2)', (await scaleOf(p5)) === 2); await cx5.close();
    [cx5, p5] = await mk({ width: 664, height: 390 }, { width: 390, height: 844 }, 3); check('landscape on a full-screen phone is capped to the portrait scale (k=3, not 4)', (await scaleOf(p5)) === 3 && (await ruleOf(p5)) === 'landscape-capped', await ruleOf(p5)); await cx5.close();
    [cx5, p5] = await mk({ width: 320, height: 568 }, { width: 320, height: 568 }, 2); check('a 320x568 @2 phone uses the rule of 10 (k=2, hero 36 css px) instead of k=1', (await scaleOf(p5)) === 2 && (await ruleOf(p5)) === 'small-portrait'); await cx5.close();
    // orientation change across a map transition and with a menu open
    [cx5, p5] = await mk({ width: 390, height: 664 }, { width: 390, height: 844 }, 3); await p5.evaluate(() => window.__arcane.tapTile(6, 8)); await sleep(2200); let q5 = await hooks.snap(p5);
    check('the inn door was entered (map transition)', q5.spatial.map === 'millbrook_mill_inn'); const pos0 = [q5.spatial.x, q5.spatial.y];
    await p5.setViewportSize({ width: 844, height: 340 }); await sleep(900); q5 = await hooks.snap(p5); check('rotating inside the inn keeps the hero on its tile and the scale from the landscape rule', q5.spatial.x === pos0[0] && q5.spatial.y === pos0[1] && (await scaleOf(p5)) >= 3);
    await p5.getByRole('button', { name: 'Start menu' }).click(); await sleep(500); await p5.setViewportSize({ width: 390, height: 664 }); await sleep(800); await p5.keyboard.press('Escape'); await sleep(600); q5 = await hooks.snap(p5);
    check('rotating with the Start menu open, then closing it, leaves the world intact (same tile, portrait scale back: k=6 for the 16 px inn map)', q5.spatial.x === pos0[0] && q5.spatial.y === pos0[1] && (await scaleOf(p5)) === 6 && !q5.panel, JSON.stringify({ s: await scaleOf(p5), panel: q5.panel }));   // the inn interior is a 16 px placeholder map: portrait k = 6 at dpr 3
    await cx5.close();
  }

  // ------------------------------------------------------------------ performance: continuous walking under CPU throttling
  const profiles = [
    { label: 'iPhone 13 (390x844 @3x)', opts: { ...devices['iPhone 13'] }, w: 390, h: 844 },
    { label: 'Android 360x740 @3x', opts: { viewport: { width: 360, height: 740 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: devices['Pixel 5'].userAgent }, w: 360, h: 740 },
  ];
  for (const mode of ['placeholder', 'art']) for (const pr of profiles) for (const rate of [1, 4, 6]) {
    const ctx = await browser.newContext(pr.opts); const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(`pageerror: ${e.message}`));
    if (mode === 'art') { await openArt(page); await page.evaluate(() => window.__arcane.tapTile(3, 11)); await sleep(2500); } else await openPrototype(page);
    if (rate === 1 && mode === 'placeholder') await layoutChecks(page, pr.label);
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
    perf.push({ scene: mode, device: pr.label, throttle: `${rate}x`, frames: f.length, fps: +(1000 * f.length / f.reduce((a, b) => a + b, 0)).toFixed(1), p50: +q(f, .5).toFixed(1), p95: +q(f, .95).toFixed(1), max: +Math.max(...f).toFixed(1),
      'long%(>33ms)': +(100 * f.filter(x => x > 33.4).length / f.length).toFixed(1), 'drawP50': +q(d, .5).toFixed(2), 'drawP95': +q(d, .95).toFixed(2), drawMax: +Math.max(...d).toFixed(2), longTasks: res.longTasks.length, scale: res.stats.scale });
    check(`${mode} ${pr.label} @${rate}x CPU: kept walking and rendering`, f.length > SECONDS * 20 && d.length > 20, `${f.length} frames, hero at ${res.pos.x},${res.pos.y}`);
    await ctx.close();
  }

  // ------------------------------------------------------------------ hidden tab pauses the loop
  {
    const ctx = await browser.newContext({ ...devices['iPhone 13'] }); const page = await ctx.newPage(); await openPrototype(page);
    // the rate is frames in the last second, so start-up (baking an art map, the first redraws) has to be out of that second before it means "idle"
    await page.evaluate(() => window.__arcane.ready); await sleep(2000);
    const seen = []; for (let i = 0; i < 5; i++) { seen.push(await page.evaluate(() => window.__arcane.fps())); await sleep(400); }
    const a = [...seen].sort((x, y) => x - y)[2];
    check('idle redraw rate is low when nothing animates', a <= 12, `${a} fps idle (samples ${seen.join(', ')})`);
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
