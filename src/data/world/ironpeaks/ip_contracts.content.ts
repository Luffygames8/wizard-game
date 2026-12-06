import { content } from '../../schemas';
import { hp, rep, holds, rel, smithXp, mat, item, ingr, infamy, honor, prestige, flag, encounter, san, loot } from './ip_lib';

/** Contracts posted in Hammerdeep (12) and Cinderpass (6). Base pay and XP are automatic (institutions NOTES). */
export default content('contract', [
  // ------------------------------------------------------------ Hammerdeep
  {
    id: 'ip_c_guard_blades', title: 'Rehone the Hold Guard\'s Blades', type: 'forge', locations: ['hammerdeep'],
    desc: 'Forty notched axes from the last troll raid. Captain Dorrik wants them sharp by the next shift change.',
    requirements: [{ id: 'smith', label: 'Smithing skill', anyOf: [{ smithRank: 1 }, { itemTag: 'whetstone' }] }],
    dc: 12, slots: 2, pay: 30, risk: 0,
    outcomes: { success: [rel('ip_captain_dorrik', 4)], crit: [rel('ip_captain_dorrik', 8), holds(2)], fail: [rel('ip_captain_dorrik', -4)] },
  },
  {
    id: 'ip_c_college_commission', title: 'Anvil College Commission', type: 'forge', locations: ['hammerdeep'], guild: 'smiths_forge', minGuildRank: 1,
    desc: 'The College needs practice pieces for its first-years: honest, ugly, unbreakable.',
    requirements: [{ id: 'smith', label: 'Journeyman smithing', anyOf: [{ smithRank: 2 }] }],
    dc: 14, slots: 2, pay: 45, risk: 0,
    outcomes: { success: [prestige(1)], crit: [prestige(3), rel('ip_master_okkar', 5)], fail: [mat('iron', -1)] },
  },
  {
    id: 'ip_c_runic_anvil', title: 'Inscribe a Runic Anvil', type: 'enchant', locations: ['hammerdeep'], guild: 'smiths_forge', minGuildRank: 3,
    desc: 'A master\'s anvil must be cut with runes of binding before it will hold a Unique. The cutting must not slip.',
    requirements: [
      { id: 'runes', label: 'Rune or earth magic', anyOf: [{ school: 'runecraft', rank: 2 }, { school: 'earth', rank: 3 }, { school: 'metal', rank: 2 }] },
      { id: 'smith', label: 'A steady smith\'s hand', anyOf: [{ smithRank: 3 }, { ally: { role: 'smith', minTier: 'friend' } }], optional: true },
    ],
    dc: 18, slots: 3, pay: 110, risk: 2,
    outcomes: { success: [rel('ip_lorekeeper_hadda', 4)], crit: [prestige(4), rel('ip_master_okkar', 6)], partial: [san(-5)], fail: [hp(-6), san(-8)] },
  },
  {
    id: 'ip_c_tunnel_trolls', title: 'Clear the Lower Gallery', type: 'hunt', locations: ['hammerdeep'],
    desc: 'Something big has been eating pit ponies in the old seventh gallery. The tracks say troll; the smell agrees.',
    requirements: [{ id: 'fight', label: 'Fighting strength', anyOf: [{ martialLevel: 3 }, { schoolTier: 2, rank: 2 }, { beastAbility: 'guard' }, { weaponType: 'axe' }, { weaponType: 'hammer' }] }],
    dc: 16, slots: 2, pay: 70, risk: 3,
    outcomes: { success: [rel('ip_ulfar_beastwarden', 5), holds(3)], crit: [loot('loot_t3')], fail: [hp(-8)] },
  },
  {
    id: 'ip_c_vent_survey', title: 'Survey the Ventilation Shafts', type: 'investigate', locations: ['hammerdeep'],
    desc: 'Bad air in the east delvings. Someone must crawl the shafts and find where the clean draft is failing.',
    requirements: [
      { id: 'light', label: 'A light source', anyOf: [{ itemTag: 'light' }, { spellTag: 'light' }, { potion: 'glow_draught' }] },
      { id: 'body', label: 'Climbing or a small frame', anyOf: [{ itemTag: 'climbing_gear' }, { beastAbility: 'scout' }, { spellTag: 'featherfall' }], optional: true },
    ],
    dc: 13, slots: 1, pay: 25, risk: 1,
    outcomes: { success: [rep(1)], fail: [hp(-4), san(-3)] },
  },
  {
    id: 'ip_c_miner_tonics', title: 'Tonics for the Deep Shift', type: 'supply', locations: ['hammerdeep'],
    desc: 'Kelda Brewmother cannot brew fast enough for the double shifts. She will share the order with anyone competent.',
    requirements: [{ id: 'brew', label: 'Alchemy', anyOf: [{ alchemyRank: 1 }, { potion: 'stamina_tonic' }] }],
    dc: 12, slots: 2, pay: 35, risk: 0,
    outcomes: { success: [rel('ip_kelda_brewmother', 4)], crit: [rel('ip_kelda_brewmother', 6), ingr('ip_ash_lichen', 2)], fail: [rel('ip_kelda_brewmother', -3)] },
  },
  {
    id: 'ip_c_ancestor_vigil', title: 'Vigil in the Hall of Ancestors', type: 'ward', locations: ['hammerdeep'],
    desc: 'The carved names have been whispering. Hadda wants a warder to sit the night and seal whatever is answering.',
    requirements: [{ id: 'ward', label: 'Warding or faith', anyOf: [{ school: 'warding', rank: 1 }, { school: 'light', rank: 2 }, { school: 'spirit', rank: 1 }, { itemTag: 'holy' }, { spellTag: 'ward' }] }],
    dc: 15, slots: 1, pay: 40, risk: 2,
    outcomes: { success: [rel('ip_lorekeeper_hadda', 5)], crit: [item('ip_ancestor_rune')], fail: [san(-10)] },
  },
  {
    id: 'ip_c_thane_envoy', title: 'Carry the Thane\'s Grievance', type: 'diplomacy', locations: ['hammerdeep'],
    desc: 'The Thane has a grievance with a rival hold over a disputed seam. She needs someone outside the clans to speak it politely. Or almost politely.',
    cond: { meter: { id: 'reputation', key: 'ironpeaks', min: 5 } },
    requirements: [{ id: 'voice', label: 'A persuasive voice', anyOf: [{ school: 'mind', rank: 2 }, { ally: { role: 'noble', minTier: 'acquaintance' } }, { itemTag: 'hold_seal' }] }],
    dc: 16, slots: 2, pay: 80, risk: 1,
    outcomes: { success: [rel('ip_thane_brunhild', 6)], crit: [rel('ip_thane_brunhild', 10), holds(5)], fail: [rel('ip_thane_brunhild', -6), holds(-3)] },
  },
  {
    id: 'ip_c_train_recruits', title: 'Drill the Hold Recruits', type: 'tutor', locations: ['hammerdeep'],
    desc: 'Twenty beardless recruits who have never swung anything heavier than a pick. Dorrik wants them standing in a shield-wall by spring.',
    requirements: [{ id: 'teach', label: 'Martial training', anyOf: [{ martialLevel: 2 }, { style: 'iron_mountain', rank: 1 }, { style: 'red_ember', rank: 1 }] }],
    dc: 13, slots: 3, pay: 50, risk: 0,
    outcomes: { success: [rel('ip_captain_dorrik', 5), honor(1)], fail: [hp(-3), rel('ip_captain_dorrik', -2)] },
  },
  {
    id: 'ip_c_gem_heist', title: 'Lighten Vasska\'s Vault', type: 'smuggle', locations: ['hammerdeep'], illegal: true,
    desc: 'Nim knows the vault. Nim knows the shaft above the vault. Nim needs somebody tall enough to reach the latch.',
    requirements: [
      { id: 'locks', label: 'Lockwork', anyOf: [{ itemTag: 'lockpicks' }, { spellTag: 'blink' }, { ally: { role: 'thief', minTier: 'acquaintance' } }] },
      { id: 'quiet', label: 'Silence', anyOf: [{ spellTag: 'veil' }, { style: 'moonless_edge', rank: 1 }, { potion: 'veil_elixir' }], optional: true },
    ],
    dc: 17, slots: 2, pay: 120, risk: 4,
    outcomes: { success: [rel('ip_nim_quickfingers', 6), rel('ip_vasska_oremonger', -5), item('gemstone')], crit: [item('gemstone', 2)], fail: [hp(-6), infamy(4), rel('ip_vasska_oremonger', -15)] },
    abandon: [rel('ip_nim_quickfingers', -8)],
  },
  {
    id: 'ip_c_beast_escort', title: 'Walk the Hounds to the Slopes', type: 'escort', locations: ['hammerdeep'],
    desc: 'Ulfar\'s ash hounds need a run on the lava fields before they go mad in the tunnels. They need a second handler.',
    requirements: [{ id: 'handle', label: 'Beast handling', anyOf: [{ beastAbility: 'guard' }, { beastAbility: 'scout' }, { ally: { role: 'tamer', minTier: 'acquaintance' } }, { martialLevel: 2 }] }],
    dc: 13, slots: 2, pay: 35, risk: 2,
    outcomes: { success: [rel('ip_ulfar_beastwarden', 6)], crit: [rel('ip_ulfar_beastwarden', 8), encounter('ash_hound')], fail: [hp(-5), rel('ip_ulfar_beastwarden', -4)] },
  },
  {
    id: 'ip_c_cavein_rescue', title: 'Dig Out the Eleventh Shaft', type: 'labor', locations: ['hammerdeep', 'cinderpass'],
    desc: 'A shaft collapsed with a crew behind it. Every pair of hands helps; strong backs and earth-shapers help more.',
    requirements: [
      { id: 'dig', label: 'Digging', anyOf: [{ spellTag: 'dig' }, { beastAbility: 'dig' }, { school: 'earth', rank: 1 }, { itemTag: 'explosive' }, { martialLevel: 1 }] },
    ],
    dc: 14, slots: 2, pay: 30, risk: 2,
    outcomes: { success: [rep(3), honor(2)], crit: [rep(5), holds(3)], partial: [san(-4)], fail: [hp(-8), san(-6)] },
  },
  // ------------------------------------------------------------ Cinderpass
  {
    id: 'ip_c_caravan_guard', title: 'Ride Guard on the Ore Train', type: 'escort', locations: ['cinderpass'],
    desc: 'Marta Vell\'s ore train runs down to Aldermere. Bandits run up to meet it.',
    requirements: [{ id: 'guard', label: 'A capable guard', anyOf: [{ martialLevel: 2 }, { schoolTier: 1, rank: 2 }, { beastAbility: 'guard' }, { weaponType: 'bow' }] }],
    dc: 14, slots: 3, pay: 45, risk: 2,
    outcomes: { success: [rel('ip_marta_caravaneer', 5)], crit: [loot('loot_bandit')], fail: [hp(-6), rel('ip_marta_caravaneer', -4)] },
  },
  {
    id: 'ip_c_toll_ledger', title: 'Audit the Toll Ledgers', type: 'investigate', locations: ['cinderpass'], guild: 'merchants_consortium', minGuildRank: 1,
    desc: 'The pass tolls do not add up. The Consortium wants to know who is skimming before the Thane does.',
    requirements: [{ id: 'mind', label: 'A head for numbers', anyOf: [{ school: 'divination', rank: 1 }, { school: 'mind', rank: 1 }, { ally: { role: 'merchant', minTier: 'friend' } }, { ally: { role: 'scholar', minTier: 'acquaintance' } }] }],
    dc: 15, slots: 2, pay: 55, risk: 1,
    outcomes: { success: [rel('ip_marta_caravaneer', 3), flag('ip_toll_skimmer_known')], fail: [rel('ip_foreman_brask', -5)] },
  },
  {
    id: 'ip_c_slopes_guide', title: 'Guide Prospectors onto the Slopes', type: 'escort', locations: ['cinderpass', 'ashen_slopes'],
    desc: 'Three Aldermere prospectors want fire opals. They do not want to die. Rook is busy; you are not.',
    requirements: [{ id: 'survive', label: 'Wilderness sense', anyOf: [{ beastAbility: 'scout' }, { itemTag: 'climbing_gear' }, { ally: { role: 'adventurer', minTier: 'acquaintance' } }, { school: 'fire', rank: 2 }] }],
    dc: 15, slots: 2, pay: 50, risk: 3,
    outcomes: { success: [rel('ip_rook_ironside', 3)], crit: [item('ip_fire_opal')], fail: [hp(-10)] },
  },
  {
    id: 'ip_c_infirmary', title: 'Help at the Miners\' Infirmary', type: 'heal', locations: ['cinderpass'],
    desc: 'Burns, black lung and crushed hands. Old Jessa needs a second healer for the season.',
    requirements: [{ id: 'heal', label: 'Healing', anyOf: [{ school: 'healing', rank: 1 }, { alchemyRank: 1 }, { potion: 'healing_draught' }] }],
    dc: 12, slots: 2, pay: 25, risk: 0,
    outcomes: { success: [rel('ip_old_jessa', 5), meterMoral(2)], fail: [rel('ip_old_jessa', -2), san(-4)] },
  },
  {
    id: 'ip_c_powder_run', title: 'Run Powder Past the Tollhouse', type: 'smuggle', locations: ['cinderpass'], illegal: true,
    desc: 'Untaxed blasting powder, three kegs, one nervous mule. The tollhouse sergeant can be bribed or avoided. Not both.',
    requirements: [{ id: 'sneak', label: 'Stealth or nerve', anyOf: [{ spellTag: 'veil' }, { style: 'moonless_edge', rank: 1 }, { beastAbility: 'carry' }, { ally: { role: 'thief', minTier: 'acquaintance' } }] }],
    dc: 15, slots: 1, pay: 60, risk: 3,
    outcomes: { success: [rel('ip_foreman_brask', 4), item('ip_blasting_powder')], fail: [hp(-8), infamy(3)] },
  },
  {
    id: 'ip_c_seam_shoring', title: 'Shore the Cinder Seam', type: 'labor', locations: ['cinderpass'],
    desc: 'Brask wants new timbers in the main seam before the next blast. He pays by the beam and never checks the work.',
    requirements: [{ id: 'build', label: 'Strong arms or earth magic', anyOf: [{ martialLevel: 1 }, { school: 'earth', rank: 1 }, { smithRank: 1 }, { beastAbility: 'carry' }] }],
    dc: 11, slots: 2, pay: 20, risk: 1,
    outcomes: { success: [rel('ip_foreman_brask', 3), smithXp(5)], fail: [hp(-5)] },
  },
]);

function meterMoral(n: number) { return { op: 'meter' as const, id: 'morality', amount: n }; }
