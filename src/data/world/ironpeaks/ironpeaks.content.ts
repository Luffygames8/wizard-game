import { content } from '../../schemas';

/**
 * WORLD SKELETON (fixed by the foundation): region + location ids, kinds, tiers and connections must not change.
 * The region content agent may edit descriptions, add services/decks, fill eggPool/ingredientPool, and add
 * HIDDEN locations that connect only to locations in this region (both directions).
 */
export default [
  content('region', [{"id": "ironpeaks", "name": "The Ironpeaks", "desc": "Dwarven holds carved into volcanic mountains. Forges never cool; neither do grudges.", "realm": "surface", "wealth": 4, "factions": ["deep_holds"], "deity": "ferrum", "laws": {"gambling": true, "necromancy": false}, "eggPool": [], "ingredientPool": []}]),
  content('location', [
  {
    "id": "hammerdeep",
    "name": "Hammerdeep",
    "desc": "A dwarf-hold carved into a volcano: a thousand forges and a hall of ancestors.",
    "region": "ironpeaks",
    "kind": "city",
    "tier": 2,
    "connections": {
      "cinderpass": 1,
      "ashen_slopes": 1
    },
    "services": [
      "market",
      "inn",
      "forge",
      "court",
      "temple:ferrum",
      "academy:anvil_college",
      "guild:smiths_forge"
    ],
    "danger": 1
  },
  {
    "id": "cinderpass",
    "name": "Cinderpass",
    "desc": "A mountain pass town of caravans, miners and smoke.",
    "region": "ironpeaks",
    "kind": "town",
    "tier": 2,
    "connections": {
      "hammerdeep": 1,
      "aldermere": 2
    },
    "services": [
      "market",
      "inn",
      "forge"
    ],
    "danger": 2
  },
  {
    "id": "ashen_slopes",
    "name": "The Ashen Slopes",
    "desc": "Lava fields and ash wastes where dragon cults and fire-beasts roam.",
    "region": "ironpeaks",
    "kind": "wild",
    "tier": 3,
    "connections": {
      "hammerdeep": 1
    },
    "services": [],
    "danger": 4
  }
]),
];
