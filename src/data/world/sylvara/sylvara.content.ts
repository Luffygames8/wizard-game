import { content } from '../../schemas';

/**
 * WORLD SKELETON (fixed by the foundation): region + location ids, kinds, tiers and connections must not change.
 * The region content agent may edit descriptions, add services/decks, fill eggPool/ingredientPool, and add
 * HIDDEN locations that connect only to locations in this region (both directions).
 */
export default [
  content('region', [{"id": "sylvara", "name": "Sylvara", "desc": "The elven forest realm: ancient trees, starlit courts and long memories. Outsiders are watched.", "realm": "surface", "wealth": 3, "factions": ["sylvan_court"], "deity": "verdana", "laws": {"gambling": false, "necromancy": false}, "eggPool": [], "ingredientPool": []}]),
  content('location', [
  {
    "id": "lumenhal",
    "name": "Lumenhal",
    "desc": "An elven city grown from living trees, lit by captive starlight.",
    "region": "sylvara",
    "kind": "city",
    "tier": 2,
    "connections": {
      "thornvale": 1,
      "deepwood": 1
    },
    "services": [
      "market",
      "inn",
      "court",
      "temple:verdana",
      "academy:starlight_conservatory",
      "guild:beastmasters_lodge"
    ],
    "danger": 1
  },
  {
    "id": "thornvale",
    "name": "Thornvale",
    "desc": "A border town of herbalists and wary elven wardens.",
    "region": "sylvara",
    "kind": "town",
    "tier": 1,
    "connections": {
      "lumenhal": 1,
      "millbrook": 2
    },
    "services": [
      "market",
      "inn",
      "guild:alchemists_circle"
    ],
    "danger": 1
  },
  {
    "id": "deepwood",
    "name": "The Deepwood",
    "desc": "The forest's old heart, where paths move and the trees remember.",
    "region": "sylvara",
    "kind": "wild",
    "tier": 2,
    "connections": {
      "lumenhal": 1
    },
    "services": [],
    "danger": 3
  }
]),
];
