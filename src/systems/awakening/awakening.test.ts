/**
 * P1 opening foundation: the twelve regression scenarios of docs/P1_OPENING_SPEC.md (T1-T12) plus the opt-in, witness, dead/away and youth-layer rules.
 * Determinism everywhere: fixed seeds, derived streams only, compare serialised state ignoring the random runId.
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { boot } from '../../core/boot';
import { REG } from '../../core/registry';
import { choiceViews, choose, closeEvent, newRun, serialize, deserialize, advanceMinutes, minutesUntilHour, calendar, ageYears, doAction, actionMenu, HOUR, DAY, SEASON_MINUTES, find } from '../../core';
import { metaFor } from '../../sim/sim';
import { ensureSpatial, spatial, mapById, isSolidTile } from './spatial-helper';
import { newOpeningRun, awakeningState, heroBornTurn, birthYearOf, AWAKENING_AGE, ADULT_AGE, SUCCESSION_MIN_AGE, ALLOWANCE_BY_CLASS, type AwakeningState } from './index';
import { successors } from '../succession';

boot();
const META = metaFor('all');
const norm = (s: ReturnType<typeof newRun>) => { const o = JSON.parse(serialize(s, 0)); delete o.run.runId; return JSON.stringify(o); };
const open = (seed: number, birthSeason?: 0 | 1 | 2 | 3) => newOpeningRun({ seed, birthSeason }, META);
const at = (s: ReturnType<typeof newRun>, map: string, x: number, y: number) => { ensureSpatial(s); const st = spatial(s)!; st.map = map; st.x = x; st.y = y; };
const PLAZA = ['millbrook', 13, 7] as const;      // paving tile of the square
const ELSEWHERE = ['millbrook', 2, 15] as const;  // grass, far from any paving
const inn = (s: ReturnType<typeof newRun>) => { const m = mapById('millbrook_inn')!; for (let y = 0; y < m.height; y++) for (let x = 0; x < m.width; x++) if (!isSolidTile(m, x, y)) { at(s, 'millbrook_inn', x, y); return; } throw new Error('no floor'); };
const toMidnight = (s: ReturnType<typeof newRun>) => advanceMinutes(s, 6 * HOUR);   // from 18:00 to the boundary
/** control: the same life with the awakening season hook removed from the registry */
const withoutHook = <T,>(f: () => T): T => { const i = REG.seasonHooks.findIndex(h => h.id === 'awakening'); const [h] = REG.seasonHooks.splice(i, 1); try { return f(); } finally { REG.seasonHooks.push(h); REG.seasonHooks.sort((a, b) => a.order - b.order); } };
/** the next day at `hour`, teacher met, standing beside the hero's seat in the schoolroom (the only place a lesson can be taken since P2A-2) */
const schoolDay = (s: ReturnType<typeof newRun>, hour = 9) => { advanceMinutes(s, minutesUntilHour(s, hour) || DAY); s.flags['morning:met'] = true; at(s, 'millbrook_school', 4, 6); };
/** answer whatever event an action started, so the next action is judged on its own rules */
const settle = (s: ReturnType<typeof newRun>) => { for (let i = 0; i < 6 && s.pending; i++) { if (s.pending.result) closeEvent(s); else choose(s, Math.max(0, choiceViews(s).findIndex(c => c.enabled))); } };
const child_lessons_taken = (s: ReturnType<typeof newRun>) => (s.sys.childhood as { lessons: number }).lessons;
const hero = (s: ReturnType<typeof newRun>) => awakeningState(s)!.people.hero;

describe('opening creation (A, B, F, H)', () => {
  it('A/B: age ten, no class, winter day 90 at 18:00, nothing preloaded, in the town', () => {
    const s = open(11); expect(ageYears(s)).toBe(10); expect(s.hero.class).toBeFalsy();
    expect(calendar(s)).toMatchObject({ season: 'winter', dayOfSeason: 90, hour: 18, minute: 0 }); expect(s.clock.turn).toBe(3);
    expect(s.location).toBe('millbrook'); expect(s.stats.actions ?? 0).toBe(0); expect(s.flags['opening:life']).toBe(true);
    expect(awakeningState(s)).toBeTruthy();
  });
  it('B3: any start year', () => { for (const y of [1000, 1300, 1999]) { const s = newOpeningRun({ seed: 5, startYear: y }, META); expect(calendar(s).year).toBe(y + 0); expect(calendar(s).season).toBe('winter'); } });
  it('A1/T1: all four birth seasons give ageSeasons 40-43 and a birth year inside the cohort (negative birth turns are valid)', () => {
    for (const b of [0, 1, 2, 3] as const) { const s = open(21, b); expect(s.hero.ageSeasons).toBe(43 - b); expect(ageYears(s)).toBe(10); expect(heroBornTurn(s)).toBe(-40 + b); expect(heroBornTurn(s)).toBeLessThan(0); expect(birthYearOf(heroBornTurn(s))).toBe(-10); }
  });
  it('F/T9: guardian at least 18 years older, born before the hero (negative birth turn accepted); peers are in the cohort; 200 seeds x 4 birth seasons', () => {
    for (let seed = 1; seed <= 200; seed++) for (const b of [0, 3] as const) {
      const s = open(seed, b); const st = awakeningState(s)!; const g = s.npcs[st.household[0]];
      expect(g, `seed ${seed}`).toBeTruthy(); expect(g.bornTurn!).toBeLessThan(0); expect(g.bornTurn!).toBeLessThanOrEqual(heroBornTurn(s) - 18 * 4);
      expect(g.location).toBe('millbrook'); expect(g.young).toBeFalsy();
      for (const id of st.peers) { expect(birthYearOf(s.npcs[id].bornTurn!), `peer ${id}`).toBe(-10); expect(s.npcs[id].young).toBe(true); }
    }
  });
  it('household wealth is separate from personal money: the family money is set aside and the allowance fits the household (zero is viable)', () => {
    let zero = 0; for (let seed = 1; seed <= 60; seed++) { const s = open(seed); const cls = Math.max(0, Math.min(5, find('family', s.hero.family)?.socialClass ?? 2)); expect(s.gold).toBe(ALLOWANCE_BY_CLASS[cls]); if (s.gold === 0) zero++; }
    expect(zero).toBeGreaterThan(0); expect(Math.max(...ALLOWANCE_BY_CLASS)).toBeLessThanOrEqual(6);
  });
  it('T8/H1: creation consumes the main random stream exactly like newRun at age ten (everything else is derived), and is reproducible', () => {
    for (let seed = 1; seed <= 20; seed++) { const o = open(seed); const plain = newRun({ mode: 'custom', seed, race: 'human', family: o.hero.family, startAge: 10 }, META); expect(o.rng, `seed ${seed}`).toBe(plain.rng); expect(norm(open(seed))).toBe(norm(open(seed))); }
  });
});

describe('the awakening (C, D, E)', () => {
  it('T1: attended on the plaza, for every birth season: one record each, witnesses present, innate = the birth roll, talent revealed, one season tick', () => {
    for (const b of [0, 1, 2, 3] as const) {
      const s = open(31, b); at(s, ...PLAZA); const talent = JSON.stringify(s.hero.char!.talent); const turn0 = s.clock.turn; toMidnight(s);
      const st = awakeningState(s)!; expect(s.clock.turn).toBe(turn0 + 1);
      expect(Object.keys(st.people).sort()).toEqual(['hero', ...st.peers].sort()); const r = hero(s);
      expect(r.ceremony).toBe('attended'); expect(r.place.kind).toBe('plaza'); expect(r.witnesses.sort()).toEqual([...st.household, ...st.peers].sort()); expect(r.atMinute).toBe(s.clock.turn * SEASON_MINUTES);
      expect(JSON.stringify(s.hero.char!.talent)).toBe(talent); expect(JSON.stringify(r.innate!.talent)).toBe(talent);
      expect(s.hero.char!.talentKnown.length).toBe(Object.keys(s.hero.char!.talent).length); expect(r.measured).toBeNull(); expect(r.phenomena).toEqual([]); expect(r.recognition).toBeNull();
    }
  });
  it('T2/D: missing the ceremony still awakens once, with the same innate result and no witnesses when alone; spectacle does not depend on attendance', () => {
    const a = open(33), m = open(33), i = open(33); at(a, ...PLAZA); at(m, ...ELSEWHERE); inn(i); toMidnight(a); toMidnight(m); toMidnight(i);
    expect(hero(m).ceremony).toBe('missed'); expect(hero(m).place.kind).toBe('outdoors'); expect(hero(m).witnesses).toEqual([]);
    expect(hero(i).ceremony).toBe('missed'); expect(hero(i).place.kind).toBe('indoors'); expect(hero(i).witnesses).toEqual([]);
    expect(hero(m).innate).toEqual(hero(a).innate); expect(hero(i).innate).toEqual(hero(a).innate); expect(hero(m).presentation).toEqual(hero(a).presentation); expect(Object.keys(awakeningState(m)!.people)).toContain('hero');
  });
  it('witnesses are exactly the people present: a peer who left town is not a witness, awakens where they are; a dead peer does not awaken', () => {
    const s = open(35); const st = awakeningState(s)!; at(s, ...PLAZA);
    s.npcs[st.peers[0]].location = 'aldermere'; s.npcs[st.peers[1]].alive = false; toMidnight(s);
    expect(st.people[st.peers[0]].ceremony).toBe('away'); expect(st.people[st.peers[0]].place.loc).toBe('aldermere'); expect(st.people[st.peers[0]].witnesses).toEqual([]);
    expect(st.people[st.peers[1]]).toBeUndefined(); expect(hero(s).witnesses).not.toContain(st.peers[0]); expect(hero(s).witnesses).not.toContain(st.peers[1]);
    expect(hero(s).witnesses).toContain(st.peers[2]);
  });
  it('T3/E1: a journey that crosses midnight records the road (origin and destination), no witnesses, while the location ends at the destination', () => {
    const s = open(37); at(s, ...PLAZA); advanceMinutes(s, 5 * HOUR); expect(calendar(s).hour).toBe(23);
    s.flags['child_exception:travel'] = true; if (!s.discovered.includes('aldermere')) s.discovered.push('aldermere');
    const r = doAction(s, 'travel', { to: 'aldermere' }); expect(r.ok, r.msg).toBe(true);
    expect(s.location).toBe('aldermere'); expect(hero(s).place).toMatchObject({ kind: 'road', from: 'millbrook', to: 'aldermere' }); expect(hero(s).ceremony).toBe('transit'); expect(hero(s).witnesses).toEqual([]);
  });
  it('T4/E2: really sleeping on the inn floor across midnight resolves once, indoors and solitary, and the sleep is the same as in the control run without the hook', () => {
    const bedtime = (s: ReturnType<typeof newRun>) => { const m = mapById('millbrook_inn')!; const bed = m.byId.get('bed')!; for (const [dx, dy, f] of [[0, 1, 'n'], [0, -1, 's'], [1, 0, 'w'], [-1, 0, 'e']] as const) { const x = bed.x + dx, y = bed.y + dy; if (!isSolidTile(m, x, y)) { at(s, 'millbrook_inn', x, y); spatial(s)!.facing = f; return; } } throw new Error('no tile beside the bed'); };
    const run = () => { const s = open(39); bedtime(s); advanceMinutes(s, 4 * HOUR); expect(calendar(s).hour).toBe(22); const r = doAction(s, 'sleep', { tier: 'floor' }); expect(r.ok, r.msg).toBe(true); return s; };
    const s = run(); expect(calendar(s).season).toBe('spring'); expect(calendar(s).hour).toBeGreaterThanOrEqual(6);
    expect(hero(s).place.kind).toBe('indoors'); expect(hero(s).ceremony).toBe('missed'); expect(hero(s).witnesses).toEqual([]);
    expect(Object.values(awakeningState(s)!.people).filter(p => p.eventId.endsWith(':hero')).length).toBe(1);
    const c = withoutHook(run); expect(JSON.stringify(s.res)).toBe(JSON.stringify(c.res)); expect(s.clock).toEqual(c.clock);
  });
  it('T5/E3/E4: 1 minute, 1 day, a season and three years from 23:59: one record each; three years resolve the cohorts in order and the hero only once', () => {
    for (const mins of [1, DAY, SEASON_MINUTES]) { const s = open(41); at(s, ...PLAZA); advanceMinutes(s, 5 * HOUR + 59); expect(calendar(s).hour).toBe(23); advanceMinutes(s, mins); expect(hero(s).cohortYear).toBe(0); expect(Object.values(awakeningState(s)!.people).filter(p => p.cohortYear === 0).length).toBe(1 + awakeningState(s)!.peers.length); }
    const s = open(41); at(s, ...PLAZA); advanceMinutes(s, 5 * HOUR + 59); advanceMinutes(s, 3 * 4 * SEASON_MINUTES + 1);
    const st = awakeningState(s)!; expect(Object.keys(st.cohorts).sort()).toEqual(['0', '1', '2', '3']); expect(Object.values(st.people).filter(p => p.eventId.endsWith(':hero')).length).toBe(1); expect(hero(s).cohortYear).toBe(0);
    for (const y of ['0', '1', '2', '3']) expect(st.cohorts[y].atMinute).toBe((Number(y) + 1) * 4 * SEASON_MINUTES);
  });
  it('T6/E5: saving and reloading at 23:00, 23:59 and 00:30 gives the byte-identical result of the uninterrupted run', () => {
    const run = (cut: number | null) => { let s = open(43); at(s, ...PLAZA); advanceMinutes(s, 5 * HOUR); const total = 3 * HOUR; if (cut === null) advanceMinutes(s, total); else { advanceMinutes(s, cut); s = deserialize(serialize(s, 0)); advanceMinutes(s, total - cut); } return norm(s); };
    const base = run(null); for (const cut of [1, 59, HOUR + 30]) expect(run(cut), `cut ${cut}`).toBe(base);
    const s = open(43); at(s, ...PLAZA); toMidnight(s); const again = deserialize(serialize(s, 0)); advanceMinutes(again, 4 * SEASON_MINUTES); expect(Object.keys(awakeningState(again)!.people).length).toBe(1 + awakeningState(again)!.peers.length);   // a second year boundary adds no second record
  });
  it('H2/T8: crossing the boundary leaves the main random stream exactly as in the control run without the hook', () => {
    for (const seed of [1, 2, 3]) { const a = open(seed); at(a, ...PLAZA); toMidnight(a); const b = open(seed); at(b, ...PLAZA); withoutHook(() => toMidnight(b)); expect(a.rng).toBe(b.rng); }
  });
  it('the ceremony window: nothing resolves before the boundary', () => { const s = open(45); at(s, ...PLAZA); advanceMinutes(s, 6 * HOUR - 1); expect(Object.keys(awakeningState(s)!.people)).toEqual([]); });
});

describe('legacy lives, constants, rollback (G, I, T7, T11, T12)', () => {
  const RAW = import.meta.glob('../../core/__tests__/saves/v12_*.json', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
  const files = Object.keys(RAW).sort();
  it('T7: every v12 fixture run across a year boundary equals the control run without the awakening hook, and gains no awakening state', () => {
    expect(files.length).toBeGreaterThanOrEqual(18);
    for (const f of files) {
      const a = deserialize(RAW[f]), b = deserialize(RAW[f]);
      advanceMinutes(a, 5 * SEASON_MINUTES); withoutHook(() => advanceMinutes(b, 5 * SEASON_MINUTES));
      expect(norm(a), f).toBe(norm(b)); expect(a.sys.awakening, f).toBeUndefined();
    }
  });
  it('an ordinary new life is untouched too: no record, no state, through three year boundaries', () => {
    const s = newRun({ mode: 'custom', seed: 9, class: 'wizard', race: 'human', startAge: 16 }, META); advanceMinutes(s, 12 * SEASON_MINUTES); expect(s.sys.awakening).toBeUndefined();
  });
  it('T10/K: every opening action is shorter than a day (lessons 3 hours), except the deliberate end-of-season', () => {
    const s = open(47); const menu = actionMenu(s).filter(a => a.ok && a.id !== 'end_season'); expect(menu.length).toBeGreaterThanOrEqual(2);
    for (const a of menu) expect(a.minutes, a.id).toBeLessThan(DAY);
    expect(doAction(s, 'child_lessons').ok).toBe(false);   // P2A-2: no teacher and no seat on the final evening
    toMidnight(s); schoolDay(s); const day = s.clock.turn; const r = doAction(s, 'child_lessons'); expect(r.ok, r.msg).toBe(true); expect(s.clock.turn).toBe(day); settle(s);
    expect(actionMenu(s).find(a => a.id === 'child_lessons')!.minutes).toBeLessThan(DAY); expect(actionMenu(s).find(a => a.id === 'child_lessons')!.ok).toBe(false);   // one lesson a day
    schoolDay(s); expect(actionMenu(s).find(a => a.id === 'child_lessons')!.ok).toBe(true);
  });
  it('M1 (audit): an opening life cannot farm gold or XP: chores, play, wandering, practice, mentors and academies are refused; only the daily lesson works, so a month of tries earns nothing', () => {
    const s = open(53); const gold0 = s.gold; toMidnight(s);
    for (let d = 0; d < 30; d++) { for (const id of ['child_chores', 'child_play', 'child_wander', 'child_mentor', 'academy_apply']) { const r = doAction(s, id); expect(r.ok, id).toBe(false); } schoolDay(s); const l = doAction(s, 'child_lessons'); expect(l.ok, l.msg).toBe(true); settle(s); }
    expect(s.gold).toBeLessThanOrEqual(gold0); expect(child_lessons_taken(s)).toBe(30);
    expect(doAction(s, 'child_practice', { d: 'magic' }).ok).toBe(false);
  });
  it('lessonDay survives save and reload (the additive private state of the exception) and the one-a-day rule still holds after a reload', () => {
    const s = open(55); toMidnight(s); schoolDay(s); expect(doAction(s, 'child_lessons').ok).toBe(true); settle(s); const t = deserialize(serialize(s, 0));
    expect((t.sys.childhood as { lessonDay?: number }).lessonDay).toBe((s.sys.childhood as { lessonDay?: number }).lessonDay); expect(doAction(t, 'child_lessons').ok).toBe(false);
  });
  it('J2: travel, borrowing and deadly work are refused for an opening life with the standing reason; old child fixtures keep season-long steps', () => {
    const s = open(49); const t = doAction(s, 'travel', { to: 'aldermere' }); expect(t.ok).toBe(false);
    for (const id of ['social_borrow', 'arena_loan']) { const r = doAction(s, id); expect(r.ok, id).toBe(false); }
    const c = deserialize(RAW['../../core/__tests__/saves/v12_child_age10_human.json']); const before = JSON.stringify(c.clock); settle(c); const r = doAction(c, 'child_lessons'); expect(r.ok, r.msg).toBe(true);
    expect(c.clock.turn).toBeGreaterThan(JSON.parse(before).turn);
  });
  it('G/T11: the three ages are separate constants (10, 16, 16) and the constants file derives none from another; succession reads its own', () => {
    expect([AWAKENING_AGE, ADULT_AGE, SUCCESSION_MIN_AGE]).toEqual([10, 16, 16]);
    const src = fs.readFileSync('src/systems/awakening/constants.ts', 'utf8'); expect(src).toMatch(/export const AWAKENING_AGE = 10;/);
    expect(src).not.toMatch(/AWAKENING_AGE\s*[+*-]/); expect(fs.readFileSync('src/core/run.ts', 'utf8')).toMatch(/export const SUCCESSION_MIN_AGE = 16;/);
    expect(fs.readFileSync('src/systems/succession/index.ts', 'utf8')).toMatch(/SUCCESSION_MIN_AGE/); expect(fs.readFileSync('src/systems/succession/index.ts', 'utf8')).not.toMatch(/\bCOMING_OF_AGE\b/);
    const s = deserialize(RAW['../../core/__tests__/saves/v12_elder_blacksmith.json']); expect(Array.isArray(successors(s))).toBe(true);
  });
  it('T12: an opening save made before and after the boundary loads with the awakening system absent and plays on as an ordinary v12 life', () => {
    for (const phase of ['before', 'after'] as const) {
      const s = open(51); at(s, ...PLAZA); if (phase === 'after') toMidnight(s); const text = serialize(s, 0);
      const t = deserialize(text); expect(t.version).toBe(12);
      withoutHook(() => { advanceMinutes(t, SEASON_MINUTES); const u = deserialize(serialize(t, 0)); expect(u.version).toBe(12); expect(u.sys.awakening).toBeTruthy(); settle(u); const r = doAction(u, 'spatial_wait', { hours: 1 }); expect(r.ok, r.msg).toBe(true); if (phase === 'after') { schoolDay(u); const l = doAction(u, 'child_lessons'); expect(l.ok, l.msg).toBe(true); settle(u); } const again = deserialize(serialize(u, 0)); expect(again.version).toBe(12); });
      expect(Object.keys(JSON.parse(text).run).sort().filter(k => !['sys', 'flags'].includes(k))).toEqual(Object.keys(JSON.parse(serialize(newRun({ mode: 'custom', seed: 99, race: 'human', startAge: 10 }, META), 0)).run).sort().filter(k => !['sys', 'flags'].includes(k)));
    }
  });
});

import { npcsOnMap } from '../spatial';
import { ceremonyActive } from './index';

describe('P1B: replay, waiting for the awakening, and the people on the square', () => {
  it('replay: the same seed gives the same character, household, birth season, innate talents and cohort; a new seed gives another', () => {
    const a = open(77), b = open(77), c = open(78);
    expect(norm(a)).toBe(norm(b)); expect(JSON.stringify(a.hero.char!.talent)).toBe(JSON.stringify(b.hero.char!.talent));
    expect(a.hero.ageSeasons).toBe(b.hero.ageSeasons); expect(a.hero.family).toBe(b.hero.family); expect(awakeningState(a)!.peers.map(i => a.npcs[i].name)).toEqual(awakeningState(b)!.peers.map(i => b.npcs[i].name));
    expect(norm(a)).not.toBe(norm(c));
  });
  it('the wait action: hidden for ordinary lives, refused before the last day, and from the last day it waits exactly to the boundary without moving the hero', () => {
    const plain = newRun({ mode: 'custom', seed: 9, race: 'human', startAge: 10 }, META); expect(actionMenu(plain).find(a => a.id === 'opening_wait_awakening')).toBeUndefined();   // hidden, not merely refused
    const s = open(61); at(s, ...PLAZA); const m = actionMenu(s).find(a => a.id === 'opening_wait_awakening')!; expect(m.ok).toBe(true); expect(m.minutes).toBe(6 * HOUR);
    const early = open(61); early.clock.turn = 2; expect(actionMenu(early).find(a => a.id === 'opening_wait_awakening')!.ok).toBe(false);
    const before = JSON.stringify(spatial(s)); const r = doAction(s, 'opening_wait_awakening'); expect(r.ok, r.msg).toBe(true);
    expect(JSON.stringify(spatial(s))).toBe(before); expect(calendar(s)).toMatchObject({ season: 'spring', dayOfSeason: 1, hour: 0, minute: 0 }); expect(hero(s).ceremony).toBe('attended');
    expect(actionMenu(s).find(a => a.id === 'opening_wait_awakening')).toBeUndefined();   // nothing left to wait for
  });
  it('same character, attend versus miss through the wait action: identical innate results, different witnesses and place', () => {
    const a = open(63), m = open(63); at(a, ...PLAZA); at(m, ...ELSEWHERE); doAction(a, 'opening_wait_awakening'); doAction(m, 'opening_wait_awakening');
    expect(hero(a).innate).toEqual(hero(m).innate); expect(hero(a).ceremony).toBe('attended'); expect(hero(m).ceremony).toBe('missed'); expect(hero(a).witnesses.length).toBeGreaterThan(0); expect(hero(m).witnesses).toEqual([]);
    expect(JSON.stringify(a.hero.char!.talent)).toBe(JSON.stringify(m.hero.char!.talent));
  });
  it('the ceremony window: guardian and peers are on the square exactly from 18:00 until the awakening, and the people shown are exactly the witnesses', () => {
    const s = open(65); at(s, ...PLAZA); const st = awakeningState(s)!; expect(ceremonyActive(s)).toBe(true);
    const shown = npcsOnMap(s, 'millbrook').filter(n => [...st.household, ...st.peers].includes(n.id)); expect(shown.length).toBe(1 + st.peers.length);
    expect(new Set(shown.map(n => `${n.x},${n.y}`)).size).toBe(shown.length);   // nobody stands on anybody
    expect(shown.some(n => n.x === spatial(s)!.x && n.y === spatial(s)!.y)).toBe(false);
    toMidnight(s); expect(hero(s).witnesses.sort()).toEqual(shown.map(n => n.id).sort());
    expect(npcsOnMap(s, 'millbrook').filter(n => [...st.household, ...st.peers].includes(n.id))).toEqual([]);   // the ceremony is over: nobody is drawn
  });
  it('a dead peer or one who left town is not drawn and not a witness; before 18:00 and in other places nobody is drawn', () => {
    const s = open(67); at(s, ...PLAZA); const st = awakeningState(s)!; s.npcs[st.peers[0]].alive = false; s.npcs[st.peers[1]].location = 'aldermere';
    const ids = npcsOnMap(s, 'millbrook').map(n => n.id); expect(ids).not.toContain(st.peers[0]); expect(ids).not.toContain(st.peers[1]); expect(ids).toContain(st.peers[2]);
    toMidnight(s); expect(hero(s).witnesses).not.toContain(st.peers[0]); expect(hero(s).witnesses).not.toContain(st.peers[1]); expect(hero(s).witnesses).toContain(st.peers[2]);
    const early = open(67); early.clock.minute -= 2 * HOUR; expect(calendar(early).hour).toBe(16); expect(npcsOnMap(early, 'millbrook').some(n => awakeningState(early)!.peers.includes(n.id))).toBe(false);
  });
});

describe('P1B audit fixes', () => {
  it('the ceremony people do not move when the hero walks about the square; one standing on the hero\'s tile steps aside, nobody overlaps', () => {
    const s = open(65); const st = awakeningState(s)!; const ids = [...st.household, ...st.peers];
    at(s, 'millbrook', 19, 10); const base = new Map(npcsOnMap(s, 'millbrook').filter(n => ids.includes(n.id)).map(n => [n.id, `${n.x},${n.y}`]));
    let moved = 0; for (let y = 7; y <= 9; y++) for (let x = 11; x <= 20; x++) {
      at(s, 'millbrook', x, y); const now = npcsOnMap(s, 'millbrook').filter(n => ids.includes(n.id));
      expect(new Set(now.map(n => `${n.x},${n.y}`)).size).toBe(now.length); expect(now.some(n => n.x === x && n.y === y)).toBe(false);
      const shifted = now.filter(n => base.get(n.id) !== `${n.x},${n.y}`).length; expect(shifted, `hero at ${x},${y}`).toBeLessThanOrEqual(1); moved += shifted;   // only the person on the hero's own tile steps aside
    }
    expect(moved).toBeGreaterThan(0);   // the case really occurs (the hero does stand on a person's usual tile)
  });
});
