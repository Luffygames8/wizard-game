#!/usr/bin/env node
/**
 * S4 "Plan a Week" browser verification through VISIBLE controls only (touch emulation, portrait and landscape).
 *      node scripts/s4-verify.mjs [--no-build]
 */
import { open, ORIENTATIONS } from './lib/play.mjs';
const OUT = 'art/screens/s4';
const t = await open(OUT, 4200);
const { check, snap, walk, talk, choose, menu, hasEntry, enterByPad, teacher, seat, takeLesson, leaveSchool, waitUntil, flags, scene, reload, offerChoices, settle } = t;
const G = { stand: [19, 9], face: 'Move up', via: [[13, 7], [13, 10], [19, 10]] };
const row = (p, re) => p.getByRole('menuitem', { name: re }).click();
const plan = async p => { await menu(p, 'Plan your time'); await row(p, /Mornings/).catch(() => {}); };
try {
  for (const [orient, vp] of ORIENTATIONS) {
    const T = `[${orient}]`; const { ctx, page } = await t.start(vp);
    await walk(page, [19, 8]); await menu(page, 'Wait until the awakening'); await menu(page, 'Go home and sleep until morning');
    // S18: the plan is offered from the start (time may run on with nothing chosen); what it must not offer is an untried interest
    await menu(page, 'Plan your time');
    check(`${T} nothing untried can be planned`, (await page.getByRole('menuitem', { name: /Afternoons/ }).count()) === 0 && (await page.getByRole('menuitem', { name: /Let the time pass|Live the week/ }).count()) === 1);
    await page.getByRole('button', { name: 'Back' }).first().click(); await t.sleep(300); await page.getByRole('button', { name: 'Close menu' }).click(); await t.sleep(300);
    await enterByPad(page, [[18, 10], [13, 10]]); await teacher(page); await choose(page, /Just say hello/);
    await seat(page); await takeLesson(page); await choose(page, /No, not me/); await leaveSchool(page);
    await talk(page, G.stand, G.face, G.via); await choose(page, /Strange|Quiet/);
    await walk(page, [19, 10], [13, 10]); await waitUntil(page, 6); await walk(page, [22, 10], [13, 10]);
    let got = await talk(page, G.stand, G.face, G.via); if (got.startsWith('g_ack_')) { await choose(page, /Go on/); await talk(page, G.stand, G.face, G.via); }
    await choose(page, /lamp observance/); await choose(page, /Sit down/);
    await page.locator('.rpg-sheet-body [role=menuitem]').first().click(); await t.sleep(400); await page.getByRole('menuitem', { name: 'Continue' }).or(page.getByRole('button', { name: 'Continue' })).first().click(); await t.sleep(500);
    check(`${T} the plan appears`, await hasEntry(page, 'Plan your time'));
    await menu(page, 'Plan your time');
    await row(page, /Afternoons/); await page.screenshot({ path: `${OUT}/${orient}_1_plan.png` });
    const body = await page.locator('body').innerText(); check(`${T} lists the tried interest with its person`, /lamp observance/i.test(body) && /With /.test(body), body.slice(0, 500));
    const f0 = await flags(page); await row(page, /Live the week/); await t.sleep(900);
    check(`${T} the week stops for the third session`, (await scene(page)) === 'pr_rec_faith_3', `${await scene(page)}`); await settle(page, T, `${orient}_2_recognition`);
    await reload(page); check(`${T} the interruption survives a reload`, (await scene(page)) === 'pr_rec_faith_3', await scene(page));
    await choose(page, /still trying/);
    const gk = Object.keys(await flags(page)).find(k => /sessions:faith/.test(k)); check(`${T} sessions were shared`, (await flags(page))[gk] === 3, JSON.stringify([gk, (await flags(page))[gk], Object.keys(f0).length]));
    await menu(page, 'Plan your time'); await row(page, /Afternoons/); await page.screenshot({ path: `${OUT}/${orient}_3_plan_again.png` });
    await row(page, /Live the week/); await t.sleep(900);
    const v = await snap(page); check(`${T} a second week is lived`, v.panel === null && (await flags(page))[gk] > 3, `${(await flags(page))[gk]} ${v.scene}`);
    await page.screenshot({ path: `${OUT}/${orient}_4_after.png` });
    await ctx.close();
  }
} catch (e) { check('the run finished', false, e.stack); }
await t.done();
