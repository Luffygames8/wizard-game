import { content } from '../schemas';

/**
 * Business types (roadmap §6.18). Income per season = base × local demand × quality × reputation × staff × upgrades ×
 * pricing × how closely the owner manages it; costs = upkeep + wages. The apothecary and the founded institution are
 * run by their own systems (shelves, lineage); the business model adds management, staff and upgrades on top.
 */
export default content('businessType', [
  { id: 'apothecary', name: 'Apothecary', legacy: 'apothecary', skills: ['alchemy'], minRank: 1, cost: 0, upkeep: 0, base: 0, staffMax: 2, wage: 6,
    desc: 'A shop of remedies. Its shelves sell what you stock; good management brings in walk-in trade.',
    upgrades: [{ id: 'still_room', name: 'Still room', cost: 180, income: 1.2, quality: 5 }, { id: 'counter_staff', name: 'Second counter', cost: 120, income: 1.1, staff: 1 }] },
  { id: 'private_academy', name: 'Private academy', legacy: 'institution', skills: [], minRank: 4, cost: 0, upkeep: 0, base: 60, staffMax: 4, wage: 14, kinds: ['city', 'town'],
    desc: 'Your own school. Tuition pays its way when the teaching is good and the teachers are better.',
    upgrades: [{ id: 'library_wing', name: 'Library wing', cost: 500, income: 1.15, quality: 8 }, { id: 'dormitory', name: 'Dormitory', cost: 400, income: 1.25 }, { id: 'faculty_hall', name: 'Faculty hall', cost: 350, income: 1.05, staff: 2 }] },
  { id: 'smithy', name: 'Smithy', skills: ['smithing'], minRank: 1, cost: 220, upkeep: 14, base: 40, staffMax: 3, wage: 8,
    desc: 'A forge open to the street: repairs, nails, horseshoes and, when the smith is good, commissions.',
    upgrades: [{ id: 'second_anvil', name: 'Second anvil', cost: 150, income: 1.2, staff: 1 }, { id: 'bellows', name: 'Water-driven bellows', cost: 260, income: 1.15, quality: 6 }, { id: 'showroom', name: 'Showroom', cost: 200, income: 1.2 }] },
  { id: 'bookshop', name: 'Bookshop', skills: ['research', 'magic'], minRank: 1, cost: 180, upkeep: 10, base: 28, staffMax: 2, wage: 6,
    desc: 'Books bought, sold, copied and argued about.',
    upgrades: [{ id: 'copy_room', name: 'Copying room', cost: 160, income: 1.2, staff: 1 }, { id: 'reading_room', name: 'Reading room', cost: 120, income: 1.1, quality: 5 }] },
  { id: 'general_store', name: 'General store', skills: [], minRank: 0, cost: 150, upkeep: 10, base: 30, staffMax: 2, wage: 5,
    desc: 'Rope, rations and whatever else the road needs. Steady, unglamorous money.',
    upgrades: [{ id: 'storeroom', name: 'Storeroom', cost: 100, income: 1.15 }, { id: 'delivery_cart', name: 'Delivery cart', cost: 140, income: 1.2 }] },
  { id: 'research_establishment', name: 'Research establishment', skills: ['research', 'magic', 'alchemy'], minRank: 3, cost: 600, upkeep: 30, base: 70, staffMax: 4, wage: 16, kinds: ['city'],
    desc: 'Commissioned studies and patrons’ puzzles, done properly. Pays only when the work is good.',
    upgrades: [{ id: 'observatory', name: 'Observatory', cost: 500, income: 1.2, quality: 8 }, { id: 'archive', name: 'Archive', cost: 300, income: 1.1, staff: 1 }] },
  { id: 'workshop', name: 'Specialised workshop', skills: ['smithing', 'alchemy', 'beasts'], minRank: 2, cost: 300, upkeep: 16, base: 45, staffMax: 3, wage: 9,
    desc: 'A workshop for one craft done very well: saddles, lenses, locks, whatever you are best at.',
    upgrades: [{ id: 'jigs', name: 'Jigs and patterns', cost: 180, income: 1.15, quality: 4 }, { id: 'apprentice_bench', name: 'Apprentice bench', cost: 120, income: 1.05, staff: 1 }] },
]);
