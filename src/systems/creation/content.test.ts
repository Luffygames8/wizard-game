import { it, expect } from 'vitest';
import { setup } from '../../core/__tests__/fixture';
import { all, clearContent, registerContent, validateContent, find } from '../../core';
import meters from '../../data/meters/standing.content';
import { install } from './index';
import { loadContent, stubOps, PACKS } from './testkit';
import { focusedPerSeason, maxedPerSeason, seasonsFor, simSeasons, xpBetween, TIER_MULT } from './pace';
import type { PowerSystemDef } from '../../data/schemas';

function onlyOurContent() {
  setup(); install(); stubOps(); clearContent();
  registerContent('meter', meters.items, 'standing');
  loadContent();
}

it('every creation content item validates (schema, ops, op args, cross-refs)', () => {
  onlyOurContent();
  expect(validateContent()).toEqual([]);
  expect(PACKS.every(p => p.items.length > 0)).toBe(true);
});

it('the five core classes exist with distinct power systems, resources, win paths and title tracks', () => {
  onlyOurContent();
  const ids = ['wizard', 'alchemist', 'beast_tamer', 'swordsman', 'blacksmith'];
  const cls = ids.map(id => find('class', id)!);
  expect(cls.every(Boolean)).toBe(true);
  expect(new Set(cls.map(c => c.powerSystem)).size).toBe(5);
  expect(new Set(cls.map(c => c.winPath)).size).toBe(5);
  const res = cls.map(c => find('powerSystem', c.powerSystem)!.resource.id);
  expect(new Set(res).size).toBe(5);
  for (const c of cls) {
    expect(find('winPath', c.winPath)?.class).toBe(c.id);
    expect(c.resources[find('powerSystem', c.powerSystem)!.resource.id]).toBeGreaterThan(0); // own power resource
    expect(c.titleTrack.length).toBe(3);
    expect(c.strengths.length).toBeGreaterThan(0); expect(c.weaknesses.length).toBeGreaterThan(0);
    expect(c.startEffects.length).toBeGreaterThan(0);
  }
  expect(find('class', 'beast_tamer')!.beastSlots).toBe(6);
  expect(cls.filter(c => c.id !== 'beast_tamer').every(c => c.beastSlots === 1)).toBe(true);
});

it('power systems follow the fixed id / resource / rank conventions', () => {
  onlyOurContent();
  const ps = (id: string) => find('powerSystem', id)!;
  expect(ps('magic').resource.id).toBe('mana'); expect(ps('magic').ranks).toHaveLength(8);
  expect(ps('magic').ranks[0]).toBe('Untrained'); expect(ps('magic').ranks[7]).toBe('Archmage');
  expect(ps('martial').resource.id).toBe('vigor'); expect(ps('martial').ranks).toHaveLength(11);
  expect(ps('martial').breakthroughAt).toEqual([3, 5, 7, 9, 10]); expect(ps('martial').ranks[10]).toBe('Sword Saint');
  expect(ps('style').ranks).toEqual(['Untrained', 'Novice', 'Apprentice', 'Adept', 'Expert', 'Master']);
  expect(ps('alchemy').resource.id).toBe('focus'); expect(ps('alchemy').ranks[7]).toBe('Grand Alchemist'); expect(ps('alchemy').ranks).toHaveLength(8);
  expect(ps('smithing').resource.id).toBe('heat'); expect(ps('smithing').ranks[7]).toBe('Legend-Smith');
  expect(ps('bond').resource.id).toBe('bond'); expect(ps('bond').ranks).toHaveLength(8);
  expect(ps('faith').resource.id).toBe('devotion'); expect(ps('faith').ranks).toHaveLength(8);
  for (const p of all('powerSystem')) {
    expect(p.rankCurve.length).toBeGreaterThanOrEqual(p.ranks.length - 1);
    for (let i = 1; i < p.rankCurve.length; i++) expect(p.rankCurve[i]).toBeGreaterThan(p.rankCurve[i - 1]); // each rank costs more
    for (const src of p.sources) expect(src.seasonCap).toBeGreaterThan(0);
    // §4: no single source can raise a system on its own — every source is far below one season's total
    expect(Math.max(...p.sources.map(x => x.seasonCap))).toBeLessThan(xpBetween(p, 1, p.ranks.length - 1) / 20);
  }
});

it('win paths cover every general and class path of §3', () => {
  onlyOurContent();
  for (const id of ['stop_calamity', 'founder_lineage', 'throne', 'bone_throne', 'dark_lord', 'grand_champion', 'archmage', 'sword_saint', 'philosophers_stone', 'elixir_of_life', 'legendary_forging', 'primordial_bond'])
    expect(find('winPath', id), id).toBeTruthy();
});

it('family statuses span the social ladder; talents include the Beast Star; flaws refund', () => {
  onlyOurContent();
  const fam = all('family').map(f => f.socialClass).sort();
  expect(fam).toEqual([0, 1, 2, 3, 4, 5]);
  expect(find('family', 'destitute')!.cost).toBeLessThan(find('family', 'noble')!.cost);
  expect(all('talent').length).toBeGreaterThanOrEqual(8);
  expect(all('flaw').length).toBeGreaterThanOrEqual(8);
  expect(find('talent', 'beast_star')!.startEffects).toContainEqual({ op: 'slotsMod', amount: 1 });
  expect(all('flaw').every(f => f.refund > 0)).toBe(true);
});

it('pacing: the top of each primary system takes most of a 120–200 season life', () => {
  onlyOurContent();
  const ps = (id: string) => find('powerSystem', id)! as PowerSystemDef;
  const check = (p: PowerSystemDef, xp: number) => {
    const { focused, maxed } = seasonsFor(p, xp);
    expect(focused, `${p.id} focused`).toBeGreaterThanOrEqual(80);
    expect(focused, `${p.id} focused`).toBeLessThanOrEqual(160);
    expect(maxed, `${p.id} maxed`).toBeGreaterThanOrEqual(45);
  };
  for (const id of ['martial', 'faith']) check(ps(id), xpBetween(ps(id), 1, ps(id).ranks.length - 1));
  // crafting systems (Phase 4): paced at the XP per season the simulator measured for a focused player, not the
  // nominal sum of their many situational sources. The top takes most of a life; a middle rank (Expert/Trainer, 4)
  // comes around mid-life. Maxing every cap every season (impossible in 4 slots) still takes years.
  for (const id of ['alchemy', 'smithing', 'bond']) {
    const p = ps(id);
    const top = simSeasons(p, xpBetween(p, 1, p.ranks.length - 1));
    expect(top, `${id} top`).toBeGreaterThanOrEqual(90); expect(top, `${id} top`).toBeLessThanOrEqual(200);
    const mid = simSeasons(p, xpBetween(p, 1, 4));
    expect(mid, `${id} mid`).toBeGreaterThanOrEqual(25); expect(mid, `${id} mid`).toBeLessThanOrEqual(70);
    expect(seasonsFor(p, xpBetween(p, 1, p.ranks.length - 1)).maxed, `${id} maxed`).toBeGreaterThanOrEqual(8);
  }
  // magic: the class path is Archmage of a Tier 4 school, reached via Adept in a T1, T2 and T3 school on the affinity web
  const m = ps('magic');
  const chain = xpBetween(m, 1, 3, TIER_MULT[1]) + xpBetween(m, 1, 3, TIER_MULT[2]) + xpBetween(m, 1, 3, TIER_MULT[3]) + xpBetween(m, 1, 7, TIER_MULT[4]);
  check(m, chain);
  // styles are a side ladder: a style to Master takes years, not a life
  const st = seasonsFor(ps('style'), xpBetween(ps('style'), 1, 5)).focused;
  expect(st).toBeGreaterThan(10); expect(st).toBeLessThan(40);
  expect(focusedPerSeason(m)).toBeLessThan(maxedPerSeason(m));
});
