#!/usr/bin/env node
/**
 * S11 browser verification: an opening child holding offers accepts one, studies, takes leave, comes home and goes back, through VISIBLE controls.
 *      node scripts/s11-verify.mjs [--no-build]
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { open, ORIENTATIONS } from './lib/play.mjs';
const OUT = 'art/screens/s11';
mkdirSync(OUT, { recursive: true });
const SAVE = `${process.env.TMPDIR ?? '/tmp'}/s11-offer-${process.pid}.json`;
if (spawnSync('npx', ['vite-node', 'scripts/make-offer-save.ts', '--', SAVE], { stdio: 'inherit' }).status !== 0) process.exit(2);
const t = await open(OUT, 4207);
const { check, sleep, ready, menu } = t;
/** the academy has no walking view to ask, so read the autosave */
const run = p => p.evaluate(() => JSON.parse(localStorage.getItem('arcane-life:run:v2:auto')).run);
const scene = async p => (await run(p)).pending?.id;
const click = async (p, name) => { await p.getByRole('menuitem', { name }).or(p.getByRole('button', { name })).first().click(); await sleep(700); };
/** answer whatever scene is open with its first choice */
const settle = async p => { for (let i = 0; i < 3 && (await scene(p)); i++) { await p.locator('[role=menuitem], .choice, [role=dialog] button').first().click(); await sleep(400); const c = p.getByRole('menuitem', { name: 'Continue' }).or(p.getByRole('button', { name: 'Continue' })); if (await c.count()) { await c.first().click(); await sleep(400); } } };
/** an ordinary action in the menu-based view, by its visible name, then the first option if asked */
const act = async (p, name, option) => {
  for (const tab of await p.locator('.fullpage-body .seg button').all()) { if (await p.getByRole('button', { name }).count()) break; await tab.click(); await sleep(200); }
  await p.getByRole('button', { name }).first().click(); await sleep(600);
  if (option) { await click(p, option); }
};
try {
  for (const [orient, vp] of ORIENTATIONS) {
    const T = `[${orient}]`;
    const ctx = await t.b.newContext({ ...t.devices['iPhone 13'], viewport: vp }); const page = await ctx.newPage(); page.on('pageerror', e => t.errors.push(String(e))); page.on('console', m => { if (m.type() === 'error') t.errors.push(m.text()); });
    await page.goto('http://localhost:4207/?test=1&opening=1'); await sleep(500);
    await page.evaluate(x => localStorage.setItem('arcane-life:run:v2:auto', x), readFileSync(SAVE, 'utf8'));
    await page.reload(); await sleep(700); await page.getByRole('button', { name: /Continue/ }).click(); await ready(page);
    await menu(page, 'Accept an offer of a place'); await page.screenshot({ path: `${OUT}/${orient}_1_offers.png` });
    await click(page, /Royal Arcanum/);
    check(`${T} accepting shows the arrival`, (await scene(page)) === 'rc_arrival', await scene(page));
    await settle(page); await page.screenshot({ path: `${OUT}/${orient}_2_academy.png` });
    check(`${T} the academy is a menu view`, (await page.locator('.fullpage-body').count()) === 1);
    await act(page, /Attend lectures/, /Professor|Lecturer|Dean/); await settle(page);
    await page.reload(); await sleep(700); await page.getByRole('button', { name: /Continue/ }).click(); await sleep(900);
    check(`${T} the academy survives a reload`, /Arcanum|Aldermere/.test(await page.locator('body').innerText()));
    await act(page, /Request leave/, /1 season/); await act(page, /Travel home/); await sleep(900); await settle(page);
    check(`${T} home is the walking world again`, (await page.locator('canvas.world-canvas').count()) === 1);
    await page.screenshot({ path: `${OUT}/${orient}_3_home.png` });
    await menu(page, 'Travel back to the academy'); await settle(page);
    check(`${T} and back to the academy`, (await page.locator('canvas.world-canvas').count()) === 0 && (await page.locator('.fullpage-body').count()) === 1);
    await ctx.close();
  }
} catch (e) { check('the run finished', false, e.stack); }
await t.done();
