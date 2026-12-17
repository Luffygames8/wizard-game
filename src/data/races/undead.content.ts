/**
 * Undead races (unlock only; GDD §5 "Undead and the Underworld"). realm 'underworld': born in Duskhallow, need a veil
 * (item/spell/pact, core `canCrossRealm`) to reach the surface. Shared body rules in `_lib.ts` UNDEAD_MODS/UNDEAD_START:
 * poison-proof, strong at night, weak to light, hated by the Order of Dawn, flag `undead` + `no_mortal_healing`
 * (systems should refuse ordinary healing; grave salts tag `undead_heal`). Enormous lifespans: they do not age normally.
 */
import { content } from '../schemas';
import { UNDEAD_MODS, UNDEAD_START } from './_lib';

export default content('race', [
  {
    id: 'revenant', name: 'Revenant',
    desc: 'A warrior who refused to stay dead. An oath, or a grudge, holds your bones together.',
    lifespan: 400, realm: 'underworld', attrs: { might: 2, willpower: 2, charisma: -2, luck: -1 },
    affinities: { necromancy: 1, light: -2 },
    trait: { name: 'Unfinished Oath', desc: 'Martial-leaning dead: +10% Martial XP, +15 Health, fights best by night. Light sears, the living shun you and the sun-temples will not heal you.' },
    mods: [...UNDEAD_MODS, { target: 'xp:martial', mul: 1.1 }, { target: 'res:health:max', add: 15 }, { target: 'check:intimidate', add: 2 }],
    welcome: { underworld: 3, pale_court: 1, heartlands: -3, order_of_dawn_faction: -3, sylvara: -2 },
    startEffects: [...UNDEAD_START],
    unlock: 'race_revenant', art: { color: '#6d7f8c', shape: 'revenant' },
  },
  {
    id: 'wight', name: 'Wight',
    desc: 'Cold, lucid and scholarly. Death took your warmth and left you centuries to read.',
    lifespan: 500, realm: 'underworld', attrs: { intellect: 2, willpower: 1, might: -2, charisma: -1 },
    affinities: { necromancy: 2, ice: 1, curse: 1, light: -2, fire: -1 },
    trait: { name: 'Grave Scholar', desc: 'Magic-leaning dead: Necromancy from the start and to its peak, +10 Sanity. A brittle body (−10 Health) and every Undead weakness.' },
    mods: [...UNDEAD_MODS, { target: 'res:sanity:max', add: 10 }, { target: 'check:arcana', add: 2 }, { target: 'res:health:max', add: -10 }],
    welcome: { underworld: 3, pale_court: 2, heartlands: -3, order_of_dawn_faction: -3 },
    startEffects: [...UNDEAD_START, { op: 'meter', id: 'reputation', key: 'faction:pale_court', amount: 10 }],
    unlock: 'race_wight', art: { color: '#a8c4d9', shape: 'wight' },
  },
  {
    id: 'ghoul', name: 'Ghoul',
    desc: 'A hungry survivor of the grave-pits. You eat what others fear, brew what others bury, and carrion beasts call you kin.',
    lifespan: 300, realm: 'underworld', attrs: { agility: 1, might: 1, willpower: 1, charisma: -3 },
    affinities: { blood: 1, light: -2 },
    trait: { name: 'Grave Hunger', desc: 'Alchemy- and beast-leaning dead: +10% Alchemy and Bond XP, carrion beasts tame easily, a stomach for any poison. Hideous to the living.' },
    mods: [
      ...UNDEAD_MODS, { target: 'toxicity:tolerance', mul: 1.5 }, { target: 'xp:alchemy', mul: 1.1 }, { target: 'xp:bond', mul: 1.1 },
      { target: 'check:tame', add: 2 }, { target: 'res:health:max', add: 10 }, { target: 'check:*', add: -1, cond: { locationKind: 'city' } },
    ],
    welcome: { underworld: 2, heartlands: -3, order_of_dawn_faction: -3, tidelands: -2 },
    startEffects: [...UNDEAD_START, { op: 'ingredient', id: 'bloodmoss', qty: 3 }],
    unlock: 'race_ghoul', art: { color: '#7c8a5a', shape: 'ghoul' },
  },
]);
