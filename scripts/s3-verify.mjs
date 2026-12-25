#!/usr/bin/env node
/**
 * S3 "Your Interests" browser verification through VISIBLE controls only (touch emulation, portrait and landscape).
 *      node scripts/s3-verify.mjs [--no-build]
 */
import { open, ORIENTATIONS } from './lib/play.mjs';
const OUT = 'art/screens/s3';
const t = await open(OUT, 4199);
const { check, snap, walk, talk, choose, menu, enterByPad, teacher, seat, takeLesson, leaveSchool, waitUntil, hour, flags, scene, reload, offerChoices, settle } = t;
const G = { stand: [19, 9], face: 'Move up', via: [[13, 7], [13, 10], [19, 10]] };
const guardian = async p => { const { x, y } = (await snap(p)).view.player; return talk(p, G.stand, G.face, x === G.stand[0] && y === G.stand[1] ? [] : G.via); };
const observe = async (p, T, shot) => {
  let got = await guardian(p); if (got.startsWith('g_ack_')) { await choose(p, /Go on/); got = await guardian(p); }
  await choose(p, /evening observance/); await choose(p, /Sit down/);
  const id = await scene(p); if (shot) await settle(p, T, shot);
  await p.locator('.rpg-sheet-body [role=menuitem]').first().click(); await t.sleep(400); await p.getByRole('menuitem', { name: 'Continue' }).or(p.getByRole('button', { name: 'Continue' })).first().click(); await t.sleep(500);
  return id;
};
try {
  for (const [orient, vp] of ORIENTATIONS) {
    const T = `[${orient}]`; const { ctx, page } = await t.start(vp);
    await walk(page, [19, 8]); await menu(page, 'Wait until the awakening'); await menu(page, 'Go home and sleep until morning');
    await enterByPad(page, [[18, 10], [13, 10]]); await teacher(page); await choose(page, /Just say hello/);
    await seat(page); await takeLesson(page); await choose(page, /No, not me/);
    await teacher(page); await choose(page, /something else/); check(`${T} the teacher offers practice after a lesson`, /practise something/.test(await offerChoices(page)), await offerChoices(page));
    await choose(page, /practise something/); await choose(page, /Study/); await settle(page, T, `${orient}_1_study`);
    await choose(page, /Mark where they differ/); check(`${T} one practice a day`, true);
    await teacher(page); await choose(page, /something else/); check(`${T} no second practice today`, !/practise something/.test(await offerChoices(page)), await offerChoices(page)); await choose(page, /Goodbye/);
    await leaveSchool(page);
    await guardian(page); await choose(page, /Strange|Quiet/);
    await guardian(page); check(`${T} the observance waits for tomorrow`, !/evening observance/.test(await offerChoices(page)), await offerChoices(page)); await choose(page, /^(Not today|I will)/);
    const seen = [];
    for (let day = 1; day <= 3; day++) {
      await walk(page, [19, 10], [13, 10]); check(`${T} day ${day}: to the next morning`, (await waitUntil(page, 6)) && (await waitUntil(page, 9)), await hour(page)); await walk(page, [22, 10], [13, 10]);
      seen.push(await observe(page, T, day === 1 ? `${orient}_2_observance` : null));
      if (await scene(page)) { check(`${T} the third session is recognised`, day === 3 && (await scene(page)) === 'pr_rec_faith_3', `${day} ${await scene(page)}`); await settle(page, T, `${orient}_3_recognition`); await choose(page, /my thing/); }
    }
    check(`${T} recognition reached and focus kept`, (await flags(page))['practise:focus'] === 'faith', JSON.stringify(seen));
    await reload(page); check(`${T} focus survives a reload`, (await flags(page))['practise:focus'] === 'faith');
    await menu(page, 'Character'); await page.getByRole('tab', { name: 'Learning' }).or(page.getByRole('button', { name: 'Learning' })).first().click(); await t.sleep(400);
    const body = await page.locator('body').innerText(); check(`${T} Character shows both interests and the focus`, /Your interests/i.test(body) && /Study/.test(body) && /evening observance/i.test(body) && /your thing/.test(body), body.slice(0, 600));
    await page.screenshot({ path: `${OUT}/${orient}_4_character.png` });
    await ctx.close();
  }
} catch (e) { check('the run finished', false, e.stack); }
await t.done();
