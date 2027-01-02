#!/usr/bin/env node
/**
 * S5 "Small Events" browser verification through VISIBLE controls only (touch emulation, portrait and landscape).
 *      node scripts/s5-verify.mjs [--no-build]
 */
import { open, ORIENTATIONS } from './lib/play.mjs';
const OUT = 'art/screens/s5';
const t = await open(OUT, 4201);
const { check, walk, choose, menu, enterByPad, teacher, seat, takeLesson, leaveSchool, scene, reload, settle, snap } = t;
try {
  for (const [orient, vp] of ORIENTATIONS) {
    const T = `[${orient}]`; const { ctx, page } = await t.start(vp);
    await walk(page, [7, 18]); await menu(page, 'Wait until the awakening'); await menu(page, 'Go home and sleep until morning');
    await enterByPad(page, [[18, 10], [13, 10]]); await teacher(page); await choose(page, /Just say hello/);
    await seat(page); await takeLesson(page); await choose(page, /No, not me/); await leaveSchool(page);
    let id;
    for (let week = 0; week < 14 && !/^(sm|yr)_/.test(id ?? ''); week++) {   // a week brings one 40% of the time (small.ts): 6 tries missed about 1 run in 20
      await menu(page, 'Plan your time'); await page.getByRole('menuitem', { name: /Live the week/ }).click(); await t.sleep(900); id = await scene(page);
    }
    check(`${T} a small moment arrives in a planned week`, /^(sm|yr)_/.test(id ?? ''), `${id}`); await settle(page, T, `${orient}_1_moment`);
    await reload(page); check(`${T} it survives a reload`, (await scene(page)) === id, await scene(page));
    await page.locator('.rpg-sheet-body [role=menuitem]').first().click(); await t.sleep(400); await page.getByRole('menuitem', { name: 'Continue' }).or(page.getByRole('button', { name: 'Continue' })).first().click(); await t.sleep(500);
    check(`${T} the choice closes it`, !(await scene(page)), await scene(page));
    await menu(page, 'Plan your time'); await page.getByRole('menuitem', { name: /Live the week/ }).click(); await t.sleep(900);
    const v = await snap(page); check(`${T} the same moment does not come again`, v.scene !== id, `${v.scene}`);
    await ctx.close();
  }
} catch (e) { check('the run finished', false, e.stack); }
await t.done();
