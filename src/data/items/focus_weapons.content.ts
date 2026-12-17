import { content } from '../schemas';

/**
 * Wands and tomes (roadmap §6.15): spell foci with their own play styles. A wand is quick and light (+speed, a
 * little spell power); a tome or grimoire is slow but deep (spell power, mana, study). Both are magical, so a mage
 * wields them at full strength. They can be forged, sold, taught at academies and found as loot.
 * Also: light weapons whose worth is their effect, not their power (builds use them over stronger ones).
 */
export default content('weapon', [
  { id: 'apprentice_wand', name: 'Apprentice Wand', type: 'wand', grade: 'common', power: 3, value: 25, magical: true,
    mods: [{ target: 'combat:spd', add: 1 }, { target: 'xp:magic', mul: 1.03 }],
    desc: 'Ash, a hand long, with a pinch of mana-salt sealed in the tip. Every first-year carries one.' },
  { id: 'rowan_wand', name: 'Rowan Wand', type: 'wand', grade: 'fine', power: 5, value: 70, magical: true,
    mods: [{ target: 'combat:spd', add: 2 }, { target: 'check:arcana', add: 1 }],
    desc: 'Red rowan wood, said to turn aside curses. Light enough to flick a spell before the other mage has drawn breath.' },
  { id: 'starglass_wand', name: 'Starglass Wand', type: 'wand', grade: 'masterwork', power: 8, value: 220, magical: true, rarity: 'rare',
    mods: [{ target: 'combat:spd', add: 2 }, { target: 'res:mana:max', add: 10 }],
    desc: 'A rod of clouded glass with a point of light trapped inside. It never needs a second gesture.' },
  { id: 'study_grimoire', name: 'Student’s Grimoire', type: 'tome', grade: 'common', power: 2, value: 30, magical: true,
    mods: [{ target: 'xp:magic', mul: 1.08 }, { target: 'combat:spd', add: -1 }],
    desc: 'Your own notes, bound in board. Reading from it mid-fight is slow, but the spells come out right.' },
  { id: 'iron_bound_grimoire', name: 'Iron-bound Grimoire', type: 'tome', grade: 'fine', power: 4, value: 90, magical: true,
    mods: [{ target: 'res:mana:max', add: 15 }, { target: 'xp:magic', mul: 1.05 }],
    desc: 'Clasped with iron so the pages cannot be turned by anyone but you.' },
  { id: 'archmage_codex', name: 'Archmage’s Codex', type: 'tome', grade: 'masterwork', power: 6, value: 260, magical: true, rarity: 'epic',
    mods: [{ target: 'res:mana:max', add: 25 }, { target: 'xp:magic', mul: 1.1 }, { target: 'combat:spd', add: -1 }],
    requires: { attr: 'intellect', min: 12 },
    desc: 'Six inches thick, written in four hands across two centuries. It is heavy, and it is worth it.' },
  // light weapons that a build takes for their effect, not their power
  { id: 'quickblade', name: 'Duelist’s Quickblade', type: 'sword', grade: 'fine', power: 5, value: 80, set: 'duelist',
    mods: [{ target: 'combat:spd', add: 3 }, { target: 'check:duel', add: 2 }],
    desc: 'A narrow blade, barely a sword at all. You will not cut through armour with it; you will cut first.' },
  { id: 'parrying_dagger', name: 'Parrying Dagger', type: 'dagger', grade: 'common', power: 3, value: 25, set: 'duelist',
    mods: [{ target: 'combat:def', add: 2 }],
    desc: 'A main-gauche with a basket hilt and a notched spine for catching blades. Meant for the off-hand.' },
]);
