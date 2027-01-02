import { beforeAll, describe, expect, it } from 'vitest';
import { advanceMinutes, all, newCtx, openTrack, tracks, type RunState } from '../../core';
import { boot } from '../../core/boot';
import { deserialize, serialize } from '../../core/save';
import { metaFor } from '../../sim/sim';
import { newOpeningRun } from '../awakening/opening';
import { CHILDREN, LESSONS_IN } from '../../data/outings/school.table';
import { opportunities } from './list';
import { apply, asks } from './rules';
import { schoolStanding } from './school';

beforeAll(() => { expect(boot()).toEqual([]); });
const hero = (age = 25) => { const s = newOpeningRun({ seed: 5 }, metaFor('all')); s.location = 'millbrook'; s.status = 'active'; s.hero.ageSeasons = age * 4; s.sys.outings = { v: 1 } as never; return s; };
const season = (s: RunState) => { const t = s.clock.turn; while (s.clock.turn === t) advanceMinutes(s, 24 * 60); s.location = 'millbrook'; s.status = 'active'; s.pending = undefined as never; };
const key = (s: RunState) => s.flags['school:cur'] as string;
const kid = (s: RunState) => s.flags[`school:id:${key(s)}`] as string;
const step = (s: RunState, t: string) => apply(s, t, newCtx({ source: 'test' }));

describe('the one who stays behind', () => {
  it('has a scene for every afternoon and every grown path', () => {
    for (const c of CHILDREN) for (const id of [1, 2, 3].map(n => `ou_school_${c.key}_${n}`).concat(LESSONS_IN.map(l => `ou_school_${c.key}_grown_${l}`), `ou_school_${c.key}_heir`))
      expect(all('event').some(e => e.id === id), id).toBe(true);
  });
  it('gives one afternoon a season, takes three, and offers only what the hero knows', () => {
    const s = hero(); season(s); const k = key(s), id = kid(s);
    expect(asks(s, id)[0].scene).toBe(`ou_school_${k}_1`);
    for (const t of Object.values(tracks(s))) t.rank = 0;
    step(s, `school.${k}.strength`); expect(s.flags[`outing:heard:school_${k}`]).toBeUndefined();
    step(s, `school.${k}.listen`); expect(asks(s, id)).toHaveLength(0); step(s, `school.${k}.listen`); expect(s.flags[`outing:heard:school_${k}`]).toBe('listen');
    s.clock.minute = 16 * 60; expect(schoolStanding(s)?.id).toBe(id); expect(opportunities(s).some(r => r.id === 'school')).toBe(false);   // nothing more this season
    season(s); expect(opportunities(s).some(r => r.id === 'school')).toBe(true);
    s.clock.minute = 10 * 60; expect(schoolStanding(s)).toBeUndefined();
  });
  it('sets the path by what was shown most, and they come back grown, once', () => {
    const s = hero(); openTrack(s, 'martial', 'martial'); tracks(s).martial.rank = 2;
    const seen = new Set<string>(); let grown = 0;
    for (let i = 0; i < 90; i++) {
      season(s); if (!key(s)) continue; const a = asks(s, kid(s))[0]; if (!a) continue;
      if (a.scene.includes('_grown_')) { expect(a.scene).toMatch(/_grown_strength$/); expect(s.npcs[kid(s)].young).toBe(false); step(s, `school.${key(s)}.grown`); grown++; }
      else { step(s, `school.${key(s)}.strength`); seen.add(key(s)); }
    }
    expect([seen.size, grown]).toEqual([CHILDREN.length, CHILDREN.length]); expect(key(s)).toBeUndefined();
    expect(deserialize(serialize(s, 0)).flags).toEqual(s.flags);
  });
  it('tells a successor who sat with them, and is for the grown only', () => {
    const s = hero(); season(s); const k = key(s); for (let i = 0; i < 3; i++) { s.flags['school:cur'] = k; s.npcs[kid(s)].location = 'millbrook'; step(s, `school.${k}.listen`); s.clock.turn++; }
    for (const f of Object.keys(s.flags)) if (f.startsWith('outing:heard:')) delete s.flags[f];
    for (let i = 0; i < 60 && !(i > 27 && key(s) === k); i++) season(s); expect(asks(s, kid(s))[0].scene).toBe(`ou_school_${k}_heir`);
    const child = hero(12); season(child); expect(child.flags['school:cur']).toBeUndefined();
  });
});
