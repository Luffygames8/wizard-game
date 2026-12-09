import { content } from '../schemas';

/** Lost spells (roadmap §6.16): never learned by rank. Only a rare tome, a mentor or a ruin can teach them. */
export default content('spell', [
  { id: 'ember_crown', school: 'fire', rank: 3, name: 'Ember Crown', kind: 'buff', cost: 14, power: 18, lost: true,
    desc: 'A circlet of slow fire settles on your brow. Your spells burn hotter while it lasts, and so do your thoughts.' },
  { id: 'tidebinders_oath', school: 'water', rank: 4, name: 'Tidebinder’s Oath', kind: 'control', cost: 18, power: 22, lost: true,
    desc: 'The drowned priests of the old coast bound the sea with this. It binds a foe as surely, and as coldly.' },
]);
