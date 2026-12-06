import { content } from '../../schemas';
import { crown, dawn, rep, fame, honor, infamy, influence, prestige, morality, piety, hp, sanity, flag, item, rel, loot, injury } from './hl_helpers';

/**
 * Heartlands contracts: 13 for Aldermere, 6 for Millbrook.
 * Requirements list capabilities from every power system, so any qualifying school, style, potion, beast or ally can fill them.
 * Base pay and XP are automatic; outcomes only hold flavour and extra effects.
 */
export default content('contract', [
  // ------------------------------------------------------------ Aldermere
  {
    id: 'hl_c_tax_wagon', title: 'Escort the Levy Wagon', type: 'escort', locations: ['aldermere'],
    desc: 'A crown levy wagon must reach the Treasury from Millbrook through bandit country. The pay is fair; the gratitude is the crown\'s.',
    requirements: [
      { id: 'guard', label: 'Someone who can fight off bandits', anyOf: [{ martialLevel: 2 }, { school: '*', rank: 2 }, { beastAbility: 'guard' }, { ally: { role: 'guard' } }, { weaponType: 'bow' }] },
      { id: 'scout', label: 'Eyes on the road ahead (optional)', optional: true, anyOf: [{ beastAbility: 'scout' }, { spellTag: 'scry' }, { style: 'hawk_eye', rank: 1 }] },
    ],
    dc: 13, slots: 2, pay: 30, risk: 2,
    outcomes: { crit: [crown(4), fame(2)], success: [crown(2)], partial: [hp(-4)], fail: [crown(-4)] }, abandon: [crown(-3)],
  },
  {
    id: 'hl_c_archive_ward', title: 'Renew the Archive Wards', type: 'ward', locations: ['aldermere'], guild: 'mages_conclave', minGuildRank: 1,
    desc: 'The protective wards on the Royal Archive\'s lower vault are fraying. The Conclave wants them redrawn before something in the vault notices.',
    requirements: [
      { id: 'ward', label: 'Warding magic', anyOf: [{ spellTag: 'ward' }, { school: 'warding', rank: 2 }, { school: 'runecraft', rank: 2 }, { schoolTier: 2, rank: 3 }] },
      { id: 'focus', label: 'A reagent or a steady mind', anyOf: [{ itemTag: 'reagent' }, { potion: 'mana_tonic' }, { ally: { role: 'scholar' } }] },
    ],
    dc: 15, slots: 2, pay: 45, risk: 2,
    outcomes: { crit: [prestige(4), rel('hl_magister_quill', 6)], success: [prestige(2)], partial: [sanity(-4)], fail: [sanity(-8), { op: 'res', id: 'corruption', amount: 2 }] },
  },
  {
    id: 'hl_c_petition_clerk', title: 'Argue a Guild\'s Petition at Court', type: 'court', locations: ['aldermere'],
    desc: 'The Weavers\' Company needs a voice before the Lord Chancellor\'s office about a tariff. Someone persuasive, or someone the court will listen to.',
    requirements: [
      { id: 'voice', label: 'A persuasive voice', anyOf: [{ spellTag: 'charm' }, { school: 'mind', rank: 2 }, { ally: { role: 'noble' } }, { ally: { role: 'merchant', minTier: 'close_friend' } }] },
    ],
    dc: 15, slots: 2, pay: 35, risk: 1,
    outcomes: { crit: [influence(5), rep(3)], success: [influence(3)], fail: [prestige(-3)] },
  },
  {
    id: 'hl_c_poisoned_wine', title: 'Who Poisoned the Guild Feast?', type: 'investigate', locations: ['aldermere'],
    desc: 'Three guests sickened at the Goldsmiths\' feast. The watch suspects the cook; the cook suspects everyone. Find the truth before someone hangs for it.',
    requirements: [
      { id: 'analysis', label: 'Identify the poison', anyOf: [{ alchemyRank: 2 }, { potion: 'antidote' }, { school: 'healing', rank: 2 }, { ally: { role: 'alchemist' } }] },
      { id: 'truth', label: 'Find the liar (optional)', optional: true, anyOf: [{ beastAbility: 'detect_lies' }, { spellTag: 'scry' }, { school: 'mind', rank: 2 }] },
    ],
    dc: 15, slots: 2, pay: 40, risk: 1,
    outcomes: { crit: [rep(4), rel('hl_captain_brannoch', 8), fame(2)], success: [rel('hl_captain_brannoch', 4)], partial: [], fail: [morality(-3), rep(-2)] },
  },
  {
    id: 'hl_c_envoy_guard', title: 'Bodyguard a Northmarch Envoy', type: 'bodyguard', locations: ['aldermere'],
    desc: 'A clan envoy from Skaldhold is in the capital to talk trade. Half the court wants him embarrassed; one faction wants him dead.',
    requirements: [
      { id: 'blade', label: 'A capable bodyguard', anyOf: [{ martialLevel: 3 }, { style: 'iron_mountain', rank: 2 }, { style: 'flowing_river', rank: 2 }, { school: '*', rank: 3 }, { beastAbility: 'guard' }] },
      { id: 'eyes', label: 'Spot the assassin (optional)', optional: true, anyOf: [{ beastAbility: 'detect_lies' }, { beastAbility: 'scout' }, { spellTag: 'ward' }] },
    ],
    dc: 16, slots: 3, pay: 60, risk: 3,
    outcomes: { crit: [meterRep('faction:clans_of_northmarch', 8), fame(4)], success: [meterRep('faction:clans_of_northmarch', 4)], partial: [hp(-6)], fail: [meterRep('faction:clans_of_northmarch', -8), injury('torn_shoulder')] },
  },
  {
    id: 'hl_c_cadet_tutor', title: 'Tutor a Young Cadet', type: 'tutor', locations: ['aldermere'],
    desc: 'A minor noble house wants its eighteen-year-old cadet made presentable before the Royal Tournament: fencing, letters, or a little magic, whichever you can teach.',
    requirements: [
      { id: 'skill', label: 'Something worth teaching', anyOf: [{ martialLevel: 3 }, { style: 'flowing_river', rank: 2 }, { style: 'gale_step', rank: 2 }, { school: '*', rank: 3 }, { alchemyRank: 3 }, { smithRank: 3 }] },
    ],
    dc: 13, slots: 3, pay: 40, risk: 0,
    outcomes: { crit: [prestige(5), influence(2)], success: [prestige(2)], fail: [prestige(-2)] },
  },
  {
    id: 'hl_c_parade_arms', title: 'Parade Arms for the Royal Guard', type: 'forge', locations: ['aldermere'], guild: 'smiths_forge', minGuildRank: 1,
    desc: 'The Royal Guard needs twenty polished halberds for the harvest progress. Garrow Flintmane is overbooked and grudgingly subcontracting.',
    requirements: [
      { id: 'smith', label: 'Smithing skill', anyOf: [{ smithRank: 2 }, { ally: { role: 'smith' } }] },
      { id: 'metal', label: 'Help with the metal (optional)', optional: true, anyOf: [{ school: 'metal', rank: 1 }, { school: 'fire', rank: 2 }, { beastAbility: 'carry' }] },
    ],
    dc: 14, slots: 3, pay: 55, risk: 1,
    outcomes: { crit: [crown(4), rel('hl_smith_garrow', 8), prestige(3)], success: [crown(2), rel('hl_smith_garrow', 4)], fail: [rel('hl_smith_garrow', -6)] },
  },
  {
    id: 'hl_c_alms_ward', title: 'Tend the Sunfane Fever Ward', type: 'heal', locations: ['aldermere'], guild: 'order_of_dawn', minGuildRank: 1,
    desc: 'A river fever has filled the Sunfane\'s alms ward. Brother Amaury needs healers, draughts, or simply strong hands that do not catch it.',
    requirements: [
      { id: 'heal', label: 'Healing of any kind', anyOf: [{ school: 'healing', rank: 1 }, { school: 'light', rank: 2 }, { potion: 'kind:healing' }, { alchemyRank: 2 }, { ally: { role: 'healer' } }, { ally: { role: 'priest' } }] },
    ],
    dc: 13, slots: 2, pay: 25, risk: 2,
    outcomes: { crit: [piety(8), dawn(4), rel('hl_priest_amaury', 8)], success: [piety(4), dawn(2)], partial: [hp(-5)], fail: [hp(-10), sanity(-4)] },
  },
  {
    id: 'hl_c_sewer_hunt', title: 'Clear the Undercroft Drains', type: 'hunt', locations: ['aldermere'], guild: 'adventurers_guild',
    desc: 'Giant rats the size of dogs are nesting under Tanner\'s Row. The tanners pay; the guild takes its cut; the smell is free.',
    requirements: [
      { id: 'kill', label: 'Something to kill rats with', anyOf: [{ martialLevel: 1 }, { school: 'fire', rank: 1 }, { school: '*', rank: 2 }, { beastAbility: 'guard' }, { potion: 'fire_bomb' }] },
      { id: 'light', label: 'A light source', anyOf: [{ itemTag: 'light' }, { spellTag: 'light' }, { potion: 'glow_draught' }] },
    ],
    dc: 11, slots: 2, pay: 20, risk: 1,
    outcomes: { crit: [rep(3), loot('loot_t1')], success: [rep(1)], partial: [hp(-3)], fail: [injury('poisoned_blood')] },
  },
  {
    id: 'hl_c_arena_fix', title: 'A Quiet Word Before the Bout', type: 'arena_fix', locations: ['aldermere'], guild: 'shadowhand', illegal: true,
    desc: 'A bookmaker needs a bronze-bracket favourite to lose on Saturday. Persuade, drug, or frighten; the method is yours, the blame too if you\'re caught.',
    requirements: [
      { id: 'method', label: 'A way to make him lose', anyOf: [{ potion: 'sleeping_draught' }, { spellTag: 'charm' }, { school: 'curse', rank: 1 }, { techniqueTag: 'intimidate' }, { ally: { role: 'thief' } }] },
      { id: 'cover', label: 'Stay unseen (optional)', optional: true, anyOf: [{ itemTag: 'veil' }, { spellTag: 'veil' }, { potion: 'veil_elixir' }] },
    ],
    dc: 15, slots: 1, pay: 70, risk: 3,
    outcomes: { crit: [rel('hl_fence_tallow', 6)], success: [honor(-4)], partial: [honor(-4), infamy(2)], fail: [honor(-6), { op: 'startEvent', event: 'standing_arrest' }] },
    abandon: [rel('hl_fence_tallow', -6)],
  },
  {
    id: 'hl_c_forbidden_books', title: 'Smuggle Books Past the Censors', type: 'smuggle', locations: ['aldermere'], illegal: true,
    desc: 'A crate of banned treatises must leave the capital before the Archive censors seize it. The buyer is a scholar; the books are, mostly, harmless.',
    requirements: [
      { id: 'hide', label: 'Hide the crate', anyOf: [{ spellTag: 'veil' }, { itemTag: 'veil' }, { beastAbility: 'carry' }, { ally: { role: 'thief' } }, { ally: { role: 'merchant' } }] },
    ],
    dc: 14, slots: 2, pay: 55, risk: 2,
    outcomes: { crit: [item('old_tome')], success: [], partial: [crown(-2)], fail: [crown(-6), infamy(4)] },
  },
  {
    id: 'hl_c_star_charts', title: 'Copy the Arcanum Star Charts', type: 'research', locations: ['aldermere'],
    desc: 'The Royal Arcanum\'s star charts are rotting. Magister Quill pays for careful copies, with corrections, by the end of the season.',
    requirements: [
      { id: 'mind', label: 'Scholarship or sight', anyOf: [{ school: 'divination', rank: 1 }, { school: '*', rank: 2 }, { alchemyRank: 3 }, { ally: { role: 'scholar' } }] },
    ],
    dc: 13, slots: 3, pay: 35, risk: 0,
    outcomes: { crit: [prestige(4), rel('hl_magister_quill', 8), flag('sponsor:royal_arcanum')], success: [prestige(2), rel('hl_magister_quill', 4)], fail: [rel('hl_magister_quill', -4)] },
  },
  {
    id: 'hl_c_infirmary_supply', title: 'Supply the Colosseum Infirmary', type: 'supply', locations: ['aldermere'], guild: 'alchemists_circle',
    desc: 'The Grand Colosseum goes through healing draughts like water. The Circle wants a batch delivered before the summer card.',
    requirements: [
      { id: 'brew', label: 'Brew or bring healing', anyOf: [{ alchemyRank: 2 }, { potion: 'healing_draught' }, { school: 'healing', rank: 2 }] },
    ],
    dc: 12, slots: 2, pay: 35, risk: 0,
    outcomes: { crit: [rel('hl_arena_master_dov', 6), fame(1)], success: [rel('hl_arena_master_dov', 3)], fail: [] },
  },
  // ------------------------------------------------------------ Millbrook
  {
    id: 'hl_c_mill_labor', title: 'Heave Sacks at the Mill', type: 'labor', locations: ['millbrook'],
    desc: 'Harvest flood at the Brakes mill: sacks to haul, stones to dress, and a miller who pays in coin and gossip.',
    requirements: [
      { id: 'back', label: 'A strong back', anyOf: [{ martialLevel: 1 }, { beastAbility: 'carry' }, { potion: 'stamina_tonic' }, { school: 'earth', rank: 1 }, { smithRank: 1 }] },
    ],
    dc: 9, slots: 2, pay: 12, risk: 0,
    outcomes: { crit: [rel('hl_miller_odo', 6)], success: [rel('hl_miller_odo', 3)], fail: [hp(-3)] },
  },
  {
    id: 'hl_c_fox_capture', title: 'Catch the Henhouse Thief Alive', type: 'capture', locations: ['millbrook'],
    desc: 'Something with a glowing tail is raiding the Kettle farm. Old Bramble wants it alive; Farmer Kettle wants it gone. Alive satisfies both.',
    requirements: [
      { id: 'catch', label: 'A way to catch a clever beast', anyOf: [{ beastAbility: 'scout' }, { potion: 'sleeping_draught' }, { potion: 'beast_feed' }, { style: 'hawk_eye', rank: 1 }, { ally: { role: 'tamer' } }, { spellTag: 'charm' }] },
    ],
    dc: 13, slots: 1, pay: 15, risk: 1,
    outcomes: { crit: [rel('hl_tamer_bramble', 8), flag('encounter:glimmer_fox')], success: [rel('hl_tamer_bramble', 4)], fail: [hp(-2)] },
  },
  {
    id: 'hl_c_harvest_tonic', title: 'Tonics for the Harvesters', type: 'supply', locations: ['millbrook'],
    desc: 'Reapers are collapsing in the heat. The reeve wants stamina tonics for every field crew before the barley comes in.',
    requirements: [
      { id: 'tonic', label: 'Tonics or the skill to make them', anyOf: [{ alchemyRank: 1 }, { potion: 'stamina_tonic' }, { school: 'healing', rank: 1 }, { ally: { role: 'alchemist' } }] },
    ],
    dc: 11, slots: 2, pay: 18, risk: 0,
    outcomes: { crit: [rep(3), rel('hl_reeve_hollis', 6)], success: [rep(1), rel('hl_reeve_hollis', 3)], fail: [rep(-1)] },
  },
  {
    id: 'hl_c_grain_escort', title: 'Grain Carts to the Capital', type: 'escort', locations: ['millbrook'],
    desc: 'Six carts of milled flour for the Aldermere bakers, along a road with a bandit toll on it this season.',
    requirements: [
      { id: 'guard', label: 'Protection for the carts', anyOf: [{ martialLevel: 2 }, { school: '*', rank: 1 }, { beastAbility: 'guard' }, { ally: { role: 'guard' } }, { weaponType: 'spear' }] },
    ],
    dc: 12, slots: 2, pay: 22, risk: 2,
    outcomes: { crit: [rep(3), fame(1)], success: [rep(1)], partial: [hp(-4)], fail: [rep(-3)] },
  },
  {
    id: 'hl_c_well_mystery', title: 'Who Stopped the Village Well?', type: 'investigate', locations: ['millbrook'],
    desc: 'Millbrook\'s well went dry in a wet spring. The water-sellers from Thornvale are doing very well. The reeve smells a rat.',
    requirements: [
      { id: 'find', label: 'Find the blockage', anyOf: [{ spellTag: 'dig' }, { school: 'earth', rank: 1 }, { school: 'water', rank: 1 }, { beastAbility: 'dig' }, { itemTag: 'climbing_gear' }] },
      { id: 'who', label: 'Find who did it (optional)', optional: true, anyOf: [{ beastAbility: 'detect_lies' }, { spellTag: 'scry' }, { ally: { role: 'guard' } }] },
    ],
    dc: 12, slots: 2, pay: 20, risk: 1,
    outcomes: { crit: [rep(5), rel('hl_reeve_hollis', 8), fame(2)], success: [rep(3), rel('hl_reeve_hollis', 4)], fail: [rep(-1)] },
  },
  {
    id: 'hl_c_ploughshares', title: 'Ploughshares Before the Thaw', type: 'forge', locations: ['millbrook'],
    desc: 'With the village smith dead, every plough in Millbrook needs new shares before spring ploughing.',
    requirements: [
      { id: 'forge', label: 'A forge hand', anyOf: [{ smithRank: 1 }, { ally: { role: 'smith' } }, { school: 'metal', rank: 2 }] },
    ],
    dc: 11, slots: 2, pay: 18, risk: 0,
    outcomes: { crit: [rep(4), rel('hl_reeve_hollis', 6)], success: [rep(2)], fail: [rep(-2)] },
  },
]);

function meterRep(key: string, amount: number) { return { op: 'meter' as const, id: 'reputation', key, amount }; }
