import { content } from '../../schemas';

/**
 * WORLD SKELETON (fixed by the foundation): region + location ids, kinds, tiers and connections must not change.
 * The region content agent may edit descriptions, add services/decks, fill eggPool/ingredientPool, and add
 * HIDDEN locations that connect only to locations in this region (both directions).
 */
export default [
  content('region', [{"id": "underworld", "name": "The Hollow Deep", "desc": "The Underworld beneath the world: cities of bone and lantern-light where the dead keep their own society, laws and throne.", "realm": "underworld", "wealth": 3, "factions": ["pale_court"], "deity": "morrowen", "laws": {"gambling": true, "necromancy": true}, "eggPool": ["grave_egg", "abyssal_egg"], "ingredientPool": ["grave_moss", "bone_meal", "nightshade", "ghost_orchid", "ash_lotus", "soulfire_ember", "lethe_water", "bloodmoss"]}]),
  content('location', [
  {
    "id": "duskhallow",
    "name": "Duskhallow",
    "desc": "The great city of the dead: bone spires, lantern-lit canals, and the Bone Throne.",
    "region": "underworld",
    "kind": "city",
    "tier": 3,
    "connections": {
      "bonegate": 1,
      "river_of_ash": 1
    },
    "services": [
      "market",
      "inn",
      "court",
      "arena",
      "forge",
      "temple:morrowen",
      "academy:ossuary_athenaeum",
      "guild:necromancers_court"
    ],
    "danger": 2
  },
  {
    "id": "bonegate",
    "name": "The Bonegate",
    "desc": "The Gate between the living world and the Hollow Deep. The living need a writ, a guide, or death in their magic to pass; the dead need a veil to leave.",
    "region": "underworld",
    "kind": "special",
    "tier": 3,
    "connections": {
      "duskhallow": 1,
      "greywood": 2
    },
    "services": [
      "inn"
    ],
    "danger": 2
  },
  {
    "id": "river_of_ash",
    "name": "The River of Ash",
    "desc": "A grey river of drifting ash and lost souls, and the things that feed on them.",
    "region": "underworld",
    "kind": "wild",
    "tier": 4,
    "connections": {
      "duskhallow": 1
    },
    "services": [],
    "danger": 4
  }
]),
];
