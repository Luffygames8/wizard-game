import { describe, it, expect } from 'vitest';
import { boot } from '../core/boot';
import { newRun } from '../core/run';
import { allItems } from '../core/items';
import { metaFor } from '../sim/sim';
import { applyTestKit } from './testKit';
import { POCKETS, bagItems } from '../ui/rpg/items/catalog';
import { candidatesFor, HERO_SLOTS } from '../systems/smithing';

boot();
const mk = () => newRun({ mode: 'custom', seed: 5, class: 'wizard', race: 'human', startAge: 16 }, metaFor('all'));
describe('development test kit', () => {
  it('is opt-in: a normal new life has an empty bag and the kit changes nothing about how lives start', () => {
    expect(allItems(mk())).toEqual([]); expect(mk().gold).toBe(20);
  });
  it('fills every pocket with a spread of rarities, individual unique items and gear for every slot', () => {
    const s = mk(); applyTestKit(s); const v = allItems(s);
    for (const p of POCKETS.filter(x => x.id !== 'all')) expect(bagItems(v, p.id).length, p.id).toBeGreaterThanOrEqual(2);
    expect(new Set(v.map(x => x.rarity ?? 'common')).size).toBeGreaterThanOrEqual(4);
    expect(v.some(x => x.unique)).toBe(true);
    for (const slot of HERO_SLOTS) expect(candidatesFor(s, slot).length, slot).toBeGreaterThan(0);
    expect(s.gold).toBeGreaterThanOrEqual(120);
  });
});
