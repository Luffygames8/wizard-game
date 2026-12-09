import { content } from '../schemas';

/** Example feats (§12) used by the standing system's own content and tests. Phase 3 writes the full list (40+). */
export default content('feat', [
  { id: 'made_a_name', name: 'Made a Name', desc: 'Strangers have heard of you.', tier: 'minor', trigger: { meter: { id: 'fame', min: 25 } }, legacy: 2 },
  { id: 'knighted', name: 'Knighted', desc: 'Kneel a commoner, rise a knight.', tier: 'notable', trigger: { nobleRank: { min: 'knight' } }, rewards: [{ op: 'meter', id: 'honor', amount: 5 }], legacy: 5 },
  { id: 'beloved', name: 'Beloved of the People', desc: 'A whole region would hide you from the king.', tier: 'notable', trigger: { meter: { id: 'reputation', key: '$region', min: 70 } }, legacy: 5 },
  { id: 'paragon', name: 'Paragon', desc: 'Your word is worth more than a contract.', tier: 'great', trigger: { meter: { id: 'honor', min: 80 } }, rewards: [{ op: 'meter', id: 'prestige', amount: 20 }], legacy: 10 },
  { id: 'dread_name', name: 'Dread Name', desc: 'Mothers frighten children with your name.', tier: 'great', hidden: true, trigger: { meter: { id: 'infamy', min: 80 } }, legacy: 8 },
  { id: 'jailbreak', name: 'Jailbreak', desc: 'No cell holds you.', tier: 'notable', legacy: 4 },
  { id: 'crowned', name: 'The Throne', desc: 'You sit the throne of the realm.', tier: 'legendary', trigger: { nobleRank: { min: 'monarch' } }, legacy: 30 },
]);
