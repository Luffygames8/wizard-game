import type { ItemDef, LootTable, ArtifactDef } from '../engine/types';

export const ITEMS: ItemDef[] = [
  // consumables
  { id: 'minor_heal', name: 'Minor Healing Draught', kind: 'consumable', value: 15, heal: 30, icon: 'potion', color: '#e04a4a', desc: 'Restores 30 HP.', rarity: 'common' },
  { id: 'heal', name: 'Healing Potion', kind: 'consumable', value: 45, heal: 80, icon: 'potion', color: '#d01a3a', desc: 'Restores 80 HP.', rarity: 'uncommon' },
  { id: 'mana_tonic', name: 'Mana Tonic', kind: 'consumable', value: 25, restore: 30, icon: 'potion', color: '#3a6ae0', desc: 'Restores 30 mana.', rarity: 'common' },
  { id: 'elixir', name: 'Grand Elixir', kind: 'consumable', value: 160, heal: 200, restore: 100, icon: 'potion', color: '#f0c419', desc: 'Fully restores body and spirit.', rarity: 'rare' },
  { id: 'grave_salts', name: 'Grave Salts', kind: 'consumable', value: 30, heal: 50, icon: 'potion', color: '#3fffd0', desc: 'Undead remedy. Restores 50 HP.', rarity: 'common', realm: 'underworld' },
  // tools
  { id: 'hunting_knife', name: 'Hunting Knife', kind: 'trinket', value: 20, icon: 'blade', color: '#b0b0b0', stats: { might: 1 }, desc: '+1 Might.', rarity: 'common' },
  { id: 'old_tome', name: 'Dog-eared Tome', kind: 'trinket', value: 30, icon: 'tome', color: '#7a4a2a', stats: { intellect: 1 }, desc: '+1 Intellect.', rarity: 'common' },
  { id: 'wagon', name: 'Trade Wagon', kind: 'tool', value: 400, icon: 'crate', color: '#9a6b3c', capacity: 40, desc: 'Carry +40 trade goods.', rarity: 'uncommon' },
  { id: 'caravan', name: 'Merchant Caravan', kind: 'tool', value: 2500, icon: 'crate', color: '#c9a26b', capacity: 150, desc: 'Carry +150 trade goods.', rarity: 'rare' },
  // staffs
  { id: 'twig_wand', name: 'Twig Wand', kind: 'staff', value: 20, icon: 'staff', color: '#9a6b3c', stats: { intellect: 1 }, desc: '+1 Intellect.', rarity: 'common' },
  { id: 'oak_staff', name: 'Oaken Staff', kind: 'staff', value: 120, icon: 'staff', color: '#7a5a2a', stats: { intellect: 2, willpower: 1 }, desc: '+2 Int, +1 Will.', rarity: 'uncommon' },
  { id: 'crystal_staff', name: 'Crystal Staff', kind: 'staff', value: 600, icon: 'staff', color: '#7fd6ff', stats: { intellect: 4, willpower: 2 }, desc: '+4 Int, +2 Will.', rarity: 'rare' },
  { id: 'ember_rod', name: 'Ember Rod', kind: 'staff', value: 450, icon: 'staff', color: '#e8522c', stats: { intellect: 2 }, aff: { fire: 25 }, desc: '+2 Int, Fire spells +25%.', rarity: 'rare' },
  { id: 'bone_scepter', name: 'Bone Scepter', kind: 'staff', value: 450, icon: 'staff', color: '#d8d2c0', stats: { intellect: 2 }, aff: { death: 25 }, desc: '+2 Int, Death spells +25%.', rarity: 'rare' },
  { id: 'tide_staff', name: 'Tidecaller Staff', kind: 'staff', value: 450, icon: 'staff', color: '#2f7fd8', stats: { willpower: 2 }, aff: { water: 25, ice: 15 }, desc: 'Water +25%, Ice +15%.', rarity: 'rare' },
  { id: 'archmage_staff', name: 'Archmage\'s Staff', kind: 'staff', value: 3000, icon: 'staff', color: '#d18cff', stats: { intellect: 6, willpower: 4 }, aff: { arcane: 30 }, desc: '+6 Int, +4 Will, Arcane +30%.', rarity: 'epic' },
  // robes
  { id: 'patched_robe', name: 'Patched Robe', kind: 'robe', value: 15, icon: 'robe', color: '#8a7a6a', stats: { willpower: 1 }, desc: '+1 Will.', rarity: 'common' },
  { id: 'apprentice_robe', name: 'Academy Robe', kind: 'robe', value: 80, icon: 'robe', color: '#3a4a8a', stats: { willpower: 1, intellect: 1 }, desc: '+1 Will, +1 Int.', rarity: 'common' },
  { id: 'fine_robe', name: 'Silken Robe', kind: 'robe', value: 300, icon: 'robe', color: '#8a2a6a', stats: { charisma: 2, willpower: 1 }, desc: '+2 Cha, +1 Will.', rarity: 'uncommon' },
  { id: 'battlemage_coat', name: 'Battlemage Coat', kind: 'robe', value: 700, icon: 'robe', color: '#5a3a2a', stats: { might: 2, willpower: 3 }, desc: '+2 Might, +3 Will.', rarity: 'rare' },
  { id: 'starweave', name: 'Starweave Vestments', kind: 'robe', value: 2600, icon: 'robe', color: '#2a2a6a', stats: { intellect: 3, willpower: 3, charisma: 3 }, desc: '+3 Int/Will/Cha.', rarity: 'epic' },
  // hats
  { id: 'pointy_hat', name: 'Pointed Hat', kind: 'hat', value: 25, icon: 'hat', color: '#3a3a6a', stats: { intellect: 1 }, desc: '+1 Int.', rarity: 'common' },
  { id: 'circlet', name: 'Silver Circlet', kind: 'hat', value: 350, icon: 'hat', color: '#d0d8e0', stats: { charisma: 2, intellect: 1 }, desc: '+2 Cha, +1 Int.', rarity: 'uncommon' },
  { id: 'sage_hat', name: 'Sage\'s Hat', kind: 'hat', value: 900, icon: 'hat', color: '#6a2a8a', stats: { intellect: 3, luck: 1 }, desc: '+3 Int, +1 Luck.', rarity: 'rare' },
  // trinkets
  { id: 'lucky_charm', name: 'Rabbit\'s-Foot Charm', kind: 'trinket', value: 90, icon: 'ring', color: '#e8dccb', stats: { luck: 2 }, desc: '+2 Luck.', rarity: 'uncommon' },
  { id: 'ring_vigor', name: 'Ring of Vigor', kind: 'trinket', value: 400, icon: 'ring', color: '#e04a4a', stats: { might: 2, willpower: 2 }, desc: '+2 Might, +2 Will.', rarity: 'rare' },
  { id: 'focus_gem', name: 'Focus Gem', kind: 'trinket', value: 500, icon: 'gem', color: '#3fb8c9', stats: { intellect: 3 }, desc: '+3 Int.', rarity: 'rare' },
  // trade goods (kind 'good') — base prices, adjusted per location by the market
  { id: 'grain', name: 'Grain', kind: 'good', value: 6, icon: 'sack', color: '#d8b870', desc: 'Sacks of wheat and barley.' },
  { id: 'fish', name: 'Salted Fish', kind: 'good', value: 8, icon: 'sack', color: '#7fb4d8', desc: 'Barrels of salted fish.' },
  { id: 'timber', name: 'Timber', kind: 'good', value: 10, icon: 'crate', color: '#9a6b3c', desc: 'Seasoned logs.' },
  { id: 'furs', name: 'Furs', kind: 'good', value: 22, icon: 'sack', color: '#8a6a4a', desc: 'Warm pelts.' },
  { id: 'ore', name: 'Iron Ore', kind: 'good', value: 18, icon: 'crate', color: '#7a7a8a', desc: 'Raw iron.' },
  { id: 'herbs', name: 'Herbs', kind: 'good', value: 14, icon: 'sack', color: '#4c9a3c', desc: 'Medicinal and magical herbs.' },
  { id: 'wine', name: 'Wine', kind: 'good', value: 25, icon: 'crate', color: '#8a1a3a', desc: 'Casks of fine wine.' },
  { id: 'spices', name: 'Spices', kind: 'good', value: 40, icon: 'sack', color: '#d8692a', desc: 'Exotic spices from over the sea.' },
  { id: 'silk', name: 'Silk', kind: 'good', value: 55, icon: 'crate', color: '#e05ab4', desc: 'Bolts of shimmering silk.' },
  { id: 'gems', name: 'Gems', kind: 'good', value: 90, icon: 'gem', color: '#3fb8c9', desc: 'Cut gemstones.' },
  { id: 'mana_crystal', name: 'Mana Crystal', kind: 'good', value: 70, icon: 'gem', color: '#8a6cff', desc: 'Crystallized magic.' },
  { id: 'dragonscale', name: 'Dragonscale', kind: 'good', value: 140, icon: 'gem', color: '#b33a2a', desc: 'Shed scales of great dragons.' },
  { id: 'nightbloom', name: 'Nightbloom', kind: 'good', value: 35, icon: 'sack', color: '#5b3f8c', desc: 'Flowers that open only in darkness.' },
  { id: 'bone_dust', name: 'Bone Dust', kind: 'good', value: 12, icon: 'sack', color: '#d8d2c0', desc: 'Ground bone, prized by necromancers.' },
  { id: 'soul_ember', name: 'Soul Ember', kind: 'good', value: 110, icon: 'gem', color: '#3fffd0', desc: 'A flickering fragment of memory.' },
];
export const ITEM: Record<string, ItemDef> = Object.fromEntries(ITEMS.map(i => [i.id, i]));
export const GOODS = ITEMS.filter(i => i.kind === 'good');

// Shop stock by location tier (equipment & potions)
export const SHOP_STOCK: { item: string; minTier: number; realm?: 'surface' | 'underworld' }[] = [
  { item: 'minor_heal', minTier: 1 }, { item: 'mana_tonic', minTier: 1 }, { item: 'heal', minTier: 2 }, { item: 'elixir', minTier: 4 },
  { item: 'grave_salts', minTier: 1, realm: 'underworld' }, { item: 'twig_wand', minTier: 1 }, { item: 'oak_staff', minTier: 2 },
  { item: 'crystal_staff', minTier: 4 }, { item: 'patched_robe', minTier: 1 }, { item: 'apprentice_robe', minTier: 2 },
  { item: 'fine_robe', minTier: 3 }, { item: 'battlemage_coat', minTier: 3 }, { item: 'pointy_hat', minTier: 1 }, { item: 'circlet', minTier: 3 },
  { item: 'lucky_charm', minTier: 2 }, { item: 'ring_vigor', minTier: 3 }, { item: 'wagon', minTier: 2 }, { item: 'caravan', minTier: 4 },
  { item: 'sage_hat', minTier: 5 }, { item: 'starweave', minTier: 5 }, { item: 'archmage_staff', minTier: 5 },
];

export const LOOT: LootTable[] = [
  { id: 'beast', entries: [{ gold: [2, 12], w: 40 }, { item: 'furs', w: 30 }, { item: 'herbs', w: 15 }, { item: 'minor_heal', w: 10 }, { egg: true, w: 2 }] },
  { id: 'humanoid', entries: [{ gold: [10, 45], w: 45 }, { item: 'minor_heal', w: 15 }, { item: 'mana_tonic', w: 12 }, { item: 'lucky_charm', w: 3 }, { item: 'oak_staff', w: 3 }, { item: 'silk', w: 8 }, { item: 'spices', w: 8 }] },
  { id: 'mage', entries: [{ gold: [25, 90], w: 35 }, { item: 'mana_tonic', w: 20 }, { item: 'focus_gem', w: 4 }, { item: 'crystal_staff', w: 2 }, { item: 'sage_hat', w: 1 }, { item: 'mana_crystal', w: 15 }, { artifact: true, w: 1 }] },
  { id: 'monster', entries: [{ gold: [15, 60], w: 40 }, { item: 'gems', w: 12 }, { item: 'heal', w: 12 }, { item: 'mana_crystal', w: 10 }, { egg: true, w: 4 }, { item: 'ring_vigor', w: 2 }, { artifact: true, w: 1 }] },
  { id: 'dragon', entries: [{ gold: [80, 260], w: 40 }, { item: 'dragonscale', w: 30 }, { egg: true, w: 14 }, { item: 'ember_rod', w: 4 }, { artifact: true, w: 3 }] },
  { id: 'undead', entries: [{ gold: [10, 50], w: 40 }, { item: 'bone_dust', w: 25 }, { item: 'soul_ember', w: 10 }, { item: 'grave_salts', w: 12 }, { item: 'bone_scepter', w: 2 }, { egg: true, w: 2 }, { artifact: true, w: 1 }] },
  { id: 'ruins', entries: [{ gold: [40, 160], w: 35 }, { item: 'gems', w: 15 }, { item: 'mana_crystal', w: 15 }, { artifact: true, w: 6 }, { egg: true, w: 4 }, { item: 'archmage_staff', w: 1 }, { item: 'starweave', w: 1 }] },
  { id: 'explore', entries: [{ gold: [3, 25], w: 35 }, { item: 'herbs', w: 20 }, { item: 'minor_heal', w: 10 }, { item: 'mana_tonic', w: 8 }, { item: 'gems', w: 4 }, { egg: true, w: 3 }, { artifact: true, w: 1 }, { item: 'lucky_charm', w: 2 }] },
];
export const LOOTT: Record<string, LootTable> = Object.fromEntries(LOOT.map(l => [l.id, l]));

export const ARTIFACTS: ArtifactDef[] = [
  { id: 'sunheart', name: 'Sunheart Orb', shape: 'orb', color: '#f0c419', desc: 'Light spells +40%, +2 Willpower.', lore: 'Said to hold a sliver of the first dawn.', aff: { light: 40 }, stats: { willpower: 2 } },
  { id: 'crown_ys', name: 'Drowned Crown of Ys', shape: 'crown', color: '#3fb8c9', desc: '+4 Charisma, +100 prestige when found. Kings bow to it.', lore: 'The last king of Ys wore it as the sea took his city.', stats: { charisma: 4 }, special: 'prestige' },
  { id: 'ashbrand', name: 'Ashbrand', shape: 'blade', color: '#e8522c', desc: 'Fire spells +40%, +3 Might.', lore: 'A blade quenched in a dragon\'s last breath.', aff: { fire: 40 }, stats: { might: 3 } },
  { id: 'codex_null', name: 'Codex of the Unwritten', shape: 'tome', color: '#d18cff', desc: 'All study and training +30%.', lore: 'Its pages fill themselves with whatever you need to learn.', stats: { intellect: 3 }, special: 'study' },
  { id: 'gravewarden', name: 'Gravewarden\'s Amulet', shape: 'amulet', color: '#3fffd0', desc: 'Death spells +40%, survive one defeat per fight.', lore: 'Forged by the first Lich Sovereign.', aff: { death: 40 }, special: 'undying' },
  { id: 'grail_tides', name: 'Chalice of Tides', shape: 'chalice', color: '#2f7fd8', desc: 'Water & Ice +30%, heals +40%.', lore: 'Never empties. Never spills.', aff: { water: 30, ice: 30 }, special: 'healer' },
  { id: 'mask_thousand', name: 'Mask of a Thousand Faces', shape: 'mask', color: '#e05ab4', desc: 'Mind +40%. Crimes do not raise infamy as much.', lore: 'Whoever wears it is whoever they need to be.', aff: { mind: 40 }, special: 'disguise' },
  { id: 'stormring', name: 'Ring of the Tempest King', shape: 'ring', color: '#8a6cff', desc: 'Storm & Wind +35%, +2 Agility.', lore: 'Hums before every thunderstorm.', aff: { storm: 35, wind: 35 }, stats: { agility: 2 } },
  { id: 'heartwood', name: 'Heartwood Seed', shape: 'orb', color: '#4c9a3c', desc: 'Nature +40%, eggs hatch twice as fast.', lore: 'A seed from the World Tree.', aff: { nature: 40 }, special: 'hatch' },
  { id: 'bloodstone', name: 'Bloodstone of Kael', shape: 'amulet', color: '#a3122a', desc: 'Blood & Shadow +35%, drains heal more.', lore: 'Warm to the touch. Always.', aff: { blood: 35, shadow: 35 }, special: 'drain' },
  { id: 'midas_coin', name: 'Merchant-King\'s Coin', shape: 'ring', color: '#ffd700', desc: '+3 Luck, businesses earn +25%.', lore: 'Every coin it touches finds a friend.', stats: { luck: 3 }, special: 'income' },
  { id: 'starlens', name: 'Astrolabe of Aeons', shape: 'orb', color: '#3fb8c9', desc: 'Arcane +40%, +2 Intellect, +20 max mana.', lore: 'It still tracks stars that died long ago.', aff: { arcane: 40 }, stats: { intellect: 2 }, special: 'mana' },
  { id: 'phylactery', name: 'Hollow Phylactery', shape: 'chalice', color: '#7fd6ff', desc: 'Extends your lifespan by 100 years.', lore: 'Empty. Waiting for a soul.', special: 'longevity', realm: 'underworld' },
  { id: 'earthcrown', name: 'Mountain-King\'s Circlet', shape: 'crown', color: '#c9a26b', desc: 'Earth +40%, +3 Willpower.', lore: 'Forged in the first dwarven hold.', aff: { earth: 40 }, stats: { willpower: 3 } },
];
export const ARTIFACT: Record<string, ArtifactDef> = Object.fromEntries(ARTIFACTS.map(a => [a.id, a]));
