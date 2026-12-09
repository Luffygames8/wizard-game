import { content } from '../schemas';

/**
 * Hybrid, specialised and hidden classes (roadmap §6.8). Each needs in-life qualifications; the rare ones also need a
 * past-life unlock, which makes them possible but grants nothing. Each has its own combat mechanic.
 */
export default content('advancedClass', [
  { id: 'spellblade', name: 'Spellblade', kind: 'hybrid', requires: { all: [{ school: { id: '*', rank: 2 } }, { style: { id: '*', rank: 2 } }] }, requiresText: 'Rank 2 in a school of magic and in a martial style',
    desc: 'Spell and sword as one motion.', mods: [{ target: 'combat:atk', add: 1 }],
    technique: { name: 'Spellstrike', desc: 'A cut that carries the spell through armour.', kind: 'attack', power: 13, mechanic: 'pierce', cost: [{ op: 'res', id: 'mana', amount: -6 }] } },
  { id: 'rune_knight', name: 'Rune Knight', kind: 'hybrid', requires: { all: [{ smithRank: { min: 3 } }, { style: { id: '*', rank: 2 } }] }, requiresText: 'Smithing rank 3 and a martial style at rank 2',
    desc: 'A warrior who forges runes into their own armour, and fights behind them.', mods: [{ target: 'combat:def', add: 2 }],
    technique: { name: 'Rune Ward', desc: 'Strike the rune on your armour as you strike the enemy: a blow and a ward.', kind: 'attack', power: 11, mechanic: 'ward', cost: [{ op: 'res', id: 'stamina', amount: -6 }] } },
  { id: 'battle_alchemist', name: 'Battle Alchemist', kind: 'hybrid', requires: { all: [{ alchemyRank: { min: 3 } }, { style: { id: '*', rank: 1 } }] }, requiresText: 'Alchemy rank 3 and any martial style',
    desc: 'Flasks on the belt, a blade in the hand, and no patience.', mods: [{ target: 'xp:alchemy', mul: 1.05 }],
    technique: { name: 'Binding Flask', desc: 'A flask of glue-fire that holds the enemy while you cut.', kind: 'attack', power: 11, mechanic: 'bind', cost: [{ op: 'res', id: 'stamina', amount: -5 }] } },
  { id: 'arcane_archer', name: 'Arcane Archer', kind: 'hybrid', requires: { all: [{ school: { id: 'air', rank: 2 } }, { style: { id: '*', rank: 2 } }] }, requiresText: 'Air magic rank 2 and a martial style at rank 2',
    desc: 'Arrows that the wind carries twice.', mods: [{ target: 'combat:spd', add: 1 }],
    technique: { name: 'Echo Arrow', desc: 'An arrow and its echo, a heartbeat apart.', kind: 'attack', power: 12, mechanic: 'echo', cost: [{ op: 'res', id: 'mana', amount: -5 }] } },
  { id: 'war_mage', name: 'War Mage', kind: 'specialised', requires: { all: [{ anySchool: { rank: 4 } }, { charLevel: { min: 10 } }] }, requiresText: 'Rank 4 in any school and character level 10',
    desc: 'A mage trained for the battle line, whose power builds as the fight goes on.', mods: [{ target: 'res:mana:max', mul: 1.1 }],
    technique: { name: 'Gathering Storm', desc: 'Each blast leaves the next one stronger.', kind: 'attack', power: 14, mechanic: 'surge', cost: [{ op: 'res', id: 'mana', amount: -10 }] } },
  { id: 'spirit_monk', name: 'Spirit Monk', kind: 'hybrid', requires: { all: [{ style: { id: '*', rank: 3 } }, { school: { id: '*', rank: 1 } }] }, requiresText: 'A martial style at rank 3 and any magic',
    desc: 'Bare hands and an open spirit. Every blow takes a little life back.', mods: [{ target: 'res:health:max', mul: 1.05 }],
    technique: { name: 'Spirit Palm', desc: 'A palm strike that draws the enemy’s strength into you.', kind: 'attack', power: 11, mechanic: 'drain', cost: [{ op: 'res', id: 'stamina', amount: -5 }] } },
  { id: 'beast_warden', name: 'Beast Warden', kind: 'specialised', requires: { all: [{ beastCount: { min: 2 } }, { charLevel: { min: 8 } }] }, requiresText: 'Two beast companions and character level 8',
    desc: 'A tamer who fights beside the pack instead of behind it.', mods: [{ target: 'xp:beasts', mul: 1.1 }],
    technique: { name: 'Pack Hold', desc: 'You and your beasts pin the enemy down together.', kind: 'attack', power: 10, mechanic: 'bind', cost: [{ op: 'res', id: 'stamina', amount: -6 }] } },
  { id: 'starborn_seer', name: 'Starborn Seer', kind: 'hidden', metaUnlock: 'adv_starborn_seer', requires: { traitTier: { min: 4, awakened: true } }, requiresText: 'An awakened mark of tier 4 or higher (and a past life that found this path)',
    desc: 'Born under a mark that sees. The seer’s blows land where the enemy is about to be.', mods: [{ target: 'check:arcana', add: 2 }],
    technique: { name: 'Foreseen Strike', desc: 'You strike where they will be, through every guard.', kind: 'attack', power: 15, mechanic: 'pierce', cost: [{ op: 'res', id: 'sanity', amount: -3 }] } },
  { id: 'ashen_pilgrim', name: 'Ashen Pilgrim', kind: 'hidden', metaUnlock: 'adv_ashen_pilgrim', requires: { pathDone: 'ashen_rite' }, requiresText: 'The Ashen Rite completed (and a past life that walked it)',
    desc: 'A walker of the Rite who has learned to feed on what they fight.', mods: [{ target: 'combat:atk', add: 2 }],
    technique: { name: 'Ash Feast', desc: 'A strike that burns the enemy and feeds you the ash.', kind: 'attack', power: 15, mechanic: 'drain', cost: [{ op: 'res', id: 'sanity', amount: -4 }] } },
]);
