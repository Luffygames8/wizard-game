#!/usr/bin/env node
/**
 * S12 browser verification: in the walking world an opening child applies to an academy, sends the trial, sees it on the Character page and turns down a letter,
 * through VISIBLE controls, portrait and landscape.      node scripts/s12-verify.mjs [--no-build]
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { open, ORIENTATIONS } from './lib/play.mjs';
const OUT = 'art/screens/s12';
mkdirSync(OUT, { recursive: true });
const SAVE = `${process.env.TMPDIR ?? '/tmp'}/s12-offer-${process.pid}.json`;
if (spawnSync('npx', ['vite-node', 'scripts/make-offer-save.ts', '--', SAVE], { stdio: 'inherit' }).status !== 0) process.exit(2);
const t = await open(OUT, 4208);
const { check, sleep, ready, menu, hasEntry } = t;
const inst = p => p.evaluate(() => JSON.parse(localStorage.getItem('arcane-life:run:v2:auto')).run.sys.institutions);
const click = async (p, name) => { await p.getByRole('menuitem', { name }).or(p.getByRole('button', { name })).first().click(); await sleep(700); };
try {
  for (const [orient, vp] of ORIENTATIONS) {
    const T = `[${orient}]`;
    const ctx = await t.b.newContext({ ...t.devices['iPhone 13'], viewport: vp }); const page = await ctx.newPage(); page.on('pageerror', e => t.errors.push(String(e))); page.on('console', m => { if (m.type() === 'error') t.errors.push(m.text()); });
    await page.goto('http://localhost:4208/?test=1&opening=1'); await sleep(500);
    await page.evaluate(x => localStorage.setItem('arcane-life:run:v2:auto', x), readFileSync(SAVE, 'utf8'));
    await page.reload(); await sleep(700); await page.getByRole('button', { name: /Continue/ }).click(); await ready(page);
    await menu(page, 'Apply to an academy'); await page.screenshot({ path: `${OUT}/${orient}_1_apply.png` });
    const list = await page.locator('body').innerText();
    check(`${T} the list says how each takes people, its places and its month, and that it is free`, /Open: apply and send a trial/.test(list) && /places/.test(list) && /decides in/.test(list) && /no charge/.test(list), list.slice(0, 400));
    const offered = await page.getByRole('menuitem', { name: /Concordium Arcanum|Grand Forge Collegium/ }).count();
    check(`${T} invitation academies are not offered`, offered === 0);
    await click(page, /Anvil College/);
    check(`${T} the application is saved`, !!(await inst(page)).recruiting?.apps?.anvil_college);
    await menu(page, 'Sit an academy’s trial'); await click(page, /Anvil College: work steadily/);
    check(`${T} the trial is saved`, (await inst(page)).recruiting.apps.anvil_college.trial >= 0);
    check(`${T} no second trial`, !(await hasEntry(page, 'Sit an academy’s trial')));
    await menu(page, 'Character'); await page.getByRole('tab', { name: 'Learning' }).click(); await sleep(400);
    const body = await page.locator('body').innerText();
    check(`${T} the Character page shows the application and the letter`, /Anvil College/.test(body) && /Royal Arcanum/.test(body), body.slice(0, 600));
    check(`${T} no score or talent is shown`, !/score|confidence/i.test(body));
    await page.getByText('Offers of a place').scrollIntoViewIfNeeded(); await page.screenshot({ path: `${OUT}/${orient}_2_character.png` });
    await page.reload(); await sleep(700); await page.getByRole('button', { name: /Continue/ }).click(); await ready(page);
    await menu(page, 'Turn down an offer'); await click(page, /Royal Arcanum/);
    check(`${T} the letter is gone, the application stays`, (await inst(page)).letters.length === 0 && !!(await inst(page)).recruiting.apps.anvil_college);
    await page.screenshot({ path: `${OUT}/${orient}_3_declined.png` });
    await ctx.close();
  }
} catch (e) { check('the run finished', false, e.stack); }
await t.done();
