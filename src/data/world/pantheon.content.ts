import { content } from '../schemas';

/** Deities (Piety is keyed by these ids) and political factions. Fixed by the foundation. */
export default [
  content('deity', [
    { id: 'solenne', name: 'Solenne', domain: 'Sun, dawn, law and healing', desc: 'The radiant goddess of the dawn, patron of the crown and the Holy Order of Dawn.', tenets: ['Protect the innocent', 'Keep your oaths', 'Abhor the undead'], favoredSchools: ['light', 'healing', 'warding'], forbidden: ['necromancy', 'curse', 'blood magic'], rivals: ['morrowen'],
      blessings: [{ piety: 25, name: 'Dawnlight', mods: [{ target: 'res:health:regen', add: 5 }] }, { piety: 60, name: 'Radiant Ward', mods: [{ target: 'check:*', add: 1 }] }, { piety: 90, name: 'Chosen of the Dawn', mods: [{ target: 'res:health:max', add: 20 }] }] },
    { id: 'morrowen', name: 'Morrowen', domain: 'Death, endings, memory and the Underworld', desc: 'The quiet god of the dead who keeps the Hollow Deep. Not evil, but jealous of what is owed.', tenets: ['Honor the dead', 'Every debt is paid', 'Do not cheat death for long'], favoredSchools: ['necromancy', 'spirit', 'shadow'], forbidden: ['resurrection for gain'], rivals: ['solenne'],
      blessings: [{ piety: 25, name: 'Grave Calm', mods: [{ target: 'res:sanity:regen', add: 5 }] }, { piety: 60, name: 'Death\'s Patience', mods: [{ target: 'lifespan:bonus', add: 5 }] }, { piety: 90, name: 'Keeper\'s Mark', mods: [{ target: 'check:*', add: 1 }] }] },
    { id: 'verdana', name: 'Verdana', domain: 'Wilds, beasts, seasons and growth', desc: 'The green mother of forest and beast, worshipped by clans, elves and tamers.', tenets: ['Take only what you need', 'Respect the wild', 'The cycle turns'], favoredSchools: ['nature', 'water', 'summoning'], forbidden: ['poaching sacred beasts'], rivals: ['ferrum'],
      blessings: [{ piety: 25, name: 'Green Path', mods: [{ target: 'xp:bond', mul: 1.1 }] }, { piety: 60, name: 'Wild Kinship', mods: [{ target: 'beastSlots', add: 1 }] }, { piety: 90, name: 'Heart of the Forest', mods: [{ target: 'res:stamina:max', add: 20 }] }] },
    { id: 'ferrum', name: 'Ferrum', domain: 'Forge, craft, stone and endurance', desc: 'The anvil-god of the dwarves and of every smith who ever swore by the hammer.', tenets: ['Make things that last', 'Pay fair for fair work', 'Endure'], favoredSchools: ['earth', 'metal', 'runecraft'], forbidden: ['shoddy work sold as fine'], rivals: ['verdana'],
      blessings: [{ piety: 25, name: 'Steady Hand', mods: [{ target: 'xp:smithing', mul: 1.1 }] }, { piety: 60, name: 'Stoneskin', mods: [{ target: 'combat:def', add: 2 }] }, { piety: 90, name: 'Ferrum\'s Fire', mods: [{ target: 'xp:*', mul: 1.05 }] }] },
  ]),
  content('faction', [
    { id: 'crown_of_aldermere', name: 'The Crown of Aldermere', desc: 'The royal house and its court.', region: 'heartlands', rivals: ['clans_of_northmarch', 'pale_court'], values: ['honor', 'prestige'] },
    { id: 'order_of_dawn_faction', name: 'Church of the Dawn', desc: 'Solenne\'s church and its knights.', region: 'heartlands', rivals: ['pale_court'], values: ['morality', 'piety'] },
    { id: 'clans_of_northmarch', name: 'The Clans of the Northmarch', desc: 'Feuding northern clans bound by oath and blood-price.', region: 'northmarch', rivals: ['crown_of_aldermere'], values: ['honor', 'fame'] },
    { id: 'sylvan_court', name: 'The Sylvan Court', desc: 'The elven nobility of Lumenhal.', region: 'sylvara', rivals: ['deep_holds'], values: ['prestige', 'morality'] },
    { id: 'deep_holds', name: 'The Deep Holds', desc: 'The dwarven clan-holds of the Ironpeaks.', region: 'ironpeaks', rivals: ['sylvan_court'], values: ['honor', 'prestige'] },
    { id: 'tide_consortium', name: 'The Tide Consortium', desc: 'Merchant princes of Saltmere.', region: 'tidelands', rivals: ['crown_of_aldermere'], values: ['social_class', 'influence'] },
    { id: 'pale_court', name: 'The Pale Court', desc: 'The ruling nobility of the dead in Duskhallow.', region: 'underworld', rivals: ['order_of_dawn_faction'], values: ['prestige', 'infamy'] },
  ]),
];
