import { content } from '../../schemas';

/**
 * WORLD SKELETON (fixed by the foundation): region + location ids, kinds, tiers and connections must not change.
 * The region content agent may edit descriptions, add services/decks, fill eggPool/ingredientPool, and add
 * HIDDEN locations that connect only to locations in this region (both directions).
 */
export default [
  content('region', [{"id": "northmarch", "name": "The Northmarch", "desc": "Cold clanlands of pine, fjord and feud. The clans answer to the crown only when it suits them.", "realm": "surface", "wealth": 2, "factions": ["clans_of_northmarch"], "deity": "verdana", "laws": {"gambling": true, "necromancy": false}, "eggPool": ["frostshell_egg", "stormcloud_egg"], "ingredientPool": ["frostcap", "pine_resin", "snow_lichen", "wolfsbane", "troll_fat", "aurora_moss", "glacier_heart", "bloodmoss", "stingnettle", "silverleaf"]}]),
  content('location', [
  {
    "id": "skaldhold",
    "name": "Skaldhold",
    "desc": "Longhouses, smoke and a great mead-hall where clan chiefs settle feuds with words, or axes. Above the fjord, the Skald Dojo trains blades in the cold.",
    "region": "northmarch",
    "kind": "city",
    "tier": 2,
    "connections": {
      "frostford": 1,
      "wolfpine": 1
    },
    "services": [
      "market",
      "inn",
      "arena",
      "forge",
      "temple:verdana",
      "academy:skald_dojo",
      "guild:blademasters_hall",
      "training_hall"
    ],
    "danger": 2
  },
  {
    "id": "frostford",
    "name": "Frostford",
    "desc": "A ford town where the southern road meets clan land. Tolls, smugglers, and two kinds of law on either bank.",
    "region": "northmarch",
    "kind": "town",
    "tier": 1,
    "connections": {
      "skaldhold": 1,
      "aldermere": 2
    },
    "services": [
      "market",
      "inn"
    ],
    "danger": 1
  },
  {
    "id": "wolfpine",
    "name": "The Wolfpine",
    "desc": "Endless snowbound pine. Wolves, frost giants' bones, and beasts that are not wolves.",
    "region": "northmarch",
    "kind": "wild",
    "tier": 2,
    "connections": {
      "skaldhold": 1
    },
    "services": [],
    "danger": 3
  }
]),
];
