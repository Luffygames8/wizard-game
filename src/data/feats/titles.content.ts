import { content } from '../schemas';

/**
 * Cross-build title tracks (§12). The adventurer track and the five class tracks are in
 * `src/data/standing/titles.content.ts`. These parallel tracks reward a way of living rather than a class, so every
 * build has more titles in reach: each needs Fame AND feats (by tier count) or a specific feat via `req.cond`.
 * Within a track the highest `order` held is active and only its mods apply.
 */
export default content('title', [
  // ------------------------------------------------ arena
  {
    id: 'gladiator', name: 'Gladiator', desc: 'The sand knows your weight. So do the bookmakers.', track: 'arena', order: 1,
    req: { fame: 30, feats: [{ tier: 'minor', count: 1 }], cond: { arenaBracket: { min: 'silver' } } },
    mods: [{ target: 'meter:fame', mul: 1.05 }], unlocks: ['Fame gains +5%', 'Arena regulars greet you by name'],
  },
  {
    id: 'colosseum_legend', name: 'Colosseum Legend', desc: 'Statues of you are sold outside the Grand Colosseum, badly carved.', track: 'arena', order: 2,
    req: { fame: 300, feats: [{ tier: 'great', count: 2 }], cond: { feat: 'arena_champion' } },
    mods: [{ target: 'meter:fame', mul: 1.1 }, { target: 'standing:influence', add: 1 }], unlocks: ['Fame gains +10%', '+1 Influence each season'],
  },
  // ------------------------------------------------ dungeon delving
  {
    id: 'delver', name: 'Delver', desc: 'You come up from the dark with more than you took down.', track: 'delver', order: 1,
    req: { fame: 40, feats: [{ tier: 'notable', count: 1 }], cond: { feat: 'dungeon_delver' } },
    mods: [{ target: 'price:sell', mul: 1.03 }], unlocks: ['Relic dealers pay a little more'],
  },
  {
    id: 'tomb_warden', name: 'Tomb Warden', desc: 'Guilds hire you to go where nobody comes back from. You come back.', track: 'delver', order: 2,
    req: { fame: 250, feats: [{ tier: 'great', count: 2 }], cond: { feat: 'deep_delver' } },
    mods: [{ target: 'price:sell', mul: 1.06 }, { target: 'check:contract', add: 2 }], unlocks: ['Relic dealers pay more', 'Contract checks +2'],
  },
  // ------------------------------------------------ faith
  {
    id: 'devout', name: 'the Devout', desc: 'Priests know your face and keep a seat for you at the altar.', track: 'faith', order: 1,
    req: {
      fame: 20, feats: [{ tier: 'minor', count: 1 }],
      cond: { any: ['solenne', 'morrowen', 'verdana', 'ferrum'].map(d => ({ meter: { id: 'piety', key: d, min: 40 } })) },
    },
    mods: [{ target: 'meter:piety', mul: 1.1 }], unlocks: ['Piety gains +10%'],
  },
  {
    id: 'living_saint', name: 'Living Saint', desc: 'The sick are carried to your door. Some of them walk home.', track: 'faith', order: 2,
    req: { fame: 300, feats: [{ tier: 'great', count: 2 }], cond: { feat: 'chosen_of_the_gods' } },
    mods: [{ target: 'meter:piety', mul: 1.2 }, { target: 'standing:influence', add: 1 }, { target: 'standing:arrest', mul: 0.7 }],
    unlocks: ['Piety gains +20%', '+1 Influence each season', 'The watch hesitates to arrest you'],
  },
  // ------------------------------------------------ the underworld
  {
    id: 'veilwalker', name: 'Veilwalker', desc: 'The living call you brave. The dead call you a guest.', track: 'underworld', order: 1,
    req: { fame: 40, feats: [{ tier: 'notable', count: 1 }], cond: { feat: 'crossed_the_veil' } },
    mods: [{ target: 'check:escape', add: 1 }], unlocks: ['Escape checks +1'],
  },
  {
    id: 'deathless', name: 'the Deathless', desc: 'You walked the River of Ash and walked back. Morrowen\'s priests are not sure what you are.', track: 'underworld', order: 2,
    req: { fame: 250, feats: [{ tier: 'great', count: 2 }], cond: { feat: 'underworld_survivor' } },
    mods: [{ target: 'check:escape', add: 2 }, { target: 'check:intimidate', add: 2 }, { target: 'standing:influence', add: 1 }],
    unlocks: ['Escape checks +2', 'Intimidation +2', '+1 Influence each season'],
  },
  // ------------------------------------------------ the shadows
  {
    id: 'shadow', name: 'the Shadow', desc: 'Fences give you fair prices. Guards squint when you pass.', track: 'shadow', order: 1,
    req: { fame: 30, feats: [{ tier: 'minor', count: 1 }], cond: { meter: { id: 'infamy', min: 30 } } },
    mods: [{ target: 'check:bribe', add: 2 }, { target: 'check:escape', add: 1 }], unlocks: ['Bribery +2', 'Escape checks +1'],
  },
  {
    id: 'kingpin', name: 'Kingpin', desc: 'Half the crimes in the realm pay you a cut, and the other half are afraid to.', track: 'shadow', order: 2,
    req: { fame: 300, feats: [{ tier: 'great', count: 2 }], cond: { meter: { id: 'infamy', min: 60 }, guild: { id: 'shadowhand', rank: 5 } } },
    mods: [{ target: 'check:intimidate', add: 3 }, { target: 'standing:arrest', mul: 0.6 }, { target: 'standing:influence', add: 2 }],
    unlocks: ['Intimidation +3', 'Arrests much rarer', '+2 Influence each season'],
  },
  // ------------------------------------------------ monster hunting
  {
    id: 'monster_hunter', name: 'Monster Hunter', desc: 'Villages post notices with your name already written in.', track: 'slayer', order: 1,
    req: { fame: 60, feats: [{ tier: 'notable', count: 1 }], cond: { feat: 'first_blood' } },
    mods: [{ target: 'combat:atk', add: 1 }], unlocks: ['+1 attack in combat'],
  },
  {
    id: 'bane_of_beasts', name: 'Bane of Monsters', desc: 'Things in the deep woods have learned to fear a name, and it is yours.', track: 'slayer', order: 2,
    req: { fame: 300, feats: [{ tier: 'great', count: 2 }], cond: { feat: 'named_slayer' } },
    mods: [{ target: 'combat:atk', add: 2 }, { target: 'combat:def', add: 1 }], unlocks: ['+2 attack and +1 defense in combat'],
  },
  {
    id: 'dragonbane', name: 'Dragonbane', desc: 'Your name is written in the hoard-ledgers of every dragon alive, underlined.', track: 'slayer', order: 3,
    req: { fame: 600, feats: [{ tier: 'legendary', count: 1 }], cond: { feat: 'dragonslayer' } },
    mods: [{ target: 'combat:atk', add: 3 }, { target: 'combat:def', add: 2 }, { target: 'standing:influence', add: 2 }],
    unlocks: ['+3 attack and +2 defense in combat', '+2 Influence each season'],
  },
]);
