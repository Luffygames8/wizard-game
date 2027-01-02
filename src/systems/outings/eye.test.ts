import { beforeAll, describe, expect, it } from 'vitest';
import { all, newCtx, openTrack, tracks, type RunState } from '../../core';
import { boot } from '../../core/boot';
import { deserialize, serialize } from '../../core/save';
import { metaFor } from '../../sim/sim';
import { newOpeningRun } from '../awakening/opening';
import { TRAILS } from '../../data/outings/eye.table';
import { mapById } from '../spatial';
import { eyeLook } from './eye';
import { opportunities } from './list';
import { apply, lookScene } from './rules';

beforeAll(() => { expect(boot()).toEqual([]); });
const hero = (age = 25) => { const s = newOpeningRun({ seed: 5 }, metaFor('all')); s.location = 'millbrook'; s.status = 'active'; s.hero.ageSeasons = age * 4; s.sys.outings = { v: 1 } as never; return s; };
const train = (s: RunState, key: string, rank: number) => { const k = key === 'bond' ? 'tamer' : key === 'magic' ? 'fire' : key; if (!tracks(s)[k]) openTrack(s, k, key); tracks(s)[k].rank = rank; };
const step = (s: RunState, t: string) => apply(s, t, newCtx({ source: 'test' }));

describe('what training lets you notice', () => {
  it('has fifteen finds, each at its own real place with a scene', () => {
    const spots = TRAILS.flatMap(t => t.finds.map(f => f.spot));
    expect(new Set(spots).size).toBe(15);
    const marks = ['millbrook', 'millbrook_road'].flatMap(id => mapById(id)!.marks.map(m => m.id));
    for (const spot of spots) expect(marks, spot).toContain(spot);
    for (const t of TRAILS) for (const n of [1, 2, 3]) expect(all('event').some(e => e.id === `ou_eye_${t.key}_${n}`)).toBe(true);
  });
  it('shows nothing untrained, then one find a rank, in order, once', () => {
    for (const t of TRAILS) {
      const s = hero(); const [a, b, c] = t.finds.map(f => f.spot);
      for (const k of Object.keys(tracks(s))) tracks(s)[k].rank = 0;
      expect(eyeLook(s, a)).toBeUndefined(); train(s, t.key, 1);
      expect(eyeLook(s, a)).toBe(`ou_eye_${t.key}_1`); expect(eyeLook(s, b)).toBeUndefined(); expect(opportunities(s).some(r => r.id === 'eye')).toBe(true);
      step(s, `eye.${t.key}.2`); expect(eyeLook(s, a)).toBe(`ou_eye_${t.key}_1`);
      step(s, `eye.${t.key}.1`); expect(eyeLook(s, a)).toBeUndefined(); expect(eyeLook(s, b)).toBeUndefined();
      train(s, t.key, 3); step(s, `eye.${t.key}.2`); step(s, `eye.${t.key}.3`); const gold = s.gold; step(s, `eye.${t.key}.3`);
      expect(s.gold).toBe(gold); expect(eyeLook(s, c)).toBeUndefined(); expect(eyeLook(deserialize(serialize(s, 0)), c)).toBeUndefined();
    }
  });
  it('waits behind anything in hand, and is for the grown only', () => {
    const s = hero(); train(s, 'alchemy', 1); s.sys.outings = { v: 1, basket: { n: 0, want: 'sage' } } as never; expect(lookScene(s, 'sage_clearing')).toMatch(/pick_sage/);
    const child = hero(12); train(child, 'alchemy', 3); expect(eyeLook(child, 'sage_clearing')).toBeUndefined();
  });
});
