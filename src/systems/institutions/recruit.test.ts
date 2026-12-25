import { describe, it, expect, beforeAll } from 'vitest';
import { boot } from '../../core/boot';
import { actionMenu, advanceMinutes, ageYears, applyEffects, calendar, DAY, deserialize, doAction, find, gainXp, openTrack, tracks, withoutProof, HOUR, listActionOptions, newCtx, serialize, SEASON_MINUTES, type RunState } from '../../core';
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
    s.clock.turn += 7; expect(openLetters(s)).toHaveLength(3);   // the eighth and last season
    s.clock.turn += 1; expect(openLetters(s)).toEqual([]);
  });
  it('never holds more than three live letters, even when a sitting is judged late', () => {
    const s = morning(3); clear(s); assessed(s, result({ turn: s.clock.turn })); s.clock.turn += 3; judge(s); clear(s);
    expect(openLetters(s)).toHaveLength(3);
    s.clock.turn += 5; assessed(s, result({ turn: s.clock.turn, letters: { research: 'F', martial: 'S', smithing: 'A' } })); judge(s);
    expect(openLetters(s).length).toBeLessThanOrEqual(3);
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
  it('a second place keeps the first home, and after it ends there is one journey back', () => {
    const s = morning(3); clear(s); assessed(s); judge(s); clear(s); act(s, 'academy_set_out', { academy: 'royal_arcanum' }); clear(s);
    st(s).academy = undefined; st(s).graduated.push('royal_arcanum');
    expect(act(s, 'academy_set_out', { academy: 'ossuary_athenaeum' }).ok).toBe(true); clear(s);
    expect(st(s).home).toBe('millbrook');
    st(s).academy = undefined;
    expect(act(s, 'academy_go_home').ok).toBe(true);
    expect([s.location, st(s).home]).toEqual(['millbrook', undefined]);
  });
  it('leave asked for late in a season does not turn the road back into an absence', () => {
    const s = morning(3); clear(s); assessed(s); judge(s); clear(s); act(s, 'academy_set_out', { academy: 'royal_arcanum' }); clear(s);
    advanceMinutes(s, SEASON_MINUTES - calendar(s).dayOfSeason * DAY + DAY); clear(s);
    advanceMinutes(s, 80 * DAY - calendar(s).dayOfSeason * DAY); clear(s);
    expect(act(s, 'academy_request_leave', { seasons: 1 }).ok).toBe(true);
    expect(act(s, 'academy_go_home').ok).toBe(true); clear(s);
    expect([st(s).academy!.absences ?? 0, st(s).academy!.strikes]).toEqual([0, 0]);
  });
  it('teaching without proof keeps the real season limit, for every discipline taught at an academy', () => {
    for (const [system, source] of [['magic', 'study'], ['smithing', 'mentor'], ['alchemy', 'mentor'], ['martial', 'master']]) {
      const s = morning(3); const key = `${system}:test`;
      openTrack(s, key, system); const t = tracks(s)[key];
      let total = 0; for (let i = 0; i < 30; i++) total += withoutProof(() => gainXp(s, key, 50, source)).gained;
      const cap = find('powerSystem', system)!.sources.find(x => x.id === source)!.seasonCap;
      expect(total, system).toBeLessThanOrEqual(cap); expect(total, system).toBeGreaterThan(0); expect(t.proofs ?? 0, system).toBe(0);
    }
    const s = morning(3); openTrack(s, 'smithing:test', 'smithing'); gainXp(s, 'smithing:test', 5, 'mentor');
    expect(tracks(s)['smithing:test'].proofs).toBe(1);
  });
});
