#!/usr/bin/env node
/**
 * S15.1 and S16 through visible controls: a shift and a hired bench for a smith with no forge, the people of a working life on the
 * character sheet, and parting with a patron.      node scripts/s16-verify.mjs [--no-build]
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { open, ORIENTATIONS } from './lib/play.mjs';
const OUT = 'art/screens/s16';
mkdirSync(OUT, { recursive: true });
const SAVE = `${process.env.TMPDIR ?? '/tmp'}/s16-${process.pid}.json`;
if (spawnSync('npx', ['vite-node', 'scripts/make-people-save.ts', '--', SAVE], { stdio: 'inherit' }).status !== 0) process.exit(2);
const t = await open(OUT, 4213);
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
    await page.goto('http://localhost:4213/?test=1'); await sleep(500);
    await page.evaluate(x => localStorage.setItem('arcane-life:run:v2:auto', x), readFileSync(SAVE, 'utf8'));
    const load = async () => { await page.reload(); await sleep(700); await press(page.getByRole('button', { name: /Continue/ })); await sleep(500); };
    await load();
    check(`${T} a shift can be worked`, await action(page, 'Work a shift at a workshop'));
    await clear(page);
    const gold = (await run(page)).gold;
    check(`${T} the shift pays`, gold > 30, String(gold));
    check(`${T} a bench can be hired or is already free`, (await run(page)).sys.smithing.bench?.location === 'duskhallow');
    check(`${T} the page fits`, (await fits(page)) === '', await fits(page));

    const sheet = async () => {
      await press(page.getByRole('button', { name: 'Start', exact: true }));
      await press(page.getByRole('menuitem', { name: /Character/ }));
      await press(page.getByRole('tab', { name: 'Standing' }).or(page.getByRole('button', { name: 'Standing', exact: true })));
      return page.locator('body').innerText();
    };
    await load();
    const text = await sheet();
    check(`${T} the sheet names the patron, the rival and a connection`, /Patron: Hollis/.test(text) && /Same trade: Bram/.test(text) && /Wren/.test(text), text.slice(0, 900));
    const wide = await page.evaluate(() => [...document.querySelectorAll('.rpg-dossier-row')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.left < -1 || r.right > innerWidth + 1); }).map(e => e.textContent).join(' | '));
    check(`${T} the new rows fit the screen`, wide === '', wide);
    await page.getByText(/Same trade/).first().scrollIntoViewIfNeeded(); await sleep(200);
    await page.screenshot({ path: `${OUT}/${orient}_sheet.png` });

    await load();
    check(`${T} the patron can be parted with`, await action(page, 'Part with your patron'));
    await clear(page);
    check(`${T} the patronage has ended`, !(await run(page)).sys.career.patron);
    await ctx.close();
  }
} catch (e) { check('the run finished', false, e.stack); }
await t.done();
