import { it, expect, beforeEach } from 'vitest';
import { setup, run } from './fixture';
import { registerContent } from '../db';
import { openTrack, gainXp, breakthrough, rankOf, rankCap, track, xpToNext, recordAccomplishment } from '../progress';
import { spendTime } from '../clock';

beforeEach(() => {
  setup();
  registerContent('powerSystem', [{
    id: 'martial', name: 'Martial', desc: 'd', resource: { id: 'vigor', name: 'Vigor', color: '#f90', regenPerSeason: 10, regenOnRest: 5 },
    scope: 'single', ranks: ['L0', 'L1', 'L2', 'L3', 'L4'], xpBase: 10, rankCurve: [1, 2, 3, 4], breakthroughAt: [3],
    sources: [{ id: 'drill', name: 'Drill', xp: 5, seasonCap: 15 }, { id: 'combat', name: 'Combat', xp: 20, seasonCap: 100 }], crossTrainCap: 2,
  }]);
});

it('ranks up through the curve; cross-training costs time but has no ceiling; ranks need proof or a breakthrough', () => {
  const s = run({ class: 'swordsman' }); // fixture swordsman uses 'arcane' as primary → martial is cross-training
  openTrack(s, 'martial', 'martial');
  expect(rankCap(s, track(s, 'martial')!)).toBe(4); // no cross-training ceiling (roadmap §6.7)
  expect(xpToNext(s, track(s, 'martial')!)).toBe(15); // 10 × curve 1 × cross-training cost 1.5
  expect(gainXp(s, 'martial', 50, 'drill').gained).toBe(15); // season cap
  expect(gainXp(s, 'martial', 50, 'drill').blocked).toBe('season_cap');
  expect(rankOf(s, 'martial')).toBe(1); // the first rank needs only XP
  spendTime(s, 4); gainXp(s, 'martial', 15, 'drill');
  spendTime(s, 4); gainXp(s, 'martial', 15, 'drill'); // 30 = 10 × curve 2 × 1.5
  expect(rankOf(s, 'martial')).toBe(1);
  expect(track(s, 'martial')!.ready).toBe(true); // rank 2 waits for a demonstration
  expect(track(s, 'martial')!.gate).toBe('proof');
  expect(recordAccomplishment(s, 'martial', 'a victory')).toBe(true);
  expect(rankOf(s, 'martial')).toBe(2);
  spendTime(s, 4);
  gainXp(s, 'martial', 100, 'combat'); // combat is itself a proof, but rank 3 needs a breakthrough trial
  expect(rankOf(s, 'martial')).toBe(2);
  expect(track(s, 'martial')!.gate).toBe('trial');
  spendTime(s, 4);
  expect(gainXp(s, 'martial', 10, 'combat').blocked).toBe('breakthrough');
  breakthrough(s, 'martial', false);
  expect(track(s, 'martial')!.ready).toBe(false);
  spendTime(s, 4); gainXp(s, 'martial', 100, 'combat');
  expect(breakthrough(s, 'martial', true)).toBe(true);
  expect(rankOf(s, 'martial')).toBe(3);
});

it('diminishing-returns scale and modifiers apply', () => {
  const s = run(); // human: xp:* ×1.1
  openTrack(s, 'm', 'martial');
  expect(gainXp(s, 'm', 10, 'combat', 0.5).gained).toBe(6);
});
