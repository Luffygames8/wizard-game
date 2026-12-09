import { content } from '../schemas';

/**
 * Divine and profane paths (roadmap §6.21). The labels are not moral and may be wrong: walking the Twilight Witness
 * path shows what a mark really is.
 */
export default content('path', [
  { id: 'dawnsworn', name: 'The Dawnsworn', kind: 'divine', requires: { traitClass: { believed: 'divine', awakened: true } }, requiresText: 'An awakened mark believed to be divine',
    desc: 'Those born with the dawn in them, taught to carry it without burning up.',
    mentor: { name: 'Sister Aurel', role: 'Keeper of the First Light', where: 'aetherfall' }, order: 'The Order of the Dawnsworn', relic: 'dawnstone',
    trials: [
      { name: 'The Vigil', desc: 'Keep watch from dusk until dawn without sleep or fire.', dc: 13, using: ['willpower'] },
      { name: 'The Mercy', desc: 'Heal someone who wronged you, in front of witnesses.', dc: 14, using: ['charisma', 'willpower'] },
      { name: 'The Sunrise', desc: 'Stand in the light of your own mark until it answers.', dc: 16, using: ['willpower', 'intellect'], where: 'aldermere' },
    ],
    transformation: { name: 'Dawn-Touched', desc: 'Your mark burns steadily now. Light comes to your hand, and the dead do not like you.', mods: [{ target: 'combat:def', add: 3 }, { target: 'xp:school:light', mul: 1.2 }, { target: 'meter:piety', mul: 1.2 }] } },
  { id: 'ashen_rite', name: 'The Ashen Rite', kind: 'profane', requires: { traitClass: { believed: 'profane', awakened: true } }, requiresText: 'An awakened mark believed to be profane',
    desc: 'Not evil: hungry. The Rite teaches the marked to feed their gift without being eaten by it.',
    mentor: { name: 'Vesk the Unburnt', role: 'Cantor of the Ashen Choir', where: 'duskhallow' }, order: 'The Ashen Choir', relic: 'blood_chalice',
    trials: [
      { name: 'The Fast', desc: 'Go a season without letting the hunger choose for you.', dc: 13, using: ['willpower'] },
      { name: 'The Bargain', desc: 'Make a bargain with something under the city, and keep it.', dc: 15, using: ['charisma', 'intellect'] },
      { name: 'The Burning', desc: 'Let the mark burn all the way through you, once.', dc: 16, using: ['willpower', 'might'] },
    ],
    transformation: { name: 'Ash-Born', desc: 'The hunger is yours now, not the other way round. Shadow answers, and costs you less.', mods: [{ target: 'combat:atk', add: 3 }, { target: 'xp:school:shadow', mul: 1.2 }, { target: 'res:sanity:max', mul: 1.1 }] } },
  { id: 'twilight_witness', name: 'The Twilight Witness', kind: 'none', requires: { traitTier: { min: 3, awakened: true } }, requiresText: 'Any awakened mark of tier 3 or higher',
    desc: 'Scholars of marks who do not care what the priests said. They look, and tell you what they see.', reveals: true,
    mentor: { name: 'Master Ilen Grey', role: 'Witness of the Lumen Archive', where: 'lumenhal' }, order: 'The Twilight Witnesses',
    trials: [
      { name: 'The Reading', desc: 'Let the Witnesses read your mark against every record they keep.', dc: 12, using: ['intellect'] },
      { name: 'The Unlearning', desc: 'Forget what you were told your mark meant, and look again.', dc: 14, using: ['willpower', 'intellect'] },
    ],
    transformation: { name: 'Witnessed', desc: 'You know what you are. It is easier to be it.', mods: [{ target: 'check:arcana', add: 2 }, { target: 'xp:*', mul: 1.03 }] } },
]);
