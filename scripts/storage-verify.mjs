#!/usr/bin/env node
/**
 * Save-storage safety on the hosted single-file build (docs/STORAGE_SAFETY.md): blocked storage, storage full at startup, writes failing during
 * play, recovery and text export, in portrait and landscape, through visible controls. Failures are injected in Chromium: this is not a real
 * private-browsing or full-storage phone.
 *   node scripts/storage-verify.mjs [--no-build] [--shots <dir>]
 */
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const require = createRequire(import.meta.url); const { chromium, devices } = require('playwright');
const OUT = join(tmpdir(), 'arcane-storage.html'); const PORT = 4196;
const SHOTS = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : null;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
if (!process.argv.includes('--no-build') && spawnSync('node', ['scripts/build-single-file.mjs', OUT], { stdio: 'ignore' }).status !== 0) process.exit(2);
const srv = createServer((q, r) => { r.setHeader('content-type', 'text/html; charset=utf-8'); r.end(readFileSync(OUT)); }).listen(PORT);
const b = await chromium.launch(); let pass = 0, fail = 0; const errors = []; const sleep = ms => new Promise(r => setTimeout(r, ms));
const check = (name, ok, detail = '') => { if (ok) pass++; else fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : '  ' + String(detail).slice(0, 300)}`); };
const fixture = readFileSync('src/core/__tests__/saves/opening/p2b2_heard.json', 'utf8');
const AUTO = 'arcane-life:run:v2:auto', SLOT1 = 'arcane-life:run:v2:1', SLOT2 = 'arcane-life:run:v2:2';

/** mode: 'ok' | 'blocked' | 'full'. __full(true|false) switches refusals on and off during the page's life. */
const open = async (mode, vp, seed) => {
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport: vp }); const page = await ctx.newPage(); page.on('pageerror', e => errors.push(String(e)));
  if (seed) { await page.goto(`http://localhost:${PORT}/`); await page.evaluate(([k, t]) => localStorage.setItem(k, t), [SLOT1, seed]); }
  await ctx.addInitScript(m => {
    if (m === 'blocked') { Object.defineProperty(window, 'localStorage', { configurable: true, get() { throw new DOMException('blocked', 'SecurityError'); } }); return; }
    const real = Storage.prototype.setItem; let full = m === 'full';
    Storage.prototype.setItem = function (k, v) { if (full) throw new DOMException('The quota has been exceeded.', 'QuotaExceededError'); return real.call(this, k, v); };
    window.__full = on => { full = on; };
  }, mode);
  await page.goto(`http://localhost:${PORT}/?opening=1`); await sleep(900);
  return { ctx, page };
};
const notice = p => p.getByTestId('storage-notice');
const mark = p => p.getByTestId('storage-mark');
const inView = async (page, loc) => { const r = await loc.boundingBox(); const v = page.viewportSize(); return !!r && r.x >= 0 && r.y >= 0 && r.x + r.width <= v.width + 1 && r.y + r.height <= v.height + 1; };
const overlap = (a, c) => a && c && a.x < c.x + c.width && c.x < a.x + a.width && a.y < c.y + c.height && c.y < a.y + a.height;
/** Every button of the notice can be scrolled to and is then fully on screen. */
const reachable = async (page) => { const all = notice(page).getByRole('button'); for (let i = 0; i < await all.count(); i++) { await all.nth(i).scrollIntoViewIfNeeded(); if (!(await inView(page, all.nth(i)))) return false; } return true; };
const newLife = async page => { await page.getByRole('button', { name: /TEST: NEW character/ }).click(); await sleep(1500); };
const startEntry = async (page, name) => { await page.getByRole('button', { name: 'Start menu' }).click(); await sleep(250); await page.getByRole('menuitem', { name }).first().click(); await sleep(700); };
const shot = (page, name) => SHOTS ? page.screenshot({ path: join(SHOTS, `${name}.png`) }) : null;

try {
  for (const [o, vp] of [['portrait', { width: 390, height: 664 }], ['landscape', { width: 664, height: 390 }], ['short-landscape', { width: 667, height: 300 }]]) {
    const T = `[${o}]`;
    // ---- storage blocked from the start
    { const { ctx, page } = await open('blocked', vp);
      check(`${T} blocked: the notice appears at once and says closing may lose progress`, await notice(page).isVisible() && /Closing or reloading the page may lose it/.test(await notice(page).innerText()));
      check(`${T} blocked: every button of the notice is reachable on screen`, await reachable(page)); await shot(page, `${o}_1_blocked_title`);
      await notice(page).getByRole('button', { name: 'I understand' }).click(); await sleep(200);
      check(`${T} blocked: acknowledged, a marker stays and the title says TEMPORARY`, await mark(page).isVisible() && /TEMPORARY/.test(await page.getByTestId('save-state').innerText()));
      await newLife(page);
      check(`${T} blocked: the life plays without a second interruption, marker shown`, (await notice(page).count()) === 0 && await mark(page).isVisible());
      const m = await mark(page).boundingBox(), st = await page.locator('.ctl-start').boundingBox();
      check(`${T} blocked: the marker is on screen and does not cover Start`, await inView(page, mark(page)) && !overlap(m, st), JSON.stringify([m, st]));
      const covered = [];
      for (const sel of ['.dpad', '.act-btns']) { const r = await page.locator(sel).first().boundingBox().catch(() => null); if (overlap(m, r)) covered.push(sel); }
      check(`${T} blocked: the marker does not cover the world controls`, !covered.length, covered.join());
      await shot(page, `${o}_2_blocked_world`);
      // what is drawn, not the element box: a title stretches across its whole bar
      const clear = async (what, loc) => { const r = await loc.first().evaluate(e => { const g = document.createRange(); g.selectNodeContents(e); const q = g.getBoundingClientRect(); return { x: q.x, y: q.y, width: q.width, height: q.height }; }).catch(() => null); check(`${T} blocked: the marker is clear of ${what}`, !!r && !overlap(await mark(page).boundingBox(), r), JSON.stringify(r)); };
      for (const [entry, sel, what] of [['Bag', '.rpg-pagebar > *', 'the Bag title bar'], ['Character', '.rpg-pagebar > *', 'the Character title bar']]) {
        await startEntry(page, new RegExp(`^${entry}`)); const items = page.locator(sel);
        for (let i = 0; i < await items.count(); i++) await clear(`${what} item ${i}`, items.nth(i));
        await shot(page, `${o}_5_${entry}`); await page.getByRole('button', { name: /Back/ }).first().click(); await sleep(300); await page.keyboard.press('Escape'); await sleep(300);
      }
      await page.getByRole('button', { name: 'Start menu' }).click(); await sleep(300);
      const items = page.getByRole('menuitem'); let blockedItem = '';
      for (let i = 0; i < await items.count(); i++) { const r = await items.nth(i).boundingBox(); const hit = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.className ?? '', [r.x + r.width / 2, r.y + r.height / 2]); if (/storage-mark/.test(String(hit))) blockedItem += i; }
      check(`${T} blocked: the marker takes no tap from the Start menu`, !blockedItem, blockedItem);
      await page.keyboard.press('Escape'); await sleep(300);
      await mark(page).click(); await sleep(200); await page.keyboard.press('Escape'); await sleep(200);
      check(`${T} blocked: the notice closes with the keyboard`, (await notice(page).count()) === 0);
      await mark(page).click(); await notice(page).getByRole('button', { name: 'Export this life' }).click(); await sleep(200);
      const text = await page.getByLabel('Exported save text').inputValue(); const got = JSON.parse(text);
      check(`${T} blocked: the current life can be exported as text`, got.format === 'arcane-life' && got.version === 13 && got.run.hero.name.length > 0);
      check(`${T} blocked: export controls are reachable`, await reachable(page)); await shot(page, `${o}_3_export`);
      await ctx.close(); }
    // ---- storage full at startup, with an existing save
    { const { ctx, page } = await open('full', vp, fixture);
      check(`${T} full at startup: the notice says the browser is refusing to save`, /refusing to save/.test(await notice(page).innerText()));
      await notice(page).getByRole('button', { name: 'I understand' }).click();
      check(`${T} full at startup: the existing life is still offered`, await page.getByRole('button', { name: /^Continue/ }).isVisible());
      await page.getByRole('button', { name: 'Saved lives' }).click(); await sleep(300);
      await page.getByRole('button', { name: 'Export Slot 1' }).click(); await sleep(200);
      check(`${T} full at startup: the existing save is exported unchanged`, (await page.getByLabel('Exported save text').inputValue()) === fixture);
      check(`${T} full at startup: stored text untouched`, (await page.evaluate(k => localStorage.getItem(k), SLOT1)) === fixture);
      await ctx.close(); }
    // ---- writes start failing during play, then recover
    { const { ctx, page } = await open('ok', vp);
      check(`${T} healthy: no notice and no marker`, (await notice(page).count()) === 0 && (await mark(page).count()) === 0);
      await newLife(page);
      const disk = await page.evaluate(k => localStorage.getItem(k), AUTO);
      await page.evaluate(() => window.__full(true));
      await startEntry(page, /Wait until the awakening/);
      check(`${T} failing: a failed autosave raises the notice`, await notice(page).isVisible() && /refusing to save/.test(await notice(page).innerText()));
      check(`${T} failing: the older save in the browser is untouched`, (await page.evaluate(k => localStorage.getItem(k), AUTO)) === disk);
      await notice(page).getByRole('button', { name: 'Try saving again' }).click(); await sleep(200);
      check(`${T} failing: retrying while still full says so`, /still cannot save/.test(await notice(page).innerText()));
      await notice(page).getByRole('button', { name: 'Export this life' }).click(); await sleep(200);
      const now = JSON.parse(await page.getByLabel('Exported save text').inputValue()).run;
      check(`${T} failing: the export holds the newest moment`, now.clock.turn > JSON.parse(disk).run.clock.turn, `${now.clock.turn}`);
      await notice(page).getByRole('button', { name: 'Close' }).click(); await notice(page).getByRole('button', { name: 'I understand' }).click(); await sleep(200);
      await startEntry(page, /^Save/);
      await page.getByRole('button', { name: 'Save to Slot 2' }).click(); await sleep(400);
      check(`${T} failing: a manual save reports failure, not success`, /Could not save.*Slot 2 was not changed/.test(await page.locator('[role=status].bad').first().innerText()));
      check(`${T} failing: slot 2 stays empty`, (await page.evaluate(k => localStorage.getItem(k), SLOT2)) === null);
      check(`${T} failing: the autosave card is marked memory only`, /Memory only, not saved/.test(await page.locator('[data-slot=auto]').innerText()));
      const mk = await mark(page).boundingBox(), body = await page.locator('.rpg-pagebody').boundingBox(), back = await page.getByRole('button', { name: /Back/ }).first().boundingBox();
      check(`${T} failing: on a menu page the marker sits in the title bar, clear of the cards and of Back`, !overlap(mk, body) && !overlap(mk, back), JSON.stringify([mk, body, back]));
      await shot(page, `${o}_4_saves_failing`);
      await page.evaluate(() => window.__full(false));
      await mark(page).click(); await notice(page).getByRole('button', { name: 'Try saving again' }).click(); await sleep(500);
      check(`${T} recovery: marker and notice go, and it says saving works again`, (await mark(page).count()) === 0 && (await notice(page).count()) === 0 && /Saving works again/.test(await page.locator('.toasts').innerText()));
      const after = JSON.parse(await page.evaluate(k => localStorage.getItem(k), AUTO));
      check(`${T} recovery: the held moment is now in the browser`, after.run.clock.turn === now.clock.turn && after.version === 13);
      check(`${T} recovery: the card says Saved again`, !/Memory only/.test(await page.locator('[data-slot=auto]').innerText()));
      await page.evaluate(() => window.__full(true)); await page.getByRole('button', { name: 'Save to Slot 2' }).click(); await sleep(400);
      check(`${T} failing again: the manual save says so, and does not claim current play is unsaved`, /Could not save/.test(await page.locator('[role=status].bad').first().innerText()) && (await mark(page).count()) === 0);
      await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
      await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); }); await sleep(300);
      check(`${T} failing again: a failed autosave brings the marker back without a second interruption`, (await notice(page).count()) === 0 && await mark(page).isVisible());
      await ctx.close(); }
  }
  check('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
} finally { await b.close(); srv.close(); }
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
