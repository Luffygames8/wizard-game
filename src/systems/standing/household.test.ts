/** Household living costs (owner-approved): opening-test children keep their allowance; everyone else pays as before. */
import { describe, it, expect } from 'vitest';
import { boot } from '../../core/boot';
import { advanceMinutes, ageYears, deserialize, doAction, HOUR, newRun, serialize, SEASON_MINUTES, type RunState } from '../../core';
import { newOpeningRun, ALLOWANCE_BY_CLASS } from '../awakening';
import { metaFor } from '../../sim/sim';
import { lifestyleUpkeep } from './meters';
import { ensureSpatial } from '../spatial';

boot();
const META = metaFor('all');
const open = (family: string) => newOpeningRun({ seed: 4242, family }, META);
const FAMILIES = ['destitute', 'peasant', 'commoner', 'burgher'];
const cls = (s: RunState) => Number(s.meters.social_class ?? 0);

describe('a dependent child of an opening life', () => {
  it('keeps the allowance, zero or positive, at the first midnight and every later season until adulthood, with no class penalty', () => {
    for (const family of FAMILIES) {
      const s = open(family); const gold = s.gold, c = cls(s); expect(ALLOWANCE_BY_CLASS as readonly number[]).toContain(gold);
      advanceMinutes(s, 6 * HOUR); expect(s.gold, `${family} first midnight`).toBe(gold); expect(cls(s)).toBe(c);
      let seasons = 0;
      while (ageYears(s) < 15 && s.status === 'active') { advanceMinutes(s, SEASON_MINUTES); seasons++; expect(s.gold, `${family} season ${seasons}`).toBe(gold); expect(cls(s), `${family} class`).toBe(c); }
      expect(seasons).toBeGreaterThan(15); expect(lifestyleUpkeep(s)).toBe(0); expect((s.sys.standing as { ledger?: { lifestyle?: number } }).ledger?.lifestyle).toBeUndefined();
      expect(s.log.filter(l => /You fall to|wealth lifts you/.test(l.text))).toEqual([]);
    }
  });
  it('the season charge itself takes nothing and gives nothing: the purse is identical with the standing hooks on a single boundary', () => {
    for (const gold of [0, 1, 2, 4, 50]) { const s = open('commoner'); s.gold = gold; advanceMinutes(s, 6 * HOUR); expect(s.gold).toBe(gold); }
  });
  it('a child with a fat purse neither pays nor rises a class from it', () => {
    const s = open('commoner'); advanceMinutes(s, 6 * HOUR); s.gold = 100000; const c = cls(s); advanceMinutes(s, 4 * SEASON_MINUTES); expect(s.gold).toBe(100000); expect(cls(s)).toBe(c);
  });
  it('the boundary into sixteen still belongs to childhood; the first season lived at sixteen is the first one charged', () => {
    for (const family of FAMILIES) {
      const s = open(family); const gold = s.gold, c = cls(s); advanceMinutes(s, 6 * HOUR);
      while (ageYears(s) < 16) advanceMinutes(s, SEASON_MINUTES);
      expect(s.gold, `${family} on the sixteenth birthday`).toBe(gold); expect(cls(s)).toBe(c); expect(s.log.filter(l => /You fall to/.test(l.text))).toEqual([]);
      // the charge is exactly what the class held going into the season costs, as for anyone
      s.gold = 100; const cost = lifestyleUpkeep(s); expect(cost > 0).toBe(c > 0); advanceMinutes(s, SEASON_MINUTES); expect(s.gold, `${family} first charged season`).toBe(100 - cost);
    }
  });
  it('saving and reloading just before midnight changes nothing', () => {
    const a = open('commoner'); advanceMinutes(a, 6 * HOUR - 1); const b = deserialize(serialize(a, 0)); advanceMinutes(a, 1); advanceMinutes(b, 1);
    expect(serialize(b, 0)).toBe(serialize(a, 0)); expect(b.gold).toBe(open('commoner').gold);
  });
  it('the awakening, disclosure and lesson still work, and the lesson costs nothing', () => {
    const s = open('commoner'); const gold = s.gold; expect(doAction(s, 'opening_wait_awakening').ok).toBe(true); expect(doAction(s, 'opening_go_home').ok).toBe(true);
    expect((s.sys.awakening as { people: { hero?: unknown } }).people.hero).toBeTruthy(); s.flags['morning:met'] = true; ensureSpatial(s); const st = s.sys.spatial as { map: string; x: number; y: number }; st.map = 'millbrook_school'; st.x = 4; st.y = 6; expect(doAction(s, 'child_lessons').ok).toBe(true); expect(s.gold).toBe(gold);
  });
});

describe('everyone else pays exactly as before', () => {
  it('an ordinary child and an ordinary adult are charged at the boundary', () => {
    for (const startAge of [10, 16]) {
      const s = newRun({ mode: 'custom', seed: 9, race: 'human', family: 'commoner', startAge, ...(startAge === 16 ? { class: 'wizard' } : {}) }, META);
      s.gold = 100; expect(lifestyleUpkeep(s)).toBeGreaterThan(0); advanceMinutes(s, SEASON_MINUTES); expect(s.gold, `age ${startAge}`).toBeLessThan(100);
    }
  });
});
