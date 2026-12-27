import { it, expect, beforeEach } from 'vitest';
import { newMeta, creationCost, CREATION_BUDGET, find } from '../../core';
import { world } from './testkit';
import { creationOptions, resolveRandomParts, startRun, RANDOM, creationState } from './index';

beforeEach(world);

it('lists options per part with Random first in custom mode, and marks locked items', () => {
  const meta = newMeta();
  const classes = creationOptions('class', meta);
  expect(classes[0]).toMatchObject({ id: RANDOM, random: true });
  expect(classes.find(c => c.id === 'secret')!.locked).toBe(true);
  expect(classes.find(c => c.id === 'wizard')!.locked).toBe(false);
  expect(creationOptions('class', meta, { mode: 'preset' })[0].id).not.toBe(RANDOM);
  expect(creationOptions('gift', meta).find(t => t.id === 'dragon_dreamer')!.locked).toBe(true);
  meta.unlocks.push('talent_dragon_dreamer');
  expect(creationOptions('gift', meta).find(t => t.id === 'dragon_dreamer')!.locked).toBe(false);
  expect(creationOptions('flaw', meta).find(f => f.id === 'frail')!.cost).toBe(-3);
  expect(creationOptions('family', meta).map(f => f.id)).toContain('noble');
  expect(creationOptions('lineage', meta, { race: 'beastfolk' }).map(l => l.id)).toEqual([RANDOM, 'lupine', 'feline']);
  expect(creationOptions('lineage', meta, { race: 'dwarf' })).toEqual([]);
  expect(creationOptions('lineage', meta, { race: RANDOM }).map(l => l.id)).toEqual([RANDOM]);
  expect(creationOptions('preset', meta).map(p => p.id)).toEqual(['hedge_mage']);
  expect(creationOptions('background', meta).map(p => p.id)).toEqual([RANDOM, 'farmhand', 'noble_heir']);
});

it('resolves per-part Random deterministically, never locked, always within budget', () => {
  const meta = newMeta();
  const base = { mode: 'custom' as const, class: RANDOM, race: RANDOM, lineage: RANDOM, background: RANDOM, family: RANDOM, gift: RANDOM, flaw: RANDOM };
  const a = resolveRandomParts({ ...base, seed: 'abc' }, meta);
  const b = resolveRandomParts({ ...base, seed: 'abc' }, meta);
  expect(a).toEqual(b);
  expect(a.rolled).toEqual(['class', 'race', 'lineage', 'flaw', 'background', 'family', 'gift']);
  const classes = new Set<string>();
  for (let seed = 1; seed <= 60; seed++) {
    const { opts } = resolveRandomParts({ ...base, seed }, meta);
    classes.add(opts.class!);
    expect(opts.class).not.toBe('secret');
    expect(opts.gift).not.toBe('dragon_dreamer');
    expect(creationCost(opts).cost).toBeLessThanOrEqual(CREATION_BUDGET);
    for (const k of ['class', 'race', 'background', 'family', 'gift', 'flaw'] as const) expect(opts[k]).not.toBe(RANDOM);
    if (opts.lineage) expect(find('race', opts.race)!.lineages!.some(l => l.id === opts.lineage)).toBe(true);
  }
  expect(classes.size).toBeGreaterThan(3);
});

it('fixed parts are kept and costed before random ones fill the rest of the budget', () => {
  const { opts, rolled } = resolveRandomParts({ mode: 'custom', seed: 3, class: 'swordsman', race: 'human', family: 'noble', gift: RANDOM, attrBuy: { might: 3 } });
  expect(rolled).toEqual(['gift']);
  expect(opts.class).toBe('swordsman'); expect(opts.family).toBe('noble');
  // 6 (noble) + 3 (attrs) leaves 1 point: no talent costs that little
  expect(opts.gift).toBeUndefined();
  expect(creationCost(opts).cost).toBeLessThanOrEqual(CREATION_BUDGET);
});

it('startRun builds a real run, records rolled parts, and leaves preset/random modes to core', () => {
  const s = startRun({ startAge: 16, mode: 'custom', seed: 9, class: RANDOM, race: 'human', background: 'farmhand', family: 'peasant', gift: RANDOM });
  expect(creationState(s).randomParts).toEqual(['class', 'gift']);
  expect(s.flags.random_mode).toBeUndefined(); // partial random gets no Legacy bonus
  expect(s.meters.social_class).toBe(1);
  const r = startRun({ startAge: 16, mode: 'random', seed: 9 });
  expect(r.flags.random_mode).toBe(true);
  expect(creationState(r).randomParts).toEqual([]);
  const same = (seed: number) => startRun({ startAge: 16, mode: 'custom', seed, class: RANDOM, race: RANDOM }).hero;
  expect({ ...same(5), name: '' }).toEqual({ ...same(5), name: '' });
  const p = startRun({ startAge: 16, mode: 'preset', seed: 1, preset: 'hedge_mage' });
  expect(p.hero.class).toBe('wizard');
});

it('family statuses set social class and starting gold', () => {
  const rich = startRun({ startAge: 16, mode: 'custom', seed: 1, class: 'wizard', race: 'human', family: 'noble' });
  const poor = startRun({ startAge: 16, mode: 'custom', seed: 1, class: 'wizard', race: 'human', family: 'destitute' });
  expect(rich.meters.social_class).toBe(5);
  expect(poor.meters.social_class).toBe(0);
  expect(rich.gold).toBeGreaterThan(poor.gold);
  expect(rich.flags.noble_blood).toBe(true);
});

it('leaving everything to fate never breaks the race\'s own budget (S18: it did for races with fewer points)', () => {
  for (let seed = 1; seed <= 600; seed++) {
    const { opts } = resolveRandomParts({ mode: 'custom', seed, class: RANDOM, race: RANDOM, lineage: RANDOM, background: RANDOM, family: RANDOM, gift: RANDOM });
    const { cost, budget } = creationCost(opts);
    expect(cost, `seed ${seed} ${opts.race}`).toBeLessThanOrEqual(budget);
  }
});

it('a random race or lineage leaves room for attribute points already bought (S18 audit)', () => {
  for (let seed = 1; seed <= 400; seed++) {
    const { opts } = resolveRandomParts({ mode: 'custom', seed, class: RANDOM, race: RANDOM, lineage: RANDOM, background: RANDOM, family: RANDOM, gift: RANDOM, attrBuy: { intellect: 3, might: 3 } }, newMeta());
    const { cost, budget } = creationCost(opts);
    expect(cost, `seed ${seed} ${opts.race}`).toBeLessThanOrEqual(budget);
  }
});
