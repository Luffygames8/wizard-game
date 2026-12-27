/**
 * Backgrounds (§2.1). `preset` = a complete bundle (mode 1: race, class, family, talent, birthplace, kit);
 * `upbringing` = the custom-mode part (costs creation points, sets a kit and small mods, sometimes a birthplace region).
 * Every background with `region` must be listed in `_lib.ts` REGIONAL_BGS (race homeland moves defer to it).
 * Locked ones are gated by `bg_<id>` metaUnlocks (unlocks.content.ts); presets with a locked race require that race.
 */
import { content } from '../schemas';

export default content('background', [
  // ------------------------------------------------------------------ presets
  {
    id: 'orphan_of_the_docks', name: 'Orphan of the Docks', kind: 'preset',
    childDesc: "Your first years were spent near Saltmere's piers, where children learn early to share and to hide things. You still watch doors and pockets more than other children do.",
    desc: 'You grew up under Saltmere\'s piers, fighting gulls and bigger children for scraps. You know every alley and owe a few of them.',
    race: 'human', class: 'swordsman', family: 'destitute', gift: 'fortunate', region: 'tidelands',
    startEffects: [
      { op: 'weapon', id: 'dagger' }, { op: 'item', id: 'lockpicks' },
      { op: 'meter', id: 'infamy', amount: 5 }, { op: 'meter', id: 'reputation', key: 'tidelands', amount: 5 },
    ],
    mods: [{ target: 'standing:arrest', mul: 0.85 }, { target: 'meter:prestige', mul: 0.9 }],
  },
  {
    id: 'smiths_apprentice', name: 'Smith\'s Apprentice', kind: 'preset',
    childDesc: 'Your family are forge people from Hammerdeep. You were sweeping a smithy floor as soon as you could hold a broom, and the smith still remembers you.',
    desc: 'Seven years of bellows and burns in a Hammerdeep forge. Your master sent you off with a hammer, three bars of iron and a bill for them.',
    race: 'dwarf', class: 'blacksmith', family: 'commoner', gift: 'keen_senses', region: 'ironpeaks',
    startEffects: [
      { op: 'material', id: 'iron', qty: 3 }, { op: 'smithXp', amount: 20, source: 'mentor' },
      { op: 'meter', id: 'reputation', key: 'faction:deep_holds', amount: 10 }, { op: 'debt', amount: 25 },
    ],
    mods: [{ target: 'upkeep:forge', mul: 0.9 }],
  },
  {
    id: 'disgraced_noble', name: 'Disgraced Noble', kind: 'preset',
    childDesc: 'A scandal cost your house its seat when you were small. The manners and the lessons stayed; so did the creditors, who will come to you in time.',
    desc: 'A scandal stripped your house of its seat but not its pride. You kept your tutors\' lessons, a ring, a pile of creditors and a few dangerous enemies.',
    race: 'human', class: 'wizard', family: 'noble', gift: 'silver_tongue', region: 'heartlands',
    startEffects: [
      { op: 'item', id: 'silver_ring' }, { op: 'item', id: 'fine_wine' }, { op: 'debt', amount: 120 },
      { op: 'meter', id: 'honor', amount: -10 }, { op: 'meter', id: 'infamy', amount: 5 },
      { op: 'meter', id: 'reputation', key: 'faction:crown_of_aldermere', amount: -20 },
    ],
    mods: [{ target: 'upkeep:lifestyle', mul: 1.1 }],
  },
  {
    id: 'temple_foundling', name: 'Temple Foundling', kind: 'preset',
    childDesc: "You were left on the steps of Solenne's temple and taken in among herbs, prayers and the sick, until a household here made room for you.",
    desc: 'Left on the steps of Solenne\'s temple, raised among herbs, prayers and the sick. You learned to mix remedies before you could read.',
    race: 'halfling', class: 'alchemist', family: 'peasant', gift: 'iron_constitution', region: 'heartlands',
    startEffects: [
      { op: 'item', id: 'holy_symbol' }, { op: 'potion', id: 'healing_draught', qty: 2 },
      { op: 'meter', id: 'piety', key: 'solenne', amount: 15 }, { op: 'meter', id: 'morality', amount: 10 },
      { op: 'meter', id: 'reputation', key: 'faction:order_of_dawn_faction', amount: 10 },
    ],
    mods: [{ target: 'alchemy:illegal_risk', mul: 1.25 }],
  },
  {
    id: 'nomad_beastherd', name: 'Nomad Beastherd', kind: 'preset',
    childDesc: 'Your people followed the herds across the Northmarch. Walls and crowds still make your hackles rise.',
    desc: 'Your pack followed the herds across the Northmarch. You can track a thunder ram for a week, but towns make your hackles rise.',
    race: 'beastfolk', lineage: 'lupine', class: 'beast_tamer', family: 'peasant', gift: 'beast_star', region: 'northmarch',
    startEffects: [
      { op: 'item', id: 'rations', qty: 3 }, { op: 'potion', id: 'beast_feed', qty: 2 },
      { op: 'meter', id: 'reputation', key: 'faction:clans_of_northmarch', amount: 5 },
    ],
    mods: [{ target: 'upkeep:beasts', mul: 0.9 }, { target: 'check:*', add: -1, cond: { locationKind: 'city' } }],
  },
  {
    id: 'sylvan_ward', name: 'Ward of the Sylvan Court', kind: 'preset',
    childDesc: 'Your family fostered for a time among the courts of Lumenhal, and expects something of you because of it.',
    desc: 'A minor scion fostered among the starlit courts of Lumenhal. Elegant, well-read, and expected to bring honour back home.',
    race: 'elf', class: 'wizard', family: 'gentry', gift: 'arcane_spark', region: 'sylvara',
    startEffects: [
      { op: 'flag', id: 'magic:access:nature' }, { op: 'item', id: 'letter_of_introduction' },
      { op: 'meter', id: 'reputation', key: 'faction:sylvan_court', amount: 15 }, { op: 'meter', id: 'prestige', amount: 5 },
      { op: 'flag', id: 'court_obligation' },
    ],
    mods: [{ target: 'upkeep:prestige', mul: 1.2 }],
  },
  {
    id: 'ash_cult_runaway', name: 'Ash-Cult Runaway', kind: 'preset',
    childDesc: 'You were taken away from the dragon cult of the Ashen Slopes as a small child. Somebody has not stopped looking.',
    desc: 'The dragon cult on the Ashen Slopes raised you as a sacred vessel. You ran the night before the rite. They have not stopped looking.',
    race: 'dragonkin', class: 'wizard', family: 'destitute', gift: 'battle_born', region: 'ironpeaks',
    startEffects: [
      { op: 'learnSchool', school: 'dragon', rank: 1 }, { op: 'item', id: 'map_fragment' },
      { op: 'flag', id: 'dragon_cult_hunted' }, { op: 'res', id: 'sanity', amount: -10 },
    ],
    mods: [],
  },
  {
    id: 'pit_fighter', name: 'Pit Fighter', kind: 'preset',
    childDesc: 'You grew up in the shadow of the Grand Colosseum among people who fought for their bread, and you learned their stubbornness.',
    desc: 'Sold to the pits under the Grand Colosseum at fourteen. You won your freedom with a borrowed axe, and the crowd still remembers.',
    race: 'orc', class: 'swordsman', family: 'destitute', gift: 'iron_constitution', region: 'heartlands',
    startEffects: [
      { op: 'weapon', id: 'battle_axe' }, { op: 'meter', id: 'fame', amount: 10 }, { op: 'meter', id: 'honor', amount: -5 },
      { op: 'flag', id: 'arena_veteran' },
    ],
    mods: [{ target: 'check:duel', add: 1 }, { target: 'res:sanity:max', add: -10 }],
  },
  {
    id: 'clan_shieldbearer', name: 'Clan Shieldbearer', kind: 'preset',
    childDesc: 'Your family holds a place at the Skaldhold moot, and a shield that is meant to be yours one day.', unlock: 'bg_clan_shieldbearer',
    desc: 'You carried your jarl\'s shield at the Skaldhold moot. Now the clan sends you south to win glory, or to settle an old feud.',
    race: 'clanborn', class: 'swordsman', family: 'commoner', gift: 'battle_born', region: 'northmarch',
    startEffects: [
      { op: 'weapon', id: 'iron_spear' }, { op: 'meter', id: 'honor', amount: 10 },
      { op: 'meter', id: 'reputation', key: 'faction:clans_of_northmarch', amount: 10 },
    ],
    mods: [{ target: 'meter:honor', mul: 1.1 }],
  },
  {
    id: 'risen_sentinel', name: 'Risen Sentinel', kind: 'preset',
    childDesc: 'Your family keep an old post at the Bonegate, and the dead greet you by name.', unlock: 'bg_risen_sentinel',
    desc: 'You died holding the Bonegate and woke still at your post. The Pale Court pays you in grave salts and asks no questions.',
    race: 'revenant', class: 'swordsman', family: 'peasant', gift: 'iron_constitution', region: 'underworld',
    startEffects: [{ op: 'item', id: 'grave_salts', qty: 1 }, { op: 'meter', id: 'honor', amount: 5 }, { op: 'meter', id: 'reputation', key: 'faction:pale_court', amount: 10 }],
    mods: [],
  },
  {
    id: 'ossuary_scribe', name: 'Ossuary Scribe', kind: 'preset',
    childDesc: 'You grew up among the shelves of the Ossuary Athenaeum, where the bones sometimes answer back.', unlock: 'bg_ossuary_scribe',
    desc: 'You catalogue the bones of the Ossuary Athenaeum, and sometimes the bones answer back.',
    race: 'wight', class: 'wizard', family: 'burgher', gift: 'quick_study', region: 'underworld',
    startEffects: [{ op: 'item', id: 'forbidden_codex' }, { op: 'meter', id: 'prestige', amount: 5 }, { op: 'res', id: 'corruption', amount: 5 }],
    mods: [],
  },

  // ------------------------------------------------------------------ upbringings (custom mode)
  {
    id: 'street_urchin', name: 'Street Urchin', kind: 'upbringing', cost: 0,
    desc: 'You grew up on the cobbles, quick of hand and quicker of foot. Respectable folk count their purses when you pass.',
    startEffects: [{ op: 'item', id: 'lockpicks' }, { op: 'attr', id: 'agility', amount: 1 }, { op: 'meter', id: 'infamy', amount: 3 }],
    mods: [{ target: 'meter:prestige', mul: 0.9 }],
  },
  {
    id: 'farmhand', name: 'Farmhand', kind: 'upbringing', cost: 0, region: 'heartlands',
    desc: 'Up before dawn, ploughing Heartlands fields. Strong back, simple pleasures, few books.',
    startEffects: [{ op: 'attr', id: 'might', amount: 1 }, { op: 'resMax', id: 'stamina', amount: 10 }, { op: 'item', id: 'rations', qty: 2 }],
    mods: [{ target: 'xp:magic', mul: 0.95 }],
  },
  {
    id: 'scholars_ward', name: 'Scholar\'s Ward', kind: 'upbringing', cost: 2,
    desc: 'Raised in a crowded study among maps and mouldering tomes. You read three languages and lift nothing heavier than a quill.',
    startEffects: [{ op: 'item', id: 'old_tome' }, { op: 'attr', id: 'intellect', amount: 1 }, { op: 'meter', id: 'prestige', amount: 3 }],
    mods: [{ target: 'xp:magic', mul: 1.05 }, { target: 'check:arcana', add: 1 }, { target: 'res:health:max', add: -5 }],
  },
  {
    id: 'hunters_child', name: 'Hunter\'s Child', kind: 'upbringing', cost: 1, region: 'northmarch',
    desc: 'Your parent kept the family fed with bow and snare in the Wolfpine. You read tracks better than letters.',
    startEffects: [{ op: 'weapon', id: 'hunting_bow' }, { op: 'item', id: 'rations', qty: 1 }],
    mods: [{ target: 'check:tame', add: 1 }, { target: 'check:*', add: 1, cond: { locationKind: 'wild' } }, { target: 'check:*', add: -1, cond: { locationKind: 'city' } }],
  },
  {
    id: 'caravan_child', name: 'Caravan Child', kind: 'upbringing', cost: 2, region: 'tidelands',
    desc: 'You grew up on a merchant caravan between Saltmere and the capital, haggling before you could walk.',
    startEffects: [{ op: 'gold', amount: 40 }, { op: 'item', id: 'map_fragment' }, { op: 'meter', id: 'reputation', key: 'faction:tide_consortium', amount: 5 }],
    mods: [{ target: 'price:buy', mul: 0.95 }, { target: 'price:sell', mul: 1.05 }, { target: 'meter:honor', mul: 0.9 }],
  },
  {
    id: 'temple_raised', name: 'Temple-Raised', kind: 'upbringing', cost: 1,
    desc: 'Novices\' bells and sunrise hymns. Your faith steadies you; your vows make some doors awkward.',
    startEffects: [{ op: 'item', id: 'holy_symbol' }, { op: 'meter', id: 'piety', key: 'solenne', amount: 10 }, { op: 'resMax', id: 'sanity', amount: 10 }],
    mods: [{ target: 'meter:infamy', mul: 1.2 }],
  },
  {
    id: 'mine_and_forge', name: 'Mine and Forge', kind: 'upbringing', cost: 1, region: 'ironpeaks',
    desc: 'You hauled ore in the Cinderpass mines and swept a smithy floor. Your lungs are full of soot and your hands of calluses.',
    startEffects: [{ op: 'material', id: 'iron', qty: 2 }, { op: 'attr', id: 'might', amount: 1 }],
    mods: [{ target: 'xp:smithing', mul: 1.1 }, { target: 'res:stamina:max', add: -5 }],
  },
  {
    id: 'herbalists_apprentice', name: 'Herbalist\'s Apprentice', kind: 'upbringing', cost: 1, region: 'sylvara',
    desc: 'You gathered silverleaf at dawn for a Thornvale herb-wife and learned which roots heal and which kill.',
    startEffects: [{ op: 'ingredient', id: 'silverleaf', qty: 3 }, { op: 'item', id: 'reagent_pouch' }],
    mods: [{ target: 'xp:alchemy', mul: 1.1 }, { target: 'toxicity:tolerance', mul: 1.1 }, { target: 'xp:martial', mul: 0.95 }],
  },
  {
    id: 'wandering_performer', name: 'Wandering Performer', kind: 'upbringing', cost: 1,
    desc: 'A childhood on the road with a troupe of players. Every crowd is a friend for one night; none for longer.',
    startEffects: [{ op: 'attr', id: 'charisma', amount: 1 }, { op: 'meter', id: 'fame', amount: 5 }, { op: 'gold', amount: 10 }],
    mods: [{ target: 'meter:fame', mul: 1.1 }, { target: 'meter:prestige', mul: 0.9 }],
  },
  {
    id: 'soldiers_brat', name: 'Soldier\'s Brat', kind: 'upbringing', cost: 1,
    desc: 'You grew up in garrison towns behind the army: drills at dawn, dice at night, orders all day.',
    startEffects: [{ op: 'martialXp', amount: 15, source: 'drill' }, { op: 'resMax', id: 'health', amount: 5 }, { op: 'meter', id: 'honor', amount: 3 }],
    mods: [{ target: 'xp:martial', mul: 1.05 }, { target: 'res:sanity:max', add: -5 }],
  },
  {
    id: 'gravewatch', name: 'Gravewatch', kind: 'upbringing', cost: 2, region: 'underworld', unlock: 'bg_gravewatch',
    desc: 'Your family kept the lamps at the Bonegate for generations. The dead know your name; the living find you unsettling.',
    startEffects: [
      { op: 'item', id: 'grave_salts' }, { op: 'item', id: 'underworld_writ' }, { op: 'flag', id: 'magic:access:necromancy' },
      { op: 'meter', id: 'reputation', key: 'faction:pale_court', amount: 10 },
      { op: 'meter', id: 'reputation', key: 'faction:order_of_dawn_faction', amount: -10 },
    ],
    mods: [{ target: 'combat:taken:death', mul: 0.85 }, { target: 'res:sanity:max', add: -5 }],
  },
]);
