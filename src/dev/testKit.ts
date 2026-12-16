/**
 * DEVELOPMENT TESTING SCENARIO ONLY. A representative bag for judging the Bag and Character screens: equipment across slots and grades, consumables,
 * materials, tomes, key items and one-of-a-kind items of different rarities. It is granted through the engine's own item effects, runs only from
 * the title screen's test-kit button, which is offered only in development builds, the prototype artifact (VITE_DEV_KIT=1) or with `?kit=1` in the address, and never touches the normal starting inventory, character creation or balance.
 */
import { afterChange, applyEffects, type RunState } from '../core';

const weapons = ['apprentice_wand', 'rowan_wand', 'starglass_wand', 'iron_bound_grimoire', 'parrying_dagger', 'steel_sword', 'masterwork_longsword', 'greatsword', 'hunting_bow', 'sunwarden'];
const armour = ['leather_cap', 'visored_helm', 'great_helm', 'padded_jerkin', 'studded_leather', 'brigandine', 'leather_gloves', 'iron_gauntlets', 'travel_boots', 'duelists_boots',
  'travelling_cloak', 'scholars_mantle', 'focus_ring', 'luck_charm', 'bloodstone_amulet', 'buckler', 'kite_shield', 'scribes_circlet'];
const items: [string, number][] = [
  ['rations', 6], ['beast_jerky', 3], ['torch', 4], ['sand_bloodwine', 2], ['sleeper_powder', 1], ['reagent_pouch', 2],
  ['moonstone', 2], ['pearl', 1], ['mana_crystal', 1], ['mana_shard', 3], ['ember_coal', 2], ['frost_crystal', 1],
  ['old_tome', 1], ['primer_of_tides', 1], ['stoneheart_treatise', 1], ['scroll_of_gale_step', 1], ['apothecary_folio', 1],
  ['veil_amulet', 1], ['letter_of_introduction', 1], ['underworld_writ', 1],
  ['champions_laurel', 1], ['smuggled_spice', 3],
  ['crown_of_the_first_king', 1], ['dawnstone', 1], ['eye_of_morrowen', 1],
];
const potions: [string, number][] = [['healing_draught', 5], ['greater_healing', 2], ['mana_tonic', 3], ['stamina_tonic', 2], ['burn_salve', 1]];
const materials: [string, number][] = [['iron', 8], ['steel', 3], ['heartwood', 2], ['silversteel', 1]];
const ingredients: [string, number][] = [['silverleaf', 6], ['bloodmoss', 4], ['sunpetal', 3], ['stingnettle', 2]];

export function applyTestKit(s: RunState): void {
  applyEffects(s, [
    ...weapons.map(id => ({ op: 'weapon', id })), ...armour.map(id => ({ op: 'weapon', id })),
    ...items.map(([id, qty]) => ({ op: 'item', id, qty })), ...potions.map(([id, qty]) => ({ op: 'potion', id, qty })),
    ...materials.map(([id, qty]) => ({ op: 'material', id, qty })), ...ingredients.map(([id, qty]) => ({ op: 'ingredient', id, qty })),
  ] as never);
  s.gold = Math.max(s.gold, 120);
  afterChange(s);
}
