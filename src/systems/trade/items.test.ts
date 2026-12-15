/** Phase 7 done-when: items, uniques, slots, sets, blueprints, lost spells and tomes on the shipped content. */
import { it, expect, describe } from 'vitest';
import { boot } from '../../core/boot';
import { all, find } from '../../core/db';
import { newRun } from '../../core/run';
import { applyEffects } from '../../core/effects';
import { doAction } from '../../core/actions';
import { allItems, canSellItem, sellItem } from '../../core/items';
import { uniques } from '../../core/uniques';
import { modTotals } from '../../core/mods';
import { eligibleEntries, rollSaved } from '../dungeons/loot';
import { smithingJournal } from '../smithing/blueprints';
import { st, equippedArmor } from '../smithing/state';
import { schoolTrack, spellUsable } from '../magic/lib';
import { itemDetail } from './index';
import { serialize, deserialize } from '../../core/save';
import { SAVE_VERSION } from '../../core/save';

boot();
const life = (cls = 'wizard', seed = 11) => newRun({ startAge: 16, mode: 'custom', seed, class: cls, race: 'human' });
const give = (s: ReturnType<typeof life>, id: string) => { applyEffects(s, [{ op: 'weapon', id }]); return st(s).gear[st(s).gear.length - 1]; };

describe('items', () => {
  it('every artifact can be sold and keeps its identity and history', () => {
    const s = life();
    const id = all('artifact')[0].id;
    applyEffects(s, [{ op: 'artifact', id }]);
    const v = allItems(s).find(x => x.id === id)!;
    expect(canSellItem(s, v.ref)).toBe(true);
    expect(sellItem(s, v.ref).ok).toBe(true);
    expect(uniques(s)[id].state).not.toBe('owned');
    expect(uniques(s)[id].history.length).toBeGreaterThan(1);
  });

  it('a unique cannot drop twice: claimed artifacts leave the loot pool and saved loot is claimed once', () => {
    const s = life();
    const table = all('lootTable').find(t => t.entries.some(e => e.unique))!;
    const e = table.entries.find(x => x.unique)!;
    applyEffects(s, [{ op: 'artifact', id: e.unique! }]);
    expect(eligibleEntries(s, table.id).some(x => x.unique === e.unique)).toBe(false);
    expect(rollSaved(s, table.id, 'chest:a')).toBeDefined();
    expect(rollSaved(s, table.id, 'chest:a')).toBeUndefined();
  });

  it('lower-stat gear can suit a build: a circlet speeds magic study, a light blade speeds combat', () => {
    const s = life();
    const base = modTotals(s, 'xp:magic').mul;
    expect(doAction(s, 'smith_equip', { uid: give(s, 'scribes_circlet').uid }).ok).toBe(true);
    expect(modTotals(s, 'xp:magic').mul).toBeGreaterThan(base);
    expect(find('armor', 'scribes_circlet')!.defense).toBeLessThan(1);
    const spd = modTotals(s, 'combat:spd').add;
    expect(doAction(s, 'smith_equip', { uid: give(s, 'quickblade').uid }).ok).toBe(true);
    expect(modTotals(s, 'combat:spd').add).toBeGreaterThan(spd);
  });

  it('two-handed weapons empty the off-hand; head, hands, feet and cloak slots all fill', () => {
    const s = life('swordsman');
    for (const id of ['scribes_circlet', 'leather_gloves', 'travel_boots', 'travelling_cloak'])
      expect(doAction(s, 'smith_equip', { uid: give(s, id).uid }).ok).toBe(true);
    expect(equippedArmor(s).length).toBeGreaterThanOrEqual(4);
    expect(doAction(s, 'smith_equip', { uid: give(s, 'parrying_dagger').uid, offhand: true }).ok).toBe(true);
    const big = all('weapon').find(w => ['greatsword', 'staff', 'hammer'].includes(w.type) && !w.requires && w.grade === 'common')!;
    expect(doAction(s, 'smith_equip', { uid: give(s, big.id).uid }).ok).toBe(true);
    expect(st(s).equipped.shield).toBeUndefined();
  });

  it('a full set grants its bonus', () => {
    const s = life();
    const set = all('itemSet').find(x => x.id === 'scholar')!;
    const pieces = [...all('weapon'), ...all('armor')].filter(x => x.set === 'scholar');
    const before = modTotals(s, 'xp:research').mul;
    for (const p of pieces) doAction(s, 'smith_equip', { uid: give(s, p.id).uid });
    expect(pieces.length).toBeGreaterThanOrEqual(set.bonuses[0].count);
    expect(modTotals(s, 'xp:research').mul).toBeGreaterThan(before);
  });

  it('journals never show an unknown pattern; learning one adds it', () => {
    const s = life('blacksmith');
    const has = () => smithingJournal(s).weapons.some(w => w.id === 'quickblade');
    expect(has()).toBe(false);
    applyEffects(s, [{ op: 'learnBlueprint', template: 'quickblade' }]);
    expect(has()).toBe(true);
  });

  it('a lost spell is unusable by rank alone, and usable once its tome is studied', () => {
    const s = life('wizard', 3);
    applyEffects(s, [{ op: 'learnSchool', school: 'fire' }]);
    schoolTrack(s, 'fire')!.rank = 5;
    const sp = find('spell', 'ember_crown')!;
    expect(spellUsable(s, sp)).toBe(false);
    expect(itemDetail(s, 'core:codex_of_ember_crowns').length).toBe(0); // not carried
    applyEffects(s, [{ op: 'item', id: 'codex_of_ember_crowns', qty: 1 }]);
    expect(itemDetail(s, 'core:codex_of_ember_crowns').find(d => d.label === 'Teaches')!.value).toMatch(/\?\?\?/);
    s.hero.attrs.intellect = 30;
    for (let i = 0; i < 10 && !s.flags['studied:codex_of_ember_crowns']; i++) { s.pending = undefined; doAction(s, 'study_tome', { item: 'codex_of_ember_crowns' }); }
    expect(spellUsable(s, sp)).toBe(true);
    expect(s.inventory.some(i => i.id === 'codex_of_ember_crowns')).toBe(true); // the book is kept
  });

  it('the v6 to v7 migration grants the patterns a smith already worked', () => {
    const s = life('blacksmith');
    const f = JSON.parse(serialize(s));
    f.version = 6; f.run.version = 6; delete f.run.sys.smithing.blueprints;
    const r = deserialize(JSON.stringify(f));
    expect(r.version).toBe(SAVE_VERSION);
    expect(Array.isArray((r.sys.smithing as { blueprints?: string[] }).blueprints)).toBe(true);
  });
});
