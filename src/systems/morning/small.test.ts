/** S5 "Small Events" (docs/S5_SPEC.md): eligibility, once each, one a week, its own stream, household variants and the planned week. */
import { describe, it, expect } from 'vitest';
import { boot } from '../../core/boot';
import { advanceMinutes, calendar, choiceViews, choose, closeEvent, deserialize, doAction, find, HOUR, serialize, DAY, type RunState } from '../../core';
import { metaFor } from '../../sim/sim';
import { newOpeningRun } from '../awakening';
import { ensureSpatial, spatial } from '../spatial';
import { eligible, MOMENTS, smallDay } from './small';
import { guardianId, teacherId } from './index';

boot();
const META = metaFor('all');
type S = RunState;
const finish = (s: S) => { if (s.pending?.result) closeEvent(s); };
const clear = (s: S) => { while (s.pending) { choose(s, choiceViews(s).slice(-1)[0].index); finish(s); } };
const at = (s: S, x: number, y: number) => { ensureSpatial(s); const t = spatial(s)!; t.map = 'millbrook'; t.x = x; t.y = y; };
const until = (s: S, hour: number) => advanceMinutes(s, ((hour - calendar(s).hour + 24) % 24) * HOUR);
function morning(family?: string, seed = 4242) {
  const s = newOpeningRun({ seed, family }, META); at(s, 7, 18);
  expect(doAction(s, 'opening_wait_awakening').ok).toBe(true); expect(doAction(s, 'opening_go_home').ok).toBe(true); until(s, 10);
  s.flags['morning:met'] = true; return s;
}
/** live on, one week at a time, calling the morning check, and record what arrives */
function weeks(s: S, n: number) {
  const seen: string[] = [];
  for (let i = 0; i < n; i++) { advanceMinutes(s, 7 * DAY); until(s, 8); smallDay(s); if (s.pending) { seen.push(s.pending.id); clear(s); } }
  return seen;
}

describe('small moments', () => {
  it('every moment has a scene whose choices give closeness, a memory or a leaning, and nothing else', () => {
    expect(MOMENTS.filter(m => m.age === undefined)).toHaveLength(13);   // the first year's; the older ones are covered in years.test.ts
    for (const m of MOMENTS.filter(m => !m.recall)) {
      const e = find('event', m.id)!; expect(e.choices.length, m.id).toBeGreaterThanOrEqual(2);
      for (const c of e.choices) for (const o of c.outcomes as { effects?: { op: string }[] }[]) for (const fx of o.effects ?? []) expect(['routineRel', 'remember', 'temper', 'temperPath'], m.id).toContain(fx.op);
    }
  });
  it('arrives at most once a week, never twice, and fits the household', () => {
    const poor = weeks(morning('destitute'), 30), rich = weeks(morning('burgher'), 30);
    for (const list of [poor, rich]) { expect(list.length).toBeGreaterThan(0); expect(new Set(list).size).toBe(list.length); }
    expect(poor).not.toContain('sm_boots'); expect(rich).not.toContain('sm_loaf'); expect(rich).not.toContain('sm_roof');
    const s = morning(); advanceMinutes(s, 7 * DAY); until(s, 8); smallDay(s); clear(s); const flags = JSON.stringify(s.flags); smallDay(s); expect(s.pending).toBeFalsy(); expect(JSON.stringify(s.flags)).toBe(flags);
  });
  it('is not eligible before its condition, or without its person', () => {
    const s = morning(); const ids = () => eligible(s).map(m => m.id);
    expect(ids()).not.toContain('sm_ink'); expect(ids()).not.toContain('sm_wheel'); expect(ids()).not.toContain('sm_oil'); expect(ids()).not.toContain('sm_asked');
    s.flags['morning:lesson'] = true; s.flags['know:hl_miller_odo:mem:odo_weigh'] = 'x'; s.flags[`know:${guardianId(s)}:sessions:faith`] = 1;
    // a session the teacher never saw is not theirs to ask about (corrected after the S5 audit)
    expect(ids()).not.toContain('sm_asked'); s.flags[`know:${teacherId(s)}:sessions:research`] = 1;
    expect(ids()).toEqual(expect.arrayContaining(['sm_ink', 'sm_wheel', 'sm_oil', 'sm_asked']));
    s.npcs.hl_miller_odo.alive = false; s.npcs[teacherId(s)!].alive = false; expect(ids()).not.toContain('sm_wheel'); expect(ids()).not.toContain('sm_ink');
  });
  it('is the same after a reload and moves no other stream', () => {
    for (let seed = 1; seed < 10; seed++) {
      const a = morning(undefined, seed); advanceMinutes(a, 7 * DAY); until(a, 8); const b = deserialize(serialize(a, 0)); const rng = a.rng;
      smallDay(a); smallDay(b); expect(a.pending?.id).toBe(b.pending?.id); expect(a.rng).toBe(rng);
    }
  });
  it('stays away at night, while something waits, and from grown heroes', () => {
    for (let seed = 1; seed < 15; seed++) {
      const s = morning(undefined, seed); advanceMinutes(s, 7 * DAY);
      until(s, 22); smallDay(s); expect(s.pending).toBeFalsy();
      until(s, 8); s.queue.push('sm_rain'); smallDay(s); expect(s.pending).toBeFalsy(); s.queue.pop();
      s.hero.ageSeasons = 64; smallDay(s); expect(s.pending).toBeFalsy();
    }
  });
  it('does not arrive at noon, nor on the morning of the notice', () => {
    for (let seed = 1; seed < 15; seed++) {
      const s = morning(undefined, seed); advanceMinutes(s, 7 * DAY); until(s, 13); smallDay(s); expect(s.pending).toBeFalsy(); expect(s.flags['small:week']).toBeUndefined();
      until(s, 8); s.flags['assessment:day'] = calendar(s).dayOfSeason + s.clock.turn * 1000; smallDay(s); expect(s.pending).toBeFalsy();
    }
  });
  it('arrives on waking by hand, and stops a planned week that then goes on', () => {
    let byHand = 0, stopped = 0;
    for (let seed = 1; seed < 25 && !(byHand && stopped); seed++) {
      const s = morning(undefined, seed); advanceMinutes(s, 7 * DAY); until(s, 22); expect(doAction(s, 'opening_go_home').ok).toBe(true); if (s.pending?.id.startsWith('sm_')) byHand++;
      const w = morning(undefined, seed); w.flags['morning:lesson'] = true; advanceMinutes(w, 7 * DAY); until(w, 6);
      const r = doAction(w, 'child_week', { lesson: true }); expect(r.ok, r.msg).toBe(true);
      if (w.pending?.id.startsWith('sm_')) { stopped++; expect(r.msg).toContain('Something is waiting'); clear(w); expect(doAction(w, 'child_week', { lesson: true }).ok).toBe(true); }
    }
    expect(byHand).toBeGreaterThan(0); expect(stopped).toBeGreaterThan(0);
  });
});
