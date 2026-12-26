#!/usr/bin/env node
/**
 * S15 through visible controls: work asked for is shown on the character sheet, an object is handed over, an animal is worked with,
 * leads are followed and an answer given.      node scripts/s15-verify.mjs [--no-build]
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { open, ORIENTATIONS } from './lib/play.mjs';
const OUT = 'art/screens/s15';
mkdirSync(OUT, { recursive: true });
const SAVE = `${process.env.TMPDIR ?? '/tmp'}/s15-${process.pid}.json`;
if (spawnSync('npx', ['vite-node', 'scripts/make-work-save.ts', '--', SAVE], { stdio: 'inherit' }).status !== 0) process.exit(2);
const t = await open(OUT, 4212);
const { check, sleep, fits } = t;
const run = p => p.evaluate(() => JSON.parse(localStorage.getItem('arcane-life:run:v2:auto')).run);
const press = async loc => { await loc.first().click(); await sleep(200); };
const answer = async p => {
  const sheet = p.locator('.rpg-sheet-body');
  const next = sheet.getByRole('menuitem', { name: 'Continue' });
  if (await next.count()) await press(next); else await press(sheet.locator('[role=menuitem]:not([aria-disabled="true"])'));
};
const clear = async p => { for (let i = 0; i < 6 && (await p.locator('.rpg-sheet-body [role=menuitem]').count()); i++) await answer(p); };
const action = async (p, name) => {
  const tabs = p.locator('.small-seg button');
  for (let i = 0; i < (await tabs.count()) + 1; i++) {
    if (i) await tabs.nth(i - 1).click();
    const b = p.locator('.fullpage-body button', { hasText: name });
    if (await b.count() && await b.first().isEnabled()) { await press(b); return true; }
  }
  return false;
};
const pickOption = async (p, name) => {
  const b = p.getByRole('button', { name }).or(p.getByRole('menuitem', { name }));
  if (!(await b.count())) return false;
  await press(b); return true;
};
try {
  for (const [orient, vp] of ORIENTATIONS) {
    const T = `[${orient}]`;
    const ctx = await t.b.newContext({ ...t.devices['iPhone 13'], viewport: vp }); const page = await ctx.newPage();
    page.on('pageerror', e => t.errors.push(String(e))); page.on('console', m => { if (m.type() === 'error') t.errors.push(m.text()); });
    await page.goto('http://localhost:4212/?test=1'); await sleep(500);
    await page.evaluate(x => localStorage.setItem('arcane-life:run:v2:auto', x), readFileSync(SAVE, 'utf8'));
    const load = async () => { await page.reload(); await sleep(700); await press(page.getByRole('button', { name: /Continue/ })); await sleep(500); };
    await load();
    const jobs = async () => (await run(page)).sys.career.jobs;
    check(`${T} three pieces of work are held`, (await jobs()).length === 3);

    check(`${T} the work can be handed over`, await action(page, 'Deliver work you were asked for'));
    await page.screenshot({ path: `${OUT}/${orient}_deliver.png` });
    await pickOption(page, /Chain Shirt/); await sleep(300); await clear(page);
    check(`${T} the commission is finished`, !(await jobs()).some(j => j.opp === 'c_watch_coat'), JSON.stringify(await jobs()));

    await load();
    check(`${T} the animal can be worked with`, await action(page, 'Work with the animal in your care'));
    await page.screenshot({ path: `${OUT}/${orient}_animal.png` });
    await pickOption(page, /Sit with it and wait/); await sleep(300); await clear(page);
    check(`${T} a visit is made`, (await jobs()).find(j => j.opp === 'k_mill_horse')?.visits === 1);

    await load();
    check(`${T} a lead can be followed`, await action(page, 'Follow a lead'));
    await page.screenshot({ path: `${OUT}/${orient}_lead.png` });
    await pickOption(page, /Walk the ground uphill/); await sleep(300); await clear(page);
    check(`${T} the lead is followed`, (await jobs()).find(j => j.opp === 'q_sick_well')?.visits === 1);
    check(`${T} the page fits`, (await fits(page)) === '', await fits(page));

    await load();
    await press(page.getByRole('button', { name: 'Start', exact: true }));
    await press(page.getByRole('menuitem', { name: /Character/ }));
    await press(page.getByRole('tab', { name: 'Standing' }).or(page.getByRole('button', { name: 'Standing', exact: true })));
    const text = await page.locator('body').innerText();
    check(`${T} the character sheet shows the name at work`, /your name at work/i.test(text) && /Noticed|Trusted/.test(text), text.slice(0, 600));
    // (the tab strip above scrolls sideways by design; what is new is the rows under it)
    const wide = await page.evaluate(() => [...document.querySelectorAll('.rpg-dossier-row')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.left < -1 || r.right > innerWidth + 1); }).map(e => e.textContent).join(' | '));
    check(`${T} the new rows fit the screen`, wide === '', wide);
    await page.screenshot({ path: `${OUT}/${orient}_sheet.png` });
    await ctx.close();
  }
} catch (e) { check('the run finished', false, e.stack); }
await t.done();
