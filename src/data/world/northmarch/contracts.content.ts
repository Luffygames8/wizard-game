import { content } from '../../schemas';
import { honor, clan, crown, rep, infamy, morality, fame, rel, flag, loot, injury, hp, influence, item, piety } from './fx';

/**
 * Northmarch contracts: 12 for Skaldhold, 6 for Frostford. Base pay, XP, stamina, Honor and rep are automatic
 * (institutions NOTES); outcomes only add flavor and side effects.
 */
const FIGHTER = [{ martialLevel: 2 }, { school: '*', rank: 2 }, { beastAbility: 'guard' }, { ally: { minTier: 'friend' } }];

export default content('contract', [
  // ------------------------------------------------------------------ Skaldhold
  {
    id: 'nm_c_sk_feud_mediation', title: 'Settle the Salmon Feud', type: 'diplomacy', locations: ['skaldhold'],
    desc: 'Two clans have fought over a salmon-weir for three generations. The jarl wants it settled before the spring run, by words if possible.',
    requirements: [
      { id: 'voice', label: 'A voice both clans respect', anyOf: [{ martialLevel: 3 }, { school: 'mind', rank: 2 }, { ally: { role: 'noble', minTier: 'acquaintance' } }, { ally: { role: 'bard' } }] },
      { id: 'gift', label: 'A gift to sweeten the peace', optional: true, anyOf: [{ potion: 'stamina_tonic' }, { ally: { role: 'merchant' } }] },
    ],
    dc: 16, slots: 2, pay: 30, risk: 1,
    outcomes: { crit: [clan(6), influence(2)], success: [clan(3)], partial: [clan(-1)], fail: [clan(-4)] },
    abandon: [clan(-3)],
  },
  {
    id: 'nm_c_sk_wolf_cull', title: 'Thin the Wolfpine Packs', type: 'hunt', locations: ['skaldhold', 'wolfpine'], guild: 'adventurers_guild',
    desc: 'The packs have grown bold. The steadings pay per pelt; the guild takes its cut.',
    requirements: [{ id: 'hunter', label: 'Hunter: martial, magic, a guard beast or a bow', anyOf: [...FIGHTER, { weaponType: 'bow' }] }],
    dc: 15, slots: 2, pay: 35, risk: 2,
    outcomes: { success: [loot('loot_beast'), rep(1)], fail: [injury('deep_scar')] },
  },
  {
    id: 'nm_c_sk_hall_bodyguard', title: 'Guard a Chief at the Thing', type: 'bodyguard', locations: ['skaldhold'], guild: 'blademasters_hall', minGuildRank: 1,
    desc: 'A minor chief fears a knife at the Thing-assembly. The Blademasters\' Hall rents out its steel. Draw only if he is attacked.',
    requirements: [{ id: 'blade', label: 'A blade (Martial Level 2 or a sword style)', anyOf: [{ martialLevel: 2 }, { weaponType: 'sword' }, { weaponType: 'axe' }] }],
    dc: 14, slots: 1, pay: 30, risk: 2,
    outcomes: { crit: [honor(2), fame(2)], success: [honor(1)], fail: [hp(-8)] },
  },
  {
    id: 'nm_c_sk_dojo_tutor', title: 'Drill the Dojo\'s Novices', type: 'tutor', locations: ['skaldhold'],
    cond: { any: [{ enrolled: 'skald_dojo' }, { martialLevel: { min: 4 } }] },
    desc: 'The Skald Dojo needs senior hands to drill first-years in footwork. Pay is modest; the elders are watching.',
    requirements: [{ id: 'skill', label: 'A style at Apprentice or Martial Level 3', anyOf: [{ style: '*', rank: 2 }, { martialLevel: 3 }] }],
    dc: 13, slots: 2, pay: 20, risk: 0,
    outcomes: { crit: [rel('nm_sensei_hakon', 5)], success: [rel('nm_sensei_hakon', 2)], fail: [rel('nm_sensei_hakon', -2)] },
  },
  {
    id: 'nm_c_sk_longship_fittings', title: 'Iron for the Jarl\'s Longship', type: 'forge', locations: ['skaldhold'], guild: 'smiths_forge',
    desc: 'Rivets, mast-bands and an iron prow-beak for the jarl\'s new longship. Torvald is busy and grumpy about it.',
    requirements: [{ id: 'smith', label: 'Smithing Journeyman', anyOf: [{ smithRank: 2 }] }],
    dc: 15, slots: 2, pay: 40, risk: 1,
    outcomes: { crit: [rel('nm_jarl_ragna', 5), fame(2)], success: [rel('nm_jarl_ragna', 2)], fail: [rel('nm_jarl_ragna', -3)] },
  },
  {
    id: 'nm_c_sk_barrow_delve', title: 'Clear the Old Barrow', type: 'delve', locations: ['skaldhold'],
    desc: 'Something walks in the barrow on Raven Hill. The family wants their ancestor\'s grave-goods back before the dead keep them.',
    requirements: [
      { id: 'light', label: 'A light in the dark', anyOf: [{ itemTag: 'light' }, { spellTag: 'light' }, { potion: 'glow_draught' }] },
      { id: 'steel', label: 'Something to fight the dead with', anyOf: FIGHTER },
    ],
    dc: 16, slots: 2, pay: 45, risk: 3,
    outcomes: { crit: [loot('loot_undead', 2)], success: [loot('loot_undead')], partial: [hp(-5)], fail: [injury('nightmares')] },
  },
  {
    id: 'nm_c_sk_courier', title: 'Sealed Letters to Frostford', type: 'escort', locations: ['skaldhold', 'frostford'],
    desc: 'Carry the jarl\'s sealed letters to the ferrywarden at Frostford. Robbers on the road like seals.',
    requirements: [{ id: 'guard', label: 'Able to protect yourself', anyOf: [...FIGHTER, { techniqueTag: 'outrun' }, { beastAbility: 'fly' }] }],
    dc: 12, slots: 1, pay: 18, risk: 1,
    outcomes: { success: [rel('nm_osk_ferrywarden', 2)], fail: [rep(-1)] },
  },
  {
    id: 'nm_c_sk_holmgang_fix', title: 'A Loss, Arranged', type: 'arena_fix', locations: ['skaldhold'], guild: 'shadowhand', illegal: true,
    desc: 'Hrolf has money on a holmgang. Make sure one fighter is slow on the day: a drug in the mead, a word in the ear, a cracked shield.',
    requirements: [{ id: 'means', label: 'Means to tip the fight', anyOf: [{ potion: 'sleeping_draught' }, { school: 'curse', rank: 1 }, { school: 'mind', rank: 2 }, { itemTag: 'lockpicks' }] }],
    dc: 15, slots: 1, pay: 55, risk: 3,
    outcomes: { success: [honor(-6), rel('nm_hrolf_oathless', 5)], fail: [honor(-8), infamy(4), clan(-5)] },
    abandon: [rel('nm_hrolf_oathless', -10)],
  },
  {
    id: 'nm_c_sk_rune_ward', title: 'Ward the Mead-Hall', type: 'ward', locations: ['skaldhold'], guild: 'mages_conclave',
    desc: 'After the barrow-rumors, the hall-keeper wants new wards carved on the doorposts. Runes, warding, or something the dead respect.',
    requirements: [{ id: 'ward', label: 'Warding or runecraft', anyOf: [{ school: 'warding', rank: 2 }, { school: 'runecraft', rank: 2 }, { spellTag: 'ward' }] }],
    dc: 16, slots: 2, pay: 45, risk: 1,
    outcomes: { crit: [rep(3), fame(1)], success: [rep(2)], fail: [rep(-2)] },
  },
  {
    id: 'nm_c_sk_frostbite_ward', title: 'Tend the Frostbitten', type: 'heal', locations: ['skaldhold'], guild: 'alchemists_circle',
    desc: 'A war-party came back from the fjord with black toes. Gunnar Half-Hand needs another pair of hands, and medicines.',
    requirements: [{ id: 'cure', label: 'Healing: potion, school or alchemy', anyOf: [{ alchemyRank: 2 }, { school: 'healing', rank: 2 }, { potion: 'healing_draught' }] }],
    dc: 14, slots: 2, pay: 30, risk: 0,
    outcomes: { crit: [rel('nm_gunnar_halfhand', 5), morality(2)], success: [rel('nm_gunnar_halfhand', 2), morality(1)], fail: [] },
  },
  {
    id: 'nm_c_sk_jarl_envoy', title: 'Envoy to the Greymanes', type: 'court', locations: ['skaldhold'], cond: { meter: { id: 'reputation', key: 'faction:clans_of_northmarch', min: 10 } },
    desc: 'Carry Jarl Ragna\'s terms to the Greymane chief in his own hall, and come back with an answer and your head.',
    requirements: [
      { id: 'standing', label: 'Standing to speak for a jarl', anyOf: [{ martialLevel: 4 }, { ally: { role: 'noble', minTier: 'friend' } }, { school: 'mind', rank: 3 }] },
      { id: 'escape', label: 'A way out if it goes wrong', optional: true, anyOf: [{ techniqueTag: 'outrun' }, { spellTag: 'blink' }, { beastAbility: 'fly' }] },
    ],
    dc: 18, slots: 2, pay: 60, risk: 3,
    outcomes: { crit: [influence(4), clan(5), rel('nm_jarl_ragna', 6)], success: [influence(2), rel('nm_jarl_ragna', 3)], partial: [clan(-2)], fail: [hp(-12), clan(-4)] },
    abandon: [rel('nm_jarl_ragna', -8)],
  },
  {
    id: 'nm_c_sk_ram_capture', title: 'A Thunder-Ram for the Jarl\'s Herd', type: 'capture', locations: ['skaldhold', 'wolfpine'], guild: 'beastmasters_lodge',
    desc: 'The jarl wants a breeding thunder-ram from the Greycliff, alive and unharmed. It will not want to come.',
    requirements: [
      { id: 'subdue', label: 'Subdue it without wounds', anyOf: [{ potion: 'sleeping_draught' }, { school: 'nature', rank: 2 }, { beastAbility: 'guard' }, { potion: 'beast_feed' }] },
      { id: 'climb', label: 'Reach the ledges', anyOf: [{ itemTag: 'climbing_gear' }, { techniqueTag: 'climb' }, { beastAbility: 'fly' }, { spellTag: 'featherfall' }] },
    ],
    dc: 17, slots: 3, pay: 60, risk: 2,
    outcomes: { crit: [rel('nm_brynja_wolfsister', 5)], success: [rel('nm_brynja_wolfsister', 2)], fail: [injury('broken_leg')] },
  },
  // ------------------------------------------------------------------ Frostford
  {
    id: 'nm_c_ff_ford_watch', title: 'A Season on the Ford-Watch', type: 'labor', locations: ['frostford'],
    desc: 'Osk needs another spear at the chain: tolls, drunk teamsters and the occasional wolf.',
    requirements: [{ id: 'spear', label: 'Can hold a post', anyOf: [{ martialLevel: 1 }, { weaponType: 'spear' }, { beastAbility: 'guard' }, { school: '*', rank: 1 }] }],
    dc: 11, slots: 2, pay: 15, risk: 1,
    outcomes: { success: [rel('nm_osk_ferrywarden', 3)], fail: [rel('nm_osk_ferrywarden', -2)] },
  },
  {
    id: 'nm_c_ff_red_sigurd', title: 'Bounty: Red Sigurd', type: 'hunt', locations: ['frostford', 'northmarch'], guild: 'adventurers_guild',
    desc: 'Red Sigurd and his band rob carts on the southern road. Both clan and crown want his head, which is a rare thing.',
    requirements: [
      { id: 'fight', label: 'Able to take on an outlaw band', anyOf: [{ martialLevel: 3 }, { school: '*', rank: 3 }, { beastAbility: 'guard' }, { ally: { role: 'adventurer', minTier: 'friend' } }] },
      { id: 'track', label: 'Find his camp', optional: true, anyOf: [{ beastAbility: 'scout' }, { spellTag: 'scry' }, { weaponType: 'bow' }] },
    ],
    dc: 17, slots: 2, pay: 55, risk: 3,
    outcomes: { crit: [fame(4), clan(2), crown(2), loot('loot_bandit', 2)], success: [fame(2), loot('loot_bandit')], partial: [hp(-6)], fail: [injury('cracked_ribs')] },
  },
  {
    id: 'nm_c_ff_caravan_escort', title: 'Escort the Wine Caravan South', type: 'escort', locations: ['frostford'], guild: 'merchants_consortium',
    desc: 'A merchant caravan heads to Aldermere. Two days of road, and the road has bandits.',
    requirements: [{ id: 'guard', label: 'Caravan guard', anyOf: FIGHTER }],
    dc: 13, slots: 2, pay: 30, risk: 2,
    outcomes: { crit: [item('fine_wine', 1)], success: [crown(1)], fail: [crown(-2)] },
  },
  {
    id: 'nm_c_ff_ice_cutting', title: 'Cut Ice for the Icehouses', type: 'labor', locations: ['frostford'], cond: { season: 'winter' },
    desc: 'Frostford ships river-ice south in straw. Back-breaking, steady, honest.',
    requirements: [{ id: 'back', label: 'Strong back or a way to cut ice', anyOf: [{ martialLevel: 1 }, { school: 'ice', rank: 1 }, { beastAbility: 'carry' }, { smithRank: 1 }] }],
    dc: 10, slots: 2, pay: 14, risk: 0,
    outcomes: { success: [rep(1)], fail: [] },
  },
  {
    id: 'nm_c_ff_fever_cure', title: 'Medicines for Frostford', type: 'heal', locations: ['frostford'],
    desc: 'Frost-fever every winter, and the nearest healer is a day away. Maren wants a stock of medicines kept at the inn.',
    requirements: [{ id: 'cure', label: 'Healing: potion, school or alchemy', anyOf: [{ alchemyRank: 1 }, { school: 'healing', rank: 1 }, { potion: 'antidote' }, { potion: 'healing_draught' }] }],
    dc: 13, slots: 1, pay: 22, risk: 0,
    outcomes: { crit: [rel('nm_maren_hearth', 4), morality(2)], success: [rel('nm_maren_hearth', 2), morality(1)], fail: [] },
  },
  {
    id: 'nm_c_ff_grave_reagents', title: 'Grave-Salts Across the Ford', type: 'smuggle', locations: ['frostford'], guild: 'shadowhand', illegal: true,
    desc: 'Necromancers\' reagents are banned in the Northmarch. Get three crates across the ford under Osk\'s nose.',
    requirements: [{ id: 'hide', label: 'Hide the cargo', anyOf: [{ school: 'illusion', rank: 1 }, { itemTag: 'veil' }, { potion: 'veil_elixir' }, { ally: { role: 'thief', minTier: 'friend' } }, { ally: { role: 'guard', minTier: 'close_friend' } }] }],
    dc: 15, slots: 1, pay: 50, risk: 3,
    outcomes: { success: [morality(-3), piety(-2)], fail: [rel('nm_osk_ferrywarden', -10), rep(-4)] },
    abandon: [flag('nm_shadowhand_grudge')],
  },
]);
