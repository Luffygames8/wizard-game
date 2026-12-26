#!/usr/bin/env node
/**
 * S14 through visible controls: something from the past comes up in adult life, a classmate can be written to, and offered work accepts what was learned.
 *      node scripts/s14-verify.mjs [--no-build]
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { open, ORIENTATIONS } from './lib/play.mjs';
const OUT = 'art/screens/s14';
mkdirSync(OUT, { recursive: true });
const SAVE = `${process.env.TMPDIR ?? '/tmp'}/s14-${process.pid}.json`;
if (spawnSync('npx', ['vite-node', 'scripts/make-graduate-save.ts', '--', SAVE], { stdio: 'inherit' }).status !== 0) process.exit(2);
const t = await open(OUT, 4211);
const { check, sleep, fits } = t;
const run = p => p.evaluate(() => JSON.parse(localStorage.getItem('arcane-life:run:v2:auto')).run);
const press = async loc => { await loc.first().click(); await sleep(150); };
const sheetOpen = async p => (await p.locator('.rpg-sheet-body').count()) > 0;
const answer = async p => {
  const sheet = p.locator('.rpg-sheet-body');
  const next = sheet.getByRole('menuitem', { name: 'Continue' });
  if (await next.count()) await press(next); else await press(sheet.locator('[role=menuitem]:not([aria-disabled="true"])'));
};
const action = async (p, name) => {
  const tabs = p.locator('.small-seg button');
  for (let i = 0; i < (await tabs.count()) + 1; i++) {
    if (i) await tabs.nth(i - 1).click();
    const b = p.locator('.fullpage-body button', { hasText: name });
    if (await b.count() && await b.first().isEnabled()) { await press(b); return true; }
  }
  return false;
};
try {
  for (const [orient, vp] of ORIENTATIONS) {
    const T = `[${orient}]`;
    const ctx = await t.b.newContext({ ...t.devices['iPhone 13'], viewport: vp }); const page = await ctx.newPage();
    page.on('pageerror', e => t.errors.push(String(e))); page.on('console', m => { if (m.type() === 'error') t.errors.push(m.text()); });
    await page.goto('http://localhost:4211/?test=1'); await sleep(500);
    await page.evaluate(x => localStorage.setItem('arcane-life:run:v2:auto', x), readFileSync(SAVE, 'utf8'));
    await page.reload(); await sleep(700); await press(page.getByRole('button', { name: /Continue/ })); await sleep(500);

    // offered work, and a technique offered as a way of doing it
    await action(page, 'Take a contract');
    await sleep(300);
    const body = await page.locator('body').innerText();
    check(`${T} the offered work is listed`, /Misfiled Record/.test(body));
    if (/Misfiled Record/.test(body)) {
      const card = page.getByRole('button', { name: /Misfiled Record/ });
      if (await card.count()) await press(card);
      const text = await page.locator('body').innerText();
      check(`${T} a learned technique is one of the ways`, /Clerk’s Road|Court’s Memory|Question the Dead/.test(text), text);
      await page.screenshot({ path: `${OUT}/${orient}_work.png` });
    }
    await page.reload(); await sleep(700); await press(page.getByRole('button', { name: /Continue/ })); await sleep(500);

    // something from the past arrives as seasons pass
    let came = null;
    for (let i = 0; i < 40 && !came; i++) {
      const r = await run(page);
      if (await sheetOpen(page)) {
        if (/^(alm_|oss_after_|oss_new_letter)/.test(r.pending?.id ?? '')) { came = r.pending.id; break; }
        await answer(page); continue;
      }
      if (!(await action(page, /Let the season pass/))) break;
    }
    check(`${T} something from the past comes up`, !!came);
    await page.screenshot({ path: `${OUT}/${orient}_experience.png` });
    check(`${T} it fits the screen`, (await fits(page)) === '', await fits(page));
    for (let i = 0; i < 4 && (await sheetOpen(page)); i++) await answer(page);

    // writing to somebody from the year
    await press(page.getByRole('button', { name: 'Start', exact: true }));
    await press(page.getByRole('menuitem', { name: 'Academy' }));
    const write = page.getByRole('button', { name: /^Write to / });
    check(`${T} classmates can be written to`, (await write.count()) > 0);
    await page.screenshot({ path: `${OUT}/${orient}_year.png` });
    const before = (await run(page)).sys.institutions.after;
    if (await write.count()) await press(write);
    const after = (await run(page)).sys.institutions.after;
    check(`${T} a letter is sent once`, Object.keys(after?.wrote ?? {}).length === Object.keys(before?.wrote ?? {}).length + 1);
    check(`${T} the year page fits`, (await fits(page)) === '', await fits(page));
    await ctx.close();
  }
} catch (e) { check('the run finished', false, e.stack); }
await t.done();
