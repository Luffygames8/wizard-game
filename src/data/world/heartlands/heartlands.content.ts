import { content } from '../../schemas';

/**
 * WORLD SKELETON (fixed by the foundation): region + location ids, kinds, tiers and connections must not change.
 * The region content agent may edit descriptions, add services/decks, fill eggPool/ingredientPool, and add
 * HIDDEN locations that connect only to locations in this region (both directions).
 */
export default [
  content('region', [{"id": "heartlands", "name": "The Heartlands", "desc": "Rolling farmland and old roads around Aldermere, the royal capital. Law is strong here, and so are taxes.", "realm": "surface", "wealth": 4, "factions": ["crown_of_aldermere", "order_of_dawn_faction"], "deity": "solenne", "laws": {"gambling": true, "necromancy": false}, "eggPool": ["hearth_egg", "meadow_egg", "alley_egg"], "ingredientPool": ["silverleaf", "bloodmoss", "sunpetal", "stingnettle", "wild_honey", "black_ergot", "greywood_shelfcap", "dawn_lily", "emberroot"]}]),
  content('location', [
  {
    "id": "aldermere",
    "name": "Aldermere",
    "desc": "The royal capital: white walls, the Grand Colosseum, the Royal Arcanum and a court full of knives.",
    "region": "heartlands",
    "kind": "city",
    "tier": 3,
    "connections": {
      "aetherfall": 2,
      "millbrook": 1,
      "greywood": 1,
      "frostford": 2,
      "cinderpass": 2
    },
    "services": [
      "market",
      "inn",
      "court",
      "grand_arena",
      "arena",
      "forge",
      "temple:solenne",
      "academy:royal_arcanum",
      "guild:adventurers_guild",
      "guild:mages_conclave",
      "guild:order_of_dawn"
    ],
    "danger": 1
  },
  {
    "id": "millbrook",
    "name": "Millbrook",
    "desc": "A market town of mills and gossip at the crossroads of three roads.",
    "region": "heartlands",
    "kind": "town",
    "tier": 1,
    "connections": {
      "aldermere": 1,
      "thornvale": 2,
      "coralreach": 2
    },
    "services": [
      "market",
      "inn",
      "temple:solenne"
    ],
    "danger": 0
  },
  {
    "id": "greywood",
    "name": "The Greywood",
    "desc": "Old grey forest east of the capital. Bandits, wolves, and an iron door in a hillside nobody opens.",
    "region": "heartlands",
    "kind": "wild",
    "tier": 1,
    "connections": {
      "aldermere": 1,
      "bonegate": 2
    },
    "services": [],
    "danger": 2
  }
]),
];
