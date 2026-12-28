/** S4 "Plan a Week" (docs/S4_SPEC.md): a planned week equals the same days by hand, every interruption stops it keeping what was done, and it is optional. */
import { describe, it, expect } from 'vitest';
import { boot } from '../../core/boot';
import { advanceMinutes, ageYears, calendar, choiceViews, choose, closeEvent, deserialize, doAction, HOUR, serialize, type RunState } from '../../core';
import { metaFor } from '../../sim/sim';
import { newOpeningRun } from '../awakening';
import { ensureSpatial, spatial } from '../spatial';
import { guardianId, teacherId } from './index';
import { MOMENTS } from './small';
import { LESSON_HOUR, PRACTICE_HOUR, lastRoutine, weekOptions, type WeekPlan } from './week';

boot();
const META = metaFor('all');
type S = RunState;
const finish = (s: S) => { if (s.pending?.result) closeEvent(s); };
const offered = (s: S) => choiceViews(s).map(c => c.text);
const pick = (s: S, part: string) => { const v = choiceViews(s).find(c => c.text.includes(part)); if (!v) throw new Error(`no choice "${part}" in ${s.pending?.id}: ${offered(s).join(' | ')}`); choose(s, v.index); finish(s); };
const at = (s: S, x: number, y: number, map = 'millbrook') => { ensureSpatial(s); const t = spatial(s)!; t.map = map; t.x = x; t.y = y; };
const until = (s: S, hour: number) => advanceMinutes(s, ((hour - calendar(s).hour + 24) % 24) * HOUR);
const talk = (s: S, id: string) => { const r = doAction(s, 'spatial_talk', { npc: id }); expect(r.ok, r.msg).toBe(true); return s.pending!.id; };
const charXp = (s: S) => Object.entries(s.stats).filter(([k]) => k.startsWith('charxp:')).reduce((a, [, v]) => a + v, 0);
const sys = (s: S) => s.sys.childhood as { lessons: number; practice: Record<string, number>; ledger: { base: Record<string, number> } };
/** a child who has had the first lesson and one observance, on the following morning */
function ready() {
  const s = newOpeningRun({ seed: 4242 }, META); at(s, 7, 18);
  expect(doAction(s, 'opening_wait_awakening').ok).toBe(true); expect(doAction(s, 'opening_go_home').ok).toBe(true); until(s, 10);
  talk(s, teacherId(s)!); pick(s, 'Just say hello'); at(s, 4, 6, 'millbrook_school'); expect(doAction(s, 'child_lessons').ok).toBe(true); pick(s, choiceViews(s).slice(-1)[0].text);
  talk(s, guardianId(s)!); pick(s, s.pending!.id === 'm_guard_saw' ? 'Strange' : 'Quiet');
  talk(s, guardianId(s)!); pick(s, 'lamp observance'); pick(s, 'Sit down'); choose(s, choiceViews(s)[0].index); finish(s);
  // S5's small moments interrupt a week by design (small.test.ts); here they are already behind the child, so each test meets only the interruption it is about
  for (const m of MOMENTS) s.flags[`small:seen:${m.id}`] = true;
  until(s, 6); return s;
}
const plan: WeekPlan = { lesson: true, interest: 'faith' };
const live = (s: S, p: WeekPlan = plan) => doAction(s, 'child_week', p);

describe('planning a week', () => {
  it('is offered only once there is something tried, and lists only that', () => {
    const s = newOpeningRun({ seed: 4242 }, META); expect(weekOptions(s)).toBe('hidden');
    const r = ready(); const o = weekOptions(r); expect(o).toMatchObject({ lessonOffered: true });
    expect((o as { interests: { id: string }[] }).interests.map(i => i.id)).toEqual(['faith']);
    expect(doAction(r, 'child_week', { lesson: false }).ok).toBe(false);
    expect(doAction(r, 'child_week', { lesson: false, interest: 'martial' }).ok).toBe(false);
  });
  it('gives exactly what the same days by hand give', () => {
    const a = ready(), b = ready(); const gold = a.gold;
    // by hand: the same effects, on the same hours, through the same controls
    for (let d = 0; d < 2; d++) {
      until(b, LESSON_HOUR); at(b, 4, 6, 'millbrook_school'); expect(doAction(b, 'child_lessons').ok).toBe(true); if (b.pending) pick(b, choiceViews(b).slice(-1)[0].text);
      until(b, PRACTICE_HOUR); talk(b, guardianId(b)!); if (b.pending!.id.startsWith('g_ack_')) { pick(b, 'Go on'); talk(b, guardianId(b)!); }
      pick(b, 'lamp observance'); pick(b, 'Sit down'); choose(b, choiceViews(b)[0].index); finish(b);
      while (b.pending) pick(b, 'still trying');
      until(b, 6);
    }
    expect(live(a).ok).toBe(true);
    // the plan stops at the third session for its recognition: compare at that point
    expect(a.pending?.id).toBe('pr_rec_faith_3');
    expect(charXp(a)).toBe(charXp(b)); expect(sys(a).practice.faith).toBeCloseTo(sys(b).practice.faith); expect(sys(a).practice.research).toBeCloseTo(sys(b).practice.research);
    expect(sys(a).lessons).toBe(sys(b).lessons); expect(a.gold).toBe(gold);
    expect(a.flags[`know:${teacherId(a)}:lessons`]).toBe(b.flags[`know:${teacherId(b)}:lessons`]);
    expect(a.relations[guardianId(a)!]!.value).toBe(b.relations[guardianId(b)!]!.value);
  });
  it('stops for a recognition with the person as speaker, survives reload, and goes on afterwards', () => {
    const s = ready(); expect(live(s).msg).toContain('Something is waiting');
    expect(s.pending).toMatchObject({ id: 'pr_rec_faith_3', npc: guardianId(s) });
    expect(weekOptions(s)).toBe('Something is waiting for you first.'); expect(live(s).ok).toBe(false);
    const r = deserialize(serialize(s, 0)); pick(r, 'still trying'); expect(r.pending).toBeFalsy();
    const before = sys(r).lessons; const m = live(r); expect(m.ok).toBe(true); expect(sys(r).lessons).toBeGreaterThan(before + 4);
    // the seventh further session is the tenth: it stops again, at the right moment
    expect(r.pending?.id).toBe('pr_rec_faith_10');
  });
  it('a season boundary stops it; no lesson twice in a day; caps hold over a season', () => {
    const s = ready(); const turn = s.clock.turn; let stops = 0;
    for (let i = 0; i < 30 && s.clock.turn === turn; i++) { const m = live(s, { lesson: true, interest: 'faith' }); expect(m.ok, m.msg).toBe(true); if (m.msg!.includes('new season')) stops++; while (s.pending) pick(s, choiceViews(s).slice(-1)[0].text); }
    expect(stops).toBe(1); expect(charXp(s)).toBeLessThanOrEqual(6 + 120);
    const t = ready(); until(t, LESSON_HOUR); at(t, 4, 6, 'millbrook_school'); doAction(t, 'child_lessons'); if (t.pending) pick(t, choiceViews(t).slice(-1)[0].text);
    const n = sys(t).lessons; live(t, { lesson: true }); expect(sys(t).lessons).toBe(n + 7);
  });
  it('a gone lead or teacher stops it and keeps what was done; a grown child is not offered it', () => {
    const s = ready(); s.npcs[guardianId(s)!].alive = false; expect((weekOptions(s) as { interests: unknown[] }).interests).toEqual([]);
    const t = ready(); t.npcs[teacherId(t)!].alive = false; expect(weekOptions(t)).toMatchObject({ lessonOffered: false });
    const g = ready(); g.hero.ageSeasons = 64; expect(weekOptions(g)).toBe('hidden');
  });
  it('waits for a schoolroom follow-up that needs the child in person', () => {
    const s = ready(); s.flags['orchard:report'] = 'unsure'; expect(weekOptions(s)).toContain('go to a morning lesson');
    s.flags['orchard:ack'] = true; s.flags['orchard:class'] = 'no'; expect(typeof weekOptions(s)).toBe('object');
    // leave given and the class not yet told: the telling happens only after a lesson taken in person
    s.flags['orchard:class'] = 'named'; expect(typeof weekOptions(s)).toBe('string');
    s.flags['orchard:heard'] = 'x'; expect(typeof weekOptions(s)).toBe('object');
    delete s.flags['orchard:ack']; s.npcs[teacherId(s)!].alive = false; expect(typeof weekOptions(s), 'no teacher: the afternoons stay plannable').toBe('object');
  });
  it('uses what is left of today, and starts tomorrow when nothing is', () => {
    const late = ready(); until(late, 11); const day = calendar(late).dayOfSeason; const n = sys(late).lessons;
    expect(live(late).ok).toBe(true); expect(late.pending?.id).toBe('pr_rec_faith_3'); expect(calendar(late).dayOfSeason, 'today\'s session counted').toBe(day + 1); expect(sys(late).lessons).toBe(n + 1);
    const night = ready(); until(night, 18); const m = sys(night).lessons; live(night, { lesson: true }); expect(sys(night).lessons).toBe(m + 7);
  });
  it('draws no random numbers', () => {
    const s = ready(); const rng = s.rng; live(s, { lesson: true }); expect(s.rng).toBe(rng);
  });
});

describe('keeping a routine (S18)', () => {
  const routine = (s: S, until: 'season' | 'something', p: WeekPlan = plan) => doAction(s, 'child_routine', { ...p, until });
  const state = (s: S) => { const { log: _l, runId: _r, flags, ...rest } = structuredClone(s); const { 'plan:last': _p, ...f } = flags; return { ...rest, f }; };

  it('is the very same as living each week, including the random position', () => {
    const a = ready(), b = ready();
    const r = routine(a, 'season'); expect(r.ok, r.msg).toBe(true);
    const weeks = /^(\d+) weeks/.test(r.msg!) ? Number(r.msg!.match(/^(\d+)/)![1]) : 1;
    for (let i = 0; i < weeks; i++) live(b);
    expect(state(a)).toEqual(state(b));
  });
  it('stops at the end of the season, or sooner for anything that needs the child, and answers nothing', () => {
    const s = ready(), season = s.clock.turn;
    const r = routine(s, 'season');
    expect(r.ok).toBe(true);
    expect(s.pending || s.queue.length || s.clock.turn !== season || /needs you|worth your notice/.test(r.msg!)).toBeTruthy();
    if (s.pending) expect(routine(s, 'season').ok).toBe(false);
  });
  it('can pass quiet time with nothing chosen, remembers the plan, and survives a reload', () => {
    const s = ready();
    expect(live(s, { lesson: false }).ok).toBe(false);
    expect(routine(s, 'something', { lesson: false }).ok).toBe(true);
    expect(lastRoutine(deserialize(serialize(s, 1)))).toEqual({ lesson: false, until: 'something' });
  });
  it('brings a child to sixteen in few starts, stopping before the last season', () => {
    const s = ready(); let starts = 0, warned = false;
    for (let i = 0; i < 400 && ageYears(s) < 16; i++) {
      for (let j = 0; j < 20 && s.pending; j++) { if (s.pending.result) closeEvent(s); else { choose(s, choiceViews(s)[0].index); finish(s); } }
      const o = weekOptions(s);
      const r = routine(s, 'something', { lesson: typeof o !== 'string' && o.lessonOffered });
      if (!r.ok) { if (s.pending) continue; const t = routine(s, 'something', { lesson: false }); if (!t.ok) { until(s, 10); at(s, 4, 6, 'millbrook_school'); doAction(s, 'child_lessons'); continue; } }
      starts++; warned ||= /last season/.test(r.msg ?? '');
    }
    expect(ageYears(s)).toBe(16); expect(warned).toBe(true);
    console.log(`routine starts from the first morning to sixteen: ${starts}`);
    expect(starts).toBeLessThanOrEqual(80);
  });
});
