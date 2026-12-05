/** Flaws (§2.1): optional, refund creation points. */
import { content } from '../schemas';

export default content('flaw', [
  { id: 'frail', name: 'Frail', desc: 'You bruise easily and heal slowly. −15 max Health.', refund: 3,
    mods: [{ target: 'res:health:max', add: -15 }] },
  { id: 'clumsy', name: 'Clumsy', desc: 'Your feet and hands disagree. −2 Agility.', refund: 2,
    mods: [{ target: 'attr:agility', add: -2 }] },
  { id: 'dull', name: 'Slow Wits', desc: 'Books put you to sleep. −2 Intellect.', refund: 2,
    mods: [{ target: 'attr:intellect', add: -2 }] },
  { id: 'ill_starred', name: 'Ill-Starred', desc: 'Luck runs away from you. −2 Luck.', refund: 2,
    mods: [{ target: 'attr:luck', add: -2 }] },
  { id: 'indebted', name: 'Indebted', desc: 'You start owing 80 gold to people who expect it back.', refund: 3,
    startEffects: [{ op: 'debt', amount: 80 }] },
  { id: 'tainted_blood', name: 'Tainted Blood', desc: 'Something dark runs in your veins. Start with 15 Corruption.', refund: 3,
    startEffects: [{ op: 'res', id: 'corruption', amount: 15 }] },
  { id: 'notorious', name: 'Notorious', desc: 'A youthful crime follows you. Start with 15 Infamy.', refund: 2,
    startEffects: [{ op: 'meter', id: 'infamy', amount: 15 }] },
  { id: 'brittle_mind', name: 'Brittle Mind', desc: 'Nightmares and doubts. −15 max Sanity.', refund: 3,
    mods: [{ target: 'res:sanity:max', add: -15 }] },
  { id: 'slow_learner', name: 'Slow Learner', desc: 'Everything takes you longer. −10% XP in every power system.', refund: 4,
    mods: [{ target: 'xp:*', mul: 0.9 }] },
]);
