/** S10: the World Awakening Assessment (docs/S10_SPEC.md). */
import { describe, it, expect } from 'vitest';
import { boot } from '../../core/boot';
import { actionView, advanceMinutes, calendar, choiceViews, choose, closeEvent, DAY, deserialize, doAction, HOUR, markPos, newRun, SCHOOL, serialize, type RunState } from '../../core';
import { metaFor } from '../../sim/sim';
import { morning } from '../morning/grown.test.helpers';
import { spatial } from '../spatial';
import { assessmentDay, assessmentState, composite, letterFor, mayEnter, skillScore, SKILLS, standing, visiting } from './index';

boot();
type S = RunState;
const clear = (s: S) => { s.pending = undefined; s.queue = []; };
const at = (s: S, hour: number) => advanceMinutes(s, ((hour - calendar(s).hour + 24) % 24) * HOUR);
const seat = (s: S) => { const p = markPos(SCHOOL.map, SCHOOL.seat)!; Object.assign(spatial(s)!, { map: SCHOOL.map, x: p.x + 1, y: p.y }); };
/** on to the first morning of the next sitting */
function toWindow(s: S) { do { clear(s); advanceMinutes(s, DAY); at(s, 8); } while (!visiting(s)); clear(s); }
const pickText = (s: S, re: RegExp) => { const c = choiceViews(s).find(c => re.test(c.text))!; expect(c, `${s.pending?.id}: ${re}`).toBeTruthy(); choose(s, c.index); closeEvent(s); };
function child(seed = 3) { const s = morning(seed); s.flags['assessment:news'] = true; return s; }
function sitIt(s: S, first = /Herbs/, how = /Steadily/) {
  seat(s); expect(doAction(s, 'assessment_sit').msg).toBe('You take your place.'); pickText(s, first); pickText(s, /No, that is all/); pickText(s, how);
}

describe('the World Awakening Assessment', () => {
  it('comes the season after the notice, for a fortnight, and only to those who awakened', () => {
    const s = child(); expect(visiting(s)).toBe(false); expect(actionView(s, 'assessment_sit').why).toBe('hidden');
    toWindow(s); expect(calendar(s).dayOfSeason).toBeGreaterThanOrEqual(45); expect(mayEnter(s)).toBe(true);
    assessmentDay(s); expect(s.pending?.id).toBe('as_window'); clear(s); assessmentDay(s); expect(s.pending).toBeUndefined();
    const o = newRun({ seed: 2, mode: 'custom', race: 'human', startAge: 10 }, metaFor('all')); o.flags['assessment:news'] = true; expect(mayEnter(o)).toBe(false); expect(o.sys.assessment).toBeUndefined();
  });
  it('is sat at the seat in the morning, costs nothing, pays nothing and takes six hours', () => {
    const s = child(); toWindow(s); expect(actionView(s, 'assessment_sit').why).toContain('seat');
    seat(s); const gold = (s.gold = 0), xp = s.hero.char.xp, hour = calendar(s).hour; sitIt(s);
    expect(s.gold).toBe(gold); expect(s.hero.char.xp).toBe(xp); expect(calendar(s).hour).toBe(hour + 6);
    const r = assessmentState(s).results[0]; expect(Object.keys(r.letters).sort()).toEqual(['alchemy', 'research']); expect(r.published).toBe(false);
    expect(s.flags['assess:first']).toBeUndefined(); expect(actionView(s, 'assessment_sit').why).toBe('hidden');
  });
  it('publishes a fortnight later, and may be sat again after two years, not before', () => {
    const s = child(); toWindow(s); sitIt(s); const r = () => assessmentState(s).results[0];
    clear(s); advanceMinutes(s, 10 * DAY); at(s, 8); assessmentDay(s); expect(r().published).toBe(false);
    advanceMinutes(s, 5 * DAY); at(s, 8); clear(s); assessmentDay(s); expect(r().published).toBe(true); expect(s.pending?.id).toBe('as_results');
    const nextSummer = () => { const t = s.clock.turn; do toWindow(s); while (s.clock.turn === t); };
    nextSummer(); expect(mayEnter(s)).toBe(false); nextSummer(); expect(mayEnter(s)).toBe(true); sitIt(s); expect(assessmentState(s).results).toHaveLength(2);
    expect(assessmentState(s).results[0]).toEqual(r());
  });
  it('a missed visit simply means next summer, and a grown late comer is treated the same', () => {
    const s = child(); toWindow(s); for (let i = 0; i < 24; i++) { clear(s); advanceMinutes(s, 90 * DAY); }
    expect(s.hero.ageSeasons).toBeGreaterThanOrEqual(64); toWindow(s); expect(mayEnter(s)).toBe(true); sitIt(s); expect(assessmentState(s).results).toHaveLength(1);
  });
  it('a reload gives the same result and no other stream moves', () => {
    const a = child(); toWindow(a); seat(a); const b = deserialize(serialize(a, 0)); const rng = a.rng;
    sitIt(a, /Animals/, /Ambitiously/); sitIt(b, /Animals/, /Ambitiously/);
    expect(assessmentState(a).results).toEqual(assessmentState(b).results); expect(a.rng).toBe(rng);
  });
  it('talent is never read, practice and attributes are, and a better score never ranks lower', () => {
    const a = child(), b = child(); for (const d of SKILLS) { a.hero.char.talent[d] = 0; b.hero.char.talent[d] = 6; }
    for (const d of SKILLS) expect(skillScore(a, d, 5, 'steady')).toBe(skillScore(b, d, 5, 'steady'));
    const before = skillScore(a, 'alchemy', 5, 'steady'); (a.sys.childhood as { practice: Record<string, number> }).practice.alchemy = 200; expect(skillScore(a, 'alchemy', 5, 'steady')).toBeGreaterThan(before + 20);
    let last = Infinity; for (let score = 0; score <= 100; score += 0.5) { const p = standing(a, 1, 0, score).place; expect(p).toBeLessThanOrEqual(last); last = p; }
    expect(standing(a, 1, 0, 33.3)).toEqual(standing(a, 1, 0, 33.3)); expect(composite([10, 40])).toBe(23);
    expect([0, 10, 22, 36, 50, 64, 78].map(letterFor)).toEqual(['F', 'E', 'D', 'C', 'B', 'A', 'S']);
  });
  it('a planned week stops when the examiners come', () => {
    const s = child(); s.flags['morning:met'] = true; s.flags['morning:lesson'] = true; toWindow(s);
    delete s.flags[`assessment:called:${s.clock.turn}`]; at(s, 6);
    const r = doAction(s, 'child_week', { lesson: true }); expect(r.ok, r.msg).toBe(true); expect(s.pending?.id).toBe('as_window');
  });
  it('a week planned again while they are still here hands the child back once more, and only once', () => {
    const s = child(); s.flags['morning:met'] = true; s.flags['morning:lesson'] = true; toWindow(s);
    delete s.flags[`assessment:called:${s.clock.turn}`]; at(s, 6);
    doAction(s, 'child_week', { lesson: true }); clear(s);
    const again = doAction(s, 'child_week', { lesson: true }); expect(again.msg).toContain('examiners are still in town'); expect(s.pending).toBeUndefined();
    expect(doAction(s, 'child_week', { lesson: true }).msg).not.toContain('examiners');
  });
});
