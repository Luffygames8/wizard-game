#!/usr/bin/env node
/**
 * S13 browser verification: a student of the Ossuary plans a term, answers its scenes, sits both examinations and looks in on their year and room, through VISIBLE
 * controls, portrait and landscape, with a reload in the middle of the term.      node scripts/s13-verify.mjs [--no-build]
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { open, ORIENTATIONS } from './lib/play.mjs';
const OUT = 'art/screens/s13';
mkdirSync(OUT, { recursive: true });
const SAVE = `${process.env.TMPDIR ?? '/tmp'}/s13-campus-${process.pid}.json`;
if (spawnSync('npx', ['vite-node', 'scripts/make-campus-save.ts', '--', SAVE], { stdio: 'inherit' }).status !== 0) process.exit(2);
const t = await open(OUT, 4209);
const { check, sleep, fits } = t;
const run = p => p.evaluate(() => JSON.parse(localStorage.getItem('arcane-life:run:v2:auto')).run);
const click = async (p, name) => { await p.getByRole('menuitem', { name }).or(p.getByRole('button', { name })).first().click(); await sleep(600); };
/** answer whatever is open with its first available choice; false when nothing is */
const answer = async p => {
  const sheet = p.locator('.rpg-sheet-body');
  if ((await sheet.count()) === 0) return false;
  const next = sheet.getByRole('menuitem', { name: 'Continue' });
  if (await next.count()) await next.first().click(); else await sheet.locator('[role=menuitem]:not([aria-disabled])').first().click();
  await sleep(600); return true;
};
try {
  for (const [orient, vp] of ORIENTATIONS) {
    const T = `[${orient}]`;
    const ctx = await t.b.newContext({ ...t.devices['iPhone 13'], viewport: vp }); const page = await ctx.newPage();
    page.on('pageerror', e => t.errors.push(String(e))); page.on('console', m => { if (m.type() === 'error') t.errors.push(m.text()); });
    await page.goto('http://localhost:4209/?test=1'); await sleep(500);
    await page.evaluate(x => localStorage.setItem('arcane-life:run:v2:auto', x), readFileSync(SAVE, 'utf8'));
    await page.reload(); await sleep(700); await page.getByRole('button', { name: /Continue/ }).click(); await sleep(600);
    await click(page, 'Academy life');
    const first = await page.locator('body').innerText();
    check(`${T} the Academy page shows the year, path and credits`, /Year 1, first term/i.test(first) && /Scholarship/.test(first) && /0\/28 credits/.test(first), first.slice(0, 400));
    check(`${T} the term cannot start without courses`, (await page.getByRole('menuitem', { name: /Live the term/ }).getAttribute('aria-disabled')) === 'true');
    await click(page, /Grammar of the Dead/); await click(page, /Mortuary Rites/);
    await page.screenshot({ path: `${OUT}/${orient}_1_plan.png` });
    await click(page, /Live the term/);
    check(`${T} the term stops at a scene`, (await page.locator('.rpg-sheet-body').count()) === 1);
    check(`${T} the scene fits the screen`, (await fits(page)) === '');
    await page.screenshot({ path: `${OUT}/${orient}_2_scene.png` });
    await page.reload(); await sleep(700); await page.getByRole('button', { name: /Continue/ }).click(); await sleep(600);
    check(`${T} the scene is still there after a reload`, (await page.locator('.rpg-sheet-body').count()) === 1);
    let shotExam = false, steps = 0;
    while (steps++ < 40) {
      const r = await run(page);
      if (/^oss_ex_/.test(r.pending?.id ?? '') && !r.pending.result && !shotExam) { shotExam = true; await page.screenshot({ path: `${OUT}/${orient}_3_exam.png` }); }
      if (!(await answer(page))) break;
    }
    const r = await run(page), C = r.sys.institutions.campus, e = r.sys.institutions.academy;
    check(`${T} both examinations were played`, shotExam && C.seen.length >= 1 && !C.term && r.clock.turn >= 1, JSON.stringify({ term: C.term, turn: r.clock.turn }));
    check(`${T} the marks are recorded`, C.marks.length + C.resit.length === 2, JSON.stringify([C.marks, C.resit, e.passed]));
    await click(page, 'Academy life'); await click(page, 'Your year').catch(() => page.getByRole('tab', { name: 'Your year' }).click());
    const year = await page.locator('body').innerText();
    check(`${T} the year lists the students`, /Wen Abarrow/.test(year) && /Ilse Varrow/.test(year) && /Dell Marrow/.test(year), year.slice(0, 400));
    check(`${T} no number for regard is shown`, !/regard: ?\d/i.test(year));
    await page.screenshot({ path: `${OUT}/${orient}_4_year.png` });
    await page.getByRole('tab', { name: 'Your room' }).click(); await sleep(300);
    await page.screenshot({ path: `${OUT}/${orient}_5_room.png` });
    check(`${T} the page fits`, (await fits(page)) === '');
    await ctx.close();
  }
} catch (e) { check('the run finished', false, e.stack); }
await t.done();
