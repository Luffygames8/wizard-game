/** S1 "After school" (docs/S1_SPEC.md): places, activities and memories, the reward limits through real actions, reloads, boundaries and older saves. */
import { describe, it, expect } from 'vitest';
import { boot } from '../../core/boot';
import { advanceMinutes, all, calendar, character, choiceViews, choose, closeEvent, DAY, deserialize, doAction, find, HOUR, newRun, serialize, type RunState } from '../../core';
import { metaFor } from '../../sim/sim';
import { newOpeningRun, awakeningState } from '../awakening';
import { ensureSpatial, spatial, npcsOnMap, mapById, interact, planTap } from '../spatial';
import { ledgerOf, practiceCredit, XP_SEASON_CAP } from '../childhood/ledger';
import { sceneFor, teacherId, guardianId, voiceOf, witnessPeerId } from './index';
import { AFTERNOON_SPOTS } from './afterschool';

boot();
const META = metaFor('all');
type S = RunState;
const at = (s: S, x: number, y: number, map = 'millbrook') => { ensureSpatial(s); const t = spatial(s)!; t.map = map; t.x = x; t.y = y; };
const finish = (s: S) => { if (s.pending?.result) closeEvent(s); };
const pick = (s: S, part: string) => { const v = choiceViews(s).find(c => c.text.includes(part)); if (!v) throw new Error(`no choice "${part}" in ${s.pending?.id}: ${choiceViews(s).map(c => c.text).join(' | ')}`); choose(s, v.index); finish(s); };
const offered = (s: S) => choiceViews(s).map(c => c.text);
const talk = (s: S, id: string) => { const r = doAction(s, 'spatial_talk', { npc: id }); expect(r.ok, r.msg).toBe(true); return s.pending?.id; };
const load = (s: S) => deserialize(serialize(s, 0));
const until = (s: S, hour: number) => advanceMinutes(s, ((hour - calendar(s).hour + 24) % 24) * HOUR);
const day = (s: S) => calendar(s).dayOfSeason;
/** the first afternoon after an attended awakening */
function afternoon(seed = 4242, attend = true) {
  const s = newOpeningRun({ seed }, META); at(s, attend ? 7 : 21, attend ? 18 : 45);
  expect(doAction(s, 'opening_wait_awakening').ok).toBe(true); expect(doAction(s, 'opening_go_home').ok).toBe(true); until(s, 14); return s;
}
const peer = (s: S, voice: string) => awakeningState(s)!.peers.find(id => voiceOf(s, id) === voice)!;
const nextAfternoon = (s: S) => { advanceMinutes(s, DAY); until(s, 14); };
const relOf = (s: S, id: string) => s.relations[id]?.value ?? 0;
const L = (s: S) => ledgerOf(s, s.sys.childhood as object);
const practice = (s: S) => (s.sys.childhood as { practice: Record<string, number> }).practice;
const charXp = (s: S) => Object.entries(s.stats).filter(([k]) => k.startsWith('charxp:')).reduce((a, [, v]) => a + v, 0);
/** talk to the classmate, clear any "about the other day", and leave their offer open */
function offer(s: S, voice: 'curious' | 'cheery') {
  const id = peer(s, voice); expect(s.pending?.id).toBeUndefined();
  // whatever rightly comes first: a witness's question, an orchard mention, "about the other day"
  talk(s, id); while (s.pending && /^as_ack_|^m_peer_ask|^o_mate_/.test(s.pending.id)) { if (s.pending.id.startsWith('o_')) { choose(s, choiceViews(s)[0].index); finish(s); } else pick(s, s.pending.id.startsWith('m_') ? 'No. Keep' : 'Go on'); }
  if (!s.pending) talk(s, id);
  expect(s.pending!.id).toBe(`as_offer_${voice}`); return id;
}
const wheel = (s: S, guess = 'More water', verdict = 'I still think so') => { offer(s, 'curious'); pick(s, 'The mill wheel'); pick(s, guess); pick(s, verdict); };
const game = (s: S, role = 'I will chase', how = 'Stop and help') => { offer(s, 'cheery'); pick(s, 'A game'); pick(s, role); pick(s, how); };
const tale = (s: S, hero = 'A fox', end = 'comes home') => { offer(s, 'cheery'); pick(s, 'A tall tale'); pick(s, hero); pick(s, end); };
function stone(s: S, did = 'Trace', told = 'Tell exactly') {
  offer(s, 'curious'); pick(s, 'The marked stone'); pick(s, 'I will go');
  at(s, 23, 41); spatial(s)!.facing = 's'; expect(interact(s)).toEqual({ kind: 'look', spot: 'marked_stone' });
  expect(doAction(s, 'spatial_look', { spot: 'marked_stone' }).ok).toBe(true); pick(s, did);
  talk(s, peer(s, 'curious')); expect(s.pending!.id).toMatch(/^as_stone_report_/); pick(s, told);
}

describe('places', () => {
  it('both classmates are out from 14:00 to 19:00, at their own places, and nowhere twice', () => {
    for (const seed of [4242, 7, 99, 1234, 5]) {
      const s = afternoon(seed); const c = peer(s, 'curious'), h = peer(s, 'cheery'); expect(c).not.toBe(h);
      for (const hour of [6, 8, 13]) { const t = afternoon(seed); advanceMinutes(t, DAY); until(t, hour); expect(npcsOnMap(t, 'millbrook').some(n => n.x === AFTERNOON_SPOTS.curious[0][0] && n.y === AFTERNOON_SPOTS.curious[0][1])).toBe(false); }
      for (const hour of [14, 16, 18]) {
        until(s, hour); const town = npcsOnMap(s, 'millbrook'); const ids = town.map(n => n.id); expect(ids).toContain(c); expect(ids).toContain(h);
        expect(new Set(ids).size).toBe(ids.length); expect(new Set(town.map(n => `${n.x},${n.y}`)).size).toBe(town.length);
        expect(npcsOnMap(s, 'millbrook_school').map(n => n.id)).not.toContain(c);
        const m = mapById('millbrook')!; for (const n of town) expect(m.solid[n.y * m.width + n.x], `${n.name} at ${n.x},${n.y}`).toBe(0);
        for (const id of [c, h]) { const n = town.find(x => x.id === id)!; at(s, 20, 22); expect(planTap(s, n.x, n.y), `can reach ${id}`).toBeTruthy(); }
      }
      until(s, 19); for (const v of ['curious', 'cheery'] as const) expect(npcsOnMap(s, 'millbrook').some(n => n.x === AFTERNOON_SPOTS[v][0][0] && n.y === AFTERNOON_SPOTS[v][0][1])).toBe(false);
    }
  });
  it('a hero standing on their place is stepped around', () => {
    const s = afternoon(); at(s, ...(AFTERNOON_SPOTS.curious[0] as unknown as [number, number])); expect(npcsOnMap(s, 'millbrook').find(n => n.id === peer(s, 'curious'))).toMatchObject({ x: 18, y: 42 });
  });
});

describe('activities and memory', () => {
  it('each person offers two; the choices made are what they bring up on a later day, once', () => {
    let s = afternoon(); offer(s, 'curious'); expect(offered(s)).toEqual(['The mill wheel', 'The marked stone', 'Just talk', 'Not today']); pick(s, 'Not today');
    offer(s, 'cheery'); expect(offered(s)).toEqual(['A game on the green', 'A tall tale', 'Just talk', 'Not today']); pick(s, 'Not today');
    wheel(s, 'Longer paddles', 'something else'); expect(s.flags['after:mem:wheel']).toBe('paddles_changed');
    tale(s, 'mule', 'never seen'); expect(s.flags['after:mem:tale']).toBe('mule_gone');
    talk(s, peer(s, 'curious')); expect(s.pending!.id).toBe('as_offer_curious'); expect(offered(s)).not.toContain('The mill wheel'); pick(s, 'Not today');   // not the same day
    nextAfternoon(s); s = load(s);
    expect(talk(s, peer(s, 'curious'))).toBe('as_ack_wheel_paddles_changed'); expect(find('event', s.pending!.id)!.text).toContain('longer paddles'); pick(s, 'Go on');
    expect(s.pending!.id).toBe('as_offer_curious'); expect(s.pending!.npc).toBe(peer(s, 'curious')); expect(offered(s)).toContain('The mill wheel'); pick(s, 'Not today');
    expect(talk(s, peer(s, 'curious'))).toBe('as_offer_curious'); pick(s, 'Not today');
    expect(talk(s, peer(s, 'cheery'))).toBe('as_ack_tale_mule_gone'); expect(find('event', s.pending!.id)!.text).toMatch(/mule.*never seen again/s); pick(s, 'See you'); expect(s.pending).toBeFalsy();
  });
  it('the game and the stone: two further shapes, each remembered', () => {
    const s = afternoon(); game(s, 'I will run', 'woodpile'); expect(s.flags['after:mem:game']).toBe('runner_b');
    stone(s, 'Copy', 'own idea'); expect(s.flags['after:mem:stone']).toBe('copied_idea'); expect(s.flags['after:stone']).toBeUndefined();
    nextAfternoon(s); expect(talk(s, peer(s, 'curious'))).toBe('as_ack_stone_copied_idea'); pick(s, 'See you'); expect(talk(s, peer(s, 'cheery'))).toBe('as_ack_game_runner_b');
  });
  it('the stone reads like any sign unless asked for; the errand can be dropped', () => {
    const s = afternoon(); at(s, 23, 41); spatial(s)!.facing = 's'; expect(interact(s).kind).toBe('sign'); expect(doAction(s, 'spatial_look', { spot: 'marked_stone' }).ok).toBe(false);
    offer(s, 'curious'); pick(s, 'The marked stone'); pick(s, 'I will go'); offer(s, 'curious'); expect(offered(s)).not.toContain('The marked stone'); pick(s, 'Never mind'); offer(s, 'curious'); expect(offered(s)).toContain('The marked stone');
  });
  it('saying you will tell them later keeps the rest of the afternoon, and a second errand is asked differently', () => {
    const s = afternoon(); offer(s, 'curious'); pick(s, 'The marked stone'); pick(s, 'I will go'); at(s, 23, 41); spatial(s)!.facing = 's'; doAction(s, 'spatial_look', { spot: 'marked_stone' }); pick(s, 'Trace');
    const c = peer(s, 'curious'); expect(talk(s, c)).toBe('as_stone_report_traced'); pick(s, 'later');
    expect(s.pending!.id).toBe('as_offer_curious'); expect(s.pending!.npc).toBe(c); expect(offered(s)).toEqual(['The mill wheel', 'Never mind the stone', 'Just talk', 'Not today']); pick(s, 'The mill wheel'); pick(s, 'More water'); pick(s, 'I still');
    expect(talk(s, c)).toBe('as_stone_report_traced'); pick(s, 'Tell exactly'); nextAfternoon(s); offer(s, 'curious'); pick(s, 'The marked stone'); expect(s.pending!.id).toBe('as_stone_ask_again');
  });
  it('only an authored opening follow-up keeps the speaker: an ordinary queued event does not', () => {
    const s = afternoon(); const c = offer(s, 'curious'); const ordinary = all('event').find(e => !e.decks.includes('opening:story') && !e.npc)!.id;
    choose(s, choiceViews(s).find(v => v.text === 'Not today')!.index); s.queue.unshift(ordinary); closeEvent(s); expect(s.pending!.id).toBe(ordinary); expect(s.pending!.npc).toBeUndefined(); expect(c).toBeTruthy();
  });
  it('declining or leaving costs nothing: no reward, no time, nothing lost', () => {
    const s = afternoon(); const c = peer(s, 'curious'), h = peer(s, 'cheery'); const before = () => JSON.stringify([s.clock, s.gold, s.hero, s.relations[c]?.value ?? 0, s.relations[h]?.value ?? 0, charXp(s), practice(s), s.sys.childhood && (s.sys.childhood as { ledger?: object }).ledger]);
    offer(s, 'curious'); pick(s, 'Not today'); offer(s, 'cheery'); pick(s, 'Not today');   // any witness question is out of the way first
    const was = before();
    offer(s, 'curious'); pick(s, 'Not today'); offer(s, 'curious'); pick(s, 'The mill wheel'); pick(s, 'I have to go'); offer(s, 'curious'); pick(s, 'The mill wheel'); pick(s, 'More water'); pick(s, 'I have to go');
    offer(s, 'curious'); pick(s, 'Just talk'); offer(s, 'cheery'); pick(s, 'A game'); pick(s, 'I will call'); pick(s, 'I have to go'); offer(s, 'cheery'); pick(s, 'A tall tale'); pick(s, 'A star'); pick(s, 'I have to go');
    expect(before()).toBe(was);
  });
  it('a reload at every step continues the same conversation; a choice cannot be made twice', () => {
    let s = afternoon(); const c = offer(s, 'curious');
    const step = (part: string) => { s = load(s); expect(s.pending!.npc).toBe(c); const v = choiceViews(s).find(x => x.text.includes(part))!; choose(s, v.index); expect(() => choose(s, v.index)).toThrow(); s = load(s); closeEvent(s); };
    step('The mill wheel'); expect(s.pending!.id).toBe('as_wheel_guess'); step('heavier'); expect(s.pending!.id).toBe('as_wheel_look_weight'); step('cannot tell');
    expect(s.pending).toBeFalsy(); expect(relOf(s, c)).toBeGreaterThanOrEqual(5); expect(L(s).xp).toBe(3);
  });
  it('a witness who is one of the two asks first; leaving it open does not block the afternoon, and no line claims anything about the awakening', () => {
    let checked = 0;
    for (let seed = 1; seed < 40 && checked < 2; seed++) {
      const s = afternoon(seed); const w = witnessPeerId(s)!; const v = voiceOf(s, w); if (v !== 'curious' && v !== 'cheery') continue; checked++;
      expect(npcsOnMap(s, 'millbrook').filter(n => n.id === w)).toHaveLength(1);
      expect(talk(s, w)).toBe('m_peer_ask'); pick(s, 'think about it'); expect(talk(s, w)).toBe(`as_offer_${v}_m_peer_ask`); pick(s, 'About what you saw');
      expect(s.pending!.id).toBe('m_peer_ask'); expect(s.pending!.npc).toBe(w); pick(s, 'No. Keep'); expect(talk(s, w)).toBe(`as_offer_${v}`); pick(s, 'Not today');
    }
    expect(checked).toBe(2);
    const missed = afternoon(4242, false); wheel(missed); nextAfternoon(missed); talk(missed, peer(missed, 'curious'));
    for (const e of ['as_offer_curious', 'as_offer_cheery', 'as_wheel_guess', 'as_look_stone', 'as_stone_ask', 'as_game_role', 'as_tale_hero']) expect(JSON.stringify(find('event', e)!)).not.toMatch(/awaken|talent|ceremony/i);
  });
});

describe('the limits, through the real actions', () => {
  const lesson = (s: S) => { at(s, 4, 6, 'millbrook_school'); const r = doAction(s, 'child_lessons'); expect(r.ok, r.msg).toBe(true); finish(s); if (s.pending) pick(s, s.pending.id === 'm_orchard' ? 'No, not me' : 'Nod'); return r; };
  function pupil(seed = 4242) { const s = afternoon(seed); until(s, 16); talk(s, teacherId(s)!); pick(s, 'Just say hello'); advanceMinutes(s, DAY); until(s, 8); return s; }
  const nextMorning = (s: S) => { advanceMinutes(s, DAY - 3 * HOUR); until(s, 8); };
  it('a lesson pays 3 XP once, by one path; talent multiplies practice once', () => {
    const s = pupil(); const x = charXp(s); lesson(s); expect(charXp(s) - x).toBe(3); expect(Object.keys(s.stats).filter(k => k.startsWith('charxp:'))).toEqual(['charxp:life']);
    const d = Object.keys(practice(s))[0]; const mult = [1, 1.15, 1.3, 1.5, 1.75, 2.05, 2.4][character(s).talent[d]]; expect(practice(s)[d]).toBeCloseTo(L(s).base[d] * mult, 6);
  });
  it('the weekly curve and the weekly XP limit, and both start again on day 8', () => {
    const s = pupil(); const got: number[] = []; let d = '';
    while (day(s) <= 7) { lesson(s); d = Object.keys(L(s).base)[0]; got.push(L(s).base[d]); nextMorning(s); }
    const step = got.map((v, i) => +(v - (got[i - 1] ?? 0)).toFixed(4)); expect(step.slice(0, 5)).toEqual([step[0], +(step[0] * 0.75).toFixed(4), +(step[0] * 0.5).toFixed(4), +(step[0] * 0.25).toFixed(4), 0]);
    expect(L(s).xp).toBeLessThanOrEqual(9); lesson(s); expect(L(s).weekXp).toBe(1); expect(+(L(s).base[d] - got[got.length - 1]).toFixed(4)).toBe(step[0]);
  });
  it('a full season of everything, every day, stays inside every limit; the short thirteenth week counts; the next season starts clean', () => {
    let s = pupil(); const c = peer(s, 'curious'), h = peer(s, 'cheery'); const turn = s.clock.turn; const gold = s.gold;
    let n = 0; until(s, 14); for (const v of ['curious', 'cheery'] as const) { offer(s, v); pick(s, 'Not today'); } until(s, 8);   // authored first words are out of the way
    const rel0 = { c: relOf(s, c), h: relOf(s, h) }; const attr0 = { ...s.hero.attrs }; const weeks = new Set<number>(); let peak = L(s);
    while (s.clock.turn === turn && day(s) <= 89) {
      // every activity that fits an afternoon (two hours each), both people, stone and wheel on alternate days
      lesson(s); until(s, 14); if (n++ % 2) stone(s); else wheel(s); game(s); tale(s); peak = L(s); weeks.add(peak.week);
      until(s, 8);   // from the evening: the next morning, every day of the season
      if (day(s) % 30 === 0) s = load(s);
    }
    expect(weeks.has(12)).toBe(true); expect(peak.xp).toBe(117); expect(peak.xp).toBeLessThanOrEqual(XP_SEASON_CAP);
    const total = Object.values(peak.base).reduce((a, b) => a + b, 0); expect(total).toBeLessThanOrEqual(16.0001); for (const v of Object.values(peak.base)) expect(v).toBeLessThanOrEqual(10.0001);
    expect(peak.attr).toBe(1); expect(Object.values(s.hero.attrs).reduce((a, b) => a + b, 0) - Object.values(attr0).reduce((a, b) => a + b, 0)).toBe(1);
    expect(peak.rel[c]).toBe(25); expect(peak.rel[h]).toBe(25); expect(relOf(s, c) - rel0.c).toBe(25); expect(relOf(s, h) - rel0.h).toBe(25); expect(s.gold).toBe(gold);
    expect(character(s).level).toBe(2); expect(character(s).statPoints).toBe(1);
    // limits reached: the activity is still there and still remembered
    until(s, 14); wheel(s, 'heavier', 'cannot tell'); expect(s.flags['after:mem:wheel']).toBe('weight_unsure');
    advanceMinutes(s, 3 * DAY); expect(s.clock.turn).toBe(turn + 1); until(s, 14); wheel(s); expect(L(s).xp).toBe(3); expect(L(s).rel[c]).toBe(1); expect(L(s).ever).toContain(`${c}:wheel`);
  });
  it('repeating inside one week pays no more relationship than the first time', () => {
    const s = afternoon(); const h = peer(s, 'cheery'); offer(s, 'cheery'); pick(s, 'Not today'); const r = relOf(s, h); game(s); expect(relOf(s, h) - r).toBe(5); nextAfternoon(s); game(s); expect(relOf(s, h) - r).toBe(5); tale(s); expect(relOf(s, h) - r).toBe(10); nextAfternoon(s); game(s); expect(relOf(s, h) - r).toBe(10);
  });
  it('the fifth session of a week adds nothing, the limits hold, activities train nothing, and a poor child keeps one schooling', () => {
    const l = L(afternoon()); expect([1, 2, 3, 4, 5, 6].map(() => practiceCredit(l, 'research', 0.4))).toEqual([0.4, 0.3, 0.2, 0.1, 0, 0]);
    l.base = { research: 9.9 }; l.weekPractice = {}; expect(practiceCredit(l, 'research', 0.4)).toBeCloseTo(0.1, 6); l.base = { research: 10, faith: 5.8 }; expect(practiceCredit(l, 'exploration', 0.4)).toBeCloseTo(0.2, 6);
    const c = afternoon(); const before = { ...practice(c) }; wheel(c); game(c); expect(practice(c)).toEqual(before); expect(L(c).base).toEqual({});
    for (const family of ['destitute', 'peasant']) {
      const s = newOpeningRun({ seed: 11, family }, META); at(s, 7, 18); doAction(s, 'opening_wait_awakening'); doAction(s, 'opening_go_home'); until(s, 8); talk(s, teacherId(s)!); pick(s, 'Just say hello');
      for (let i = 0; i < 12; i++) { lesson(s); nextMorning(s); }
      expect(Object.keys(practice(s))).toHaveLength(1); expect(character(s).education.filter(e => e.kind === 'school' || e.kind === 'home').length).toBeLessThanOrEqual(2);
    }
  });
  it('authored one-time gains are outside the routine limit', () => {
    const s = afternoon(); const g = guardianId(s)!; const c = peer(s, 'curious'); wheel(s); L(s).rel[c] = 25; const t = teacherId(s)!; const r = relOf(s, t); talk(s, t); pick(s, 'Just say hello'); expect(relOf(s, t)).toBe(r + 1); expect(L(s).rel[t]).toBeUndefined(); expect(g).toBeTruthy();
  });
});

describe('who it is for, and older saves', () => {
  it('ends with childhood; ordinary lives see and draw nothing new', () => {
    const s = afternoon(); const c = peer(s, 'curious'); s.hero.ageSeasons = 16 * 4; expect(sceneFor(s, c) ?? '').not.toMatch(/^as_/); expect(npcsOnMap(s, 'millbrook').some(n => n.x === 19 && n.y === 42)).toBe(false);
    const p = newRun({ mode: 'custom', seed: 9, race: 'human', startAge: 10 }, META); p.location = 'millbrook'; at(p, 23, 41); spatial(p)!.facing = 's'; expect(interact(p).kind).toBe('sign');
    const x = charXp(p); expect(doAction(p, 'child_lessons').ok).toBe(true); expect(charXp(p) - x).toBeGreaterThan(30); expect((p.sys.childhood as { ledger?: object }).ledger).toBeUndefined();
  });
  const RAW = import.meta.glob(['../../core/__tests__/saves/pre_s1/*.json', '../../core/__tests__/saves/opening/p2b2_heard.json'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
  it('the captured saves are there', () => expect(Object.keys(RAW).length).toBe(4));
  for (const [f, raw] of Object.entries(RAW)) {
    it(`${f.split('/').pop()}: keeps every value, then does an activity`, () => {
      const s = deserialize(raw); const kept = JSON.parse(raw).run;
      expect(s.flags).toEqual(kept.flags); expect(s.sys.childhood).toEqual(kept.sys.childhood); expect(s.hero).toEqual(kept.hero); expect(s.relations).toEqual(kept.relations);
      if (s.pending?.result) closeEvent(s); else if (s.pending) pick(s, 'think about it');
      const x = charXp(s), before = { ...practice(s) }; advanceMinutes(s, DAY); until(s, 15); wheel(s); expect(charXp(s) - x).toBe(3); expect(L(s).xp).toBe(3);
      for (const [k, v] of Object.entries(before)) expect(practice(s)[k]).toBeGreaterThanOrEqual(v); expect(load(s).sys.childhood).toEqual(s.sys.childhood);
    });
  }
});
