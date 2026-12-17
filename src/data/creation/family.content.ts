/**
 * Family statuses (§2.1 custom mode). socialClass is the starting step on the Social Class meter ladder
 * (0 Destitute, 1 Peasant, 2 Commoner, 3 Burgher, 4 Gentry, 5 Noble, 6 Royal). Higher status costs creation points
 * and brings lifestyle upkeep (standing system); destitute refunds a point.
 */
import { content } from '../schemas';

export default content('family', [
  { id: 'destitute', name: 'Destitute', desc: 'Born with nothing: no coin, no roof, no name anyone remembers. Hardship toughens you.', socialClass: 0, cost: -1,
    startEffects: [{ op: 'resMax', id: 'stamina', amount: 5 }] },
  { id: 'peasant', name: 'Peasant', desc: 'Field work and village festivals. Honest, poor and hardy.', socialClass: 1, cost: 0,
    startEffects: [{ op: 'gold', amount: 10 }] },
  { id: 'commoner', name: 'Commoner', desc: 'A townsfolk family of modest means and useful friends.', socialClass: 2, cost: 1,
    startEffects: [{ op: 'gold', amount: 30 }] },
  { id: 'burgher', name: 'Burgher', desc: 'Merchants or guild masters. Money, and the expectation that you will make more.', socialClass: 3, cost: 2,
    startEffects: [{ op: 'gold', amount: 80 }, { op: 'meter', id: 'prestige', amount: 3 }] },
  { id: 'gentry', name: 'Gentry', desc: 'Landed folk with a manor and a reputation to keep up.', socialClass: 4, cost: 4,
    startEffects: [{ op: 'gold', amount: 150 }, { op: 'meter', id: 'prestige', amount: 8 }, { op: 'meter', id: 'influence', amount: 2 }] },
  { id: 'noble', name: 'Noble', desc: 'Old blood and an old name. Doors open; enemies are inherited along with the silver.', socialClass: 5, cost: 6,
    startEffects: [{ op: 'gold', amount: 300 }, { op: 'meter', id: 'prestige', amount: 15 }, { op: 'meter', id: 'influence', amount: 5 }, { op: 'flag', id: 'noble_blood' }] },
]);
