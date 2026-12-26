#!/usr/bin/env node
/**
 * S13.1: one whole academy career through VISIBLE controls only: the entrance examination, every term, break and paper, graduation, and life afterwards, with reloads
 * on the way. The save is only READ to know where things stand.      node scripts/s13-career.mjs [--no-build]
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { open, ORIENTATIONS } from './lib/play.mjs';
const OUT = 'art/screens/s13_1';
mkdirSync(OUT, { recursive: true });
const SAVE = `${process.env.TMPDIR ?? '/tmp'}/s13-career-${process.pid}.json`;
const t = await open(OUT, 4210);
const { check, sleep, fits } = t;
const run = p => p.evaluate(() => JSON.parse(localStorage.getItem('arcane-life:run:v2:auto')).run);
const press = async loc => { await loc.first().click(); await sleep(120); };
const sheetOpen = async p => (await p.locator('.rpg-sheet-body').count()) > 0;
/** answer whatever is open: Continue, or the choice with the best odds shown first in the list */
const answer = async p => {
  const sheet = p.locator('.rpg-sheet-body');
  const next = sheet.getByRole('menuitem', { name: 'Continue' });
  if (await next.count()) await press(next); else await press(sheet.locator('[role=menuitem]:not([aria-disabled="true"])'));
};
const item = (p, name) => p.getByRole('menuitem', { name });
const enabled = async loc => (await loc.count()) > 0 && (await loc.first().getAttribute('aria-disabled')) !== 'true';
/** the action list of the full-page view: tabs, then buttons */
const action = async (p, name) => {
  const tabs = p.locator('.small-seg button');
  for (let i = 0; i < (await tabs.count()) + 1; i++) {
    if (i) await tabs.nth(i - 1).click();
    const b = p.locator('.fullpage-body button', { hasText: name });
    if (await b.count() && await b.first().isEnabled()) { await press(b); return true; }
  }
  return false;
};
const back = async p => { await press(p.getByRole('button', { name: /^Back/ })); const x = p.getByRole('button', { name: 'Close menu' }); if (await x.count()) await press(x); };

try {
  for (const [orient, vp] of ORIENTATIONS.slice(0, process.env.DBG ? 1 : 2)) {
    const T = `[${orient}]`;
    const ctx = await t.b.newContext({ ...t.devices['iPhone 13'], viewport: vp }); const page = await ctx.newPage();
    page.on('pageerror', e => t.errors.push(String(e))); page.on('console', m => { if (m.type() === 'error') t.errors.push(m.text()); });
    let enrolled = false, seed = 0;
    // an entrance examination can be failed; a new life is tried then, as a player would
    while (!enrolled && seed < 8) {
      if (spawnSync('npx', ['vite-node', 'scripts/make-career-save.ts', '--', String(++seed), SAVE], { stdio: 'inherit' }).status !== 0) process.exit(2);
      await page.goto('http://localhost:4210/?test=1'); await sleep(500);
      await page.evaluate(x => localStorage.setItem('arcane-life:run:v2:auto', x), readFileSync(SAVE, 'utf8'));
      await page.reload(); await sleep(700); await page.getByRole('button', { name: /Continue/ }).click(); await sleep(600);
      await action(page, 'Sit the entrance exam');
      const pick = page.getByRole('button', { name: /Ossuary/ });
      if (await pick.count()) await press(pick);
      await sleep(300);
      while (await sheetOpen(page)) await answer(page);
      enrolled = !!(await run(page)).sys.institutions.academy;
    }
    check(`${T} admitted by the entrance examination`, enrolled);
    let terms = 0, exams = 0, breaks = 0, reloads = 0, stuck = 0, last = '', shot = new Set();
    const snap = async (name) => { if (shot.has(name)) return; shot.add(name); await page.screenshot({ path: `${OUT}/${orient}_${name}.png` }); };
    for (let step = 0; step < 2500; step++) {
      const r = await run(page);
      const e = r.sys.institutions.academy;
      if (r.status !== 'active' || !e) break;
      const now = JSON.stringify([r.clock, r.pending?.id, !!r.pending?.result, r.queue.length, e.credits, r.sys.institutions.campus.term]);
      stuck = now === last ? stuck + 1 : 0; last = now;
      if (stuck > 12) { if (process.env.DBG) console.log(await page.locator('body').innerText()); break; }
      if (await sheetOpen(page)) {
        if (/^oss_ex_/.test(r.pending?.id ?? '') && !r.pending.result) { exams++; await snap(`exam_year${e.year}`); }
        if (/^oss_cap_/.test(r.pending?.id ?? '')) await snap('capstone');
        if (step % 41 === 7) { await page.reload(); await sleep(700); await press(page.getByRole('button', { name: /Continue/ })); await sleep(500); reloads++; continue; }
        await answer(page); continue;
      }
      const entry = page.getByRole('button', { name: 'Academy life' });
      if (!(await entry.count())) { await back(page); continue; }
      await press(entry);
      if (await enabled(item(page, /Go on with the term/))) { await press(item(page, /Go on with the term/)); continue; }
      if (await enabled(item(page, /Settle in until/))) { await press(item(page, /Settle in until/)); continue; }
      if (await item(page, /Live the term/).count()) {
        // the courses as listed (core first), then the pursuit left on study
        for (let k = 0; k < 8 && !(await enabled(item(page, /Live the term/))); k++) await press(item(page, / cr$/).nth(k));
        if (await enabled(item(page, /Live the term/))) { await snap(`plan_year${e.year}`); await press(item(page, /Live the term/)); terms++; continue; }
      }
      const stay = item(page, /open archive/);
      if (await enabled(stay)) { await press(stay); breaks++; await back(page).catch(() => {}); if (!(await sheetOpen(page))) await action(page, /Let the season pass/); continue; }
      await back(page);
      if (!(await action(page, /Let the season pass/))) stuck++;
    }
    let r = await run(page);
    const I = r.sys.institutions;
    check(`${T} four years were played to a degree`, I.graduated.includes('ossuary_athenaeum'), JSON.stringify({ status: r.status, e: I.academy, terms, exams, breaks }));
    check(`${T} terms, examinations, breaks and reloads happened along the way`, terms >= 9 && exams >= 16 && breaks >= 3 && reloads >= 2, JSON.stringify({ terms, exams, breaks, reloads }));
    console.log(`${T} terms ${terms}, examinations ${exams}, breaks ${breaks}, reloads ${reloads}, degree ${I.qualifications?.[0]?.rank}`);
    for (let i = 0; i < 6 && (await sheetOpen(page)); i++) await answer(page);
    await snap('after_degree');
    const turn = r.clock.turn;
    for (let i = 0; i < 24; i++) { if (await sheetOpen(page)) { await answer(page); continue; } if (!(await action(page, /Let the season pass/))) break; if ((await run(page)).clock.turn >= turn + 8) break; }
    r = await run(page);
    check(`${T} life goes on for two years after the degree`, r.status === 'active' && r.clock.turn >= turn + 8, JSON.stringify([turn, r.clock.turn, r.status]));
    check(`${T} the page fits`, (await fits(page)) === '', await fits(page));
    await snap('later');
    await ctx.close();
  }
} catch (e) { check('the run finished', false, e.stack); }
await t.done();
