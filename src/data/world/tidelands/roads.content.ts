import { content } from '../../schemas';
import { meter, rep, consortium, gold, res, flag, time, loot, encounter, hiddenDeed } from './helpers';

/** Region-wide (`tidelands`) and road (`road`, gated to the Tidelands) events. */
const inTidelands = { region: 'tidelands' };

export default content('event', [
  {
    id: 'td_rd_toll_causeway', title: 'The Consortium Causeway', kind: 'intrigue', decks: ['road'], cond: inTidelands,
    text: 'The salt-marsh causeway has a new gate and a new sign: "Maintained by the Tide Consortium. Toll: 5 gold." The old causeway was free. It is now under water. Somehow.',
    choices: [
      { text: 'Pay the toll', cost: [gold(-5)], outcomes: [{ text: 'The gatekeeper writes you a receipt in green ink.', effects: [consortium(1)] }] },
      { text: 'Wade the old causeway', cost: [res('stamina', -10)], outcomes: [{ text: 'Waist-deep, cold, and free.', effects: [{ op: 'if', cond: { chance: 0.3 }, then: [res('health', -6)] }] }] },
      { text: 'Show your guild papers', badge: 'Merchant', show: { guild: { id: 'merchants_consortium' } }, outcomes: [{ text: 'Members ride free.', effects: [] }] },
      { text: 'Smash the gate', check: { dc: 14, using: [{ attr: 'might' }], label: 'force' }, outcomes: {
        success: [{ text: 'The gate goes into the marsh. Every peasant on the road cheers.', effects: [rep(4), consortium(-6), meter('infamy', 2)] }],
        fail: [{ text: 'The gate holds. The gatekeeper has a crossbow.', effects: [res('health', -8), consortium(-3)] }],
      } },
    ],
  },
  {
    id: 'td_rd_wreckers', title: 'False Lights', kind: 'crime', decks: ['road', 'tidelands'], cond: { all: [inTidelands, { time: ['dusk', 'night'] }] },
    text: 'On a headland above the coast road, men are hanging lanterns to mimic a harbour mouth. Out at sea, a merchantman is turning toward the rocks.',
    choices: [
      { text: 'Douse the lanterns', outcomes: [{ text: 'The wreckers come at you with clubs.', effects: [{ op: 'combat', enemy: 'bandit', onWin: [rep(6), meter('honor', 3), meter('fame', 2)], onLose: [res('health', -12), rep(2)] }] }] },
      { text: 'Signal the ship with a true light', show: { any: [{ itemTag: 'light' }, { spell: 'tag:light' }] }, outcomes: [{ text: 'The ship turns away. The wreckers curse and melt into the dunes.', effects: [rep(4), meter('morality', 3)] }] },
      { text: 'Wait for the wreck and take a share', outcomes: [{ text: 'You hear the hull break on the rocks. Then the screaming. Then the share.', effects: [loot('loot_t2'), ...hiddenDeed(-15, 0.25, { reputation: -10, infamy: 8 })] }] },
    ],
  },
  {
    id: 'td_rd_pilgrims', title: 'The Sunward Procession', kind: 'blessing', decks: ['tidelands', 'road'], cond: inTidelands,
    text: 'Barefoot pilgrims in white walk the coast road toward Saltmere\'s great temple of Solenne, singing. They invite you to walk with them.',
    choices: [
      { text: 'Walk with them a while', cost: [time(1)], outcomes: [{ text: 'Your feet blister. Your mind clears.', effects: [{ op: 'meter', id: 'piety', key: 'solenne', amount: 5 }, res('sanity', 8), res('stagnation', -8)] }] },
      { text: 'Guard them through the dunes', cost: [res('stamina', -8)], outcomes: [{ text: 'Bandits watch the procession pass and think better of it.', effects: [meter('honor', 2), rep(3)] }] },
      { text: 'Sell them water at a markup', outcomes: [{ text: 'Profitable. Solenne sees, though.', effects: [gold(12), { op: 'meter', id: 'piety', key: 'solenne', amount: -4 }, meter('morality', -2)] }] },
    ],
  },
  {
    id: 'td_rd_menagerie_escape', title: 'The Overturned Wagon', kind: 'beast', decks: ['road'], cond: inTidelands,
    text: 'A menagerie wagon lies on its side in the ditch, cage doors sprung. A wagoner swears at the sky. A glimmer fox watches from the reeds, and a hawk from a fencepost.',
    choices: [
      { text: 'Coax the fox out', outcomes: [{ text: 'It hesitates, then trots to you rather than to the wagoner.', effects: [encounter('glimmer_fox')] }] },
      { text: 'Help recapture everything', cost: [time(1), res('stamina', -8)], outcomes: [{ text: 'The wagoner pays you in coin and a dented lantern.', effects: [gold(15), { op: 'item', id: 'lantern' }] }] },
      { text: 'Call the hawk down', show: { any: [{ class: 'beast_tamer' }, { beast: { id: 'meadow_hawk' } }] }, outcomes: [{ text: 'It lands on your arm as if it has always belonged there.', effects: [encounter('meadow_hawk')] }] },
    ],
  },
  {
    id: 'td_rd_courier', title: 'A Courier in Trouble', kind: 'guild', decks: ['road'], cond: inTidelands,
    text: 'A Consortium courier sits beside a lame horse, a sealed satchel in her lap. "Coralreach by nightfall or I lose my post. I can pay."',
    choices: [
      { text: 'Carry it for her', cost: [time(1)], outcomes: [{ text: 'Delivered on time. She passes your name to her masters.', effects: [gold(12), consortium(3), { op: 'offerContract', contract: 'td_ct_escort_spice' }] }] },
      { text: 'Read the letters first', check: { dc: 14, using: [{ attr: 'agility' }, { attr: 'intellect' }], label: 'stealth' }, outcomes: {
        success: [{ text: 'Shipping schedules, bribes, a note mentioning "the Black Tide arrangement".', effects: [flag('td_black_tide_known'), gold(12), meter('morality', -2)] }],
        fail: [{ text: 'The seal cracks. She sees. The deal is off.', effects: [consortium(-4)] }],
      } },
      { text: 'Heal the horse', badge: 'Healing', show: { school: { id: 'healing', rank: 1 } }, cost: [res('mana', -10)], outcomes: [{ text: 'The horse trots off sound. The courier tries to kiss your hand; you settle for coin.', effects: [gold(15), consortium(2)] }] },
    ],
  },
  {
    id: 'td_rd_bandit_dunes', title: 'Ambush in the Dunes', kind: 'combat', decks: ['road'], cond: inTidelands,
    text: 'Sand-coloured cloaks rise out of the dunes. Their leader wears a captain\'s coat three sizes too big. "Gold or blood."',
    choices: [
      { text: 'Fight', outcomes: [{ text: 'Steel flashes in the sun.', effects: [{ op: 'combat', enemy: 'bandit_captain', onWin: [loot('loot_bandit'), meter('fame', 2)], onLose: [{ op: 'gold', amount: -25 }, res('health', -8)] }] }] },
      { text: 'Pay them (20 gold)', cost: [gold(-20)], outcomes: [{ text: 'They take it and vanish. Easy money for them.', effects: [] }] },
      { text: 'Talk your way out', check: { dc: 16, using: [{ attr: 'charisma' }, { meter: 'infamy', per: 0.2 }], label: 'parley' }, outcomes: {
        success: [{ text: 'They decide you are more trouble than you are worth.', effects: [] }],
        fail: [{ text: 'They decide you are exactly worth the trouble.', effects: [{ op: 'gold', amount: -30 }, res('health', -5)] }],
      } },
    ],
  },
  {
    id: 'td_rg_saltflats', title: 'The Salt Pans', kind: 'material', decks: ['tidelands'], cond: { locationKind: ['town', 'wild'] },
    text: 'Salt-workers rake white crystals from shallow pans under a punishing sun. One of them has found something strange in the brine: dark ore, rusted to the colour of blood.',
    choices: [
      { text: 'Buy the ore (10 gold)', cost: [gold(-10)], outcomes: [{ text: 'Bog-iron, rich and heavy.', effects: [{ op: 'material', id: 'iron', qty: 2 }] }] },
      { text: 'Work a shift in the pans', cost: [time(1), res('stamina', -10)], outcomes: [{ text: 'Sunburnt and paid in salt and coin.', effects: [gold(6), { op: 'item', id: 'rations' }] }] },
      { text: 'Assay the ore', badge: 'Smith', show: { smithRank: { min: 1 } }, outcomes: [{ text: 'You know good iron when you see it. You buy the lot for a song.', effects: [{ op: 'material', id: 'iron', qty: 3 }, { op: 'gold', amount: -8 }, { op: 'smithXp', amount: 8, source: 'forge' }] }] },
    ],
  },
  {
    id: 'td_rg_red_sky', title: 'A Red Sky at Morning', kind: 'calamity', decks: ['tidelands'], rarity: 'uncommon', cond: { calamityStage: { min: 1 } },
    text: 'Dawn comes up the colour of blood over the whole coast. Fishers refuse to put out. Dead gulls lie in rows on the beach, all facing the same way: north.',
    choices: [
      { text: 'Study the omen', check: { dc: 16, using: [{ school: 'divination' }, { attr: 'intellect' }], label: 'omen' }, outcomes: {
        success: [{ text: 'You read in the gulls the shape of the doom to come, and how it may be slowed.', effects: [{ op: 'doom', amount: -1 }, flag('td_red_sky_read')] }],
        fail: [{ text: 'You see only death, and it stays with you.', effects: [res('sanity', -8)] }],
      } },
      { text: 'Calm the fishers', check: { dc: 14, using: [{ attr: 'charisma' }, { meter: 'fame', per: 0.05 }], label: 'calm' }, outcomes: {
        success: [{ text: 'They put out. The catch is poor but the panic breaks.', effects: [rep(4)] }],
        fail: [{ text: 'They mob the temple instead.', effects: [rep(-2)] }],
      } },
      { text: 'Sell "protective" charms to the frightened', outcomes: [{ text: 'Fear is good for business.', effects: [gold(25), meter('morality', -5), { op: 'doom', amount: 1 }] }] },
    ],
  },
  {
    id: 'td_rg_tide_folk_song', title: 'The Tide-Song', kind: 'social', decks: ['tidelands'], cond: { locationKind: ['town', 'wild'] },
    text: 'At slack water the tide-folk sing to the sea, a sound like wind in a shell. A stranger is never invited. Today, one of them gestures for you to come closer.',
    choices: [
      { text: 'Join the song', check: { dc: 15, using: [{ attr: 'charisma' }, { school: 'sound' }, { school: 'water' }], label: 'song' }, outcomes: {
        success: [{ text: 'Your voice finds the harmony. They treat you as kin for the rest of the day.', effects: [rep(5), res('sanity', 6), flag('incubate:song')] }],
        fail: [{ text: 'A gull would have done better. They are kind about it.', effects: [rep(1)] }],
      } },
      { text: 'Listen in silence', outcomes: [{ text: 'You will hum it for years without knowing why.', effects: [res('sanity', 5)] }] },
      { text: 'Excuse yourself', outcomes: [{ text: 'A door closes, gently.', effects: [] }] },
    ],
  },
]);
