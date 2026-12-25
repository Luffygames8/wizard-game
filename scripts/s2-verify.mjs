#!/usr/bin/env node
/**
 * S2 "People of Millbrook" browser verification through VISIBLE controls only (touch emulation, portrait and landscape).
 *      node scripts/s2-verify.mjs [--no-build]
 */
import { open, ORIENTATIONS } from './lib/play.mjs';
const OUT = 'art/screens/s2';
const t = await open(OUT, 4198);
const { check, snap, walk, talk, choose, menu, enterByPad, teacher, seat, takeLesson, leaveSchool, waitUntil, hour, flags, scene, press, pressA, reload, offerChoices, settle, toOrchard, toTown, fromGateToSchool, closePanel } = t;
/** stand beside each person and face them */
const WHO = {
  odo: { stand: [15, 10], face: 'Move up', via: [[13, 10]] }, hollis: { stand: [12, 10], face: 'Move up', via: [[13, 10]] },
  wren: { stand: [21, 16], face: 'Move down', via: [[16, 11], [16, 16]] }, bramble: { stand: [10, 13], face: 'Move left', via: [[13, 11], [10, 11]] },
  guardian: { stand: [19, 9], face: 'Move up', via: [[13, 7], [13, 10], [19, 10]] },
};
const BACK = { odo: [[13, 10]], hollis: [[13, 10]], wren: [[16, 16], [16, 11], [13, 11]], bramble: [[10, 11], [13, 11]], guardian: [[19, 10], [13, 10]] };
const visit = async (p, who) => { const { x, y } = (await snap(p)).view.player, w = WHO[who]; return talk(p, w.stand, w.face, x === w.stand[0] && y === w.stand[1] ? [] : w.via); };
const leave = async (p, who) => { await walk(p, ...BACK[who]); };
const say = async (p, re) => choose(p, re);
try {
  for (const [orient, vp] of ORIENTATIONS) {
    const T = `[${orient}]`; const { ctx, page } = await t.start(vp);
    await walk(page, [19, 8]); await menu(page, 'Wait until the awakening'); await menu(page, 'Go home and sleep until morning');
    await enterByPad(page, [[18, 10], [13, 10]]); await teacher(page); await choose(page, /Just say hello/);
    await seat(page); await takeLesson(page); await choose(page, /No, not me/);
    // ---------------- the teacher, for a child who refused the orchard
    let got = await teacher(page); check(`${T} the refusal is still open to change`, got === 'm_teach_reconsider', got);
    await say(page, /something else/); check(`${T} and there is ordinary talk`, (await scene(page)) === 't_talk', await scene(page)); await settle(page, T, `${orient}_1_teacher`);
    await say(page, /question of my own/); await say(page, /bread/);
    await leaveSchool(page);
    // ---------------- the guardian: two ways to help
    got = await visit(page, 'guardian'); check(`${T} the guardian first speaks as before`, /^m_guard_(saw|unknown)$/.test(got), got); await choose(page, /Strange|Quiet/);
    got = await visit(page, 'guardian'); check(`${T} then offers help and news`, /Can I help at home.*How are things at home.*about my days/s.test(await offerChoices(page)), got); await settle(page, T, `${orient}_2_guardian`);
    await say(page, /How are things/); await say(page, /Tell me honestly/);
    await visit(page, 'guardian'); await say(page, /Can I help/); check(`${T} two ways to help`, /needs doing.*feeds us.*Not today/s.test(await offerChoices(page)), await offerChoices(page));
    const t0 = await hour(page); await say(page, /needs doing/); await settle(page, T, `${orient}_3_task`);
    await page.locator('.rpg-sheet-body [role=menuitem]').first().click(); await t.sleep(400); await page.getByRole('menuitem', { name: 'Continue' }).or(page.getByRole('button', { name: 'Continue' })).first().click(); await t.sleep(400);
    check(`${T} helping takes two hours`, (await hour(page)) === t0 + 2, `${t0} ${await hour(page)}`);
    await visit(page, 'guardian'); await say(page, /Can I help/); await say(page, /feeds us/); await settle(page, T, `${orient}_4_trade`);
    await page.locator('.rpg-sheet-body [role=menuitem]').first().click(); await t.sleep(400); await page.getByRole('menuitem', { name: 'Continue' }).or(page.getByRole('button', { name: 'Continue' })).first().click(); await t.sleep(400);
    await leave(page, 'guardian');
    // ---------------- the four adults
    for (const [who, offer, picks] of [['odo', /check a sack/, [/Tell the farmer/]], ['hollis', /frowning/, [/an hour each/]], ['wren', /two leaves/, [/Turn them over/, /grey-green/]], ['bramble', /Wait with him/, [/look somewhere else/]]]) {
      got = await visit(page, who); check(`${T} ${who} has their own talk`, got === `pa_${who}`, got); await settle(page, T, `${orient}_5_${who}`);
      await say(page, offer); for (const re of picks) { await say(page, re); }
      await leave(page, who);
    }
    const f = await flags(page); check(`${T} all four are remembered against their own id`, ['hl_miller_odo:mem:odo_weigh', 'hl_reeve_hollis:mem:hollis_race', 'hl_herbalist_wren:mem:wren_leaves', 'hl_tamer_bramble:mem:bramble_wait'].every(k => f[`know:${k}`]), JSON.stringify(Object.keys(f).filter(k => k.startsWith('know:'))));
    // ---------------- another day: recall, and the answer
    await walk(page, [13, 11]); check(`${T} waiting to the next morning`, (await waitUntil(page, 6)) && (await waitUntil(page, 9)), await hour(page)); await walk(page, [22, 10], [13, 10]);
    got = await visit(page, 'odo'); check(`${T} Odo brings up the sack`, got === 'pa_ack_odo_weigh_tell', got); await settle(page, T, `${orient}_6_recall`); await say(page, /See you/); await leave(page, 'odo');
    await reload(page);
    await enterByPad(page, [[13, 10]]); got = await teacher(page); await say(page, /something else/); await say(page, /Did you find out/); check(`${T} the teacher answers the question`, (await scene(page)) === 't_answer_bread', await scene(page)); await say(page, /Thank you/);
    await teacher(page); await say(page, /something else/); await say(page, /caught my interest/); await settle(page, T, `${orient}_7_interest`); await say(page, /Plants/);
    // ---------------- the orchard report, the longest screen
    await teacher(page); await say(page, /I want to find out/); await teacher(page); await say(page, /I am ready/); await leaveSchool(page);
    await walk(page, [13, 7], [13, 10]); check(`${T} to the orchard`, await toOrchard(page)); await walk(page, [6, 6], [5, 6]); await press(page, 'Move left'); await pressA(page); await choose(page, /last stones/); await toTown(page);
    await fromGateToSchool(page); got = await teacher(page); check(`${T} the report keeps every answer and adds ordinary talk`, got === 'o_report' && /Tell them that you awakened.*Talk about something else/s.test(await offerChoices(page)), got); await settle(page, T, `${orient}_8_report`);
    await say(page, /Not ready to say/); check(`${T} saying not ready simply ends`, !(await scene(page)), await scene(page));
    await ctx.close();
  }
} catch (e) { check('the run finished', false, e.stack); }
await t.done();
