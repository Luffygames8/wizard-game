import { content } from '../../schemas';
import { rep, court, rel, ing, flag, hp, san, honor, infamy, egg, doom } from './fx';

/**
 * Sylvara contracts: 12 posted in Lumenhal, 6 in Thornvale. Base pay and XP are automatic; outcomes hold flavour extras.
 * Every requirement offers several capabilities so different builds can fill it.
 */
export default content('contract', [
  // ------------------------------------------------------------ Lumenhal (12)
  {
    id: 'sy_c_lantern_ward', title: 'Re-ward the Star Lanterns', type: 'ward', locations: ['lumenhal'],
    desc: 'The wards that hold Lumenhal\'s captive starlight are fraying. House Ilvaren needs someone to reweave them before the stars slip loose.',
    requirements: [{ id: 'ward', label: 'Warding', anyOf: [{ spellTag: 'ward' }, { school: 'warding', rank: 1 }, { school: 'light', rank: 2 }, { school: 'runecraft', rank: 1 }, { alchemyRank: 3 }] }],
    dc: 15, slots: 1, pay: 30, risk: 1,
    outcomes: { success: [rel('sy_ilvaren', 4)], crit: [rel('sy_ilvaren', 8), court(3)], fail: [court(-3)] },
  },
  {
    id: 'sy_c_escort_envoy', title: 'Escort the Dwarven Envoy', type: 'escort', locations: ['lumenhal'],
    desc: 'Envoy Orrin Deeprow must reach Thornvale safely. Some elves would prefer he did not.',
    requirements: [
      { id: 'guard', label: 'Protection', anyOf: [{ martialLevel: 2 }, { school: '*', rank: 2 }, { beastAbility: 'guard' }, { ally: { role: 'guard' } }] },
      { id: 'path', label: 'Pathfinding', optional: true, anyOf: [{ beastAbility: 'scout' }, { school: 'nature', rank: 1 }, { itemTag: 'climbing_gear' }] },
    ],
    dc: 14, slots: 2, pay: 35, risk: 2,
    outcomes: { success: [rel('sy_orrin', 8)], crit: [rel('sy_orrin', 15), { op: 'meter', id: 'reputation', key: 'faction:deep_holds', amount: 5 }], fail: [rel('sy_orrin', -6)] },
    abandon: [rel('sy_orrin', -10)],
  },
  {
    id: 'sy_c_conservatory_tutor', title: 'Tutor Conservatory Students', type: 'tutor', locations: ['lumenhal'],
    desc: 'The Starlight Conservatory needs a patient hand to drill first-years in beast handling, or anything else they lack.',
    requirements: [{ id: 'skill', label: 'Something worth teaching', anyOf: [{ beastAbility: 'scout' }, { beastAbility: 'guard' }, { school: '*', rank: 3 }, { martialLevel: 3 }, { alchemyRank: 2 }] }],
    dc: 13, slots: 1, pay: 22, risk: 0,
    outcomes: { success: [rel('sy_thalor', 4)], crit: [rel('sy_thalor', 8), flag('sponsor:starlight_conservatory')], fail: [] },
  },
  {
    id: 'sy_c_lodge_capture', title: 'Recapture the Glimmer Fox', type: 'capture', locations: ['lumenhal'], guild: 'beastmasters_lodge', minGuildRank: 1,
    desc: 'A glimmer fox has slipped its pen again and is somewhere in the boughs. Bring it back unharmed.',
    requirements: [{ id: 'catch', label: 'Catching', anyOf: [{ beastAbility: 'scout' }, { beastAbility: 'fly' }, { spellTag: 'charm' }, { potion: 'sleeping_draught' }, { weaponType: 'bow', martialLevel: 2 }] }],
    dc: 14, slots: 1, pay: 25, risk: 1,
    outcomes: { success: [], crit: [{ op: 'beastBond', amount: 8 }], fail: [hp(-4)] },
  },
  {
    id: 'sy_c_lodge_troll', title: 'The Troll of the Root-Bridge', type: 'hunt', locations: ['lumenhal', 'deepwood'], guild: 'beastmasters_lodge', minGuildRank: 2,
    desc: 'A troll has eaten two Lodge trappers. The Lodge wants its hide, and its hoard of boots.',
    requirements: [
      { id: 'fight', label: 'Killing power', anyOf: [{ martialLevel: 4 }, { school: 'fire', rank: 2 }, { schoolTier: 2, rank: 3 }, { weaponType: 'greatsword', martialLevel: 3 }] },
      { id: 'pack', label: 'Pack support', optional: true, anyOf: [{ beastAbility: 'guard' }, { ally: { minTier: 'friend' } }] },
    ],
    dc: 17, slots: 2, pay: 55, risk: 4,
    outcomes: { success: [{ op: 'loot', table: 'loot_t2' }], crit: [{ op: 'loot', table: 'loot_t2', rolls: 2 }], fail: [hp(-10)] },
  },
  {
    id: 'sy_c_court_feud', title: 'Smooth the House Feud', type: 'diplomacy', locations: ['lumenhal'],
    desc: 'House Ilvaren and House Thessaly are one insult from bloodshed. The Speaker wants a neutral outsider to carry terms.',
    requirements: [{ id: 'tongue', label: 'Persuasion', anyOf: [{ spellTag: 'charm' }, { school: 'mind', rank: 1 }, { beastAbility: 'detect_lies' }, { ally: { role: 'noble' } }, { ally: { role: 'bard' } }] }],
    dc: 16, slots: 1, pay: 40, risk: 1,
    outcomes: { success: [court(4)], crit: [court(8), rel('sy_aelindra', 8)], fail: [court(-5)] },
  },
  {
    id: 'sy_c_dimming', title: 'Why Do the Stars Dim?', type: 'investigate', locations: ['lumenhal'],
    desc: 'Lanterns across the city flicker at night. Vaelith suspects sabotage; House Ilvaren insists it is nothing. Find out.',
    requirements: [{ id: 'insight', label: 'Insight', anyOf: [{ spellTag: 'scry' }, { school: 'divination', rank: 1 }, { beastAbility: 'detect_lies' }, { beastAbility: 'scout' }, { ally: { role: 'thief' } }] }],
    dc: 15, slots: 1, pay: 30, risk: 1,
    outcomes: { success: [rel('sy_vaelith', 4)], crit: [rel('sy_vaelith', 8), flag('sy_ilvaren_secret')], fail: [] },
  },
  {
    id: 'sy_c_moth_blight', title: 'The Moth Blight', type: 'heal', locations: ['lumenhal'],
    desc: 'The Conservatory\'s moon moths are dropping from the air, wings spotted grey. Cure them before the whole flock is lost.',
    requirements: [{ id: 'cure', label: 'Healing', anyOf: [{ school: 'healing', rank: 1 }, { school: 'nature', rank: 2 }, { alchemyRank: 2 }, { potion: 'antidote' }, { spellTag: 'purify' }] }],
    dc: 15, slots: 1, pay: 28, risk: 1,
    outcomes: { success: [rel('sy_thalor', 5)], crit: [rel('sy_thalor', 10), egg('sy_starlit_cocoon')], fail: [rel('sy_thalor', -4)] },
  },
  {
    id: 'sy_c_star_archive', title: 'Catalogue the Star Archive', type: 'research', locations: ['lumenhal'],
    desc: 'The archivists will pay an outsider to sort a century of unsorted star-charts. They will watch you the whole time.',
    requirements: [{ id: 'scholar', label: 'Scholarship', anyOf: [{ school: '*', rank: 2 }, { alchemyRank: 2 }, { ally: { role: 'scholar' } }, { itemTag: 'tome:fire' }] }],
    dc: 13, slots: 2, pay: 26, risk: 0,
    outcomes: { success: [], crit: [{ op: 'schoolXp', school: '*', amount: 20, source: 'study' }], fail: [san(-4)] },
  },
  {
    id: 'sy_c_speaker_guard', title: 'Guard the High Speaker', type: 'bodyguard', locations: ['lumenhal'], cond: { meter: { id: 'reputation', key: 'faction:sylvan_court', min: 10 } },
    desc: 'High Speaker Aelindra walks among the people at the Greening. Her wardens want one more blade they do not have to trust.',
    requirements: [
      { id: 'blade', label: 'Vigilance', anyOf: [{ martialLevel: 3 }, { spellTag: 'ward' }, { beastAbility: 'guard' }, { beastAbility: 'detect_lies' }] },
    ],
    dc: 16, slots: 1, pay: 45, risk: 3,
    outcomes: { success: [rel('sy_aelindra', 6), court(3)], crit: [rel('sy_aelindra', 12), court(6), honor(2)], fail: [court(-8)] },
    abandon: [court(-6)],
  },
  {
    id: 'sy_c_starlight_smuggle', title: 'A Jar of Starlight', type: 'smuggle', locations: ['lumenhal'], illegal: true,
    desc: 'A collector in Aldermere will pay handsomely for a jar of captive starlight. Getting it past the wardens is your problem.',
    requirements: [
      { id: 'hide', label: 'Concealment', anyOf: [{ itemTag: 'veil' }, { spellTag: 'veil' }, { school: 'illusion', rank: 1 }, { potion: 'veil_elixir' }, { ally: { role: 'thief' } }] },
    ],
    dc: 16, slots: 1, pay: 60, risk: 3,
    outcomes: { success: [court(-2)], crit: [], fail: [court(-10), infamy(5)] },
  },
  {
    id: 'sy_c_bowstrings', title: 'Enchant the Wardens\' Bowstrings', type: 'enchant', locations: ['lumenhal'],
    desc: 'Captain Myrren wants bowstrings that do not slacken in rain or frost. Elven craft is slow; yours might be faster.',
    requirements: [{ id: 'craft', label: 'Enchanting', anyOf: [{ school: 'enchantment', rank: 1 }, { school: 'runecraft', rank: 1 }, { school: 'air', rank: 2 }, { smithRank: 2 }, { alchemyRank: 2 }] }],
    dc: 14, slots: 1, pay: 30, risk: 0,
    outcomes: { success: [rel('sy_myrren', 5)], crit: [rel('sy_myrren', 10)], fail: [rel('sy_myrren', -3)] },
  },
  // ------------------------------------------------------------ Thornvale (6)
  {
    id: 'sy_c_circle_supply', title: 'Draughts for the Border', type: 'supply', locations: ['thornvale'], guild: 'alchemists_circle', minGuildRank: 1,
    desc: 'The wardens need healing draughts for the winter patrols. The Circle has promised a crate it has not brewed.',
    requirements: [{ id: 'brew', label: 'Brewing', anyOf: [{ alchemyRank: 1 }, { potion: 'healing_draught' }, { school: 'healing', rank: 2 }] }],
    dc: 13, slots: 1, pay: 24, risk: 0,
    outcomes: { success: [rel('sy_brannoc', 3)], crit: [rel('sy_brannoc', 6), rel('sy_ysolde', 4)], fail: [] },
  },
  {
    id: 'sy_c_circle_blight', title: 'Study the Grey Rot', type: 'research', locations: ['thornvale'], guild: 'alchemists_circle', minGuildRank: 2,
    desc: 'Samples of a colourless rot are coming out of the Deepwood. The Circle wants to know what it is before it reaches the herb fields.',
    requirements: [
      { id: 'lab', label: 'Analysis', anyOf: [{ alchemyRank: 3 }, { school: 'nature', rank: 3 }, { school: 'void', rank: 1 }] },
      { id: 'safety', label: 'Protection', optional: true, anyOf: [{ potion: 'antidote' }, { spellTag: 'purify' }, { spellTag: 'ward' }] },
    ],
    dc: 17, slots: 2, pay: 45, risk: 2,
    outcomes: { success: [flag('sy_calamity_lore')], crit: [flag('sy_calamity_lore'), doom(-1)], fail: [{ op: 'res', id: 'corruption', amount: 4 }] },
  },
  {
    id: 'sy_c_wolf_hunt', title: 'Wolves on the Border', type: 'hunt', locations: ['thornvale'],
    desc: 'A wolf pack is taking sheep every week. The herders have pooled a bounty.',
    requirements: [{ id: 'hunt', label: 'Hunting', anyOf: [{ martialLevel: 2 }, { weaponType: 'bow' }, { school: '*', rank: 2 }, { beastAbility: 'scout' }] }],
    dc: 14, slots: 1, pay: 22, risk: 2,
    outcomes: { success: [rep(2)], crit: [rep(4)], fail: [hp(-6)] },
  },
  {
    id: 'sy_c_hedge_labor', title: 'Prune the Living Hedge', type: 'labor', locations: ['thornvale'],
    desc: 'The border hedge must be cut back each season, carefully, by someone who does not mind thorns and doesn\'t anger it.',
    requirements: [{ id: 'hands', label: 'Strong hands or a green touch', anyOf: [{ martialLevel: 1 }, { school: 'nature', rank: 1 }, { smithRank: 1 }, { beastAbility: 'dig' }] }],
    dc: 11, slots: 1, pay: 12, risk: 1,
    outcomes: { success: [rel('sy_ysolde', 2)], fail: [hp(-5)] },
  },
  {
    id: 'sy_c_ploughs', title: 'Ploughshares for Thornvale', type: 'forge', locations: ['thornvale'],
    desc: 'Dunstan Rook cannot keep up with the planting rush. He will share the work, and the pay.',
    requirements: [{ id: 'smith', label: 'Smithing', anyOf: [{ smithRank: 1 }, { school: 'metal', rank: 1 }, { school: 'fire', rank: 3 }] }],
    dc: 13, slots: 2, pay: 26, risk: 0,
    outcomes: { success: [rel('sy_dunstan', 5)], crit: [rel('sy_dunstan', 10), { op: 'material', id: 'iron', qty: 2 }], fail: [rel('sy_dunstan', -4)] },
  },
  {
    id: 'sy_c_herb_caravan', title: 'Herb Caravan to Millbrook', type: 'escort', locations: ['thornvale'],
    desc: 'A Circle caravan of dried herbs and Deepwood sap must reach Millbrook. Bandits know the road as well as you do.',
    requirements: [
      { id: 'guard', label: 'Protection', anyOf: [{ martialLevel: 2 }, { school: '*', rank: 2 }, { beastAbility: 'guard' }, { weaponType: 'bow' }] },
    ],
    dc: 14, slots: 2, pay: 30, risk: 2,
    outcomes: { success: [ing('sy_heartwood_sap', 1)], crit: [ing('sy_heartwood_sap', 2), rel('sy_brannoc', 5)], fail: [] },
    abandon: [rel('sy_brannoc', -6)],
  },
]);
