import { content } from '../schemas';

/**
 * Adventurers' Guild board (roadmap Phase 5): work in every category (hunting, gathering, dungeon, escort,
 * investigation, regional) posted at the hall for members of the right rank. Most of it can be done without a
 * blade: plain ability, a discipline or a trade will do, so a scout or an investigator rises as far as a fighter.
 */
const AG = 'adventurers_guild';
const fame = (n: number) => ({ op: 'meter' as const, id: 'fame', amount: n });
const off = (n: number) => ({ op: 'guildOfficials' as const, amount: n });
export default content('contract', [
  {
    id: 'ag_herb_gathering', title: 'Gather Moonwort for the Infirmary', type: 'supply', locations: ['aldermere'], guild: AG, minGuildRank: 1,
    desc: 'The guild infirmary is out of moonwort again. It grows in the wet hollows east of the city, where nobody likes to go after dark.',
    requirements: [{ id: 'eye', label: 'Know what to pick', anyOf: [{ attrMin: 'intellect', min: 5 }, { alchemyRank: 1 }, { discipline: 'exploration', rank: 1 }] }],
    dc: 11, slots: 1, pay: 18, risk: 0,
    outcomes: { success: [off(1)], fail: [] },
  },
  {
    id: 'ag_lost_heirloom', title: 'Find a Lost Heirloom', type: 'investigate', locations: ['aldermere'], guild: AG, minGuildRank: 1,
    desc: 'A widow’s wedding ring went missing the week her lodger left town. The watch will not look; the guild will, for a fee.',
    requirements: [{ id: 'wits', label: 'Ask the right questions', anyOf: [{ attrMin: 'intellect', min: 6 }, { attrMin: 'charisma', min: 7 }, { discipline: 'research', rank: 1 }] }],
    dc: 12, slots: 1, pay: 22, risk: 0,
    outcomes: { crit: [fame(1), off(2)], success: [off(1)], fail: [] },
  },
  {
    id: 'ag_rat_cull', title: 'Cull the Granary Rats', type: 'hunt', locations: ['aldermere'], guild: AG, minGuildRank: 1,
    desc: 'Rats the size of dogs in the Crown granary. The quartermaster wants them dead and the grain unspoiled.',
    requirements: [{ id: 'kill', label: 'Something to kill rats with', anyOf: [{ martialLevel: 1 }, { school: '*', rank: 1 }, { beastAbility: 'hunt' }] }],
    dc: 12, slots: 1, pay: 24, risk: 1,
    outcomes: { success: [off(1)], fail: [] },
  },
  {
    id: 'ag_village_survey', title: 'Survey the Border Villages', type: 'diplomacy', locations: ['aldermere', 'heartlands'], guild: AG, minGuildRank: 2,
    desc: 'The Crown wants to know which border villages still pay taxes, which have walls, and which have quietly stopped answering letters.',
    requirements: [
      { id: 'legs', label: 'Cover the ground', anyOf: [{ attrMin: 'agility', min: 6 }, { discipline: 'exploration', rank: 1 }, { beastAbility: 'carry' }] },
      { id: 'tongue', label: 'Get people talking (optional)', optional: true, anyOf: [{ attrMin: 'charisma', min: 8 }] },
    ],
    dc: 13, slots: 2, pay: 45, risk: 1,
    outcomes: { crit: [fame(1), off(3)], success: [off(2)], fail: [off(-1)] },
  },
  {
    id: 'ag_caravan_escort', title: 'Escort a Salt Caravan', type: 'escort', locations: ['aldermere', 'heartlands'], guild: AG, minGuildRank: 2,
    desc: 'Six wagons of salt to the river towns. Bandits have taken two caravans this season; the merchants want guild badges on the wagons.',
    requirements: [{ id: 'guard', label: 'Keep the wagons safe', anyOf: [{ martialLevel: 2 }, { school: '*', rank: 2 }, { ally: {} }, { attrMin: 'willpower', min: 9 }] }],
    dc: 14, slots: 2, pay: 55, risk: 2,
    outcomes: { success: [fame(1), off(1)], fail: [off(-2)] },
  },
  {
    id: 'ag_ruin_mapping', title: 'Map the Sunken Cellars', type: 'delve', locations: ['aldermere'], guild: AG, minGuildRank: 3,
    desc: 'Beneath the old quarter lie cellars older than the city. The guild sells maps of them to anyone braver than the mapmaker.',
    requirements: [
      { id: 'map', label: 'Find the way and draw it', anyOf: [{ discipline: 'exploration', rank: 2 }, { attrMin: 'intellect', min: 10 }, { attrMin: 'agility', min: 10 }] },
      { id: 'light', label: 'Light and rope (optional)', optional: true, anyOf: [{ itemTag: 'light' }, { school: 'fire', rank: 1 }] },
    ],
    dc: 15, slots: 2, pay: 80, risk: 2,
    outcomes: { crit: [fame(2), off(3)], success: [fame(1), off(2)], fail: [off(-1)] },
  },
  {
    id: 'ag_poison_inquiry', title: 'The Poisoned Well at Millbrook', type: 'investigate', locations: ['aldermere', 'heartlands'], guild: AG, minGuildRank: 3,
    desc: 'Three dead in Millbrook and the well tastes of almonds. Find who did it, and how, before the village burns the herbwife.',
    requirements: [{ id: 'poison', label: 'Name the poison', anyOf: [{ alchemyRank: 2 }, { attrMin: 'intellect', min: 11 }, { discipline: 'research', rank: 2 }] }],
    dc: 16, slots: 2, pay: 95, risk: 1,
    outcomes: { crit: [fame(2), off(4)], success: [fame(1), off(3)], fail: [off(-2)] },
  },
  {
    id: 'ag_border_dispute', title: 'Settle a Border Dispute', type: 'diplomacy', locations: ['aldermere', 'heartlands'], guild: AG, minGuildRank: 4,
    desc: 'Two baronies, one river, and a mill both claim. The Crown sends a guild arbiter so it does not have to send soldiers.',
    requirements: [{ id: 'arbiter', label: 'Be heard by both sides', anyOf: [{ attrMin: 'charisma', min: 12 }, { attrMin: 'intellect', min: 14 }] }],
    dc: 18, slots: 2, pay: 140, risk: 1,
    outcomes: { crit: [fame(3), off(5)], success: [fame(2), off(3)], fail: [off(-3)] },
  },
  {
    id: 'ag_wyvern_bounty', title: 'Wyvern Bounty', type: 'hunt', locations: ['heartlands'], guild: AG, minGuildRank: 4,
    desc: 'A wyvern has taken sheep, then a shepherd. The bounty is posted in red ink.',
    requirements: [{ id: 'slay', label: 'Bring it down', anyOf: [{ martialLevel: 5 }, { school: '*', rank: 4 }, { beastAbility: 'fly' }] }],
    dc: 19, slots: 2, pay: 180, risk: 4,
    outcomes: { crit: [fame(4), off(4)], success: [fame(2), off(2)], fail: [] },
  },
]);
