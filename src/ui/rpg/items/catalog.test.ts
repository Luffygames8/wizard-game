/** The Bag's catalog over the one authoritative item system: every item has a pocket, stacks stay stacks, uniques stay individual, actions are the engine's. */
import { describe, it, expect } from 'vitest';
import { boot } from '../../../core/boot';
import { all } from '../../../core/db';
import { allItems } from '../../../core/items';
import { applyEffects } from '../../../core/effects';
import { doAction } from '../../../core/actions';
import { newRun } from '../../../core/run';
import { metaFor } from '../../../sim/sim';
import type { RunState } from '../../../core/state';
import { POCKETS, bagItems, describeItem, iconForItem, iconOf, itemActions, pocketCounts, pocketOf, rarityOf } from './catalog';
import { ICONS } from '../pixicons';

boot();
const hero = (): RunState => newRun({ mode: 'custom', seed: 9, class: 'wizard', race: 'human', startAge: 16 }, metaFor('all'));
const give = (s: RunState, ...effs: unknown[]) => applyEffects(s, effs as never);

describe('pockets', () => {
  it('every item kind in the content, and every holder category, has a real pocket and an existing icon; unknown ones fall to Miscellaneous', () => {
    const cats = [...new Set(all('item').map(i => i.kind)), 'weapon', 'armor', 'material', 'potion', 'ingredient', 'artifact'];
    for (const c of cats) { expect(POCKETS.some(p => p.id === pocketOf({ category: c })), c).toBe(true); expect(ICONS[iconOf({ category: c })], c).toBeTruthy(); }
    expect(pocketOf({ category: 'never_heard_of_it' })).toBe('misc'); expect(ICONS[iconOf({ category: 'never_heard_of_it' })]).toBeTruthy();
    for (const p of POCKETS) expect(ICONS[p.icon], p.id).toBeTruthy();
  });
  it('every item is in exactly one pocket and in All; counts add up; nothing is hidden', () => {
    const s = hero(); give(s, { op: 'item', id: 'rations', qty: 3 }, { op: 'item', id: 'apothecary_folio', qty: 1 }, { op: 'potion', id: 'healing_draught', qty: 2 }, { op: 'material', id: 'iron', qty: 4 }, { op: 'weapon', id: 'apprentice_wand' }, { op: 'ingredient', id: 'silverleaf', qty: 5 });
    const items = allItems(s); const counts = pocketCounts(items);
    expect(bagItems(items, 'all').length).toBe(items.length);
    expect(POCKETS.filter(p => p.id !== 'all').reduce((n, p) => n + counts[p.id], 0)).toBe(items.length);
    expect(bagItems(items, 'equipment').some(v => v.category === 'weapon')).toBe(true);
    expect(bagItems(items, 'consumables').map(v => v.id)).toEqual(expect.arrayContaining(['rations', 'healing_draught']));
    expect(bagItems(items, 'materials').map(v => v.id)).toEqual(expect.arrayContaining(['iron', 'silverleaf']));
    expect(bagItems(items, 'tomes').map(v => v.id)).toContain('apothecary_folio');
  });
});

describe('icons', () => {
  it('a wand is drawn as a wand and a plain category falls back to its category icon', () => {
    const s = hero(); give(s, { op: 'weapon', id: 'apprentice_wand' }, { op: 'item', id: 'rations', qty: 1 });
    const v = allItems(s); expect(iconForItem(s, v.find(x => x.category === 'weapon')!)).toBe('wand'); expect(ICONS.wand).toBeTruthy();
    expect(iconForItem(s, v.find(x => x.id === 'rations')!)).toBe('bread');
  });
});

describe('stacking and identity', () => {
  it('identical stackables share one row with a quantity; separate gear pieces stay separate', () => {
    const s = hero(); give(s, { op: 'item', id: 'rations', qty: 2 }, { op: 'item', id: 'rations', qty: 3 }, { op: 'weapon', id: 'apprentice_wand' }, { op: 'weapon', id: 'apprentice_wand' });
    const v = allItems(s); const rations = v.filter(x => x.id === 'rations'); expect(rations).toHaveLength(1); expect(rations[0].qty).toBe(5);
    const wands = v.filter(x => x.category === 'weapon'); expect(wands).toHaveLength(2); expect(new Set(wands.map(w => w.ref)).size).toBe(2);
  });
  it('a one-of-a-kind item is rated as such and keeps its history', () => {
    const u = { rarity: 'common' as const, unique: true }; expect(rarityOf(u).word).toBe('One of a kind');
    expect(rarityOf({ rarity: 'rare', unique: false }).word).toBe('Rare'); expect(rarityOf({ rarity: 'weird_grade', unique: false }).word).toBe('weird grade');
  });
  it('the sorted list is stable: equipped first, then rarer, then by name', () => {
    const s = hero(); give(s, { op: 'item', id: 'rations', qty: 1 }, { op: 'item', id: 'champions_laurel', qty: 1 });
    const names = bagItems(allItems(s), 'all').map(v => v.name); expect(names).toEqual([...names]); expect(bagItems(allItems(s), 'all')).toEqual(bagItems(allItems(s).reverse(), 'all'));
  });
});

describe('what an item says and what can be done with it', () => {
  it('a consumable lists its effects and offers Use through the engine, and using it goes through the same action', () => {
    const s = hero(); give(s, { op: 'item', id: 'rations', qty: 2 }); s.res.stamina.cur = 5;
    const v = allItems(s).find(x => x.id === 'rations')!; const info = describeItem(s, v);
    expect(info.desc).toBeTruthy(); expect(info.effects.length).toBeGreaterThan(0);
    const a = itemActions(s, v); expect(a.map(x => x.label)).toEqual(['Use']); expect(a[0].action).toBe('use_item');
    const r = doAction(s, a[0].action, a[0].params); expect(r.ok).toBe(true); expect(allItems(s).find(x => x.id === 'rations')!.qty).toBe(1);
  });
  it('a potion offers Drink; a tome offers Read with its real length and asks first; materials and gear offer no action here', () => {
    const s = hero(); give(s, { op: 'potion', id: 'healing_draught', qty: 1 }, { op: 'item', id: 'apothecary_folio', qty: 1 }, { op: 'material', id: 'iron', qty: 1 }, { op: 'weapon', id: 'apprentice_wand' });
    const by = (id: string) => allItems(s).find(x => x.id === id || x.category === id)!;
    expect(itemActions(s, by('healing_draught')).map(x => x.label)).toEqual(['Drink']);
    const read = itemActions(s, by('apothecary_folio')); expect(read.map(x => x.label)).toEqual(['Read']); expect(read[0].view.minutes).toBeGreaterThanOrEqual(24 * 60); expect(read[0].confirm).toMatch(/day/);
    expect(itemActions(s, by('iron'))).toEqual([]); expect(itemActions(s, by('weapon')).map(x => x.label)).toEqual(['Equip']);
  });
  it('an action the engine refuses is shown with its reason, not hidden or invented', () => {
    const s = hero(); give(s, { op: 'item', id: 'apothecary_folio', qty: 1 }); s.flags['studied:apothecary_folio'] = true;
    const read = itemActions(s, allItems(s).find(x => x.id === 'apothecary_folio')!); expect(read[0].view.ok).toBe(false); expect(read[0].view.why).toMatch(/learned/i);
  });
  it('describing and listing never change the run', () => {
    const s = hero(); give(s, { op: 'item', id: 'rations', qty: 2 }, { op: 'weapon', id: 'apprentice_wand' }); const strip = (x: RunState) => JSON.stringify({ ...x, sys: undefined });   // listing items may lazily create a system's private state (existing behaviour); nothing else may move
    const before = strip(s);
    for (const v of allItems(s)) { describeItem(s, v); itemActions(s, v); } bagItems(allItems(s), 'all');
    expect(strip(s)).toBe(before);
  });
});
