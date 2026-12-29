#!/usr/bin/env node
/**
 * S6 "News of the Assessment" browser verification through VISIBLE controls only (touch emulation, portrait and landscape).
 *      node scripts/s6-verify.mjs [--no-build]
 */
import { open, ORIENTATIONS } from './lib/play.mjs';
const OUT = 'art/screens/s6';
const t = await open(OUT, 4202);
const { check, walk, choose, menu, enterByPad, teacher, seat, takeLesson, leaveSchool, scene, reload, settle, offerChoices, flags } = t;
const G = { stand: [7, 19], face: 'Move up', via: [] };
const first = async p => { await p.locator('.rpg-sheet-body [role=menuitem]').first().click(); await t.sleep(400); { const c = p.getByRole('menuitem', { name: 'Continue' }).or(p.getByRole('button', { name: 'Continue' })).first(); if (await c.count()) await c.click(); } await t.sleep(500); };
try {
  for (const [orient, vp] of ORIENTATIONS) {
    const T = `[${orient}]`; const { ctx, page } = await t.start(vp);
    await walk(page, [7, 18]); await menu(page, 'Wait until the awakening'); await menu(page, 'Go home and sleep until morning');
    await enterByPad(page, [[18, 10], [13, 10]]); await teacher(page); await choose(page, /Just say hello/);
    await seat(page); await takeLesson(page); await choose(page, /No, not me/); await leaveSchool(page);
    let id, weeks = 0, others = 0;
    for (; weeks < 16 && id !== 'wa_news'; weeks++) {
      id = await scene(page);
      if (id && id !== 'wa_news') { others++; await first(page); }
      if (id !== 'wa_news') { await menu(page, 'Plan your time'); await page.getByRole('menuitem', { name: /Live the week/ }).click(); await t.sleep(900); id = await scene(page); }
    }
    check(`${T} the notice arrives in a planned week`, id === 'wa_news', `${id} after ${weeks} weeks, ${others} other moments`); await settle(page, T, `${orient}_1_notice`);
    await reload(page); check(`${T} it survives a reload`, (await scene(page)) === 'wa_news', await scene(page));
    await choose(page, /want to sit it/);
    await enterByPad(page, [[13, 10]]); let got = await teacher(page); if (/Talk about something else/.test(await offerChoices(page))) await choose(page, /something else/);
    check(`${T} the teacher can be asked`, /About the Assessment/.test(await offerChoices(page)), `${got} ${await offerChoices(page)}`); await settle(page, T, `${orient}_2_teacher`);
    await choose(page, /About the Assessment/); await settle(page, T, `${orient}_3_questions`); await choose(page, /What does it cost/); check(`${T} an answer is given`, (await scene(page)) === 'wa_q_cost'); await page.screenshot({ path: `${OUT}/${orient}_4_answer.png` });
    await choose(page, /Thank you/); check(`${T} and the talk ends`, !(await scene(page)), await scene(page));
    check(`${T} remembered`, (await flags(page))['assessment:news'] === true && (await flags(page))['assessment:feeling'] === 'eager');
    await menu(page, 'Character'); await page.getByRole('tab', { name: 'Learning' }).or(page.getByRole('button', { name: 'Learning' })).first().click(); await t.sleep(400);
    check(`${T} the Character page keeps it`, /World Awakening Assessment/.test(await page.locator('body').innerText())); await page.screenshot({ path: `${OUT}/${orient}_5_character.png` });
    await ctx.close();
  }
} catch (e) { check('the run finished', false, e.stack); }
await t.done();
