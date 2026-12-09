import { content } from '../schemas';

/**
 * GUILDS (§16) — the ten guilds. Halls are location services `guild:<id>` (see src/data/world).
 * Ranks 1–6: dues per season, cumulative passive mods, rank-gated services (`@<rank>`).
 * `ranks[5].trial` is the Grandmaster trial (event in trials.content.ts) for promotion INTO rank 6;
 * lower promotions use the built-in trial check (DC 10 + 2×rank).
 * Hostility is listed on both sides; guild wars break out between hostile guilds.
 */
export default content('guild', [
  {
    id: 'adventurers_guild', name: "Adventurers' Guild",
    desc: 'A crowded hall in Aldermere with a notice board three walls long. Anyone with a blade, a spell or a dog can sign; few live to see the upper floor.',
    region: 'heartlands', hostileTo: ['shadowhand'],
    ranks: [
      { name: 'Copper Badge', dues: 3, perks: ['Guild board contracts', 'Bunk in the hall'] },
      { name: 'Iron Badge', dues: 6, perks: ['Lanterns and climbing gear at the guild counter'], mods: [{ target: 'check:contract', add: 1 }] },
      { name: 'Silver Badge', dues: 12, perks: ['Breathing masks and charts', 'Senior trainers'], mods: [{ target: 'combat:hp', mul: 1.05 }] },
      { name: 'Gold Badge', dues: 20, perks: ['Map fragments from dead members', 'Your name on the wall'], mods: [{ target: 'meter:fame', mul: 1.1 }] },
      { name: 'Platinum Badge', dues: 30, perks: ['First pick of every hard contract'], mods: [{ target: 'check:contract', add: 1 }] },
      { name: 'Guildmaster', dues: 40, perks: ['A seat on the Crown’s monster council', 'Lead or seize the Guild'], trial: 'trial_adventurers_guild', mods: [{ target: 'gold:income', mul: 1.05 }] },
    ],
    services: [
      'hall', 'trainer:martial', 'trainer:school:*@3',
      'shop:torch', 'shop:rations', 'shop:rope', 'shop:potion:healing_draught',
      'shop:lantern@2', 'shop:climbing_gear@2', 'shop:breathing_mask@3', 'shop:sealskin_float@3', 'shop:map_fragment@4',
    ],
    art: { color: '#b08a4a', color2: '#3b2a14' },
  },
  {
    id: 'mages_conclave', name: "Mages' Conclave",
    desc: 'A tower of quarrelling scholars beside the Royal Arcanum. Members share libraries, reagents and grudges older than the city walls.',
    region: 'heartlands', hostileTo: ['necromancers_court', 'alchemists_circle'],
    joinCond: { anySchool: { rank: 1 } },
    ranks: [
      { name: 'Apprentice', dues: 5, perks: ['Library reading rights', 'Reagent pouches at cost'], mods: [{ target: 'xp:magic', mul: 1.03 }] },
      { name: 'Journeyman', dues: 10, perks: ['Old tomes from the stacks'], mods: [{ target: 'xp:magic', mul: 1.03 }] },
      { name: 'Adept', dues: 16, perks: ['Ward and lightning tutors', 'Restricted shelf'], mods: [{ target: 'res:mana:max', add: 10 }] },
      { name: 'Magister', dues: 24, perks: ['Mana crystals', 'Voting seat in Conclave'], mods: [{ target: 'xp:magic', mul: 1.04 }] },
      { name: 'High Magister', dues: 34, perks: ['Rune and frost grimoires', 'A private study'], mods: [{ target: 'res:mana:regen', add: 5 }] },
      { name: 'Archmagister', dues: 45, perks: ['The Conclave’s sealed vault', 'Lead or seize the Conclave'], trial: 'trial_mages_conclave', mods: [{ target: 'meter:prestige', mul: 1.1 }] },
    ],
    services: [
      'hall', 'trainer:school:*', 'trainer:school:warding@3', 'trainer:school:divination@4',
      'shop:reagent_pouch', 'shop:old_tome@2', 'shop:primer_of_tides@2', 'shop:windward_folio@2',
      'shop:stormcaller_notes@3', 'shop:mana_crystal@4', 'shop:runic_primer@5', 'shop:frost_grimoire@5',
    ],
    art: { color: '#6a8cff', color2: '#1e2350' },
  },
  {
    id: 'blademasters_hall', name: "Blademasters' Hall",
    desc: 'A longhouse in Skaldhold where the floor is sand and the rafters are hung with broken blades. Honor is the only coin they count twice.',
    region: 'northmarch', hostileTo: ['shadowhand'],
    joinCond: { meter: { id: 'honor', min: -10 } },
    ranks: [
      { name: 'Sand-Treader', dues: 3, perks: ['Sparring floor', 'Drill masters'] },
      { name: 'Edge', dues: 7, perks: ['Style instructors'], mods: [{ target: 'xp:martial', mul: 1.04 }] },
      { name: 'Swordbrother', dues: 12, perks: ['Advanced style instructors'], mods: [{ target: 'combat:atk', mul: 1.04 }] },
      { name: 'Blade-Warden', dues: 20, perks: ['Copies of the Hall’s manuals'], mods: [{ target: 'xp:style', mul: 1.05 }] },
      { name: 'Sword Saint', dues: 28, perks: ['Students seek you out'], mods: [{ target: 'combat:def', mul: 1.05 }] },
      { name: 'First Blade', dues: 36, perks: ['Duels in your name are law in the North', 'Lead or seize the Hall'], trial: 'trial_blademasters_hall', mods: [{ target: 'meter:honor', mul: 1.1 }] },
    ],
    services: [
      'hall', 'trainer:martial', 'trainer:style:flowing_river', 'trainer:style:iron_mountain@2', 'trainer:style:red_ember@2',
      'trainer:style:gale_step@3', 'trainer:style:thunder_spear@3', 'trainer:style:open_palm@4',
      'shop:rations', 'shop:scroll_of_flowing_river@4', 'shop:scroll_of_iron_mountain@4', 'shop:scroll_of_gale_step@5',
    ],
    art: { color: '#c0c8d0', color2: '#2a3038' },
  },
  {
    id: 'beastmasters_lodge', name: "Beastmasters' Lodge",
    desc: 'A great timber lodge at Lumenhal whose kennels, aviaries and stables never fall quiet. Members swear to leave every wild place as they found it.',
    region: 'sylvara', hostileTo: ['necromancers_court'],
    ranks: [
      { name: 'Kennel Hand', dues: 3, perks: ['Feed and bait at lodge prices'] },
      { name: 'Handler', dues: 6, perks: ['Lodge trainers'], mods: [{ target: 'xp:bond', mul: 1.05 }] },
      { name: 'Warden', dues: 12, perks: ['A second pen: +1 beast slot'], mods: [{ target: 'beastSlots', add: 1 }] },
      { name: 'Ranger', dues: 18, perks: ['Cheaper upkeep for your beasts'], mods: [{ target: 'upkeep:beasts', mul: 0.85 }] },
      { name: 'Beastlord', dues: 26, perks: ['A third pen: +1 beast slot'], mods: [{ target: 'beastSlots', add: 1 }] },
      { name: 'Lodge Elder', dues: 34, perks: ['Every wild thing in Sylvara knows your scent', 'Lead or seize the Lodge'], trial: 'trial_beastmasters_lodge', mods: [{ target: 'check:tame', add: 2 }] },
    ],
    services: [
      'hall', 'trainer:beast:*', 'shop:jerky_sack', 'shop:honeycomb', 'shop:potion:beast_feed@2',
      'shop:ember_brick@2', 'shop:frost_jar@2', 'shop:spring_water_flask', 'shop:moonstone@4', 'shop:nightveil_cloth@4',
    ],
    art: { color: '#7fa05a', color2: '#2c3a1c' },
  },
  {
    id: 'alchemists_circle', name: "Alchemists' Circle",
    desc: 'A ring of glasshouses and fume-stained workshops. They share recipes the way other people share illnesses: reluctantly and widely.',
    region: 'sylvara', hostileTo: ['mages_conclave'],
    ranks: [
      { name: 'Bottle-Washer', dues: 4, perks: ['Shared stills', 'Common ingredients at cost'] },
      { name: 'Distiller', dues: 8, perks: ['Circle formularies'], mods: [{ target: 'xp:alchemy', mul: 1.05 }] },
      { name: 'Apothecary', dues: 14, perks: ['Regrowth salves', 'Tolerance training'], mods: [{ target: 'toxicity:tolerance', add: 5 }] },
      { name: 'Alembic Master', dues: 22, perks: ['Smaller fines for grey-market brews'], mods: [{ target: 'alchemy:illegal_risk', mul: 0.8 }] },
      { name: 'Transmuter', dues: 30, perks: ['Panacea stock', 'Your mark on every vial'], mods: [{ target: 'xp:alchemy', mul: 1.05 }] },
      { name: 'Grand Alchemist', dues: 40, perks: ['The Circle’s secret ledger of failures', 'Lead or seize the Circle'], trial: 'trial_alchemists_circle', mods: [{ target: 'price:sell', mul: 1.05 }] },
    ],
    services: [
      'hall', 'trainer:alchemy', 'shop:ingredient:emberroot', 'shop:ingredient:silverleaf', 'shop:ingredient:bloodmoss',
      'shop:reagent_pouch', 'shop:potion:antidote', 'shop:breathing_mask@2', 'shop:verdant_herbal@2',
      'shop:regrowth_salve@3', 'shop:panacea_vial@5',
      // Phase 4: breakthrough materials (a great work and rare reagents) and the Great Work formularies + legendary reagents
      'shop:potion:alkahest', 'shop:ingredient:starmoss', 'shop:ingredient:quicksilver@2', 'shop:potion:panacea', 'shop:ingredient:elderheart_sap@4', 'shop:potion:aurum_potabile@5',
      'shop:red_lion_formulary@4', 'shop:verdant_formulary@4', 'shop:ingredient:red_lion_salt@5', 'shop:ingredient:verdant_tear@5', 'shop:ingredient:phoenix_feather@5',
    ],
    art: { color: '#5fbf7a', color2: '#1d3a26' },
  },
  {
    id: 'smiths_forge', name: "Smiths' & Runesmiths' Forge",
    desc: 'Hammerdeep’s great forge-hall, cut into the mountain and lit by a fire that has not gone out in four hundred years. Ferrum’s hammer hangs over the door.',
    region: 'ironpeaks', hostileTo: ['merchants_consortium'],
    ranks: [
      { name: 'Bellows-Boy', dues: 4, perks: ['Shared anvils', 'Iron at cost'] },
      { name: 'Hammerhand', dues: 8, perks: ['Forge trainers'], mods: [{ target: 'xp:smithing', mul: 1.05 }] },
      { name: 'Journeysmith', dues: 14, perks: ['Catalyst stock', 'Cheaper forge upkeep'], mods: [{ target: 'upkeep:forge', mul: 0.8 }] },
      { name: 'Mastersmith', dues: 22, perks: ['Your work bears the Forge mark'], mods: [{ target: 'weapon:affinity', add: 1 }] },
      { name: 'Runesmith', dues: 30, perks: ['Wyrm scale and stormglass'], mods: [{ target: 'xp:smithing', mul: 1.05 }] },
      { name: 'Forge-Father', dues: 40, perks: ['The Undying Fire answers to you', 'Lead or seize the Forge'], trial: 'trial_smiths_forge', mods: [{ target: 'price:sell', mul: 1.05 }] },
    ],
    services: [
      'hall', 'trainer:smithing', 'shop:material:iron', 'shop:climbing_gear', 'shop:lockpicks@2',
      'shop:beast_fang@3', 'shop:saint_ash@3', 'shop:blood_ruby@4', 'shop:stormglass_shard@5', 'shop:wyrm_scale@5',
    ],
    art: { color: '#ff8a3d', color2: '#3a1c0c' },
  },
  {
    id: 'merchants_consortium', name: 'Merchants’ Consortium',
    desc: 'Saltmere’s counting-house of a hundred ledgers. Every ship, toll and loan in the Tidelands passes under its seal, and every seal has a price.',
    region: 'tidelands', hostileTo: ['shadowhand', 'smiths_forge'],
    joinCond: { gold: { min: 30 } },
    ranks: [
      { name: 'Clerk', dues: 6, perks: ['Consortium warehouse access'], mods: [{ target: 'price:buy', mul: 0.97 }] },
      { name: 'Factor', dues: 12, perks: ['Letters of introduction'], mods: [{ target: 'price:sell', mul: 1.03 }] },
      { name: 'Trader', dues: 18, perks: ['Pearls and gems at wholesale'], mods: [{ target: 'gold:income', mul: 1.05 }] },
      { name: 'Merchant Prince', dues: 26, perks: ['Cheaper lifestyle and tithes'], mods: [{ target: 'upkeep:lifestyle', mul: 0.85 }] },
      { name: 'Magnate', dues: 36, perks: ['A vote on the Tidelands tariff'], mods: [{ target: 'price:buy', mul: 0.95 }] },
      { name: 'Consortium Chair', dues: 50, perks: ['The purse of the Tidelands', 'Lead or seize the Consortium'], trial: 'trial_merchants_consortium', mods: [{ target: 'standing:influence', mul: 1.15 }] },
    ],
    services: [
      'hall', 'shop:rations', 'shop:fine_wine', 'shop:silver_ring', 'shop:letter_of_introduction@2',
      'shop:pearl@3', 'shop:gemstone@3', 'shop:map_fragment@4', 'shop:crown_gilt@5',
    ],
    art: { color: '#e0c060', color2: '#3a3010' },
  },
  {
    id: 'shadowhand', name: 'The Shadowhand',
    desc: 'The thieves of Saltmere meet under the fish market, in rooms that flood at high tide. They do not have members, only friends who owe them.',
    region: 'tidelands', hostileTo: ['merchants_consortium', 'adventurers_guild', 'blademasters_hall', 'order_of_dawn'],
    joinCond: { any: [{ meter: { id: 'infamy', min: 5 } }, { attr: { id: 'agility', min: 7 } }, { flag: 'shadowhand_invited' }] },
    ranks: [
      { name: 'Footpad', dues: 2, perks: ['Fences who don’t ask', 'A floor to sleep on'] },
      { name: 'Cutpurse', dues: 6, perks: ['Venom and picks'], mods: [{ target: 'standing:arrest', mul: 0.9 }] },
      { name: 'Shade', dues: 12, perks: ['Knife teachers'], mods: [{ target: 'price:sell', mul: 1.05 }] },
      { name: 'Nightblade', dues: 18, perks: ['Bribed guards in three cities'], mods: [{ target: 'standing:arrest', mul: 0.85 }] },
      { name: 'Hand of Shadows', dues: 25, perks: ['Veil amulets from the Underworld trade'], mods: [{ target: 'combat:spd', mul: 1.05 }] },
      { name: 'The Unseen', dues: 32, perks: ['Every lock in the Tidelands has your key', 'Lead or seize the Hand'], trial: 'trial_shadowhand', mods: [{ target: 'gold:income', mul: 1.08 }] },
    ],
    services: [
      'hall', 'trainer:style:moonless_edge', 'trainer:martial@2', 'shop:lockpicks', 'shop:adder_venom@2',
      'shop:smuggled_spice@2', 'shop:bounty_notice@3', 'shop:veil_amulet@5',
    ],
    art: { color: '#4a4a5a', color2: '#101018' },
  },
  {
    id: 'order_of_dawn', name: 'Holy Order of Dawn',
    desc: 'Solenne’s sworn knights and healers, quartered in the Dawn Chapter beside Aldermere’s cathedral. They keep the law, mend the sick and burn the dead who will not stay buried.',
    region: 'heartlands', hostileTo: ['necromancers_court', 'shadowhand'],
    joinCond: { all: [{ meter: { id: 'honor', min: 0 } }, { res: { id: 'corruption', max: 20 } }] },
    ranks: [
      { name: 'Novice', dues: 2, perks: ['Chapter infirmary', 'Holy symbols'] },
      { name: 'Brother-at-Arms', dues: 5, perks: ['Healing tutors'], mods: [{ target: 'res:health:max', add: 5 }] },
      { name: 'Knight of Dawn', dues: 10, perks: ['Saint’s ash for your forge'], mods: [{ target: 'meter:honor', mul: 1.1 }] },
      { name: 'Dawnwarden', dues: 16, perks: ['Ward masters', 'Undead quail at your step'], mods: [{ target: 'combat:atk', mul: 1.04 }] },
      { name: 'Sunlord', dues: 22, perks: ['Your word carries in court'], mods: [{ target: 'standing:influence', mul: 1.1 }] },
      { name: 'Lord Commander', dues: 30, perks: ['The Order rides at your command', 'Lead or seize the Order'], trial: 'trial_order_of_dawn', mods: [{ target: 'res:health:max', add: 10 }] },
    ],
    services: [
      'hall', 'trainer:martial', 'trainer:school:light', 'trainer:school:healing@2', 'trainer:school:warding@4',
      'shop:holy_symbol', 'shop:potion:healing_draught', 'shop:lumen_psalter@2', 'shop:mending_canon@3', 'shop:saint_ash@3',
    ],
    art: { color: '#f2e27a', color2: '#4a3a10' },
  },
  {
    id: 'necromancers_court', name: "Necromancers' Pale Court",
    desc: 'In Duskhallow the dead keep their own scholars. The Pale Court trades in bones, names and favours, and its members are rarely in a hurry.',
    region: 'underworld', hostileTo: ['order_of_dawn', 'mages_conclave', 'beastmasters_lodge'],
    joinCond: { any: [{ realm: 'underworld' }, { school: { id: 'necromancy', rank: 1 } }, { race: ['revenant', 'wight', 'ghoul'] }] },
    ranks: [
      { name: 'Grave-Tender', dues: 3, perks: ['Grave salts', 'A quiet crypt to rest in'] },
      { name: 'Bone-Reader', dues: 7, perks: ['Bonemeal reagents', 'Writs of passage'], mods: [{ target: 'xp:magic', mul: 1.04 }] },
      { name: 'Deathspeaker', dues: 12, perks: ['Curse and spirit tutors'], mods: [{ target: 'res:sanity:max', add: 10 }] },
      { name: 'Ossuary Lord', dues: 18, perks: ['The Ossuary Lexicon', 'Forbidden codices'], mods: [{ target: 'lifespan:bonus', add: 3 }] },
      { name: 'Pale Magister', dues: 26, perks: ['Corpse-servants for your house'], mods: [{ target: 'upkeep', mul: 0.9 }] },
      { name: 'Pale Sovereign', dues: 34, perks: ['Morrowen’s ear', 'Lead or seize the Court'], trial: 'trial_necromancers_court', mods: [{ target: 'lifespan:bonus', add: 5 }] },
    ],
    services: [
      'hall', 'trainer:school:necromancy', 'trainer:school:spirit@2', 'trainer:school:curse@3',
      'shop:grave_salts', 'shop:bonemeal_reagent', 'shop:underworld_writ@2', 'shop:ossuary_lexicon@4', 'shop:forbidden_codex@4',
    ],
    art: { color: '#9a9ab0', color2: '#16141e' },
  },
]);
