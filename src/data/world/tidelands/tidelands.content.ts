import { content } from '../../schemas';

/**
 * WORLD SKELETON (fixed by the foundation): region + location ids, kinds, tiers and connections must not change.
 * The region content agent may edit descriptions, add services/decks, fill eggPool/ingredientPool, and add
 * HIDDEN locations that connect only to locations in this region (both directions).
 */
export default [
  content('region', [{"id": "tidelands", "name": "The Tidelands", "desc": "A sunlit southern coast of ports, smugglers and merchant princes. Everything has a price.", "realm": "surface", "wealth": 5, "factions": ["tide_consortium"], "deity": "solenne", "laws": {"gambling": true, "necromancy": false}, "eggPool": ["brine_egg", "coral_egg"], "ingredientPool": ["brine_salt", "kelp_ribbon", "pufferfish_spine", "coral_dust", "mire_lotus", "tide_nacre", "serpent_venom", "leviathan_ambergris", "sunpetal", "silverleaf", "emberroot"]}]),
  content('location', [
  {
    "id": "saltmere",
    "name": "Saltmere",
    "desc": "A port city of merchant palaces, gambling dens and a harbour full of strange ships.",
    "region": "tidelands",
    "kind": "city",
    "tier": 2,
    "connections": {
      "coralreach": 1,
      "mangrove_mire": 1
    },
    "services": [
      "market",
      "inn",
      "arena",
      "forge",
      "temple:solenne",
      "academy:tidewright_college",
      "guild:merchants_consortium",
      "guild:shadowhand"
    ],
    "danger": 2
  },
  {
    "id": "coralreach",
    "name": "Coralreach",
    "desc": "A fishing town where the tide-folk trade pearls for steel.",
    "region": "tidelands",
    "kind": "town",
    "tier": 1,
    "connections": {
      "saltmere": 1,
      "millbrook": 2
    },
    "services": [
      "market",
      "inn"
    ],
    "danger": 1
  },
  {
    "id": "mangrove_mire",
    "name": "The Mangrove Mire",
    "desc": "Smugglers' channels through drowned mangroves; something big lives in the deep water.",
    "region": "tidelands",
    "kind": "wild",
    "tier": 2,
    "connections": {
      "saltmere": 1
    },
    "services": [],
    "danger": 3
  }
]),
];
