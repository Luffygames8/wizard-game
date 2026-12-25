import { describe, it, expect, beforeAll } from 'vitest';
import { boot } from '../../core/boot';
import { actionMenu, advanceMinutes, ageYears, applyEffects, calendar, DAY, deserialize, doAction, HOUR, listActionOptions, newCtx, serialize, SEASON_MINUTES, type RunState } from '../../core';
import { morning } from '../morning/grown.test.helpers';
import { st } from './state';
import { judge, offersFor, openLetters, type Result } from './recruit';
import { inTerm } from './academylife';

beforeAll(() => { boot(); });
const clear = (s: RunState) => { s.pending = undefined; s.queue = []; };
const result = (over: Partial<Result> = {}): Result => ({ turn: 0, letters: { research: 'C', magic: 'B' }, place: 100, of: 50000, published: true, ...over });
const assessed = (s: RunState, r = result({ turn: s.clock.turn })) => { s.sys.assessment = { v: 1, results: [{ ...r, day: 0, composite: 50 }] }; return r; };
const act = (s: RunState, id: string, p?: Record<string, unknown>) => doAction(s, id, p);
const menu = (s: RunState, id: string) => actionMenu(s).find(a => a.id === id);

describe('recruitment', () => {
  it('asks more of each higher tier, offers only what can be taught from what was shown, and three at most', () => {
    const s = morning(3);
    expect(offersFor(s, result())).toEqual(['concordium_arcanum', 'ossuary_athenaeum', 'royal_arcanum']);
    expect(offersFor(s, result({ place: 3000 }))).toEqual(['ossuary_athenaeum', 'royal_arcanum']);
    expect(offersFor(s, result({ letters: { research: 'F', alchemy: 'E' }, place: 10000 }))).toEqual(['tidewright_college']);
    expect(offersFor(s, result({ place: 20000 }))).toEqual([]);
    expect(offersFor(s, result({ letters: { faith: 'S', exploration: 'S', research: 'F' } }))).toEqual([]);
  });
  it('judges each published sitting once, keeps an offer two years, and says so when there are none', () => {
    const s = morning(3); clear(s); assessed(s, result({ turn: s.clock.turn, letters: { research: 'E' }, place: 40000 }));
    judge(s);
    expect(openLetters(s)).toEqual([]); expect(s.pending?.id).toBe('rc_none');
    clear(s); judge(s); expect(s.pending).toBeUndefined();
    advanceMinutes(s, 8 * SEASON_MINUTES); clear(s); assessed(s, result({ turn: s.clock.turn })); judge(s);
    expect(openLetters(s)).toHaveLength(3); expect(s.pending?.id).toBe('rc_letters');
    s.clock.turn += 9; expect(openLetters(s)).toEqual([]);
  });
  it('takes a child to the academy with no charge, keeps the city and its roads closed, and brings them home', () => {
    const s = morning(3); clear(s); assessed(s); judge(s); clear(s);
    expect(listActionOptions(s, 'academy_set_out').map(o => (o.params as { academy: string }).academy)).toContain('royal_arcanum');
    expect(menu(s, 'academy_go_home')).toBeUndefined();
    const gold = s.gold, age = s.hero.ageSeasons;
    const r = act(s, 'academy_set_out', { academy: 'royal_arcanum' });
    expect(r.ok, r.msg).toBe(true);
    expect([s.location, s.gold, st(s).home, st(s).academy?.id]).toEqual(['aldermere', gold, 'millbrook', 'royal_arcanum']);
    expect(s.pending?.id).toBe('rc_arrival'); clear(s);
    expect(s.hero.ageSeasons).toBeGreaterThanOrEqual(age);
    for (const id of ['travel', 'explore', 'opening_go_home']) expect(menu(s, id)?.ok ?? false, id).toBe(false);
    expect(inTerm(s)).toBe(true);
    expect(act(s, 'academy_go_home').msg).toMatch(/in session/);
    const lecturer = listActionOptions(s, 'academy_lecture')[0].params as Record<string, unknown>;
    expect(act(s, 'academy_lecture', lecturer).ok).toBe(true); clear(s);
    const reload = deserialize(serialize(s, 0)); expect(reload).toEqual(s);
    expect(act(s, 'academy_request_leave', { seasons: 1 }).ok).toBe(true);
    expect(act(s, 'academy_go_home').ok).toBe(true); clear(s);
    expect(s.location).toBe('millbrook');
    const back = act(s, 'academy_travel_back'); expect(back.ok, back.msg).toBe(true);
    expect(s.location).toBe('aldermere'); expect(st(s).academy!.strikes).toBe(0);
  });
  it('keeps the place and its open record when the student grows up', () => {
    const s = morning(3); clear(s); assessed(s); judge(s); clear(s); act(s, 'academy_set_out', { academy: 'royal_arcanum' }); clear(s);
    while (ageYears(s) < 16) { advanceMinutes(s, SEASON_MINUTES); st(s).academy!.leaveUntil = s.clock.turn + 2; clear(s); }
    applyEffects(s, [{ op: 'grownDay' } as never], newCtx({ source: 'test' })); clear(s);
    expect(s.flags['grown:marked']).toBeDefined();
    expect(st(s).academy?.id).toBe('royal_arcanum');
    const open = s.hero.char!.education.filter(e => e.toTurn === undefined).map(e => e.place);
    expect(open).toEqual(['royal_arcanum']);
  });
  it('accepting nothing changes nothing: the schoolroom life goes on', () => {
    const s = morning(3); clear(s); assessed(s); judge(s); clear(s);
    advanceMinutes(s, DAY + (calendar(s).hour < 8 ? 0 : HOUR)); clear(s);
    expect([s.location, st(s).academy, s.flags['opening:short_steps']]).toEqual(['millbrook', undefined, expect.anything()]);
  });
  it('a child who leaves or is sent away is taken home', () => {
    const s = morning(3); clear(s); assessed(s); judge(s); clear(s); act(s, 'academy_set_out', { academy: 'royal_arcanum' }); clear(s);
    const r = act(s, 'academy_drop_out'); expect(r.ok, r.msg).toBe(true);
    expect(s.location).toBe('millbrook');
  });
});
