/** S17: talent, dedication, the season curve, aptitude on professional rolls, trial knowledge, insight and late bloomers. */
import { describe, expect, it } from 'vitest';
import { boot } from '../boot';
import { newRun } from '../run';
import { serialize, deserialize } from '../save';
import {
  APTITUDE_POINTS, DISCIPLINES, aptitudeOf, bloomOf, breakthrough, dedication, deed, gainXp, learningMult, masteryOf, openTrack, proOdds, proTier, seasonCurve, TALENT_MULT, tierOdds, tracks, rollCheck, rollPro, withDerivedRng, all,
} from '../index';
import type { RunState } from '../state';
import { gainStyle, learnStyle } from '../../systems/martial';

boot();
const life = (seed = 1, opening = true, talent = 0) => {
  const s = newRun({ mode: 'custom', seed, startAge: 20, class: 'blacksmith', race: 'human' });
  if (opening) s.flags['opening:life'] = true;
  for (const d of DISCIPLINES) s.hero.char!.talent[d] = talent;
  s.hero.char!.affinities = {};
  return s;
};
const smith = (s: RunState, rank = 0) => { const t = openTrack(s, 'smithing', 'smithing'); t.rank = rank; return t; };
/** XP from one season's `pieces`, without rank limits getting in the way */
const season = (s: RunState, pieces: number[]) => { const t = smith(s); t.mult = 1000; return pieces.reduce((a, x) => a + gainXp(s, 'smithing', x, 'forge').gained, 0); };

describe('the season limit', () => {
  it('is today’s below the cap, bends above it, and never passes cap + 0.3 x talent', () => {
    expect(seasonCurve(30, 40, 1)).toBe(30);
    expect(seasonCurve(60, 40, 1)).toBeGreaterThan(40);
    expect(seasonCurve(1e6, 40, 1)).toBeCloseTo(52, 5);
    expect(seasonCurve(1e6, 40, 2.4)).toBeCloseTo(68.8, 5);
    expect(season(life(1), [30])).toBe(season(life(1, false), [30]));
  });
  it('gives the same for the same practice however it is cut up', () => {
    for (const talent of [0, 3, 6]) {
      const whole = season(life(1, true, talent), [96]);
      expect(season(life(1, true, talent), [12, 12, 12, 12, 12, 12, 12, 12])).toBe(whole);
      expect(season(life(1, true, talent), Array(96).fill(1))).toBe(whole);
    }
  });
  it('is still a wall in an ordinary life', () => {
    expect(season(life(1, false, 6), [96, 96])).toBe(40);
    expect(season(life(1, true, 6), [96, 96])).toBeGreaterThan(40);
  });
  it('records real work even when the season can teach nothing more', () => {
    const s = life(1); season(s, [1e4]); delete tracks(s).smithing.proofs;
    gainXp(s, 'smithing', 12, 'commission'); gainXp(s, 'smithing', 1e4, 'commission'); delete tracks(s).smithing.proofs;
    expect(gainXp(s, 'smithing', 1, 'commission').gained).toBe(0);
    expect(tracks(s).smithing.proofs).toBe(1);
  });
});

describe('dedication', () => {
  const years = (s: RunState, seasons: number, amount: number) => { smith(s).mult = 1000; for (let i = 0; i < seasons; i++) { s.clock.turn++; s.caps = {}; gainXp(s, 'smithing', amount, 'forge'); } };
  it('grows with seasons of real practice, not with tokens, and never past a quarter', () => {
    const s = life(1); years(s, 40, 5);
    expect(dedication(s, 'smithing')).toBe(0);
    years(s, 41, 25);
    expect(dedication(s, 'smithing')).toBeCloseTo(0.25 * 40 / 80, 5);
    years(s, 200, 25);
    expect(dedication(s, 'smithing')).toBeCloseTo(0.25, 5);
    expect(learningMult(s, tracks(s).smithing, 'smithing')).toBeCloseTo(1.25, 5);
    expect(TALENT_MULT[3]).toBeGreaterThan(1.25);
  });
  it('does not change in the middle of a season, and is not hidden talent’s to speed', () => {
    const a = life(1, true, 0), b = life(1, true, 6);
    for (const s of [a, b]) years(s, 10, 19);
    expect([dedication(a, 'smithing'), dedication(b, 'smithing')]).toEqual([0, 0]);
    const c = life(1); years(c, 3, 25); const before = dedication(c, 'smithing');
    c.clock.turn++; c.caps = {}; gainXp(c, 'smithing', 25, 'forge');
    expect(dedication(c, 'smithing')).toBeCloseTo(before + 0.25 / 80, 5);
    const mid = dedication(c, 'smithing'); gainXp(c, 'smithing', 25, 'forge');
    expect(dedication(c, 'smithing')).toBe(mid);
  });
});

describe('aptitude on professional rolls', () => {
  const pro = (rank: number) => ({ discipline: 'smithing', key: 'smithing', rank, top: 7 });
  const odds = (talent: number, rank: number, bonus = 0, dc = 11) => {
    const s = life(1, true, talent); s.hero.char!.talentKnown = ['smithing'];
    return proOdds(s, bonus, dc, pro(rank));
  };
  it('gives nothing to the untrained and about 35 per cent at the top, at even odds', () => {
    expect(odds(6, 0)).toEqual(tierOdds(0, 11));
    const top = odds(6, 7), plain = tierOdds(0, 11);
    expect((top.success + top.crit) / (plain.success + plain.crit)).toBeCloseTo(1.35, 2);
    expect(top.crit).toBeCloseTo(plain.crit, 10);
    for (let t = 1; t < 7; t++) expect(odds(t, 7).fail).toBeLessThanOrEqual(odds(t - 1, 7).fail);
    expect(APTITUDE_POINTS[0]).toBe(0);
  });
  it('never turns a roll into a masterpiece, and draws nothing from the run', () => {
    const s = life(3, true, 6); const rng = s.rng;
    for (let die = 2; die < 20; die++) expect(proTier(s, die, 0, 30, pro(7))).not.toBe('crit');
    expect(proTier(s, 19, 3, 25, pro(7))).toBe(proTier(s, 19, 3, 25, pro(7)));
    expect(s.rng).toBe(rng);
  });
  it('shows nothing of a talent not yet discovered', () => {
    const s = life(1, true, 6); s.hero.char!.talentKnown = [];
    expect(proOdds(s, 0, 11, pro(7))).toEqual(tierOdds(0, 11));
  });
  it('is not there for ordinary lives', () => {
    const s = life(1, false, 6);
    expect(proTier(s, 9, 0, 11, pro(7))).toBe('partial');
  });
});

describe('what trials and great work teach', () => {
  it('counts a failed trial at that threshold, three at most, and forgets it when passed', () => {
    const s = life(1); const t = smith(s, 2);
    for (let i = 0; i < 5; i++) { t.ready = true; breakthrough(s, 'smithing', false); }
    expect(masteryOf(s)!.tries.smithing).toEqual({ rank: 2, n: 3 });
    t.ready = true; breakthrough(s, 'smithing', true);
    expect(masteryOf(s)!.tries.smithing).toBeUndefined();
  });
  it('learns from real work of the highest difficulty, not from examinations or exercises', () => {
    const s = life(1);
    deed(s, { craft: 'smithing', kind: 'exam', diff: 6 }); deed(s, { craft: 'research', kind: 'treatise', diff: 6 }); deed(s, { craft: 'smithing', kind: 'forge', diff: 4 });
    expect(masteryOf(s)?.feats).toBeUndefined();
    for (let i = 0; i < 3; i++) deed(s, { craft: 'smithing', kind: 'unique', diff: 5 });
    deed(s, { craft: 'beasts', kind: 'evolve', diff: 6 });
    expect(masteryOf(s)!.feats).toEqual({ smithing: [5], bond: [6] });
  });
});

describe('late bloomers', () => {
  it('are about one life in twelve, the same every time, between 25 and 45', () => {
    const s = life(1); let n = 0;
    for (let seed = 0; seed < 4000; seed++) {
      s.seed = seed; const b = bloomOf(s);
      if (!b) continue;
      n++; expect(b.age).toBeGreaterThanOrEqual(25); expect(b.age).toBeLessThanOrEqual(45); expect(bloomOf(s)).toEqual(b);
    }
    expect(n / 4000).toBeGreaterThan(0.065); expect(n / 4000).toBeLessThan(0.095);
  });
  it('show nothing before their age, are one tier after it, and are found only by practice', () => {
    const s = life(1); let seed = 0;
    while (!bloomOf({ ...s, seed } as RunState)) seed++;
    s.seed = seed; const b = bloomOf(s)!;
    s.hero.ageSeasons = (b.age - 1) * 4;
    expect(aptitudeOf(s, b.discipline)).toBe(0);
    s.hero.ageSeasons = b.age * 4;
    expect(aptitudeOf(s, b.discipline)).toBe(1);
    expect(s.hero.char!.talent[b.discipline]).toBe(0);
    expect(s.log.some(l => l.text.includes('more in you'))).toBe(false);
    const sys = ({ magic: 'magic', martial: 'martial', alchemy: 'alchemy', smithing: 'smithing', bond: 'bond', faith: 'faith', exploration: 'exploration', research: 'research' } as const)[b.discipline as 'magic'];
    const key = sys === 'magic' ? 'school:fire' : sys === 'bond' ? 'tamer' : sys;
    openTrack(s, key, sys).mult = 1000;
    for (let i = 0; i < 8; i++) { s.clock.turn++; s.caps = {}; gainXp(s, key, 25, 'tome'); }
    expect(s.log.filter(l => l.text.includes('more in you')).length).toBe(1);
  });
});

describe('what the audit found', () => {
  it('keeps a season limit on style practice of every kind', () => {
    for (const source of ['technique', 'training', 'arena', 'event']) {
      const s = life(2); const id = all('martialStyle')[0].id;
      openTrack(s, 'martial', 'martial').rank = 8; learnStyle(s, id); tracks(s)[`style:${id}`].mult = 1000;
      let total = 0; for (let i = 0; i < 50; i++) total += gainStyle(s, id, 15, source).gained;
      expect(total, source).toBeGreaterThan(0); expect(total, source).toBeLessThan(200);
    }
  });
  it('rolls the same after a reload, derived stream or not', () => {
    const s = life(9, true, 6); smith(s, 6);
    const roll = (x: RunState) => [rollPro(x, { dc: 14, using: [{ smithing: true }] }, 'smithing', 'smithing'), withDerivedRng(x, 'k', () => rollPro(x, { dc: 14, using: [{ smithing: true }] }, 'smithing', 'smithing'))];
    expect(roll(deserialize(serialize(s, 1)))).toEqual(roll(s));
  });
  it('rolls exactly as an ordinary check does in an ordinary life', () => {
    const a = life(9, false, 6), b = life(9, false, 6); smith(a, 6); smith(b, 6);
    for (let i = 0; i < 40; i++) expect(rollPro(a, { dc: 14, using: [{ smithing: true }] }, 'smithing', 'smithing')).toEqual(rollCheck(b, { dc: 14, using: [{ smithing: true }] }));
    expect(a.rng).toBe(b.rng);
  });
});

describe('saves', () => {
  it('load without the new state, make it lazily, and keep it', () => {
    const s = life(5); smith(s, 3);
    const old = deserialize(serialize(s, 1));
    expect(old.sys.mastery).toBeUndefined();
    expect(tracks(old).smithing.rank).toBe(3);
    season(old, [30]);
    expect(deserialize(serialize(old, 1)).sys.mastery).toEqual(old.sys.mastery);
  });
});
