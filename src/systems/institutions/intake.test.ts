import { describe, it, expect, beforeAll } from 'vitest';
import { boot } from '../../core/boot';
import { actionMenu, advanceMinutes, character, deserialize, doAction, listActionOptions, serialize, SEASON_MINUTES, type RunState } from '../../core';
import { morning } from '../morning/grown.test.helpers';
import { st } from './state';
import { ACADEMIES, DISC, OWN_SESSIONS, doorOf, score, select, ability, estimatedGrowth, type Entry, type Record_ } from './admission';
import { applicantHero, deliver, gather, heroRecord, holdIntake, intakeSeason, dedicated, judgeResults, mayApply, openLetters, recruiting, MAX_OFFERS } from './intake';

beforeAll(() => { boot(); });
const clear = (s: RunState) => { s.pending = undefined; s.queue = []; };
const child = (seed = 3) => { const s = morning(seed); clear(s); return s; };
const childState = (s: RunState) => s.sys.childhood as { practice: Record<string, number>; lessons: number };
const send = (s: RunState, academy: string) => doAction(s, 'academy_send_application', { academy });
const rec = (over: Partial<Record_> = {}): Record_ => ({ prof: {}, attr: {}, rates: [], appraisal: {}, seen: {}, letters: {}, varied: 0, background: {}, reputation: 20, ...over });
const watched = (s: RunState, d: 'smithing' | 'magic' | 'faith', rate: number) => { for (let turn = 0; turn < 6; turn++) recruiting(s).ev.obs.push({ d, by: 'hl_miller_odo', turn, rate }); };
/** Sessions of their own, beside someone: what every academy now asks to see. */
const worked = (s: RunState, d: string, n = OWN_SESSIONS) => { s.flags[`know:hl_miller_odo:sessions:${d}`] = n; };
const skilled = (s: RunState, d: string, practice = 400) => { childState(s).practice[d] = practice; worked(s, d); };

describe('admission scoring', () => {
  it('uses the profiles as given: weights sum to a hundred', () => {
    expect(Object.keys(ACADEMIES)).toHaveLength(8);
    for (const [id, a] of Object.entries(ACADEMIES)) {
      expect(a.selection.reduce((x, y) => x + y, 0), `${id} selection`).toBe(100);
      expect(a.disciplines.reduce((x, y) => x + y, 0), `${id} disciplines`).toBe(100);
      expect(a.disciplines).toHaveLength(DISC.length);
    }
  });
  it('counts what was never shown as nothing for ability and as neutral for growth', () => {
    expect(ability(rec(), 'magic')).toBe(0); expect(estimatedGrowth(rec(), 'magic')).toBe(50);
    const seen = rec({ rates: [{ d: 'magic', rate: 90 }], seen: { magic: 3 } });
    expect(estimatedGrowth(seen, 'magic')).toBe(50 + 0.5 * 40);
    expect(estimatedGrowth({ ...seen, seen: { magic: 60 } }, 'magic')).toBe(90);
  });
  it('spreads the weight of a missing trial, so sitting nothing is not a zero', () => {
    const r = rec({ prof: { smithing: 80 }, attr: { smithing: 60 } });
    expect(score(r, 'anvil_college').parts.trial).toBeUndefined();
    expect(score({ ...r, trial: 0 }, 'anvil_college').total).toBeLessThan(score(r, 'anvil_college').total);
  });
  it('fills standard, specialist and discretionary places, and gives unused ones back', () => {
    const e = (id: string, total: number, extra: Partial<Entry> = {}): Entry => ({ id, total, growth: 50, primary: 50, confidence: 0, tie: 0, ...extra });
    const field = Array.from({ length: 12 }, (_, i) => e(`q${i}`, 70 - i));
    const spec = e('spec', 43, { primary: 80 }), gem = e('gem', 41, { growth: 75, confidence: 0.6 });
    expect([...select([...field, spec, gem], 10, 50)].sort()).toEqual(['gem', 'q0', 'q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'spec', 'q7'].sort());
    expect(select(field, 10, 50).size).toBe(10);
    expect(select([e('low', 30), gem], 10, 50)).toEqual(new Set(['gem']));
    expect(select(field, 0, 50).size).toBe(0);
    expect(select([...field, gem], 8, 50).has('gem')).toBe(true);   // eight places still keep one for potential
  });
});

describe('what an academy can see', () => {
  it('reads nothing of talent, household wealth, class or ancestry', () => {
    const s = child(); skilled(s, 'smithing', 60); const before = heroRecord(s);
    for (const d of DISC) character(s).talent[d] = 6;
    s.gold = 100000; s.meters.social_class = 5; s.meters.prestige = 500; s.meters.fame = 500; s.hero.family = 'royal';
    expect(heroRecord(s)).toEqual(before);
  });
  it('gathers one observation a discipline a season, however often the thing is repeated', () => {
    const s = child(); const R = recruiting(s);
    for (let season = 0; season < 4; season++) {
      const c = s.sys.childhood as { ledger?: object; practice: Record<string, number> };
      c.practice.research = (c.practice.research ?? 0) + 8;
      c.ledger = { season: s.clock.turn, base: { research: 8 }, ever: [] };
      s.clock.turn++; gather(s); gather(s);
    }
    const seen = R.ev.obs.filter(o => o.d === 'research');
    expect(seen).toHaveLength(4); expect(heroRecord(s).seen.research).toBe(4);
    expect(seen.every(o => o.rate >= 0 && o.rate <= 100)).toBe(true);
  });
});

describe('applying and deciding', () => {
  it('lets a ten-year-old with no money apply from a free visible action, without teacher or Assessment', () => {
    const s = child(); s.gold = 0; delete s.flags['morning:teacher']; delete s.flags['morning:met'];
    expect(applicantHero(s)).toBe(true);
    const offered = listActionOptions(s, 'academy_send_application').map(o => (o.params as { academy: string }).academy);
    expect(offered).toEqual(expect.arrayContaining(['skald_dojo', 'anvil_college', 'tidewright_college', 'royal_arcanum', 'ossuary_athenaeum']));
    expect(offered).not.toContain('concordium_arcanum');
    const r = send(s, 'anvil_college'); expect(r.ok, r.msg).toBe(true); expect(s.gold).toBe(0);
    expect(mayApply(s, 'anvil_college')).toMatch(/applied/);
    const t = doAction(s, 'academy_trial', { academy: 'anvil_college', approach: 'steady' }); expect(t.ok, t.msg).toBe(true);
    expect(recruiting(s).apps.anvil_college.trial).toBeGreaterThan(0);
    expect(actionMenu(s).find(a => a.id === 'academy_apply')?.ok ?? false).toBe(false);   // the old exam is not offered to the opening child
  });
  it('decides once, the same after a reload, and a skilled child is taken', () => {
    const s = child(); skilled(s, 'smithing'); skilled(s, 'research'); watched(s, 'smithing', 90); send(s, 'anvil_college'); doAction(s, 'academy_trial', { academy: 'anvil_college', approach: 'steady' }); clear(s);
    const copy = deserialize(serialize(s, 0));
    holdIntake(s, 'anvil_college'); holdIntake(copy, 'anvil_college');
    expect(recruiting(s).intakes).toEqual(recruiting(copy).intakes); expect(openLetters(s)).toEqual(openLetters(copy));
    expect(recruiting(s).intakes[`anvil_college:${s.clock.turn}`].hero).toBe('offered');
    expect(openLetters(s).map(l => l.academy)).toEqual(['anvil_college']);
    const before = JSON.stringify(recruiting(s)); holdIntake(s, 'anvil_college'); expect(JSON.stringify(recruiting(s))).toBe(before);
  });
  it('says no to a child who has shown nothing, and lets them ask again', () => {
    const s = child(); childState(s).practice = {}; worked(s, 'magic'); send(s, 'royal_arcanum'); doAction(s, 'academy_trial', { academy: 'royal_arcanum', approach: 'steady' }); clear(s);
    holdIntake(s, 'royal_arcanum');
    expect(recruiting(s).intakes[`royal_arcanum:${s.clock.turn}`].hero).toBe('standard');
    expect(s.pending?.id).toBe('rc_none'); clear(s);
    expect(mayApply(s, 'royal_arcanum')).toBe(true);
  });
  it('asks for work of one’s own: talent, practice tallies and lessons alone open nothing', () => {
    const s = child(); childState(s).practice = { research: 400, magic: 400 }; childState(s).lessons = 60; s.flags[`know:${s.flags['morning:teacher']}:lessons`] = 60; watched(s, 'magic', 90);
    send(s, 'ossuary_athenaeum'); holdIntake(s, 'ossuary_athenaeum'); clear(s);
    expect(recruiting(s).intakes[`ossuary_athenaeum:${s.clock.turn}`].hero).toBe('unpractised'); expect(openLetters(s)).toEqual([]);
    worked(s, 'magic', OWN_SESSIONS); s.clock.turn += 4; send(s, 'ossuary_athenaeum'); holdIntake(s, 'ossuary_athenaeum'); clear(s);
    expect(recruiting(s).intakes[`ossuary_athenaeum:${s.clock.turn}`].hero).toBe('offered');
  });
  it('lets a side door take what the main one would not, keeps its place there, and says who wrote', () => {
    const s = child(); skilled(s, 'faith'); watched(s, 'faith', 90); send(s, 'ossuary_athenaeum'); holdIntake(s, 'ossuary_athenaeum'); clear(s);
    const k = recruiting(s).intakes[`ossuary_athenaeum:${s.clock.turn}`];
    expect([k.hero, k.door]).toEqual(['offered', 'remembrancers']);
    expect(score(heroRecord(s), 'ossuary_athenaeum').total).toBeLessThan(ACADEMIES.ossuary_athenaeum.threshold);
    expect(openLetters(s)).toEqual([expect.objectContaining({ academy: 'ossuary_athenaeum', door: 'remembrancers' })]);
    const copy = deserialize(serialize(s, 0)); expect(openLetters(copy)).toEqual(openLetters(s));
    // the reserved place is the remembrancers', not one of the main twelve
    s.clock.turn += 4; holdIntake(s, 'ossuary_athenaeum'); expect(recruiting(s).intakes[`ossuary_athenaeum:${s.clock.turn}`].reserved).toBe(0);
  });
  it('gives each side door weights of its own that add up, and known disciplines', () => {
    for (const [id, a] of Object.entries(ACADEMIES)) for (const d of a.doors ?? []) {
      expect(d.disciplines, `${id}:${d.id}`).toHaveLength(DISC.length);
      expect(d.disciplines.reduce((x, y) => x + y, 0)).toBe(100);
      expect(doorOf(id, d.id).selection).toEqual(a.selection);
    }
  });
  it('keeps no place for someone already studying, and drops their waiting answers', () => {
    const s = child(); deliver(s, 'royal_arcanum'); deliver(s, 'anvil_college'); clear(s);
    expect(doAction(s, 'academy_set_out', { academy: 'royal_arcanum' }).ok).toBe(true); clear(s);
    expect(openLetters(s).map(l => l.academy)).toEqual(['anvil_college']);   // the other letter still stands, for later
    holdIntake(s, 'anvil_college');
    expect(recruiting(s).intakes[`anvil_college:${s.clock.turn}`]).toMatchObject({ reserved: 0, places: ACADEMIES.anvil_college.places });
    expect(recruiting(s).waiting).toEqual([]);
  });
  it('keeps a classmate with a place at home through childhood, and sends them up at sixteen', () => {
    const s = child(); const [mate] = (s.sys.awakening as { peers: string[] }).peers, town = s.npcs[mate].location;
    recruiting(s).places[mate] = { academy: 'anvil_college', turn: s.clock.turn };
    intakeSeason(s); clear(s); expect(s.npcs[mate].location).toBe(town);
    s.clock.turn += 24; s.hero.ageSeasons = 64; intakeSeason(s); clear(s);
    expect(s.npcs[mate].location).toBe('hammerdeep');
    expect(deserialize(serialize(s, 0)).npcs[mate].location).toBe('hammerdeep');
  });
  it('marks one sitting at each door in that door’s own work, never a side subject at the main one', () => {
    const sat = (martial: boolean) => {
      const s = child(); childState(s).practice.magic = 60; worked(s, 'magic'); if (martial) skilled(s, 'martial');
      send(s, 'royal_arcanum'); doAction(s, 'academy_trial', { academy: 'royal_arcanum', approach: 'steady' }); clear(s);
      return s;
    };
    const s = sat(true), app = recruiting(s).apps.royal_arcanum, plain = recruiting(sat(false)).apps.royal_arcanum;
    expect(app.trial).toBe(plain.trial);   // skill with a staff is not shown to the Arcanum's own examiners
    expect(app.side!.war_mages).toBeGreaterThan(plain.side!.war_mages);
    expect(heroRecord(s, 'royal_arcanum').trial).toBe(app.trial);
    expect(heroRecord(s, 'royal_arcanum', 'war_mages').trial).toBe(app.side!.war_mages);
  });
  it('counts both halves of a pair towards the month of work, and not the rank a calling starts with', () => {
    const s = child(); worked(s, 'magic', OWN_SESSIONS / 2); expect(dedicated(s, 'royal_arcanum', 'war_mages')).toBe(false);
    worked(s, 'martial', OWN_SESSIONS / 2); expect(dedicated(s, 'royal_arcanum', 'war_mages')).toBe(true);
    const c = child(); (c.sys as { progress?: unknown }).progress = { swordsmanship: { system: 'martial', rank: 1 } };
    expect(dedicated(c, 'skald_dojo')).toBe(false);
    (c.sys as { progress: Record<string, { rank: number }> }).progress.swordsmanship.rank = 2;
    expect(dedicated(c, 'skald_dojo')).toBe(true);
  });
  it('keeps an apprentice at home, and reads an application sent before side marks existed', () => {
    const s = child(); const [mate] = (s.sys.awakening as { peers: string[] }).peers, town = s.npcs[mate].location;
    recruiting(s).places[mate] = { academy: 'anvil_college', turn: s.clock.turn }; s.npcs[mate].mentor = 'hero';
    s.clock.turn += 24; s.hero.ageSeasons = 64; intakeSeason(s); clear(s);
    expect(s.npcs[mate].location).toBe(town);
    const c = child(); recruiting(c).apps.royal_arcanum = { turn: c.clock.turn, trial: 41 };
    expect(heroRecord(c, 'royal_arcanum', 'war_mages').trial).toBe(41);
  });
  it('sends a classmate up once, and not one who travels with you', () => {
    const s = child(); const [mate, other] = (s.sys.awakening as { peers: string[] }).peers, town = s.npcs[mate].location;
    recruiting(s).places[mate] = { academy: 'anvil_college', turn: s.clock.turn };
    recruiting(s).places[other] = { academy: 'anvil_college', turn: s.clock.turn };
    s.sys.social = { appr: {}, companions: [other], debts: {}, cd: {}, transient: {}, lineageDepth: 0 };
    s.clock.turn += 24; s.hero.ageSeasons = 64; intakeSeason(s); clear(s);
    expect([s.npcs[mate].location, s.npcs[other].location]).toEqual(['hammerdeep', town]);
    s.npcs[mate].location = town; intakeSeason(s); expect(s.npcs[mate].location).toBe(town);   // home again is home
  });
  it('lapses an open application whose trial was never sent, without calling it a refusal', () => {
    const s = child(); send(s, 'skald_dojo'); holdIntake(s, 'skald_dojo');
    expect(recruiting(s).intakes[`skald_dojo:${s.clock.turn}`].hero).toBe('no_trial'); expect(mayApply(s, 'skald_dojo')).toBe(true);
  });
  it('holds at most three letters, keeps the fourth answer waiting, and never reserves a place twice', () => {
    const s = child();
    for (const id of ['royal_arcanum', 'anvil_college', 'skald_dojo', 'tidewright_college']) { deliver(s, id); clear(s); }
    deliver(s, 'anvil_college'); clear(s);
    expect(openLetters(s)).toHaveLength(MAX_OFFERS); expect(recruiting(s).waiting.map(w => w.academy)).toEqual(['tidewright_college']);
    s.clock.turn += 4; holdIntake(s, 'anvil_college');
    expect(recruiting(s).intakes[`anvil_college:${s.clock.turn}`]).toMatchObject({ reserved: 1, places: ACADEMIES.anvil_college.places - 1 });
    const r = doAction(s, 'academy_decline', { academy: 'anvil_college' }); expect(r.ok, r.msg).toBe(true); clear(s);
    expect(openLetters(s).map(l => l.academy)).toContain('tidewright_college'); expect(openLetters(s)).toHaveLength(3); expect(recruiting(s).waiting).toEqual([]);
    s.clock.turn += 4; holdIntake(s, 'anvil_college');
    expect(recruiting(s).intakes[`anvil_college:${s.clock.turn}`]).toMatchObject({ reserved: 0, places: ACADEMIES.anvil_college.places });
    s.clock.turn += 3; expect(openLetters(s).length).toBeGreaterThan(0);
    s.clock.turn += 5; expect(openLetters(s)).toEqual([]);
  });
  it('ends open applications when a place is taken up', () => {
    const s = child(); send(s, 'anvil_college'); doAction(s, 'academy_trial', { academy: 'anvil_college', approach: 'steady' }); clear(s);
    deliver(s, 'royal_arcanum'); clear(s);
    const r = doAction(s, 'academy_set_out', { academy: 'royal_arcanum' }); expect(r.ok, r.msg).toBe(true); clear(s);
    expect(recruiting(s).apps).toEqual({});
  });
  it('says the places were filled only when they were', () => {
    const s = child(); childState(s).practice = { research: 40 }; worked(s, 'magic'); let refused = 0;
    for (let y = 0; y < 30; y++) {
      recruiting(s).apps.royal_arcanum = { turn: s.clock.turn, trial: 90 }; holdIntake(s, 'royal_arcanum'); clear(s);
      const k = recruiting(s).intakes[`royal_arcanum:${s.clock.turn}`];
      if (k.hero !== 'offered' && k.score! < ACADEMIES.royal_arcanum.threshold) { refused++; expect(k.hero).toBe('standard'); }
      st(s).letters = []; s.clock.turn += 4;
    }
    expect(refused).toBeGreaterThan(0);
  });
  it('is never worse off for having sat the Assessment', () => {
    const r = rec({ prof: { magic: 80, research: 60 }, attr: { magic: 70 }, rates: [{ d: 'magic', rate: 90 }], seen: { magic: 6 } });
    for (const a of Object.keys(ACADEMIES)) expect(score({ ...r, letters: { magic: 10, research: 10 } }, a).total, a).toBeGreaterThanOrEqual(score(r, a).total);
  });
  it('loads a save from before intake, starts it safely, and keeps its letters', () => {
    const s = child(); st(s).letters = [{ academy: 'ossuary_athenaeum', turn: s.clock.turn, until: s.clock.turn + 8 }];
    delete st(s).recruiting; skilled(s, 'smithing', 300); s.clock.turn += 6;
    const old = deserialize(serialize(s, 0));
    expect(st(old).recruiting).toBeUndefined();
    expect(openLetters(old).map(l => l.academy)).toEqual(['ossuary_athenaeum']);
    gather(old);
    expect([recruiting(old).ev.obs, recruiting(old).ev.last.smithing]).toEqual([[], 300]);   // years of practice are not read as one season
    expect(deserialize(serialize(old, 0))).toEqual(old);
  });
  it('writes first after an outstanding Assessment, and not after an ordinary one', () => {
    const s = child(); const at = (turn: number, place: number, magic: string) => { s.sys.assessment = { v: 1, results: [{ turn, letters: { magic }, place, of: 50000, published: true }] }; judgeResults(s); };
    at(s.clock.turn, 4000, 'A'); expect(recruiting(s).invited).toEqual({});
    s.clock.turn += 8; at(s.clock.turn, 300, 'A'); clear(s);
    expect(Object.keys(recruiting(s).invited)).toEqual(['concordium_arcanum']); expect(mayApply(s, 'concordium_arcanum')).toBe(true);
  });
  it('holds each intake in its own season, and does nothing for an ordinary life', () => {
    const s = child(); for (let i = 0; i < 4; i++) { advanceMinutes(s, SEASON_MINUTES); clear(s); }
    expect([...new Set(Object.keys(recruiting(s).intakes).map(k => k.split(':')[0]))].sort()).toEqual(Object.keys(ACADEMIES).sort());
    const o = child(); delete o.flags['opening:life']; delete (o.sys.awakening as { people: { hero?: unknown } }).people.hero;
    const before = JSON.stringify(o); gather(o); intakeSeason(o); judgeResults(o); expect(JSON.stringify(o)).toBe(before);
  });
});
