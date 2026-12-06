import { content } from '../schemas';

/** Arena work. Usually put on the board by deck-`arena` events via `offerContract`. */
export default content('contract', [
  {
    id: 'arena_fix_contract', title: 'A Quiet Word Before the Bell', type: 'arena_fix', illegal: true,
    locations: ['aldermere', 'saltmere', 'duskhallow', 'skaldhold'],
    desc: 'A bookmaker wants a Silver-bracket fighter to lose by the third bell. Deliver the message, the purse and, if needed, the threat.',
    requirements: [{ id: 'persuade', label: 'Make the fighter listen', anyOf: [{ school: 'mind', rank: 1 }, { school: 'illusion', rank: 1 }, { itemTag: 'poison' }, { martialLevel: 3 }, { ally: { role: 'thief' } }] }],
    dc: 15, slots: 1, pay: 90, risk: 3,
    outcomes: {
      crit: [{ op: 'meter', id: 'influence', amount: 2 }, { op: 'flag', id: 'underworld_contacts' }],
      success: [{ op: 'meter', id: 'honor', amount: -3 }],
      partial: [{ op: 'meter', id: 'honor', amount: -3 }, { op: 'meter', id: 'infamy', amount: 3 }],
      fail: [{ op: 'meter', id: 'honor', amount: -5 }, { op: 'meter', id: 'infamy', amount: 5 }, { op: 'res', id: 'health', amount: -10 }],
    },
    abandon: [{ op: 'meter', id: 'infamy', amount: 2 }],
  },
  {
    id: 'arena_champion_bodyguard', title: 'Guard the Champion\'s Door', type: 'bodyguard',
    locations: ['aldermere'],
    desc: 'Someone has paid to have a title contender poisoned before the bout. Stand watch at the fighters\' quarters for a night.',
    requirements: [{ id: 'watch', label: 'Spot the poisoner', anyOf: [{ martialLevel: 2 }, { spellTag: 'scry' }, { spellTag: 'ward' }, { alchemyRank: 2 }, { beastAbility: 'scent' }] }],
    dc: 14, slots: 1, pay: 60, risk: 2,
    outcomes: {
      crit: [{ op: 'meter', id: 'honor', amount: 3 }, { op: 'meter', id: 'fame', amount: 4 }, { op: 'item', id: 'nightshade_vial' }],
      success: [{ op: 'meter', id: 'honor', amount: 2 }, { op: 'meter', id: 'fame', amount: 2 }],
      partial: [{ op: 'res', id: 'health', amount: -8 }],
      fail: [{ op: 'res', id: 'health', amount: -15 }, { op: 'meter', id: 'fame', amount: -3 }],
    },
  },
  {
    id: 'arena_pit_wrangling', title: 'Pit Wrangler Wanted', type: 'labor',
    locations: ['aldermere', 'saltmere', 'skaldhold', 'duskhallow'],
    desc: 'A pit beast has slipped its chain beneath the stands. Drive it back into its cage before the evening card.',
    requirements: [{ id: 'handle', label: 'Handle the beast', anyOf: [{ beastAbility: 'calm' }, { school: 'nature', rank: 1 }, { martialLevel: 2 }, { potion: 'sleeping_draught' }, { itemTag: 'beast_feed' }] }],
    dc: 13, slots: 1, pay: 35, risk: 2,
    outcomes: {
      crit: [{ op: 'flag', id: 'beast_sense' }],
      success: [{ op: 'meter', id: 'reputation', key: '$region', amount: 1 }],
      partial: [{ op: 'res', id: 'health', amount: -6 }],
      fail: [{ op: 'res', id: 'health', amount: -14 }],
    },
  },
]);
