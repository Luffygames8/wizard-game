import { content } from '../schemas';

/**
 * Noble ladder (§15). `order` matches the noble_rank meter ladder index. `influence` and `tax` (gold) are paid
 * each season; `cond` + `cost` apply when you seek advancement at court (action standing:advance_rank).
 * Monarch is reached by claiming the throne; the run is WON only by the separate Coronation (win path "throne").
 */
export default content('nobleRank', [
  { id: 'commoner', name: 'Commoner', order: 0, desc: 'No lands, no lord’s duties, no assassins.', influence: 0, tax: 0, obligations: [] },
  {
    id: 'knight', name: 'Knight', order: 1, desc: 'A sworn sword with a small fief.', influence: 2, tax: 15,
    obligations: ['Answer your liege’s levy', 'Attend court when summoned'], threatDeck: 'threat:knight',
    cond: { any: [{ meter: { id: 'fame', min: 100 } }, { meter: { id: 'honor', min: 40 } }] },
    cost: [{ op: 'meter', id: 'influence', amount: -20 }, { op: 'pay', amount: 150 }],
  },
  {
    id: 'baron', name: 'Baron', order: 2, desc: 'Lands, villages and a seat at court. Decrees open.', influence: 4, tax: 40,
    obligations: ['Levy troops', 'Attend court', 'Answer petitions'], threatDeck: 'threat:baron',
    cond: { meter: { id: 'prestige', min: 60 } },
    cost: [{ op: 'meter', id: 'influence', amount: -40 }, { op: 'pay', amount: 400 }],
  },
  {
    id: 'count', name: 'Count', order: 3, desc: 'A county and rival houses who covet it.', influence: 7, tax: 70,
    obligations: ['Levy troops', 'Attend court', 'Answer petitions'], threatDeck: 'threat:count',
    cond: { all: [{ meter: { id: 'prestige', min: 120 } }, { meter: { id: 'fame', min: 200 } }] },
    cost: [{ op: 'meter', id: 'influence', amount: -70 }, { op: 'pay', amount: 900 }],
  },
  {
    id: 'duke', name: 'Duke', order: 4, desc: 'A duchy, an army and a target on your back.', influence: 11, tax: 120,
    obligations: ['Levy armies', 'Sit on the royal council', 'Answer petitions'], threatDeck: 'threat:duke',
    cond: { all: [{ meter: { id: 'prestige', min: 200 } }, { meter: { id: 'fame', min: 350 } }] },
    cost: [{ op: 'meter', id: 'influence', amount: -110 }, { op: 'pay', amount: 1800 }],
  },
  {
    id: 'royal', name: 'Royal', order: 5, desc: 'Of the blood royal by adoption or grant. One step from the throne.', influence: 16, tax: 200,
    obligations: ['Command the royal levies', 'Hold court', 'Answer the realm’s petitions'], threatDeck: 'threat:royal',
    cond: { all: [{ meter: { id: 'prestige', min: 300 } }, { meter: { id: 'fame', min: 500 } }] },
    cost: [{ op: 'meter', id: 'influence', amount: -160 }, { op: 'pay', amount: 3000 }],
  },
  {
    id: 'monarch', name: 'Monarch', order: 6, desc: 'The throne is yours. Declare war, rally the kingdoms, or rule by fear.', influence: 25, tax: 350,
    obligations: ['Defend the realm', 'Hold court', 'Keep the great houses loyal'], threatDeck: 'threat:monarch',
    cond: { all: [{ meter: { id: 'prestige', min: 400 } }, { meter: { id: 'fame', min: 700 } }] },
    cost: [{ op: 'meter', id: 'influence', amount: -250 }, { op: 'pay', amount: 5000 }],
  },
]);
