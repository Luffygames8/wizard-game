import { content } from '../schemas';

/**
 * ITEMS — gear, supplies, tomes, manuals, catalysts, trade goods and keys (§21: 50 in v1).
 * Tags are read by systems: light/breathing/swim/fire_ward (dungeons), lockpicks/lockpick (law, contracts),
 * climbing_gear (contracts), veil/underworld_passage (realm crossing), tome:<school>/forbidden_text/reagent[:school] (magic),
 * martial_manual + style:<id> (martial), beast_food/heat/cold/mana/moonlight/darkness/water (beasts),
 * poison (arena), regrowth/panacea (injury cures), gem/fire/lightning/blood/holy/beast_part/crown (smithing catalysts).
 */
export default content('item', [
  // ---------------------------------------------------------------- supplies & tools
  { id: 'torch', name: 'Torch', desc: 'Pitch-soaked rag on a stick. Burns about as long as your courage in a crypt.', kind: 'supply', value: 1, tags: ['torch'] },
  { id: 'rations', name: 'Trail Rations', desc: 'Hard bread, harder cheese and salt pork. A week of meals that taste like the same meal.', kind: 'food', effects: [{ op: 'res', id: 'stamina', amount: 15 }, { op: 'res', id: 'health', amount: 3 }], value: 2, tags: ['food'] },
  { id: 'rope', name: 'Hemp Rope', desc: 'Fifty feet of good rope. Climbs, binds, hauls and, in a pinch, hangs.', kind: 'tool', value: 3, tags: ['rope'] },
  { id: 'lantern', name: 'Hooded Lantern', desc: 'Brass and glass, with a shutter. Steady light that does not gutter in a draft.', kind: 'tool', value: 12, rarity: 'uncommon', stack: false, tags: ['light'] },
  { id: 'lockpicks', name: 'Lockpicks', desc: 'A roll of thin steel picks and tension wrenches. Owning them is legal; explaining them is not.', kind: 'tool', value: 15, rarity: 'uncommon', stack: false, tags: ['lockpicks', 'lockpick'] },
  { id: 'climbing_gear', name: 'Climbing Gear', desc: 'Iron pitons, a hammer, a harness and hooks for the boots.', kind: 'tool', value: 18, rarity: 'uncommon', stack: false, tags: ['climbing_gear'] },
  { id: 'breathing_mask', name: 'Charcoal Breathing Mask', desc: 'Leather and charcoal filters. Smells awful, which is the point: the air outside smells worse.', kind: 'tool', value: 22, rarity: 'uncommon', stack: false, tags: ['breathing'] },
  { id: 'sealskin_float', name: 'Sealskin Float', desc: 'Inflated sealskin bladders on a harness. Keeps your head above black water.', kind: 'tool', value: 16, rarity: 'uncommon', stack: false, tags: ['swim'] },
  { id: 'salamander_cloak', name: 'Salamander-Hide Cloak', desc: 'Stitched from shed salamander skin. Heat slides off it like rain off oilcloth.', kind: 'tool', value: 70, rarity: 'rare', stack: false, tags: ['fire_ward'] },
  { id: 'map_fragment', name: 'Map Fragment', desc: 'A torn corner of an old survey map, marked with a symbol no modern cartographer uses.', kind: 'misc', value: 10, rarity: 'uncommon', tags: ['map'] },

  // ---------------------------------------------------------------- realm & faith
  { id: 'veil_amulet', name: 'Veil Amulet', desc: 'A grey glass pendant that makes the living world forget you are dead. Lets Undead walk the surface.', kind: 'key', value: 120, rarity: 'rare', stack: false, tags: ['veil'] },
  { id: 'underworld_writ', name: 'Underworld Writ', desc: 'A pass on bone-paper, sealed by the Pale Court. The ferrymen at Bonegate let the living through for it.', kind: 'key', value: 80, rarity: 'rare', stack: false, tags: ['underworld_passage'] },
  { id: 'grave_salts', name: 'Grave Salts', desc: 'Grey crystals scraped from tomb walls. They knit dead flesh the way bread feeds the living.', kind: 'consumable', effects: [{ op: 'if', cond: { flag: 'undead' }, then: [{ op: 'res', id: 'health', amount: 25 }], else: [{ op: 'res', id: 'sanity', amount: -3 }] }], value: 8, tags: ['undead_heal'] },
  { id: 'holy_symbol', name: 'Holy Symbol', desc: 'A sunburst of polished brass, blessed at Solenne’s altar. The dead flinch from it; the faithful trust it.', kind: 'misc', value: 10, stack: false, tags: ['holy', 'faith'] },

  // ---------------------------------------------------------------- tomes (magic_read_tome / study_via text)
  { id: 'old_tome', name: 'Old Tome of Flame', desc: 'A scorched schoolbook on fire magic, its margins full of a dead student’s notes.', kind: 'tome', value: 30, rarity: 'common', stack: false, tags: ['tome:fire'] },
  { id: 'primer_of_tides', name: 'Primer of Tides', desc: 'A water-stained primer on currents, rain and the patience of rivers.', kind: 'tome', value: 30, rarity: 'common', stack: false, tags: ['tome:water'] },
  { id: 'stoneheart_treatise', name: 'Stoneheart Treatise', desc: 'A dwarven treatise on earth magic, bound in slate covers that weigh as much as a brick.', kind: 'tome', value: 30, rarity: 'common', stack: false, tags: ['tome:earth'] },
  { id: 'windward_folio', name: 'Windward Folio', desc: 'Loose pages on air magic, pressed between boards. Always one page is missing; it blew away.', kind: 'tome', value: 30, rarity: 'common', stack: false, tags: ['tome:air'] },
  { id: 'stormcaller_notes', name: 'Stormcaller’s Notes', desc: 'A lightning mage’s field notes, singed at every corner.', kind: 'tome', value: 60, rarity: 'uncommon', stack: false, tags: ['tome:lightning'] },
  { id: 'frost_grimoire', name: 'Frost Grimoire', desc: 'Its iron clasp is always cold. The pages crackle with rime when opened.', kind: 'tome', value: 100, rarity: 'rare', stack: false, tags: ['tome:ice'] },
  { id: 'verdant_herbal', name: 'Verdant Herbal', desc: 'An elven herbal on nature magic, with pressed leaves that still smell green.', kind: 'tome', value: 55, rarity: 'uncommon', stack: false, tags: ['tome:nature'] },
  { id: 'lumen_psalter', name: 'Lumen Psalter', desc: 'Hymns to Solenne that double as instructions for shaping light.', kind: 'tome', value: 55, rarity: 'uncommon', stack: false, tags: ['tome:light'] },
  { id: 'mending_canon', name: 'Mending Canon', desc: 'The Order of Dawn’s canon of healing, with anatomical plates no layman should see.', kind: 'tome', value: 90, rarity: 'rare', stack: false, tags: ['tome:healing'] },
  { id: 'runic_primer', name: 'Runic Primer', desc: 'Dwarven runes carved onto thin copper sheets, bound with wire.', kind: 'tome', value: 160, rarity: 'rare', stack: false, tags: ['tome:runecraft'] },
  { id: 'ossuary_lexicon', name: 'Ossuary Lexicon', desc: 'A grammar of the dead tongue, written in the Ossuary Athenaeum on vellum that is not calfskin.', kind: 'tome', value: 180, rarity: 'epic', stack: false, illegal: true, tags: ['tome:necromancy'] },
  { id: 'forbidden_codex', name: 'Forbidden Codex', desc: 'Chained, locked and still whispering. It will teach any dark art, and take something for the lesson.', kind: 'tome', value: 250, rarity: 'epic', stack: false, illegal: true, tags: ['forbidden_text'] },

  // ---------------------------------------------------------------- reagents
  { id: 'reagent_pouch', name: 'Reagent Pouch', desc: 'Sulfur, quicksilver, chalk and powdered bone, portioned for a spellcaster’s practice.', kind: 'supply', value: 8, tags: ['reagent'] },
  { id: 'emberdust_vial', name: 'Emberdust Vial', desc: 'Ground ember-stone that glows when shaken. Fire mages swear it halves the work.', kind: 'supply', value: 12, rarity: 'uncommon', tags: ['reagent:fire', 'fire'] },
  { id: 'bonemeal_reagent', name: 'Bonemeal Reagent', desc: 'Bone ground fine with grave dirt and myrrh. A necromancer’s chalk and ink.', kind: 'supply', value: 10, rarity: 'uncommon', illegal: true, tags: ['reagent:necromancy'] },
  { id: 'mana_crystal', name: 'Mana Crystal', desc: 'A finger of blue quartz humming with stored mana. Warms eggs and steadies spells.', kind: 'catalyst', value: 40, rarity: 'rare', tags: ['mana', 'reagent', 'gem'] },

  // ---------------------------------------------------------------- alchemy formularies (use_item: teach a recipe). Phase 4: the two
  // Great Work recipes (minRank 7, teach-only) had no teacher anywhere, so the alchemist's class win was unreachable.
  { id: 'red_lion_formulary', name: 'Formulary of the Red Lion', desc: 'The Circle’s sealed copy of the Stone’s recipe, in a cipher only a master can read. Most who buy it never brew from it.', kind: 'tome', value: 300, rarity: 'epic', stack: false,
    effects: [{ op: 'learnRecipe', recipe: 'philosophers_stone' }, { op: 'alchemyXp', amount: 40, source: 'tome' }], tags: ['formulary'] },
  { id: 'verdant_formulary', name: 'Verdant Formulary', desc: 'Leaves of the elder tree pressed into a book that teaches the Elixir of Life, if you live long enough to need it.', kind: 'tome', value: 300, rarity: 'epic', stack: false,
    effects: [{ op: 'learnRecipe', recipe: 'elixir_of_life' }, { op: 'alchemyXp', amount: 40, source: 'tome' }], tags: ['formulary'] },

  // ---------------------------------------------------------------- martial manuals (martial_manual action)
  { id: 'scroll_of_flowing_river', name: 'Scroll of the Flowing River', desc: 'Brush-drawn forms of the river sword: yield, turn, return.', kind: 'manual', value: 60, rarity: 'uncommon', stack: false, tags: ['martial_manual', 'style:flowing_river'] },
  { id: 'scroll_of_iron_mountain', name: 'Scroll of the Iron Mountain', desc: 'Greatsword stances that plant the feet like roots in stone.', kind: 'manual', value: 60, rarity: 'uncommon', stack: false, tags: ['martial_manual', 'style:iron_mountain'] },
  { id: 'scroll_of_gale_step', name: 'Scroll of the Gale Step', desc: 'Footwork diagrams so fast the ink seems to smear.', kind: 'manual', value: 90, rarity: 'rare', stack: false, tags: ['martial_manual', 'style:gale_step'] },
  { id: 'scroll_of_red_ember', name: 'Scroll of the Red Ember', desc: 'An axe-fighter’s battle-chant, with the cuts written between the verses.', kind: 'manual', value: 60, rarity: 'uncommon', stack: false, tags: ['martial_manual', 'style:red_ember'] },
  { id: 'scroll_of_moonless_edge', name: 'Scroll of the Moonless Edge', desc: 'A knife-fighter’s primer written in thieves’ cant. Every lesson ends in a throat.', kind: 'manual', value: 80, rarity: 'rare', stack: false, illegal: true, tags: ['martial_manual', 'style:moonless_edge'] },
  { id: 'scroll_of_thunder_spear', name: 'Scroll of the Thunder Spear', desc: 'Spear drills from the old northern levies, scratched on birch bark.', kind: 'manual', value: 60, rarity: 'uncommon', stack: false, tags: ['martial_manual', 'style:thunder_spear'] },
  { id: 'scroll_of_hawk_eye', name: 'Scroll of the Hawk Eye', desc: 'An archer’s notes on wind, breath and the half-second before the release.', kind: 'manual', value: 60, rarity: 'uncommon', stack: false, tags: ['martial_manual', 'style:hawk_eye'] },
  { id: 'scroll_of_open_palm', name: 'Scroll of the Open Palm', desc: 'A monk’s forms for the empty hand, painted beside a meditation on mercy.', kind: 'manual', value: 70, rarity: 'uncommon', stack: false, tags: ['martial_manual', 'style:open_palm'] },

  // ---------------------------------------------------------------- beast care & bait
  { id: 'jerky_sack', name: 'Sack of Jerky', desc: 'Dried meat by the pound. Feeds a hungry beast for a season.', kind: 'food', value: 6, tags: ['beast_food'] },
  { id: 'honeycomb', name: 'Wild Honeycomb', desc: 'Dripping comb from a forest hive. Few beasts, and fewer bears, can resist it.', kind: 'food', value: 5, tags: ['bait', 'beast_food'] },
  { id: 'ember_brick', name: 'Ember Brick', desc: 'A clay brick that holds a forge’s heat for days. Eggs of fire beasts love it.', kind: 'supply', value: 10, tags: ['heat'] },
  { id: 'frost_jar', name: 'Frost Jar', desc: 'A sealed jar of northern ice that never melts. Keeps cold-blooded eggs content.', kind: 'supply', value: 12, tags: ['cold'] },
  { id: 'moonstone', name: 'Moonstone', desc: 'A milky stone that glows faintly by day as though the moon were inside it.', kind: 'gem', value: 35, rarity: 'uncommon', tags: ['moonlight', 'gem'] },
  { id: 'nightveil_cloth', name: 'Nightveil Cloth', desc: 'Black silk woven with shadow. Under it, it is always midnight.', kind: 'supply', value: 25, rarity: 'uncommon', tags: ['darkness'] },
  { id: 'spring_water_flask', name: 'Flask of Spring Water', desc: 'Clear water from a sacred spring. Keeps aquatic eggs alive on the road.', kind: 'supply', value: 3, tags: ['water'] },

  // ---------------------------------------------------------------- cures, poison, contraband
  { id: 'regrowth_salve', name: 'Regrowth Salve', desc: 'A green, itching salve that coaxes torn sinew and lost flesh to return. Slowly.', kind: 'consumable', effects: [{ op: 'res', id: 'health', amount: 15 }, { op: 'cure', id: 'torn_shoulder' }, { op: 'cure', id: 'deep_scar' }, { op: 'cure', id: 'burn_scars' }], value: 90, rarity: 'rare', tags: ['regrowth'] },
  { id: 'panacea_vial', name: 'Panacea Vial', desc: 'A Circle master’s cure-all. It costs more than most physicians earn in a year.', kind: 'consumable', effects: [{ op: 'res', id: 'health', amount: 40 }, { op: 'cure', id: 'poisoned_blood' }, { op: 'cure', id: 'ruined_lungs' }, { op: 'cure', id: 'concussion' }, { op: 'cure', id: 'cracked_ribs' }], value: 220, rarity: 'epic', tags: ['panacea'] },
  { id: 'adder_venom', name: 'Adder Venom', desc: 'Milked from marsh adders and sold in hollow needles. A blade dipped in it does not need to cut deep.', kind: 'consumable', value: 20, rarity: 'uncommon', illegal: true, tags: ['poison'] },
  { id: 'smuggled_spice', name: 'Smuggled Spice', desc: 'Untaxed saffron and black pepper from the southern isles. Worth its weight in silver, if the tariff men don’t find it.', kind: 'trade', value: 40, rarity: 'uncommon', illegal: true, tags: ['contraband', 'luxury'] },

  // ---------------------------------------------------------------- smithing catalysts
  { id: 'stormglass_shard', name: 'Stormglass Shard', desc: 'Sand fused by lightning, still crackling. Biases a forged blade toward thunder.', kind: 'catalyst', value: 120, rarity: 'rare', tags: ['lightning', 'gem'] },
  { id: 'saint_ash', name: 'Saint’s Ash', desc: 'Ash from a martyr’s pyre, kept in a reliquary. Quenching steel in it is either a blessing or a sacrilege.', kind: 'catalyst', value: 80, rarity: 'rare', tags: ['holy'] },
  { id: 'wyrm_scale', name: 'Wyrm Scale', desc: 'A plate shed by a young dragon, warm to the touch for a hundred years.', kind: 'catalyst', value: 200, rarity: 'epic', tags: ['fire', 'beast_part', 'dragon'] },
  { id: 'beast_fang', name: 'Great Beast Fang', desc: 'A fang as long as your forearm. Smiths set them in hilts to make blades bite.', kind: 'catalyst', value: 35, rarity: 'uncommon', tags: ['beast_part'] },
  { id: 'blood_ruby', name: 'Blood Ruby', desc: 'A ruby with a dark heart that pulses when held. Blades forged with it are thirsty.', kind: 'catalyst', value: 150, rarity: 'rare', tags: ['blood', 'gem'] },
  { id: 'crown_gilt', name: 'Crown Gilt', desc: 'Gold leaf scraped from a deposed king’s regalia. Smiths say it makes steel proud.', kind: 'catalyst', value: 180, rarity: 'epic', tags: ['crown', 'gem'] },

  // ---------------------------------------------------------------- trade goods, gifts & papers
  { id: 'fine_wine', name: 'Fine Wine', desc: 'A dusty bottle of Heartlands red. Opens doors, loosens tongues, softens nobles.', kind: 'trade', value: 25, rarity: 'uncommon', tags: ['gift', 'luxury'] },
  { id: 'pearl', name: 'Pearl', desc: 'A lustrous Tidelands pearl, perfectly round.', kind: 'gem', value: 30, rarity: 'uncommon', tags: ['gem', 'water', 'gift'] },
  { id: 'gemstone', name: 'Cut Gemstone', desc: 'A cut sapphire or emerald, small enough to hide in a boot.', kind: 'gem', value: 50, rarity: 'uncommon', tags: ['gem', 'gift'] },
  { id: 'silver_ring', name: 'Silver Ring', desc: 'A plain silver band, finely made. A token of friendship, or a bribe that pretends to be one.', kind: 'trade', value: 15, tags: ['silver', 'gift'] },
  { id: 'letter_of_introduction', name: 'Letter of Introduction', desc: 'A sealed letter from someone who matters, vouching that you matter too.', kind: 'key', value: 20, rarity: 'uncommon', tags: ['introduction'] },
  { id: 'bounty_notice', name: 'Bounty Notice', desc: 'A wanted poster with a face, a name and a sum. Bring the person, or proof.', kind: 'misc', value: 0, tags: ['bounty'] },
  { id: 'guild_token', name: 'Guild Token', desc: 'A stamped bronze token. Any guild hall honours it as a favour owed by a member.', kind: 'key', value: 15, rarity: 'uncommon', tags: ['guild'] },
]);
