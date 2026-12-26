/**
 * S12.1: whole recruitment journeys with nothing but the actions and choices a player has (`childDriver`): the practice, the application and trial, the Assessment and its
 * publication, the invitation, the letter, the road and the desk. One journey sets talent by hand (marked), because an outstanding Assessment cannot be chosen.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { boot } from '../core/boot';
import { ageYears, character, doAction, listActionOptions, markPos, SCHOOL, type RunState } from '../core';
import { ensureSpatial, spatial } from '../systems/spatial';
import { assessmentState, visiting } from '../systems/assessment';
import { st } from '../systems/institutions/state';
import { openLetters, recruiting } from '../systems/institutions/intake';
import type { Disc } from '../systems/institutions/admission';
import { lesson, liveOneWeek, meetGuardian, meetTeacher, newChild, settle, waitTo } from './childDriver';
import { metaFor } from './sim';

beforeAll(() => { boot(); });

const optionsFor = (s: RunState, id: string, academy: string) => listActionOptions(s, id).filter(o => (o.params as { academy: string }).academy === academy);
function journey(seed: number, interest: Disc, academy: string, opts: { sit?: string; talent?: number; invited?: boolean } = {}) {
  const s = newChild(seed, 'peasant', metaFor('all'));
  if (opts.talent !== undefined) character(s).talent[interest] = opts.talent;   // synthetic: see above
  meetTeacher(s); meetGuardian(s); lesson(s);
  const seen = { applied: 0, trial: false, sat: false, published: false, invited: false, visits: 0 };
  let was = false;
  for (let week = 0; week < 500 && ageYears(s) < 16 && !openLetters(s).some(l => l.academy === academy); week++) {
    settle(s);
    if (recruiting(s).invited[academy] !== undefined) seen.invited = true;
    for (const o of optionsFor(s, 'academy_send_application', academy)) if (doAction(s, 'academy_send_application', o.params).ok) seen.applied++;
    const trial = optionsFor(s, 'academy_trial', academy)[0];
    if (trial && doAction(s, 'academy_trial', trial.params).ok) seen.trial = true;
    const now = visiting(s) && !!s.flags['assessment:news'];
    if (opts.sit && now && !was) {
      waitTo(s, 9); const seat = markPos(SCHOOL.map, SCHOOL.seat)!; ensureSpatial(s); Object.assign(spatial(s)!, { map: SCHOOL.map, x: seat.x + 1, y: seat.y });
      if (doAction(s, 'assessment_sit').ok) { settle(s, [opts.sit, 'No, that', 'Steadily']); seen.sat = true; }
    }
    was = now;
    if (assessmentState(s).results.some(r => r.published)) seen.published = true;
    for (const l of openLetters(s)) if (l.academy !== academy) doAction(s, 'academy_decline', { academy: l.academy });
    liveOneWeek(s, interest, true);
  }
  return { s, seen };
}
function takeUp(s: RunState, academy: string) {
  settle(s);
  const r = doAction(s, 'academy_set_out', { academy }); expect(r.ok, r.msg).toBe(true);
  expect(st(s).academy?.id).toBe(academy); settle(s);
  expect(openLetters(s).some(l => l.academy === academy)).toBe(false);
}
/** The first of a few seeds whose child is taken: admission is competitive, so no single seed is promised a place. */
function first(seeds: number[], run: (seed: number) => ReturnType<typeof journey>, academy: string) {
  for (const seed of seeds) { const j = run(seed); if (openLetters(j.s).some(l => l.academy === academy)) return j; }
  throw new Error(`no seed of ${seeds.join()} was offered a place at ${academy}`);
}
const SEEDS = [1000, 1001, 1002, 1003, 1004, 1005];

describe('complete recruitment journeys from real actions', () => {
  it('open academy: practise, apply, send the trial, receive the letter, travel, enrol', () => {
    const { s, seen } = first(SEEDS, seed => journey(seed, 'smithing', 'anvil_college'), 'anvil_college');
    expect(seen.applied).toBeGreaterThan(0); expect(seen.trial).toBe(true);
    takeUp(s, 'anvil_college');
  });
  it('side door: the lamp observance, a portfolio, the remembrancers, enrol', () => {
    const { s } = first(SEEDS, seed => journey(seed, 'faith', 'ossuary_athenaeum'), 'ossuary_athenaeum');
    expect(openLetters(s).find(l => l.academy === 'ossuary_athenaeum')?.door).toBe('remembrancers');
    takeUp(s, 'ossuary_athenaeum');
  });
  it('invitation: sit the Assessment, be published, be written to, apply, enrol', () => {
    const { s, seen } = first(SEEDS, seed => journey(seed, 'magic', 'concordium_arcanum', { sit: 'Quiet attention', talent: 6 }), 'concordium_arcanum');
    expect([seen.sat, seen.published, seen.invited]).toEqual([true, true, true]); expect(seen.applied).toBeGreaterThan(0);
    takeUp(s, 'concordium_arcanum');
  });
});
