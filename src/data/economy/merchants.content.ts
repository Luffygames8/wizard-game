import { content } from '../schemas';

/**
 * Named merchants (roadmap §6.17): each has a type, a level and a finite stock that refills slowly. Small towns
 * carry their own region's goods, which even the capitals do not stock; capitals carry more and better.
 */
export default content('merchant', [
  // ---------------------------------------------------------------- Aetherfall (magic and alchemy capital)
  { id: 'af_lumen_books', name: 'The Lumen Stacks', type: 'bookshop', level: 5, location: 'aetherfall', restock: 4,
    desc: 'Four storeys of shelves and a ladder for every one. The owner has read most of it.',
    stock: [{ kind: 'item', id: 'primer_of_tides', qty: 2 }, { kind: 'item', id: 'stormcaller_notes', qty: 1 }, { kind: 'item', id: 'frost_grimoire', qty: 1 }, { kind: 'item', id: 'runic_primer', qty: 1 }, { kind: 'item', id: 'apothecary_folio', qty: 1 }, { kind: 'item', id: 'chronicle_of_kings', qty: 2 }] },
  { id: 'af_spire_arcana', name: 'Spire Arcana', type: 'magical_merchant', level: 5, location: 'aetherfall', restock: 4,
    desc: 'Wands, crystals and focusing rings behind glass that hums.',
    stock: [{ kind: 'item', id: 'mana_crystal', qty: 4 }, { kind: 'item', id: 'mana_shard', qty: 6 }, { kind: 'weapon', id: 'rowan_wand', qty: 1 }, { kind: 'weapon', id: 'starglass_wand', qty: 1 }, { kind: 'weapon', id: 'focus_ring', qty: 1 }, { kind: 'item', id: 'stormglass_shard', qty: 1 }] },
  { id: 'af_alembic_row', name: 'Alembic Row', type: 'alchemy_shop', level: 5, location: 'aetherfall', restock: 2,
    desc: 'A whole street of glassware and bitter smells.',
    stock: [{ kind: 'ingredient', id: 'silverleaf', qty: 10 }, { kind: 'ingredient', id: 'moonpetal', qty: 6 }, { kind: 'ingredient', id: 'quicksilver', qty: 3 }, { kind: 'potion', id: 'healing_draught', qty: 6 }, { kind: 'potion', id: 'mana_tonic', qty: 4 }, { kind: 'item', id: 'reagent_pouch', qty: 4 }] },
  { id: 'af_general', name: 'Crown Market Provisioners', type: 'general_store', level: 4, location: 'aetherfall', restock: 1,
    desc: 'Everything a traveller needs, at capital prices.',
    stock: [{ kind: 'item', id: 'torch', qty: 20 }, { kind: 'item', id: 'rations', qty: 20 }, { kind: 'item', id: 'rope', qty: 6 }, { kind: 'item', id: 'lantern', qty: 3 }, { kind: 'item', id: 'climbing_gear', qty: 2 }] },
  // ---------------------------------------------------------------- Anvilspire (martial and smithing capital)
  { id: 'as_great_forge', name: 'The Great Forge Counter', type: 'blacksmith', level: 5, location: 'anvilspire', restock: 4,
    desc: 'The guild forge sells what its journeymen make. The masters’ work is not for sale.',
    stock: [{ kind: 'weapon', id: 'steel_sword', qty: 2 }, { kind: 'weapon', id: 'knights_longsword', qty: 1 }, { kind: 'weapon', id: 'war_hammer', qty: 1 }, { kind: 'weapon', id: 'plate_armor', qty: 1 }, { kind: 'weapon', id: 'kite_shield', qty: 2 }, { kind: 'material', id: 'steel', qty: 8 }, { kind: 'material', id: 'mithril', qty: 2 }] },
  { id: 'as_arms_hall', name: 'Hall of Arms', type: 'weapon_merchant', level: 5, location: 'anvilspire', restock: 4,
    desc: 'Racks of blades from every forge in the Peaks, and a few from beyond.',
    stock: [{ kind: 'weapon', id: 'quickblade', qty: 1 }, { kind: 'weapon', id: 'claymore', qty: 1 }, { kind: 'weapon', id: 'recurve_bow', qty: 2 }, { kind: 'weapon', id: 'stiletto', qty: 2 }, { kind: 'weapon', id: 'masterwork_longsword', qty: 1 }, { kind: 'item', id: 'scroll_of_iron_mountain', qty: 1 }] },
  { id: 'as_ore_exchange', name: 'The Ore Exchange', type: 'rare_materials', level: 5, location: 'anvilspire', restock: 4,
    desc: 'Ingots by weight, and certificates of origin for the ones that need them.',
    stock: [{ kind: 'material', id: 'silversteel', qty: 4 }, { kind: 'material', id: 'mithril', qty: 3 }, { kind: 'material', id: 'adamant', qty: 1 }, { kind: 'item', id: 'ember_brick', qty: 4 }] },
  // ---------------------------------------------------------------- Heartlands
  { id: 'mb_crossroads', name: 'Crossroads General', type: 'general_store', level: 1, location: 'millbrook', restock: 1,
    desc: 'Rope, rations, pots and pigs. Mostly pigs.',
    stock: [{ kind: 'item', id: 'torch', qty: 8 }, { kind: 'item', id: 'rations', qty: 10 }, { kind: 'item', id: 'rope', qty: 3 }, { kind: 'item', id: 'honeycomb', qty: 4 }] },
  { id: 'ald_tomes', name: 'Aldermere Court Bindery', type: 'bookshop', level: 3, location: 'aldermere', restock: 4,
    desc: 'Law books, mostly, and a back room for everything else.',
    stock: [{ kind: 'item', id: 'old_tome', qty: 2 }, { kind: 'item', id: 'chronicle_of_kings', qty: 2 }, { kind: 'item', id: 'longsword_blueprints', qty: 1 }, { kind: 'item', id: 'mending_canon', qty: 1 }] },
  { id: 'ald_outfitter', name: 'Brannoc’s Outfitters', type: 'specialty_equipment', level: 3, location: 'aldermere', restock: 4,
    desc: 'Gear for people who intend to come back.',
    stock: [{ kind: 'item', id: 'lockpicks', qty: 2 }, { kind: 'item', id: 'climbing_gear', qty: 2 }, { kind: 'weapon', id: 'travel_boots', qty: 2 }, { kind: 'weapon', id: 'travelling_cloak', qty: 2 }, { kind: 'item', id: 'lantern', qty: 2 }] },
  // ---------------------------------------------------------------- Iron Peaks
  { id: 'hd_smithy', name: 'Hammerdeep Smithy', type: 'blacksmith', level: 2, location: 'hammerdeep', restock: 4,
    desc: 'Dwarven work: plain, heavy and never late.',
    stock: [{ kind: 'weapon', id: 'iron_sword', qty: 2 }, { kind: 'weapon', id: 'maul', qty: 1 }, { kind: 'weapon', id: 'iron_helm', qty: 2 }, { kind: 'material', id: 'iron', qty: 10 }, { kind: 'material', id: 'steel', qty: 4 }] },
  { id: 'cp_ember_stall', name: 'The Ember Stall', type: 'alchemy_shop', level: 2, location: 'cinderpass', restock: 2,
    desc: 'Fire reagents, sold by someone missing two fingers.',
    stock: [{ kind: 'ingredient', id: 'emberroot', qty: 8 }, { kind: 'ingredient', id: 'sulfur_bloom', qty: 6 }, { kind: 'ingredient', id: 'ip_sulfur_bloom', qty: 3 }, { kind: 'ingredient', id: 'salamander_ash', qty: 2 }, { kind: 'item', id: 'emberdust_vial', qty: 3 }] },
  // ---------------------------------------------------------------- Northmarch
  { id: 'ff_furrier', name: 'Frostford Furrier', type: 'specialty_equipment', level: 1, location: 'frostford', restock: 4,
    desc: 'Furs, frost jars and advice about the cold, whether you want it or not.',
    stock: [{ kind: 'item', id: 'frost_jar', qty: 3 }, { kind: 'ingredient', id: 'snow_lichen', qty: 6 }, { kind: 'ingredient', id: 'frostcap', qty: 4 }, { kind: 'item', id: 'jerky_sack', qty: 4 }] },
  { id: 'sk_beastmarket', name: 'Skaldhold Beast Market', type: 'beast_specialist', level: 2, location: 'skaldhold', restock: 8,
    desc: 'Hounds, hawks and the occasional egg nobody can identify.',
    stock: [{ kind: 'egg', id: 'frostshell_egg', qty: 1 }, { kind: 'egg', id: 'hearth_egg', qty: 1 }, { kind: 'item', id: 'beast_jerky', qty: 10 }] },
  // ---------------------------------------------------------------- Sylvara
  { id: 'tv_herbalist', name: 'Thornvale Herbalist', type: 'alchemy_shop', level: 1, location: 'thornvale', restock: 2,
    desc: 'Forest herbs, picked this morning, with the dew still on.',
    stock: [{ kind: 'ingredient', id: 'thornberry', qty: 8 }, { kind: 'ingredient', id: 'faerie_cap', qty: 3 }, { kind: 'ingredient', id: 'sy_starbloom', qty: 2 }, { kind: 'ingredient', id: 'sy_glamour_dust', qty: 2 }] },
  { id: 'lh_lumen_library', name: 'Lumenhal Copyists', type: 'bookshop', level: 2, location: 'lumenhal', restock: 4,
    desc: 'Elven copyists who will make you any book in the library, slowly.',
    stock: [{ kind: 'item', id: 'verdant_herbal', qty: 1 }, { kind: 'item', id: 'lumen_psalter', qty: 1 }, { kind: 'item', id: 'windward_folio', qty: 1 }] },
  // ---------------------------------------------------------------- Tidelands
  { id: 'cr_tidewright', name: 'Old Nessa’s Tide Stall', type: 'specialty_equipment', level: 1, location: 'coralreach', restock: 4,
    desc: 'Floats, nacre and brine-steel hooks. Things only a fishing town has.',
    stock: [{ kind: 'item', id: 'sealskin_float', qty: 2 }, { kind: 'ingredient', id: 'tide_nacre', qty: 2 }, { kind: 'ingredient', id: 'coral_dust', qty: 4 }, { kind: 'material', id: 'brinesteel', qty: 2 }, { kind: 'item', id: 'tide_flask', qty: 3 }] },
  { id: 'sm_harbour', name: 'Saltmere Harbour Exchange', type: 'general_store', level: 2, location: 'saltmere', restock: 1,
    desc: 'Whatever the last ship brought in.',
    stock: [{ kind: 'item', id: 'rations', qty: 10 }, { kind: 'item', id: 'fine_wine', qty: 3 }, { kind: 'item', id: 'pearl', qty: 2 }, { kind: 'item', id: 'smuggled_spice', qty: 2 }] },
  // ---------------------------------------------------------------- Underworld
  { id: 'dh_grave_goods', name: 'Duskhallow Grave Goods', type: 'magical_merchant', level: 3, location: 'duskhallow', restock: 4,
    desc: 'Grave salts, bone reagents, and things that were buried for a reason.',
    stock: [{ kind: 'item', id: 'grave_salts', qty: 4 }, { kind: 'item', id: 'bonemeal_reagent', qty: 4 }, { kind: 'ingredient', id: 'ghost_orchid', qty: 2 }, { kind: 'item', id: 'ossuary_lexicon', qty: 1 }] },
  // ---------------------------------------------------------------- travelling merchants
  { id: 'tr_wandering_curios', name: 'Mother Quill’s Wandering Curios', type: 'rare_materials', level: 4, restock: 4,
    route: ['millbrook', 'aldermere', 'aetherfall', 'saltmere', 'coralreach', 'thornvale', 'lumenhal'],
    desc: 'A painted wagon that is never in the same town twice in a row, full of things from nowhere in particular.',
    stock: [{ kind: 'item', id: 'moonstone', qty: 2 }, { kind: 'item', id: 'blood_ruby', qty: 1 }, { kind: 'ingredient', id: 'starmoss', qty: 2 }, { kind: 'item', id: 'map_fragment', qty: 3 }, { kind: 'item', id: 'atlas_of_the_high_peaks', qty: 1 }] },
  { id: 'tr_iron_caravan', name: 'The Iron Caravan', type: 'weapon_merchant', level: 3, restock: 4,
    route: ['anvilspire', 'hammerdeep', 'cinderpass', 'skaldhold', 'frostford'],
    desc: 'Dwarven traders who carry the Peaks’ steel north and come back with furs.',
    stock: [{ kind: 'weapon', id: 'bearded_axe', qty: 1 }, { kind: 'weapon', id: 'winged_spear', qty: 1 }, { kind: 'weapon', id: 'scale_hauberk', qty: 1 }, { kind: 'material', id: 'silversteel', qty: 2 }] },
]);
