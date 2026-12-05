/** Talents (§2.1): one per character in custom mode; cost creation points. */
import { content } from '../schemas';

export default content('talent', [
  { id: 'beast_star', name: 'Born under the Beast Star', desc: 'Beasts sense a kindred spirit in you. +1 beast slot.', cost: 3,
    startEffects: [{ op: 'slotsMod', amount: 1 }] },
  { id: 'quick_study', name: 'Quick Study', desc: 'You learn everything a little faster. +10% XP in every power system.', cost: 4,
    mods: [{ target: 'xp:*', mul: 1.1 }] },
  { id: 'iron_constitution', name: 'Iron Constitution', desc: 'Hard to kill and slow to tire. +20 max Health.', cost: 3,
    mods: [{ target: 'res:health:max', add: 20 }] },
  { id: 'silver_tongue', name: 'Silver Tongue', desc: 'People want to agree with you. +2 Charisma.', cost: 2,
    mods: [{ target: 'attr:charisma', add: 2 }] },
  { id: 'fortunate', name: 'Fortunate', desc: 'Things tend to work out. +2 Luck.', cost: 2,
    mods: [{ target: 'attr:luck', add: 2 }] },
  { id: 'arcane_spark', name: 'Arcane Spark', desc: 'Mana comes easily to you. +20 max Mana and +15% Magic XP.', cost: 3,
    mods: [{ target: 'res:mana:max', add: 20 }, { target: 'xp:magic', mul: 1.15 }] },
  { id: 'battle_born', name: 'Battle-Born', desc: 'Your body remembers every fight. +15% Martial and Style XP.', cost: 3,
    mods: [{ target: 'xp:martial', mul: 1.15 }, { target: 'xp:style', mul: 1.15 }] },
  { id: 'keen_senses', name: 'Keen Senses', desc: 'You smell rot in a potion and flaws in a blade. +15% Alchemy and Smithing XP.', cost: 3,
    mods: [{ target: 'xp:alchemy', mul: 1.15 }, { target: 'xp:smithing', mul: 1.15 }] },
  { id: 'dragon_dreamer', name: 'Dragon Dreamer', desc: 'Since childhood you have dreamt in fire. +2 Willpower and +10% Magic XP. (Meta unlock.)', cost: 4,
    mods: [{ target: 'attr:willpower', add: 2 }, { target: 'xp:magic', mul: 1.1 }], unlock: 'talent_dragon_dreamer' },
]);
