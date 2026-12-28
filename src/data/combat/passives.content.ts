/** Learned and advanced combat passives: each is earned by rank and only one of each slot works at a time. */
import { content } from '../schemas';

export default content('passive', [
  { id: 'steady_guard', name: 'Steady Guard', desc: 'Guard holds better: 70, 45, then 20 in the hundred.', slot: 'learned', requires: { martial: 3 }, effect: 'steady_guard' },
  { id: 'deep_breath', name: 'Deep Breath', desc: 'Guarding wins back more breath and mana.', slot: 'learned', requires: { school: 2 }, effect: 'deep_breath' },
  { id: 'keen_eye', name: 'Keen Eye', desc: 'Your blows go astray less often, and you are not taken by surprise.', slot: 'learned', requires: { martial: 3 }, effect: 'keen_eye' },
  { id: 'thick_skin', name: 'Thick Skin', desc: 'A tenth more defence.', slot: 'learned', requires: { martial: 3 }, effect: 'thick_skin' },
  { id: 'quick_feet', name: 'Quick Feet', desc: 'A tenth more speed.', slot: 'learned', requires: { school: 2 }, effect: 'quick_feet' },
  { id: 'pack_bond', name: 'Pack Bond', desc: 'Your companion hits a tenth harder.', slot: 'learned', requires: { tamer: 2 }, effect: 'pack_bond' },
  { id: 'still_mind', name: 'Still Mind', desc: 'What binds, blinds or silences you passes a round sooner.', slot: 'advanced', requires: { school: 6 }, effect: 'still_mind' },
  { id: 'second_breath', name: 'Second Breath', desc: 'Once a fight, below a quarter of your health, you recover some of it.', slot: 'advanced', requires: { martial: 9 }, effect: 'second_wind' },
]);
