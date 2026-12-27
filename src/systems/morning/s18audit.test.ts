/** Regressions from the S18 audit: a held debt is announced and payable; a calling taken early is a coming of age; the routine stops for an academy's deadline. */
import { expect, it } from 'vitest';
import { activityView, ageYears, doAction } from '../../core';
import { ensureBoot, metaFor } from '../../sim/sim';
import { lesson, meetGuardian, meetTeacher, newChild, settle, tryInterest } from '../../sim/childDriver';
import { releaseKit } from '../../core/opening';
import { markDue, recruiting } from '../institutions/intake';
import { routineOpen } from './week';

ensureBoot();
const child = () => { const s = newChild(4242, 'peasant', metaFor('all')); meetTeacher(s); meetGuardian(s); lesson(s); tryInterest(s, 'research'); settle(s); return s; };

it('a debt held through childhood is named in the log when it is handed over, and can be repaid', () => {
  const s = child(); s.sys.openingKit = [{ op: 'debt', amount: 80 }];
  releaseKit(s);
  expect(s.debt.amount).toBe(80);
  expect(s.log.some(e => e.tone === 'bad' && /80 gold/.test(e.text) && /repay/i.test(e.text))).toBe(true);
});

it('choosing a calling before the scene settles coming of age, so career entries are not lost', () => {
  const s = child(); s.hero.ageSeasons = 16 * 4; s.flags['opening:short_steps'] = true;
  expect(ageYears(s)).toBe(16);
  expect(doAction(s, 'come_of_age', { profession: 'blacksmith' }).ok).toBe(true);
  expect(s.flags['grown:marked']).toBeTruthy();
  expect(s.flags['opening:short_steps']).toBeUndefined();
});

it('the routine stops once when a trial has not been sent and the academy is about to decide', () => {
  const s = child(); expect(routineOpen(s)).toBe(true);
  s.flags['recruit:due'] = 'trial:skald_dojo';
  expect(doAction(s, 'child_routine', { lesson: false, until: 'something' }).msg).toMatch(/^A week passes\./);
  settle(s);
  expect(doAction(s, 'child_routine', { lesson: false, until: 'season' }).msg).not.toMatch(/stop waiting/);
});

it('an outstanding trial is flagged and said once', () => {
  const s = child(); const R = recruiting(s);
  for (let t = 0; t < 4; t++) { R.apps = {}; s.clock.turn += 1; R.apps.skald_dojo = { turn: s.clock.turn } as never; markDue(s); if (s.flags['recruit:due']) break; }
  expect(s.flags['recruit:due']).toBe('trial:skald_dojo');
  const said = s.log.filter(e => /have not sent your trial/.test(e.text)).length; markDue(s);
  expect(said).toBe(1);
  expect(s.log.filter(e => /have not sent your trial/.test(e.text)).length).toBe(1);
});

it('the debt is in the Activity Log the player can read, on the ordinary road to sixteen', () => {
  const s = child(); s.sys.openingKit = [{ op: 'debt', amount: 80 }]; s.hero.ageSeasons = 16 * 4;
  expect(doAction(s, 'come_of_age', { profession: 'blacksmith' }).ok).toBe(true);
  expect(activityView(s).some(e => /80 gold/.test(e.x))).toBe(true);
});
