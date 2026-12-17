import { content } from '../../schemas';
import { meter, rep, consortium, flag, relNpc, loot } from './helpers';

/** Contracts: 12 Saltmere, 6 Coralreach. Base pay/XP are automatic; outcomes hold flavour and extras only. */
const SM = ['saltmere'];
const CR = ['coralreach'];

export default content('contract', [
  // ---------------------------------------------------------------- Saltmere
  {
    id: 'td_ct_escort_spice', title: 'Pepper Run to Coralreach', type: 'escort', locations: SM, guild: 'merchants_consortium', minGuildRank: 1,
    desc: 'Guard a Consortium spice wagon along the dune road. Bandits know the schedule better than the drivers do.',
    requirements: [{ id: 'guard', label: 'Someone who can fight', anyOf: [{ martialLevel: 2 }, { school: '*', rank: 2 }, { beastAbility: 'guard' }, { ally: { role: 'adventurer' } }] }],
    dc: 14, slots: 2, pay: 30, risk: 2,
    outcomes: { success: [consortium(2)], crit: [consortium(4), meter('fame', 1)], fail: [consortium(-3)] }, abandon: [consortium(-2)],
  },
  {
    id: 'td_ct_smuggle_veil', title: 'Veil Elixirs Past the Customs House', type: 'smuggle', locations: SM, guild: 'shadowhand', minGuildRank: 1, illegal: true,
    desc: 'Move a crate of veil elixirs from a lighter to a warehouse under the nose of the customs watch.',
    requirements: [
      { id: 'hide', label: 'A way to go unseen', anyOf: [{ itemTag: 'veil' }, { potion: 'tag:veil' }, { spellTag: 'veil' }, { style: 'moonless_edge', rank: 1 }] },
      { id: 'muscle', label: 'Hands to carry', anyOf: [{ beastAbility: 'carry' }, { martialLevel: 1 }], optional: true },
    ],
    dc: 16, slots: 1, pay: 45, risk: 3,
    outcomes: { success: [{ op: 'guildRep', amount: 3 }], fail: [rep(-4), flag('hunted')] }, abandon: [{ op: 'guildRep', amount: -5 }],
  },
  {
    id: 'td_ct_hunt_harbour_lurker', title: 'Something in the Harbour Mud', type: 'hunt', locations: SM,
    desc: 'A bog lurker has followed the sewers into the harbour and eaten two dockhands. The harbourmaster pays by the head.',
    requirements: [{ id: 'kill', label: 'Killing power', anyOf: [{ martialLevel: 2 }, { schoolTier: 1, rank: 2 }, { potion: 'fire_bomb' }, { weaponType: 'spear' }] }],
    dc: 15, slots: 1, pay: 35, risk: 3,
    outcomes: { success: [rep(2), relNpc(4, 'td_npc_harbormaster_vossa')], crit: [rep(3), loot('loot_beast')], fail: [{ op: 'res', id: 'health', amount: -8 }] },
  },
  {
    id: 'td_ct_ward_counting_house', title: 'Ward the Counting-House', type: 'ward', locations: SM,
    desc: 'A Consortium house wants its strongroom warded against thieves, scrying and ghosts. Discretion is part of the fee.',
    requirements: [{ id: 'ward', label: 'Warding magic', anyOf: [{ school: 'warding', rank: 2 }, { spellTag: 'ward' }, { school: 'runecraft', rank: 2 }] }],
    dc: 16, slots: 2, pay: 60, risk: 1,
    outcomes: { success: [consortium(3)], crit: [consortium(5), meter('prestige', 2)], fail: [consortium(-4)] },
  },
  {
    id: 'td_ct_heal_dockside_fever', title: 'Fever on Fishgut Quay', type: 'heal', locations: SM,
    desc: 'Father Halvard\'s dockside shelter is full of fevered sailors. He has prayers; he needs medicine.',
    requirements: [{ id: 'cure', label: 'Healing', anyOf: [{ school: 'healing', rank: 1 }, { potion: 'kind:healing' }, { potion: 'antidote' }, { alchemyRank: 2 }] }],
    dc: 14, slots: 2, pay: 20, risk: 1,
    outcomes: { success: [meter('morality', 3), relNpc(6, 'td_npc_father_halvard')], fail: [{ op: 'res', id: 'toxicity', amount: 8 }] },
  },
  {
    id: 'td_ct_research_tide_tables', title: 'Tide Tables for Tidewright', type: 'research', locations: SM,
    desc: 'Tidewright College needs a season of tide, salinity and moon readings to time its harvests of lunar kelp.',
    requirements: [{ id: 'mind', label: 'Scholarship', anyOf: [{ alchemyRank: 1 }, { school: 'divination', rank: 1 }, { school: 'water', rank: 2 }, { ally: { role: 'scholar' } }] }],
    dc: 13, slots: 2, pay: 25, risk: 0,
    outcomes: { success: [meter('prestige', 2)], crit: [meter('prestige', 3), flag('sponsor:tidewright_college')], fail: [meter('prestige', -1)] },
  },
  {
    id: 'td_ct_supply_antidotes', title: 'Antidotes for the Fleet', type: 'supply', locations: SM, guild: 'alchemists_circle', minGuildRank: 1,
    desc: 'The pearl fleet sails into jellyfish waters. The Circle has promised them a crate of antidotes by the new moon.',
    requirements: [{ id: 'brew', label: 'Antidotes or the skill to make them', anyOf: [{ potion: 'antidote' }, { alchemyRank: 2 }] }],
    dc: 14, slots: 2, pay: 40, risk: 1,
    outcomes: { success: [{ op: 'guildRep', amount: 2 }, consortium(1)], fail: [{ op: 'guildRep', amount: -2 }] },
  },
  {
    id: 'td_ct_bodyguard_marr', title: 'A Prince\'s Shadow', type: 'bodyguard', locations: SM,
    desc: 'Prince Aurelio Marr has received a dead fish wrapped in a death threat. He wants a visible bodyguard at the Exchange for a season.',
    requirements: [
      { id: 'blade', label: 'A dangerous presence', anyOf: [{ martialLevel: 3 }, { school: '*', rank: 3 }, { beastAbility: 'guard' }] },
      { id: 'eyes', label: 'Sharp eyes', anyOf: [{ beastAbility: 'detect_lies' }, { spellTag: 'scry' }, { ally: { role: 'thief' } }], optional: true },
    ],
    dc: 17, slots: 3, pay: 70, risk: 3,
    outcomes: { success: [relNpc(8, 'td_npc_prince_aurelio'), meter('influence', 2)], fail: [relNpc(-10, 'td_npc_prince_aurelio'), { op: 'res', id: 'health', amount: -10 }] },
  },
  {
    id: 'td_ct_forge_anchor_chain', title: 'Anchor Chain for the Saint Ysolde', type: 'forge', locations: SM, cond: { service: 'forge' },
    desc: 'Forty fathoms of chain, galvanised against salt. Ironside Maela is overbooked and subcontracting.',
    requirements: [{ id: 'smith', label: 'A smith', anyOf: [{ smithRank: 2 }] }],
    dc: 15, slots: 3, pay: 55, risk: 1,
    outcomes: { success: [relNpc(5, 'td_npc_ironside_maela'), relNpc(4, 'td_npc_captain_ysolde')], fail: [relNpc(-5, 'td_npc_captain_ysolde')] },
  },
  {
    id: 'td_ct_capture_menagerie', title: 'Loose in the Lantern Market', type: 'capture', locations: SM,
    desc: 'Something from Reza\'s menagerie is loose among the market stalls. Bring it back unharmed and Reza pays double.',
    requirements: [{ id: 'catch', label: 'A way to catch a beast', anyOf: [{ beastAbility: 'scout' }, { potion: 'sleeping_draught' }, { potion: 'tag:beast_feed' }, { spellTag: 'charm' }] }],
    dc: 14, slots: 1, pay: 30, risk: 2,
    outcomes: { success: [relNpc(5, 'td_npc_reza')], crit: [relNpc(8, 'td_npc_reza'), meter('fame', 1)], fail: [rep(-2)] },
  },
  {
    id: 'td_ct_arena_fix', title: 'Corvin Goes Down in the Third', type: 'arena_fix', locations: SM, guild: 'shadowhand', minGuildRank: 2, illegal: true,
    desc: 'Tobin Greaves has a fortune riding against his own champion. Make sure Corvin the Red loses, without anyone seeing how.',
    requirements: [{ id: 'fix', label: 'A subtle hand', anyOf: [{ potion: 'sleeping_draught' }, { school: 'illusion', rank: 2 }, { school: 'mind', rank: 2 }, { style: 'moonless_edge', rank: 2 }] }],
    dc: 18, slots: 1, pay: 80, risk: 4,
    outcomes: { success: [relNpc(6, 'td_npc_tobin_greaves'), meter('honor', -4)], fail: [relNpc(-15, 'td_npc_duelist_corvin'), meter('honor', -6)] },
  },
  {
    id: 'td_ct_pirate_truce', title: 'Parley with the Corsairs', type: 'diplomacy', locations: SM, guild: 'merchants_consortium', minGuildRank: 3,
    desc: 'The Consortium would rather pay the corsairs than fight them. Row out to their anchorage and negotiate a price.',
    requirements: [
      { id: 'tongue', label: 'A persuasive envoy', anyOf: [{ school: 'mind', rank: 2 }, { spellTag: 'charm' }, { ally: { role: 'noble' } }, { ally: { role: 'sailor' } }] },
      { id: 'guard', label: 'Protection if it goes wrong', anyOf: [{ martialLevel: 3 }, { school: '*', rank: 3 }], optional: true },
    ],
    dc: 18, slots: 2, pay: 75, risk: 4,
    outcomes: { success: [consortium(5), meter('influence', 3)], crit: [consortium(8), meter('influence', 5), meter('fame', 2)], fail: [{ op: 'res', id: 'health', amount: -12 }, consortium(-5)] },
  },
  // ---------------------------------------------------------------- Coralreach
  {
    id: 'td_ct_cr_net_haul', title: 'Haul the Great Net', type: 'labor', locations: CR,
    desc: 'Once a season the whole town hauls the great seine. They need every strong back they can get.',
    requirements: [], dc: 10, slots: 1, pay: 12, risk: 0,
    outcomes: { success: [rep(2)], fail: [{ op: 'res', id: 'stamina', amount: -6 }] },
  },
  {
    id: 'td_ct_cr_pearl_boats', title: 'Guard the Pearl Boats', type: 'escort', locations: CR,
    desc: 'The pearl harvest is out on the reef, and Black Tide skiffs have been sniffing around.',
    requirements: [{ id: 'guard', label: 'A guard', anyOf: [{ martialLevel: 1 }, { school: '*', rank: 1 }, { beastAbility: 'guard' }, { weaponType: 'bow' }] }],
    dc: 13, slots: 2, pay: 22, risk: 2,
    outcomes: { success: [rep(2), { op: 'item', id: 'pearl' }], fail: [rep(-2)] },
  },
  {
    id: 'td_ct_cr_reef_lurker', title: 'The Thing in the Kelp', type: 'hunt', locations: CR,
    desc: 'Something has been dragging divers down in the kelp forest. Kill it, or drive it out.',
    requirements: [{ id: 'kill', label: 'Killing power underwater', anyOf: [{ weaponType: 'spear' }, { school: 'water', rank: 2 }, { school: 'lightning', rank: 2 }, { spellTag: 'water_breathing' }, { martialLevel: 3 }] }],
    dc: 15, slots: 1, pay: 30, risk: 3,
    outcomes: { success: [rep(4)], crit: [rep(5), loot('loot_beast')], fail: [{ op: 'res', id: 'health', amount: -10 }] },
  },
  {
    id: 'td_ct_cr_tutor', title: 'Teach the Tide-Folk Young', type: 'tutor', locations: CR,
    desc: 'Elder Maru wants the young of Coralreach taught letters, numbers, or a weapon, whatever you can offer.',
    requirements: [{ id: 'skill', label: 'Something worth teaching', anyOf: [{ school: '*', rank: 2 }, { martialLevel: 2 }, { smithRank: 1 }, { alchemyRank: 1 }] }],
    dc: 12, slots: 2, pay: 15, risk: 0,
    outcomes: { success: [rep(3), relNpc(5, 'td_npc_elder_maru')], fail: [relNpc(-2, 'td_npc_elder_maru')] },
  },
  {
    id: 'td_ct_cr_red_tide', title: 'Cleanse the Red Cove', type: 'heal', locations: CR,
    desc: 'A red tide has poisoned the oyster cove. Someone must cleanse it, or the town loses a season\'s food.',
    requirements: [{ id: 'cure', label: 'Purification', anyOf: [{ spellTag: 'purify' }, { alchemyRank: 2 }, { school: 'nature', rank: 2 }, { potion: 'antidote' }] }],
    dc: 15, slots: 2, pay: 25, risk: 1,
    outcomes: { success: [rep(4), meter('morality', 2)], fail: [{ op: 'res', id: 'toxicity', amount: 10 }] },
  },
  {
    id: 'td_ct_cr_drowned_courier', title: 'Who Drowned the Courier?', type: 'investigate', locations: CR,
    desc: 'A Consortium courier washed up with bound wrists. The reeve is too scared to ask questions. You are not.',
    requirements: [{ id: 'clue', label: 'An investigator', anyOf: [{ spellTag: 'speak_dead' }, { spellTag: 'scry' }, { beastAbility: 'scout' }, { ally: { role: 'thief' } }, { school: 'mind', rank: 1 }] }],
    dc: 15, slots: 1, pay: 28, risk: 2,
    outcomes: { success: [flag('td_black_tide_known')], crit: [flag('td_black_tide_known'), flag('td_mire_cache')], fail: [rep(-1)] },
  },
]);
