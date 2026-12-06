/**
 * The seven launch races (§2.4). Owner: races & backgrounds content agent.
 * Lifespans: old-age risk starts at 85% of lifespan (+ `lifespan:bonus`), so every race can pass 50 with care.
 * Short-lived races (orc 66, beastfolk 72) burn brighter: more Health/Stamina and faster growth.
 * Affinity ≥ 1 opens a school from the start (magic NOTES); `dragon` opens only for dragonkin (`grantedBy`).
 */
import { content } from '../schemas';
import { homeland } from './_lib';

export default content('race', [
  {
    id: 'human', name: 'Human',
    desc: 'Short-lived next to elves and dwarves, but everywhere: in every court, guild and gutter. Humans adapt.',
    lifespan: 80, attrs: { charisma: 1 }, talentRerolls: 1,
    trait: { name: 'Adaptable', desc: '+5% XP in every power system and one extra talent reroll. No magic affinities of note.' },
    mods: [{ target: 'xp:*', mul: 1.05 }],
    welcome: { heartlands: 2, tidelands: 1, northmarch: 1, sylvara: -1, underworld: -2 },
    startEffects: [homeland('aldermere', 'millbrook')],
    art: { color: '#c9a27a', shape: 'human' },
  },
  {
    id: 'elf', name: 'Elf',
    desc: 'Starlit and patient. An elf can watch a dynasty rise and fall, and remember every slight along the way.',
    lifespan: 260, attrs: { agility: 1, intellect: 1, might: -1 },
    affinities: { nature: 1, light: 1, metal: -1 },
    trait: { name: 'Long Memory', desc: 'Lives for centuries and keeps a clear head (+10 Sanity, +2 to arcana checks), but the body is slender and slow to learn the blade.' },
    mods: [
      { target: 'res:sanity:max', add: 10 }, { target: 'check:arcana', add: 2 },
      { target: 'res:health:max', add: -5 }, { target: 'xp:martial', mul: 0.9 }, { target: 'xp:style', mul: 0.9 },
      { target: 'price:buy', mul: 1.1, cond: { region: 'ironpeaks' } },
    ],
    welcome: { sylvara: 3, 'faction:sylvan_court': 2, heartlands: 0, ironpeaks: -2, 'faction:deep_holds': -2 },
    startEffects: [homeland('lumenhal', 'thornvale'), { op: 'meter', id: 'reputation', key: 'ironpeaks', amount: -10 }],
    art: { color: '#9fd6a8', shape: 'elf' },
  },
  {
    id: 'dwarf', name: 'Dwarf',
    desc: 'Stone-patient and forge-proud. Dwarves keep grudges in ledgers and ancestors in the walls.',
    lifespan: 180, attrs: { might: 1, willpower: 1, agility: -1, charisma: -1 },
    affinities: { earth: 1, metal: 1, runecraft: 1, air: -1 },
    trait: { name: 'Forge-Blooded', desc: '+15% Smithing XP and hard to poison, but stiff, slow on their feet and distrusted in the elven woods.' },
    mods: [
      { target: 'xp:smithing', mul: 1.15 }, { target: 'toxicity:tolerance', mul: 1.5 }, { target: 'combat:taken:fire', mul: 0.85 },
      { target: 'combat:spd', add: -1 }, { target: 'price:buy', mul: 1.1, cond: { region: 'sylvara' } },
    ],
    welcome: { ironpeaks: 3, 'faction:deep_holds': 3, heartlands: 1, sylvara: -2, 'faction:sylvan_court': -2 },
    startEffects: [homeland('hammerdeep', 'cinderpass'), { op: 'meter', id: 'reputation', key: 'sylvara', amount: -10 }],
    art: { color: '#b0714a', shape: 'dwarf' },
  },
  {
    id: 'orc', name: 'Orc',
    desc: 'Big, loud and short-lived, and they know it. Orcs live every season as if it were their last good one.',
    lifespan: 66, attrs: { might: 2, willpower: 1, intellect: -1, charisma: -1 },
    affinities: { blood: 1, light: -1 },
    trait: { name: 'Burn Bright', desc: '+15 Health, +10 Vigor, +15% Martial XP and a fearsome glare. Cities overcharge and over-police them, and few orcs see 70.' },
    mods: [
      { target: 'res:health:max', add: 15 }, { target: 'res:vigor:max', add: 10 }, { target: 'xp:martial', mul: 1.15 },
      { target: 'check:intimidate', add: 3 },
      { target: 'price:buy', mul: 1.15, cond: { locationKind: 'city' } }, { target: 'standing:arrest', mul: 1.3 },
    ],
    welcome: { northmarch: 1, ironpeaks: 1, heartlands: -2, sylvara: -2, 'faction:crown_of_aldermere': -1 },
    startEffects: [homeland('frostford', 'cinderpass')],
    art: { color: '#6f9a4e', shape: 'orc' },
  },
  {
    id: 'halfling', name: 'Halfling',
    desc: 'Small, quiet and improbably lucky. Halflings slip past guards, bargain like grandmothers and befriend every dog.',
    lifespan: 110, attrs: { luck: 2, agility: 1, might: -2 },
    affinities: { illusion: 1 },
    trait: { name: 'Lucky Stars', desc: 'Lucky and hard to notice (guards look past you, small beasts warm to you), but frail in a straight fight.' },
    mods: [
      { target: 'standing:arrest', mul: 0.75 }, { target: 'check:tame', add: 1 }, { target: 'upkeep:lifestyle', mul: 0.85 },
      { target: 'res:health:max', add: -10 }, { target: 'combat:atk', mul: 0.9 },
    ],
    welcome: { heartlands: 2, tidelands: 1, sylvara: 1 },
    startEffects: [homeland('millbrook', 'coralreach')],
    art: { color: '#e0b77a', shape: 'halfling' },
  },
  {
    id: 'beastfolk', name: 'Beastfolk',
    desc: 'Children of Verdana with fur, fang and claw. They hear what others miss and are never quite at ease behind walls.',
    lifespan: 72, beastSlots: 1, attrs: { willpower: 1, charisma: -1 },
    trait: { name: 'Keen Senses', desc: '+1 beast slot, +2 to checks in the wilds and +10 Stamina. City folk stare and overcharge; few live past 75.' },
    mods: [
      { target: 'check:*', add: 2, cond: { locationKind: 'wild' } }, { target: 'res:stamina:max', add: 10 },
      { target: 'price:buy', mul: 1.1, cond: { locationKind: 'city' } },
    ],
    welcome: { sylvara: 1, northmarch: 1, heartlands: -1, 'faction:sylvan_court': 1 },
    lineages: [
      { id: 'feline', name: 'Feline', desc: 'Lithe hunters of dusk. Quick, quiet and proud.',
        attrs: { agility: 2, might: -1 }, affinities: { shadow: 1 },
        mods: [{ target: 'combat:spd', add: 1 }, { target: 'combat:atk', mul: 1.1, cond: { time: ['dusk', 'night'] } }, { target: 'res:health:max', add: -5 }] },
      { id: 'lupine', name: 'Lupine', desc: 'Pack-minded and loyal. Beasts follow a lupine lead.',
        attrs: { might: 1, charisma: 1 }, affinities: { nature: 1 },
        mods: [{ target: 'check:tame', add: 2 }, { target: 'xp:bond', mul: 1.1 }, { target: 'res:sanity:max', add: -5 }] },
      { id: 'ursine', name: 'Ursine', desc: 'Huge, slow and patient. They sleep through hard winters and outlive their kin.',
        attrs: { might: 2, agility: -2 }, affinities: { earth: 1 },
        mods: [{ target: 'res:health:max', add: 15 }, { target: 'lifespan:bonus', add: 8 }, { target: 'combat:spd', add: -1 }] },
    ],
    startEffects: [homeland('thornvale', 'frostford')],
    art: { color: '#a88a5c', shape: 'beastfolk' },
  },
  {
    id: 'dragonkin', name: 'Dragonkin',
    desc: 'Scaled descendants of the old wyrms. Only dragonkin can learn the Dragon school, and every dragon cult wants their blood.',
    lifespan: 150, attrs: { might: 1, willpower: 1, charisma: -1 },
    affinities: { dragon: 2, fire: 1, ice: -1 },
    trait: { name: 'Wyrmblood', desc: 'Dragon magic, half damage from fire and a hoarder\'s pride. Ice bites deep, lifestyle costs more, and dragon cults hunt you.' },
    mods: [
      { target: 'combat:taken:fire', mul: 0.5 }, { target: 'combat:taken:ice', mul: 1.25 },
      { target: 'check:intimidate', add: 1 }, { target: 'upkeep:lifestyle', mul: 1.2 },
    ],
    welcome: { ironpeaks: 1, heartlands: -1, sylvara: -1, tidelands: 0 },
    startEffects: [homeland('cinderpass', 'hammerdeep'), { op: 'flag', id: 'dragon_cult_marked' }],
    art: { color: '#c0452f', shape: 'dragonkin' },
  },
]);
