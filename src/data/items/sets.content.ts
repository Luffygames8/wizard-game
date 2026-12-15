import { content } from '../schemas';

/** Equipment sets (roadmap §6.15): wear enough pieces of one set and it grants more than the sum. */
export default content('itemSet', [
  { id: 'scholar', name: 'Scholar’s Regalia', desc: 'Circlet, mantle and ring of an academy fellow.',
    bonuses: [{ count: 2, mods: [{ target: 'xp:*', mul: 1.05 }], desc: 'Learning comes easier.' }, { count: 3, mods: [{ target: 'check:*', add: 1 }], desc: 'A trained mind in every trial.' }] },
  { id: 'duelist', name: 'Duelist’s Kit', desc: 'Quickblade, parrying dagger and duelist’s boots.',
    bonuses: [{ count: 2, mods: [{ target: 'check:duel', add: 2 }], desc: 'Footwork and blade in harmony.' }, { count: 3, mods: [{ target: 'combat:spd', add: 2 }], desc: 'Faster than the eye.' }] },
  { id: 'warden', name: 'Road Warden’s Kit', desc: 'Cloak and badge of the road wardens.',
    bonuses: [{ count: 2, mods: [{ target: 'meter:honor', mul: 1.1 }, { target: 'standing:arrest', mul: 0.8 }], desc: 'The law looks after its own.' }] },
]);
