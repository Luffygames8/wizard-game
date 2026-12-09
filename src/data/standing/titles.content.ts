import { content } from '../schemas';

/**
 * Title tracks (§12). Titles need Fame AND feats. `req.feats` counts feats of AT LEAST that tier
 * (a Legendary feat also counts toward "3 Great feats"). Within a track the highest `order` held is the
 * active title (its mods apply); Hero and Infamous share order 3 and are told apart by Morality.
 * Class tracks use other systems' conditions (martialLevel, smithRank, alchemyRank, beast, anySchool);
 * Phase 3 should tune the exact rank numbers once those systems settle.
 */
export default content('title', [
  // ------------------------------------------------ adventurer track
  { id: 'wanderer', name: 'Wanderer', desc: 'Nobody yet. Everybody starts somewhere.', track: 'adventurer', order: 0, req: { fame: 0 } },
  {
    id: 'adventurer', name: 'Adventurer', desc: 'Guild clerks know your name.', track: 'adventurer', order: 1, req: { fame: 50 },
    mods: [{ target: 'price:buy', mul: 0.98 }], unlocks: ['Better contracts on guild boards', 'Merchants shave a little off'],
  },
  {
    id: 'seasoned_adventurer', name: 'Seasoned Adventurer', desc: 'Proven by deeds, not by years.', track: 'adventurer', order: 2,
    req: { fame: 200, feats: [{ tier: 'great', count: 3 }] },
    mods: [{ target: 'price:buy', mul: 0.97 }, { target: 'standing:influence', add: 1 }], unlocks: ['Recruits seek you out', '+1 Influence each season'],
  },
  {
    id: 'hero', name: 'Hero', desc: 'The realm sings your name with gratitude.', track: 'adventurer', order: 3,
    req: { fame: 500, feats: [{ tier: 'legendary', count: 1 }], cond: { meter: { id: 'morality', min: 0 } } },
    mods: [{ target: 'standing:influence', add: 2 }, { target: 'meter:prestige', mul: 1.1 }, { target: 'price:buy', mul: 0.95 }],
    unlocks: ['Nobles seek audiences', '+2 Influence each season', 'Prestige gains +10%'],
  },
  {
    id: 'infamous', name: 'Infamous', desc: 'The realm speaks your name in whispers.', track: 'adventurer', order: 3,
    req: { fame: 500, feats: [{ tier: 'legendary', count: 1 }], cond: { not: { meter: { id: 'morality', min: 0 } } } },
    mods: [{ target: 'standing:influence', add: 2 }, { target: 'check:intimidate', add: 3 }],
    unlocks: ['Underworld bosses treat you as a peer', '+2 Influence each season', 'Intimidation +3'],
  },
  {
    id: 'legend', name: 'Legend', desc: 'Songs are sung of you in every tavern.', track: 'adventurer', order: 4,
    req: { fame: 1200, feats: [{ tier: 'legendary', count: 3 }] },
    mods: [{ target: 'standing:influence', add: 4 }, { target: 'price:buy', mul: 0.92 }],
    unlocks: ['Kings answer your letters', '+4 Influence each season'],
  },
  // ------------------------------------------------ swordsman
  { id: 'blade', name: 'Blade', desc: 'A sword for hire with a name.', track: 'swordsman', order: 1, req: { fame: 20, cond: { class: 'swordsman', martialLevel: { min: 3 } } }, mods: [{ target: 'check:duel', add: 1 }] },
  { id: 'sword_master', name: 'Sword Master', desc: 'Schools send students to watch you.', track: 'swordsman', order: 2, req: { fame: 150, feats: [{ tier: 'notable', count: 2 }], cond: { class: 'swordsman', martialLevel: { min: 7 } } }, mods: [{ target: 'check:duel', add: 2 }, { target: 'standing:influence', add: 1 }] },
  { id: 'sword_saint', name: 'Sword Saint', desc: 'The edge of the world.', track: 'swordsman', order: 3, req: { fame: 400, feats: [{ tier: 'great', count: 1 }], cond: { class: 'swordsman', martialLevel: { min: 10 } } }, mods: [{ target: 'check:duel', add: 4 }, { target: 'standing:influence', add: 2 }] },
  // ------------------------------------------------ blacksmith
  { id: 'journeyman_smith', name: 'Journeyman', desc: 'Your marks are recognized.', track: 'blacksmith', order: 1, req: { fame: 10, cond: { class: 'blacksmith', smithRank: { min: 2 } } }, mods: [{ target: 'price:sell', mul: 1.03 }] },
  { id: 'mastersmith', name: 'Mastersmith', desc: 'Lords queue for your commissions.', track: 'blacksmith', order: 2, req: { fame: 150, feats: [{ tier: 'notable', count: 2 }], cond: { class: 'blacksmith', smithRank: { min: 5 } } }, mods: [{ target: 'price:sell', mul: 1.08 }, { target: 'standing:influence', add: 1 }] },
  { id: 'legend_smith', name: 'Legend-Smith', desc: 'Your blades will outlive kingdoms.', track: 'blacksmith', order: 3, req: { fame: 400, feats: [{ tier: 'great', count: 1 }], cond: { class: 'blacksmith', smithRank: { min: 7 } } }, mods: [{ target: 'price:sell', mul: 1.15 }, { target: 'standing:influence', add: 2 }] },
  // ------------------------------------------------ alchemist
  { id: 'apothecary', name: 'Apothecary', desc: 'Your remedies are trusted.', track: 'alchemist', order: 1, req: { fame: 10, cond: { class: 'alchemist', alchemyRank: { min: 2 } } }, mods: [{ target: 'price:sell', mul: 1.03 }] },
  { id: 'master_alchemist', name: 'Master Alchemist', desc: 'Guilds study your notes.', track: 'alchemist', order: 2, req: { fame: 150, feats: [{ tier: 'notable', count: 2 }], cond: { class: 'alchemist', alchemyRank: { min: 5 } } }, mods: [{ target: 'price:sell', mul: 1.08 }, { target: 'standing:influence', add: 1 }] },
  { id: 'grand_alchemist', name: 'Grand Alchemist', desc: 'Transmutation bends to you.', track: 'alchemist', order: 3, req: { fame: 400, feats: [{ tier: 'great', count: 1 }], cond: { class: 'alchemist', alchemyRank: { min: 7 } } }, mods: [{ target: 'price:sell', mul: 1.15 }, { target: 'standing:influence', add: 2 }] },
  // ------------------------------------------------ beast tamer
  { id: 'handler', name: 'Handler', desc: 'Beasts calm when you enter.', track: 'beast_tamer', order: 1, req: { fame: 10, cond: { class: 'beast_tamer', beastCount: { min: 2 } } }, mods: [{ target: 'check:tame', add: 1 }] },
  { id: 'beastmaster', name: 'Beastmaster', desc: 'Wild packs part for you.', track: 'beast_tamer', order: 2, req: { fame: 150, feats: [{ tier: 'notable', count: 2 }], cond: { class: 'beast_tamer', beast: { rarity: 'epic' } } }, mods: [{ target: 'check:tame', add: 2 }, { target: 'standing:influence', add: 1 }] },
  { id: 'primordial_warden', name: 'Primordial Warden', desc: 'The oldest things in the world know you.', track: 'beast_tamer', order: 3, req: { fame: 400, feats: [{ tier: 'great', count: 1 }], cond: { class: 'beast_tamer', beast: { rarity: 'primordial' } } }, mods: [{ target: 'check:tame', add: 4 }, { target: 'standing:influence', add: 2 }] },
  // ------------------------------------------------ wizard
  { id: 'magus', name: 'Magus', desc: 'Villagers bring you their curses.', track: 'wizard', order: 1, req: { fame: 10, cond: { class: 'wizard', anySchool: { rank: 3 } } }, mods: [{ target: 'check:arcana', add: 1 }] },
  { id: 'high_magus', name: 'High Magus', desc: 'Academies invite you to lecture.', track: 'wizard', order: 2, req: { fame: 150, feats: [{ tier: 'notable', count: 2 }], cond: { class: 'wizard', anySchool: { rank: 5 } } }, mods: [{ target: 'check:arcana', add: 2 }, { target: 'standing:influence', add: 1 }] },
  { id: 'archmagus', name: 'Archmagus', desc: 'Reality listens when you speak.', track: 'wizard', order: 3, req: { fame: 400, feats: [{ tier: 'great', count: 1 }], cond: { class: 'wizard', anySchool: { tier: 4, rank: 7 } } }, mods: [{ target: 'check:arcana', add: 4 }, { target: 'standing:influence', add: 2 }] },
]);
