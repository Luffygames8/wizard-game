/** S13 campus life: whole careers at the Ossuary played through real actions, and the ways they can be interrupted. */
import { describe, expect, it } from 'vitest';
import { boot } from '../../core/boot';
import { newRun } from '../../core/run';
import { doAction } from '../../core/actions';
import { applyEffects, newCtx } from '../../core/effects';
import { choose, choiceViews, closeEvent } from '../../core/events';
import { endSeason } from '../../core/clock';
import { serialize, deserialize } from '../../core/save';
import { all, get } from '../../core';
import type { RunState } from '../../core/state';
import { st } from './state';
import { inTerm } from './academylife';
import { campusOf, campusDef } from './campus';
import { openParts, planProblem, coursesWanted } from './term';

boot();
const ID = 'ossuary_athenaeum';
export const student = (seed = 1, age = 16, wit = 30) => {
  const s = newRun({ mode: 'custom', seed, startAge: age, class: 'wizard', race: 'human' });
  for (const a of ['intellect', 'willpower', 'charisma'] as const) s.hero.attrs[a] = wit;
  applyEffects(s, [{ op: 'enroll', academy: ID }], newCtx());
  s.location = 'duskhallow';
  return s;
};
export const well = (s: RunState) => { for (const id of ['health', 'stamina', 'sanity']) if (s.res[id]) s.res[id].cur = s.res[id].max; };
export interface Plan { path?: string; pursuit?: string; pick?: (s: RunState) => number; reload?: boolean }
export const answer = (s: RunState, pick?: (s: RunState) => number) => {
  if (s.pending!.result) { closeEvent(s); return; }
  const open = choiceViews(s).filter(v => v.enabled);
  choose(s, pick ? pick(s) : open[0].index);
};
export function courses(s: RunState, path = 'scholarship') {
  const open = openParts(s);
  const rank = (o: { path: string; part: number }) => (o.path === 'core' ? 0 : o.path === path ? 1 : 3) + (o.part === 2 ? 1.5 : 0);
  const sorted = [...open].sort((a, b) => rank(a) - rank(b)), out: string[] = [];
  let outside = 0;
  for (const o of sorted) { if (out.length >= coursesWanted(s)) break; if (o.path !== 'core' && o.path !== path && outside++) continue; out.push(o.id); }
  return out;
}
/** Play until the academy is over or the budget runs out. Returns the state (a reload replaces it). */
export function career(s: RunState, plan: Plan = {}, stop: (s: RunState) => boolean = () => false, budget = 600) {
  for (let i = 0; i < budget; i++) {
    if (s.status !== 'active' || !st(s).academy || stop(s)) break;
    well(s);
    if (plan.reload && i % 3 === 0) s = deserialize(serialize(s));
    if (s.pending) { answer(s, plan.pick); continue; }
    const path = plan.path ?? 'scholarship', C = campusOf(s);
    if (C && C.path !== path) doAction(s, 'campus_change_path', { path });
    // the first year's preparation for a change of path is one course of the other path
    let chosen = courses(s, C?.path);
    if (C && C.path !== path && (st(s).academy!.year ?? 1) >= 2) {
      const other = openParts(s).find(o => o.path === path);
      if (other && !chosen.includes(other.id)) chosen = [chosen[0], other.id].filter(Boolean);
    }
    if (inTerm(s) && doAction(s, 'campus_term', { courses: chosen, pursuit: plan.pursuit ?? 'library' }).ok) continue;
    if (s.pending || s.queue.length) continue;
    endSeason(s);
  }
  return s;
}
const graduated = (s: RunState) => !!s.flags[`graduated:${ID}`];

describe('a career at the Ossuary', () => {
  it('runs four years of terms, examinations and scenes to a degree', () => {
    const s = career(student());
    const C = campusOf(s)!;
    expect(graduated(s)).toBe(true);
    expect(st(s).academy).toBeUndefined();
    expect(Object.keys(C.crafts).length).toBeGreaterThan(0);
    expect(C.seen.length).toBeGreaterThanOrEqual(20);
    expect(C.left).toBe(true);
    expect(s.hero.ageSeasons / 4).toBeGreaterThanOrEqual(19);
    expect(s.hero.ageSeasons / 4).toBeLessThanOrEqual(21);
  });
  for (const path of ['remembrancers', 'archivists']) it(`can be taken along the path of the ${path}`, () => {
    const s = career(student(3), { path });
    expect(campusOf(s)!.path).toBe(path);
    expect(graduated(s)).toBe(true);
    expect(campusDef(ID)!.courses.filter(c => c.path === path && campusOf(s)!.crafts[c.craft] !== undefined).length).toBeGreaterThan(0);
  });
  it('reads the same after reloading at every stop', () => {
    const a = career(student(5)), b = career(student(5), { reload: true });
    const view = (s: RunState) => JSON.stringify([campusOf(s), s.flags[`graduated:${ID}`], s.clock.turn, s.rng]);
    expect(view(b)).toBe(view(a));
  });
  it('every examination and capstone has a way through that needs nothing', () => {
    for (const e of all('event').filter(e => e.decks.includes('campus'))) expect(e.choices.some(c => !c.show && !c.enable && !c.cost), e.id).toBe(true);
    for (const c of campusDef(ID)!.courses) expect(get('event', c.exam)).toBeTruthy();
    for (const x of campusDef(ID)!.scenes) expect(get('event', x.event), x.event).toBeTruthy();
    expect(planProblem(student(), ['nonsense', 'grammar_of_the_dead'], 'library')).toBeTruthy();
  });
});
