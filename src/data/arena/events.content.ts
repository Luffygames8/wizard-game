import { content } from '../schemas';

/**
 * Deck `arena` (drawn at any arena location) and deck `arena_suspicion` (while the house is watching you or your
 * winning streak is 3+). Rumors set `arena_rumor:<fighterId>` (rumor-level intel); camp contacts reach Friend tier
 * for exact intel; invitations use `arenaInvite`; fixing offers lead to the `arena_fix` contract or crimes.
 */
const rumor = (id: string) => ({ op: 'flag' as const, id: `arena_rumor:${id}` });
const DOWN = { not: { arenaBracket: { min: 'silver' } } };

export default content('event', [
  // ================================================================== deck: arena
  {
    id: 'arena_tavern_whispers', title: 'Whispers at the Bloody Sand', kind: 'rumor', decks: ['arena'], cooldown: 3,
    text: 'The tavern under the stands smells of liniment and spilled ale. Every handler, sweeper and bookie\'s runner drinks here, and every one of them knows something.',
    choices: [
      {
        text: 'Buy a round and let tongues loosen', cost: [{ op: 'gold', amount: -6 }], enable: { gold: { min: 6 } }, hint: '6 gold',
        outcomes: [
          { weight: 1, text: 'A sweeper swears Hrolf Red-Axe has been drinking to forget a letter from home.', effects: [rumor('hrolf_redaxe')] },
          { weight: 1, text: 'A runner says the Gilded Mask has a cracked rib under that silk.', effects: [rumor('the_gilded_mask')] },
          { weight: 1, text: 'A surgeon\'s boy mutters that Korga Ironjaw has been seen counting a bookie\'s coin.', effects: [rumor('korga_ironjaw')] },
          { weight: 1, text: 'A handler insists Kesh Stormcaller has not slept in three nights.', effects: [rumor('kesh_stormcaller')] },
          { weight: 1, text: 'Lots of noise, nothing useful. You wake with a headache.', effects: [{ op: 'res', id: 'stamina', amount: -5 }] },
        ],
      },
      {
        text: 'Sit in the corner and listen properly', cost: [{ op: 'time', slots: 1 }], check: { dc: 14, using: [{ attr: 'intellect' }, { attr: 'charisma' }], label: 'arena_listen' },
        outcomes: {
          crit: [{ text: 'You piece together a picture of two camps\' troubles from half-sentences.', effects: [rumor('ula_saltborn'), rumor('azhar_of_cinders'), rumor('pip_quickfingers')] }],
          success: [{ text: 'You catch the Silver handlers trading gossip about their fighters.', effects: [rumor('ula_saltborn'), rumor('vessa_thornwhip')] }],
          partial: [{ text: 'One useful fact about Pip Quickfingers before the bard drowns everything out.', effects: [rumor('pip_quickfingers')] }],
          fail: [{ text: 'A hard-eyed runner notices you listening and moves the table away.', effects: [] }],
        },
      },
      {
        text: 'Read the room with your craft', badge: 'Divination', show: { school: { id: 'divination', rank: 1 } }, cost: [{ op: 'res', id: 'sanity', amount: -3 }],
        outcomes: [{ text: 'Threads of luck hang over the fighters\' names. Two of them are fraying.', effects: [rumor('dame_corvina_vale'), rumor('sir_ashgrave'), { op: 'schoolXp', school: 'divination', amount: 4, source: 'arena' }] }],
      },
      { text: 'Finish your drink and go', outcomes: [{ text: 'Gossip is for gamblers. You keep your coin.', effects: [] }] },
    ],
  },
  {
    id: 'arena_promoter_offer', title: 'A Promoter With a Ledger', kind: 'arena', decks: ['arena'], once: true,
    cond: { not: { arenaBracket: {} } },
    text: 'A man in a velvet coat two sizes too warm for the season taps your arm with a rolled-up card. "You\'ve got the look. Bronze bracket, fair purses, my cut is modest. Sign?"',
    choices: [
      {
        text: 'Sign his ledger', cost: [{ op: 'gold', amount: -10 }], enable: { gold: { min: 10 } }, hint: '10 gold registration',
        outcomes: [{ text: 'Your name goes on the Bronze board in chalk. The crowd will learn it soon enough.', effects: [{ op: 'arenaInvite', bracket: 'bronze' }, { op: 'meter', id: 'fame', amount: 2 }] }],
      },
      {
        text: 'Make him pay you to sign', check: { dc: 16, using: [{ attr: 'charisma' }, { meter: 'fame', per: 0.1 }], label: 'haggle' },
        outcomes: {
          success: [{ text: 'He grumbles, counts out a signing bonus and writes your name in ink.', effects: [{ op: 'arenaInvite', bracket: 'bronze' }, { op: 'gold', amount: 15 }] }],
          fail: [{ text: '"Plenty of hungry fighters, friend." He moves on to someone hungrier.', effects: [] }],
        },
      },
      {
        text: 'Show him what you can do on the practice sand', cost: [{ op: 'res', id: 'stamina', amount: -10 }], check: { dc: 18, using: [{ martial: true }, { attr: 'might' }, { school: '*' }], label: 'arena_showcase' },
        outcomes: {
          crit: [{ text: 'He forgets to haggle. "Silver. You\'re wasted on Bronze."', effects: [{ op: 'arenaInvite', bracket: 'silver' }, { op: 'meter', id: 'fame', amount: 5 }] }],
          success: [{ text: 'He signs you on the spot and waives the fee.', effects: [{ op: 'arenaInvite', bracket: 'bronze' }, { op: 'meter', id: 'fame', amount: 3 }] }],
          fail: [{ text: 'You slip on the sand in front of a dozen grinning fighters.', effects: [{ op: 'res', id: 'health', amount: -5 }, { op: 'meter', id: 'fame', amount: -1 }] }],
        },
      },
      { text: 'Decline', outcomes: [{ text: '"Your loss." He is already tapping someone else.', effects: [] }] },
    ],
  },
  {
    id: 'arena_silver_patron', title: 'A Patron in the Box Seats', kind: 'arena', decks: ['arena'], cooldown: 12,
    cond: { arenaBracket: { min: 'bronze' }, ...DOWN, meter: { id: 'fame', min: 15 } },
    text: 'After your bout a page leads you up to a private box. A silk-gloved merchant pours you wine. "I could have you moved to Silver by the next card. Patrons expect... gratitude."',
    choices: [
      {
        text: 'Accept, and owe her a favor', outcomes: [{ text: 'Your name moves up the board overnight. Somewhere a ledger records what you owe.', effects: [{ op: 'arenaInvite', bracket: 'silver' }, { op: 'flag', id: 'arena_patron_favor' }, { op: 'meter', id: 'honor', amount: -2 }] }],
      },
      {
        text: 'Buy your way up honestly: pay her fee', cost: [{ op: 'gold', amount: -60 }], enable: { gold: { min: 60 } }, hint: '60 gold',
        outcomes: [{ text: 'She is almost disappointed. Coin is so much less interesting than a favor.', effects: [{ op: 'arenaInvite', bracket: 'silver' }] }],
      },
      {
        text: 'Refuse. You will climb on your own wins', outcomes: [{ text: 'She smiles thinly. Word of your pride gets around; the bronze crowd likes it.', effects: [{ op: 'meter', id: 'honor', amount: 2 }, { op: 'meter', id: 'fame', amount: 1 }] }],
      },
    ],
  },
  {
    id: 'arena_gold_herald', title: 'The Colosseum Sends for You', kind: 'arena', decks: ['arena'], once: true,
    cond: { arenaBracket: { min: 'silver' }, not: { arenaBracket: { min: 'gold' } }, meter: { id: 'fame', min: 60 } },
    text: 'A herald in Colosseum crimson finds you between bouts. "The Master of Games has watched your work. A place on the Gold card, if you will prove yourself against one of ours tonight."',
    choices: [
      {
        text: 'Fight Korga Ironjaw in an unbilled trial bout', cost: [{ op: 'time', slots: 1 }],
        outcomes: [{ text: 'The torches are lit for two fighters and a handful of officials.', effects: [{ op: 'combat', enemy: 'korga_ironjaw', context: 'arena', onWin: [{ op: 'arenaInvite', bracket: 'gold' }, { op: 'meter', id: 'fame', amount: 6 }], onLose: [{ op: 'meter', id: 'fame', amount: -3 }] }] }],
      },
      {
        text: 'Ask for the place on the strength of your record', check: { dc: 20, using: [{ attr: 'charisma' }, { meter: 'prestige', per: 0.1 }, { meter: 'fame', per: 0.05 }], label: 'arena_petition' },
        outcomes: {
          success: [{ text: 'The Master of Games laughs and signs. "Bold. The crowd likes bold."', effects: [{ op: 'arenaInvite', bracket: 'gold' }] }],
          fail: [{ text: '"Then you will climb like everyone else." The herald leaves.', effects: [{ op: 'meter', id: 'prestige', amount: -1 }] }],
        },
      },
      { text: 'Not yet. You are not ready', outcomes: [{ text: 'The herald shrugs. Invitations do not always come twice.', effects: [{ op: 'meter', id: 'honor', amount: 1 }] }] },
    ],
  },
  {
    id: 'arena_throw_offer', title: 'Lose by the Third Bell', kind: 'crime', decks: ['arena'], cooldown: 8,
    cond: { arenaBracket: { min: 'bronze' } },
    text: 'A soft-spoken bookmaker falls into step beside you. "Next bout, you go down in the third. Make it look good. Forty gold now, forty after." The coin purse is already in his hand.',
    choices: [
      {
        text: 'Take the purse and lose on purpose', outcomes: [
          { weight: 3, text: 'You fall in the third, groaning. The crowd boos; the bookmaker pays.', effects: [{ op: 'gold', amount: 80 }, { op: 'meter', id: 'honor', amount: -6 }, { op: 'meter', id: 'fame', amount: -2 }, { op: 'meter', id: 'infamy', amount: 2 }] },
          { weight: 1, text: 'An official saw the purse change hands. You are fined and the story spreads.', effects: [{ op: 'gold', amount: 40 }, { op: 'pay', amount: 60, allowDebt: true }, { op: 'meter', id: 'honor', amount: -10 }, { op: 'meter', id: 'fame', amount: -8 }, { op: 'meter', id: 'infamy', amount: 5 }] },
        ],
      },
      {
        text: 'Take the purse, then win anyway', check: { dc: 16, using: [{ attr: 'agility' }, { attr: 'luck' }], label: 'escape' },
        outcomes: {
          success: [{ text: 'You win, pocket his forty and leave by the sewer gate before his men reach the tunnel.', effects: [{ op: 'gold', amount: 40 }, { op: 'meter', id: 'infamy', amount: 3 }, { op: 'flag', id: 'arena_bookie_grudge' }] }],
          fail: [{ text: 'His men are waiting in the tunnel. They take the forty back, and some teeth.', effects: [{ op: 'res', id: 'health', amount: -20 }, { op: 'flag', id: 'arena_bookie_grudge' }] }],
        },
      },
      {
        text: 'Report him to the Master of Games', outcomes: [
          { weight: 2, text: 'The bookmaker is banned from the stands. The house remembers your name kindly.', effects: [{ op: 'meter', id: 'honor', amount: 4 }, { op: 'meter', id: 'fame', amount: 2 }, { op: 'flag', id: 'arena_bookie_grudge' }] },
          { weight: 1, text: 'The official you report to is on the bookmaker\'s payroll. Nothing happens, except to you.', effects: [{ op: 'meter', id: 'honor', amount: 2 }, { op: 'res', id: 'health', amount: -10 }, { op: 'flag', id: 'arena_bookie_grudge' }] },
        ],
      },
      {
        text: 'Ask what else he pays for', badge: 'Shadowhand', show: { any: [{ guild: { id: 'shadowhand' } }, { meter: { id: 'infamy', min: 20 } }] },
        outcomes: [{ text: 'He studies you, then names a fighter who needs persuading. Better money, worse sleep.', effects: [{ op: 'offerContract', contract: 'arena_fix_contract' }, { op: 'flag', id: 'underworld_contacts' }] }],
      },
      { text: 'Walk away', outcomes: [{ text: 'He shrugs and finds someone hungrier.', effects: [] }] },
    ],
  },
  {
    id: 'arena_rival_taunt', title: 'Pip Wants a Word', kind: 'arena', decks: ['arena'], cooldown: 10,
    cond: { arenaBracket: { min: 'bronze' }, ...DOWN },
    text: 'Pip Quickfingers sits on the rail outside the fighters\' gate, flipping one of his knives. "Heard you think you\'re quick. Prove it. Practice sand, now, a silver mark on it. Or run along."',
    choices: [
      {
        text: 'Fight him on the practice sand', cost: [{ op: 'time', slots: 1 }],
        outcomes: [{ text: 'A small crowd gathers in the tunnel to watch.', effects: [{ op: 'combat', enemy: 'pip_quickfingers', context: 'arena', onWin: [{ op: 'gold', amount: 10 }, { op: 'meter', id: 'fame', amount: 3 }, { op: 'flag', id: 'arena_rumor:pip_quickfingers' }], onLose: [{ op: 'gold', amount: -10 }, { op: 'meter', id: 'fame', amount: -1 }] }] }],
      },
      {
        text: 'Out-talk him in front of the others', check: { dc: 14, using: [{ attr: 'charisma' }, { attr: 'intellect' }], label: 'taunt' },
        outcomes: {
          success: [{ text: 'The tunnel laughs at him, not you. Pip slinks off, plotting.', effects: [{ op: 'meter', id: 'fame', amount: 2 }] }],
          fail: [{ text: 'He has better jokes. Someone starts calling you "Slow-Coach".', effects: [{ op: 'meter', id: 'fame', amount: -2 }] }],
        },
      },
      {
        text: 'Watch how he fights instead', outcomes: [{ text: 'You ignore the bait and study his footwork while he shows off for others. He favors his left.', effects: [rumor('pip_quickfingers'), { op: 'meter', id: 'fame', amount: -1 }] }],
      },
    ],
  },
  {
    id: 'arena_hrolf_blood_price', title: 'Hrolf\'s Blood-Price', kind: 'arena', decks: ['arena'], once: true,
    cond: { arenaBracket: { min: 'silver' } },
    text: 'Hrolf Red-Axe finds you after the card. "A man I wronged has a cousin on your side of the ladder. My clan says I owe a duel to the next fighter who beats me. So: you. One week, the old way."',
    choices: [
      {
        text: 'Accept his holmgang, fairly', cost: [{ op: 'time', slots: 1 }],
        outcomes: [{ text: 'Shields, cowhide, a ring of silent clansmen.', effects: [{ op: 'combat', enemy: 'hrolf_redaxe', context: 'arena', onWin: [{ op: 'meter', id: 'honor', amount: 4 }, { op: 'meter', id: 'reputation', key: 'northmarch', amount: 5 }, { op: 'meetNpc', npc: 'arena_camp_bodric' }, { op: 'rel', npc: 'arena_camp_bodric', amount: 18 }], onLose: [{ op: 'meter', id: 'honor', amount: 1 }, { op: 'meter', id: 'fame', amount: -2 }] }] }],
      },
      {
        text: 'Help him settle the feud with words instead', check: { dc: 18, using: [{ attr: 'charisma' }, { meter: 'honor', per: 0.1 }], label: 'mediate' },
        outcomes: {
          success: [{ text: 'You carry messages between two proud men until both can call it settled. Hrolf\'s cornerman clasps your arm.', effects: [{ op: 'meter', id: 'honor', amount: 3 }, { op: 'meetNpc', npc: 'arena_camp_bodric' }, { op: 'rel', npc: 'arena_camp_bodric', amount: 18 }] }],
          fail: [{ text: 'Both men now think you insulted them.', effects: [{ op: 'meter', id: 'reputation', key: 'northmarch', amount: -3 }] }],
        },
      },
      { text: 'Refuse. Not your feud', outcomes: [{ text: 'Hrolf spits on the sand. The clansmen will not forget it.', effects: [{ op: 'meter', id: 'reputation', key: 'northmarch', amount: -2 }, { op: 'meter', id: 'fame', amount: -1 }] }] },
    ],
  },
  {
    id: 'arena_champions_trainer', title: 'Tamsin Greyhand', kind: 'npc', decks: ['aldermere'], cooldown: 12,
    cond: { service: 'grand_arena', arenaBracket: { min: 'silver' } },
    text: 'A one-eyed old woman is wrapping a fighter\'s hands in the Colosseum yard. Everyone gives her room: Tamsin Greyhand, who trained Valdris the Unbroken.',
    choices: [
      {
        text: 'Ask her to watch you train, and pay for her time', cost: [{ op: 'gold', amount: -25 }, { op: 'time', slots: 1 }], enable: { gold: { min: 25 } }, hint: '25 gold',
        outcomes: [{ text: 'She corrects your guard twice, your feet five times, and your attitude once. She almost smiles.', effects: [{ op: 'meetNpc', npc: 'arena_camp_tamsin' }, { op: 'rel', npc: 'arena_camp_tamsin', amount: 16 }, { op: 'martialXp', amount: 8, source: 'trainer' }] }],
      },
      {
        text: 'Bring her a bottle of fine wine', show: { item: 'fine_wine' }, cost: [{ op: 'item', id: 'fine_wine', qty: -1 }],
        outcomes: [{ text: '"Southern red. Valdris never remembers." She pours two cups and talks about the old days until dusk.', effects: [{ op: 'meetNpc', npc: 'arena_camp_tamsin' }, { op: 'rel', npc: 'arena_camp_tamsin', amount: 20 }] }],
      },
      {
        text: 'Ask her bluntly how Valdris can be beaten', check: { dc: 22, using: [{ attr: 'charisma' }, { meter: 'honor', per: 0.15 }], label: 'persuade' },
        outcomes: {
          success: [{ text: '"He tires after the fortieth exchange. He knows it. Now you know it." She walks away before you can thank her.', effects: [rumor('valdris_unbroken'), { op: 'meetNpc', npc: 'arena_camp_tamsin' }] }],
          fail: [{ text: 'She looks at you with her one eye until you leave.', effects: [{ op: 'meetNpc', npc: 'arena_camp_tamsin' }, { op: 'rel', npc: 'arena_camp_tamsin', amount: -10 }] }],
        },
      },
      { text: 'Leave her to her work', outcomes: [{ text: 'Some people are best admired from a distance.', effects: [] }] },
    ],
  },
  {
    id: 'arena_squire_in_debt', title: 'A Squire\'s Tailor Bills', kind: 'npc', decks: ['aldermere'], cooldown: 12,
    cond: { service: 'grand_arena' },
    text: 'Dame Corvina Vale\'s squire is being shaken down by two tailor\'s apprentices in the Colosseum colonnade. "Twelve gold by sundown or we tell your lady."',
    choices: [
      {
        text: 'Pay the boy\'s debt', cost: [{ op: 'gold', amount: -12 }], enable: { gold: { min: 12 } }, hint: '12 gold',
        outcomes: [{ text: 'Odda Fenn nearly weeps. "Anything you need. Anything Dame Corvina won\'t mind, I mean."', effects: [{ op: 'meetNpc', npc: 'arena_camp_odda' }, { op: 'rel', npc: 'arena_camp_odda', amount: 18 }] }],
      },
      {
        text: 'Run the apprentices off', check: { dc: 12, using: [{ attr: 'might' }, { meter: 'fame', per: 0.1 }], label: 'intimidate' },
        outcomes: {
          success: [{ text: 'They recognize you and flee. Odda is grateful, if worried about next week.', effects: [{ op: 'meetNpc', npc: 'arena_camp_odda' }, { op: 'rel', npc: 'arena_camp_odda', amount: 10 }, { op: 'meter', id: 'honor', amount: 1 }] }],
          fail: [{ text: 'They laugh, then call the watch, who fine you for brawling.', effects: [{ op: 'pay', amount: 10, allowDebt: true }, { op: 'meetNpc', npc: 'arena_camp_odda' }] }],
        },
      },
      {
        text: 'Offer to pay, for Dame Corvina\'s training notes', cost: [{ op: 'gold', amount: -12 }], enable: { gold: { min: 12 } },
        outcomes: [{ text: 'Odda hesitates, then hands over a page of his lady\'s drills. He will not meet your eye again.', effects: [rumor('dame_corvina_vale'), { op: 'meetNpc', npc: 'arena_camp_odda' }, { op: 'rel', npc: 'arena_camp_odda', amount: -5 }, { op: 'meter', id: 'honor', amount: -2 }] }],
      },
      { text: 'Not your business', outcomes: [{ text: 'You walk on. Behind you, a squire\'s voice cracks.', effects: [] }] },
    ],
  },
  {
    id: 'arena_masks_dresser', title: 'The Dresser\'s Price', kind: 'npc', decks: ['aldermere'], cooldown: 10,
    cond: { service: 'grand_arena' },
    text: 'A halfling with gold leaf on his fingertips waves you into an alcove. "Fenwick Lark. I dress the Gilded Mask. I hear things, I sell things. What are you buying?"',
    choices: [
      {
        text: 'Pay for the Mask\'s condition before the next card', cost: [{ op: 'gold', amount: -15 }], enable: { gold: { min: 15 } }, hint: '15 gold',
        outcomes: [{ text: '"Stiff shoulder. Old wound. You didn\'t hear it from me." You did, though.', effects: [rumor('the_gilded_mask'), { op: 'meetNpc', npc: 'arena_camp_fenwick' }, { op: 'rel', npc: 'arena_camp_fenwick', amount: 6 }] }],
      },
      {
        text: 'Buy a standing arrangement: a gemstone for his friendship', show: { item: 'gemstone' }, cost: [{ op: 'item', id: 'gemstone', qty: -1 }],
        outcomes: [{ text: 'He holds the gem to the light and grins. "Partners, then. You\'ll know before the bookies do."', effects: [{ op: 'meetNpc', npc: 'arena_camp_fenwick' }, { op: 'rel', npc: 'arena_camp_fenwick', amount: 22 }] }],
      },
      {
        text: 'Ask who is under the mask', check: { dc: 24, using: [{ attr: 'charisma' }, { school: 'mind', minRank: 2 }], label: 'persuade' },
        outcomes: {
          success: [{ text: 'He whispers a noble name. Knowing it is worth a great deal, to the right people at court.', effects: [{ op: 'flag', id: 'arena_mask_secret' }, { op: 'meter', id: 'influence', amount: 4 }, { op: 'meetNpc', npc: 'arena_camp_fenwick' }] }],
          fail: [{ text: '"Some things aren\'t for sale." He is suddenly very busy elsewhere.', effects: [{ op: 'meetNpc', npc: 'arena_camp_fenwick' }, { op: 'rel', npc: 'arena_camp_fenwick', amount: -8 }] }],
        },
      },
      { text: 'Buy nothing', outcomes: [{ text: 'He shrugs. "The offer stands, while I do."', effects: [] }] },
    ],
  },
  {
    id: 'arena_bomb_niece', title: 'Nell Has No Eyebrows', kind: 'npc', decks: ['saltmere'], cooldown: 10,
    cond: { service: 'arena' },
    text: 'A soot-black halfling stumbles out of a smoking shed behind the arena, coughing and cheerful. "Mother Brine\'s mix is off again. You don\'t know anything about saltpeter, do you?"',
    choices: [
      {
        text: 'Help balance the mixture', badge: 'Alchemy', check: { dc: 16, using: [{ alchemy: true }, { attr: 'intellect' }], label: 'alchemy' },
        outcomes: {
          crit: [{ text: 'You fix the mix and teach her a trick. Nell decides you are family now.', effects: [{ op: 'meetNpc', npc: 'arena_camp_nell' }, { op: 'rel', npc: 'arena_camp_nell', amount: 22 }, { op: 'alchemyXp', amount: 6, source: 'arena' }] }],
          success: [{ text: 'The mixture settles. Nell hugs you, leaving a sooty print.', effects: [{ op: 'meetNpc', npc: 'arena_camp_nell' }, { op: 'rel', npc: 'arena_camp_nell', amount: 16 }] }],
          fail: [{ text: 'The shed coughs a fireball. You both lose your eyebrows.', effects: [{ op: 'res', id: 'health', amount: -10 }, { op: 'meetNpc', npc: 'arena_camp_nell' }, { op: 'rel', npc: 'arena_camp_nell', amount: 8 }] }],
        },
      },
      {
        text: 'Steal a vial from her shelf while she coughs', check: { dc: 15, using: [{ attr: 'agility' }, { itemTag: 'lockpicks', bonus: 2 }], label: 'steal' },
        outcomes: {
          success: [{ text: 'A vial of nightshade slips into your sleeve.', effects: [{ op: 'item', id: 'nightshade_vial' }, { op: 'meter', id: 'morality', amount: -2 }] }],
          fail: [{ text: 'She sees. She does not shout; she just remembers your face, which is worse.', effects: [{ op: 'meetNpc', npc: 'arena_camp_nell' }, { op: 'rel', npc: 'arena_camp_nell', amount: -25 }, { op: 'meter', id: 'infamy', amount: 2 }] }],
        },
      },
      { text: 'Back away from the smoking shed', outcomes: [{ text: 'Wise. The shed explodes politely a minute later.', effects: [] }] },
    ],
  },
  {
    id: 'arena_ashgrave_warden', title: 'The Armor-Tender', kind: 'npc', decks: ['duskhallow'], cooldown: 10,
    cond: { service: 'arena' },
    text: 'In the bone-arena\'s undercroft a ghoul polishes a black breastplate by candlelight. "Sir Ashgrave\'s. He does not like rust. Would you hold the lamp, living one?"',
    choices: [
      {
        text: 'Hold the lamp and listen to his stories', cost: [{ op: 'time', slots: 1 }],
        outcomes: [{ text: 'Four centuries of bouts, told slowly. Wick decides you are good company.', effects: [{ op: 'meetNpc', npc: 'arena_camp_wick' }, { op: 'rel', npc: 'arena_camp_wick', amount: 16 }, { op: 'res', id: 'sanity', amount: -3 }] }],
      },
      {
        text: 'Gift him grave salts for his master\'s joints', show: { item: 'grave_salts' }, cost: [{ op: 'item', id: 'grave_salts', qty: -1 }],
        outcomes: [{ text: 'His dead eyes brighten. "Thoughtful. So rare, upstairs."', effects: [{ op: 'meetNpc', npc: 'arena_camp_wick' }, { op: 'rel', npc: 'arena_camp_wick', amount: 22 }] }],
      },
      {
        text: 'Ask the dead what Ashgrave fears', badge: 'Necromancy', show: { spell: 'tag:speak_dead' }, cost: [{ op: 'res', id: 'sanity', amount: -5 }],
        outcomes: [{ text: 'The bones in the walls answer: fire, and the name of the man who killed him.', effects: [rumor('sir_ashgrave'), { op: 'res', id: 'corruption', amount: 1 }] }],
      },
      { text: 'Leave the undercroft', outcomes: [{ text: 'The candle gutters behind you.', effects: [] }] },
    ],
  },
  {
    id: 'arena_crowd_chant', title: 'They Are Chanting Your Name', kind: 'arena', decks: ['arena'], cooldown: 8,
    cond: { arenaBracket: { min: 'bronze' }, meter: { id: 'fame', min: 25 } },
    text: 'You walk out to the sand for a warm-up and the stands notice. One section starts chanting your name; another picks it up. The fighters on the card glare.',
    choices: [
      {
        text: 'Play to them: a flourish, a bow, a kiss blown', check: { dc: 14, using: [{ attr: 'charisma' }, { attr: 'agility' }], label: 'arena_showmanship' },
        outcomes: {
          success: [{ text: 'The roar shakes dust from the awnings. Sponsors take note.', effects: [{ op: 'meter', id: 'fame', amount: 5 }, { op: 'res', id: 'stamina', amount: -5 }] }],
          fail: [{ text: 'You trip over a rake. They are still chanting, but now it is laughter.', effects: [{ op: 'meter', id: 'fame', amount: 1 }, { op: 'res', id: 'health', amount: -3 }] }],
        },
      },
      {
        text: 'Raise a hand and nod, then get back to work', outcomes: [{ text: 'Modest. The old hands approve; the crowd shrugs.', effects: [{ op: 'meter', id: 'honor', amount: 1 }, { op: 'martialXp', amount: 3, source: 'arena' }] }],
      },
      {
        text: 'Sell kisses-for-luck at the rail', outcomes: [{ text: 'A copper each, a silver for the bold. Undignified and lucrative.', effects: [{ op: 'gold', amount: 12 }, { op: 'meter', id: 'prestige', amount: -2 }, { op: 'meter', id: 'fame', amount: 2 }] }],
      },
    ],
  },
  {
    id: 'arena_wounded_gladiator', title: 'Blood in the Tunnel', kind: 'npc', decks: ['arena'], cooldown: 8,
    text: 'A bronze-bracket fighter lies in the tunnel where his handlers left him, bleeding from a deep cut. The surgeon is busy with a paying client.',
    choices: [
      {
        text: 'Heal him with your craft', badge: 'Healing', show: { any: [{ school: { id: 'healing', rank: 1 } }, { school: { id: 'light', rank: 1 } }] }, cost: [{ op: 'res', id: 'stamina', amount: -8 }],
        outcomes: [{ text: 'The wound closes under your hands. Word spreads that you heal rivals.', effects: [{ op: 'meter', id: 'honor', amount: 3 }, { op: 'meter', id: 'fame', amount: 2 }, { op: 'schoolXp', school: '*', amount: 3, source: 'arena' }] }],
      },
      {
        text: 'Give him a healing draught', hint: 'Uses 1 healing draught', cost: [{ op: 'potion', id: 'healing_draught', qty: -1 }],
        outcomes: [{ text: 'He drinks, color returns, and he grips your wrist. "I owe you."', effects: [{ op: 'meter', id: 'honor', amount: 3 }, { op: 'meter', id: 'morality', amount: 2 }] }],
      },
      {
        text: 'Pay the surgeon to see him now', cost: [{ op: 'gold', amount: -15 }], enable: { gold: { min: 15 } }, hint: '15 gold',
        outcomes: [{ text: 'The surgeon grumbles but stitches him. The young fighter will remember.', effects: [{ op: 'meter', id: 'honor', amount: 2 }, { op: 'meter', id: 'morality', amount: 2 }] }],
      },
      {
        text: 'Go through his kit while he is out', outcomes: [
          { weight: 2, text: 'A few coins and a lucky charm. Nobody sees.', effects: [{ op: 'gold', amount: 8 }, { op: 'meter', id: 'morality', amount: -4 }] },
          { weight: 1, text: 'His handler comes back. "Thief!" echoes down the tunnel.', effects: [{ op: 'meter', id: 'infamy', amount: 4 }, { op: 'meter', id: 'fame', amount: -3 }] },
        ],
      },
      { text: 'Step over him', outcomes: [{ text: 'The arena is a hard place. You keep walking.', effects: [{ op: 'meter', id: 'morality', amount: -1 }] }] },
    ],
  },
  {
    id: 'arena_pit_beasts_restless', title: 'The Pit Beasts Are Restless', kind: 'beast', decks: ['arena'], cooldown: 10,
    text: 'Below the stands the pit beasts howl and throw themselves at their bars. The handlers are drunk, and tonight\'s card has three beast bouts.',
    choices: [
      {
        text: 'Calm them and read their condition', badge: 'Tamer', show: { any: [{ class: 'beast_tamer' }, { beastCount: { min: 1 } }] }, cost: [{ op: 'time', slots: 1 }],
        check: { dc: 18, using: [{ tamer: true }, { attr: 'willpower' }], label: 'tame' },
        outcomes: {
          crit: [{ text: 'You learn to read a beast\'s fight in its eyes, pit after pit. The handlers stare.', effects: [{ op: 'flag', id: 'beast_sense' }, { op: 'beastBond', amount: 2, beast: '*' }] }],
          success: [{ text: 'The beasts settle. You know which ones are sick, which are starved, which are ready.', effects: [{ op: 'meter', id: 'honor', amount: 1 }, { op: 'beastBond', amount: 2, beast: '*' }] }],
          fail: [{ text: 'A claw rakes through the bars.', effects: [{ op: 'res', id: 'health', amount: -10 }] }],
        },
      },
      {
        text: 'Feed them something extra', hint: 'Uses 1 beast feed', show: { any: [{ class: 'beast_tamer' }, { beastCount: { min: 1 } }] }, cost: [{ op: 'potion', id: 'beast_feed', qty: -1 }],
        outcomes: [{ text: 'Grateful, sleepy beasts. The handlers will never know why their beasts fought well tonight.', effects: [{ op: 'meter', id: 'morality', amount: 2 }] }],
      },
      {
        text: 'Take the job off the drunk handlers for coin', check: { dc: 14, using: [{ attr: 'might' }, { tamer: true }], label: 'labor' },
        outcomes: {
          success: [{ text: 'Hard, smelly, honest work.', effects: [{ op: 'gold', amount: 15 }, { op: 'res', id: 'stamina', amount: -10 }] }],
          fail: [{ text: 'A beast breaks loose and you spend the night chasing it.', effects: [{ op: 'res', id: 'health', amount: -8 }, { op: 'offerContract', contract: 'arena_pit_wrangling' }] }],
        },
      },
      { text: 'Not your beasts', outcomes: [{ text: 'You close the door on the howling.', effects: [] }] },
    ],
  },
  {
    id: 'arena_loan_shark', title: 'A Friendly Lender', kind: 'crime', decks: ['arena'], cooldown: 8,
    text: 'A big man in a fur collar sits down without asking. "Saw you looking at the card. Short of stake? I lend at arena rates. Fair, mostly."',
    choices: [
      {
        text: 'Borrow 50 gold (owe 65)', outcomes: [{ text: 'He counts the coins onto the table. "Season\'s end. Or my friends visit."', effects: [{ op: 'gold', amount: 50 }, { op: 'debt', amount: 65 }, { op: 'flag', id: 'underworld_contacts' }] }],
      },
      {
        text: 'Ask about work instead of loans', show: { meter: { id: 'infamy', min: 10 } },
        outcomes: [{ text: '"Work? There\'s always a fighter who needs persuading."', effects: [{ op: 'offerContract', contract: 'arena_fix_contract' }, { op: 'flag', id: 'underworld_contacts' }] }],
      },
      {
        text: 'Tell him to find another table', check: { dc: 12, using: [{ attr: 'might' }, { meter: 'fame', per: 0.1 }], label: 'intimidate' },
        outcomes: {
          success: [{ text: 'He goes, grinning. "Another time."', effects: [] }],
          fail: [{ text: 'He leaves, but your purse feels lighter afterwards.', effects: [{ op: 'pay', amount: 8, allowDebt: false }] }],
        },
      },
    ],
  },
  {
    id: 'arena_seers_booth', title: 'The Fortune Booth', kind: 'mystery', decks: ['arena'], cooldown: 10,
    text: 'A striped booth by the betting windows: "MADAME OSRA — THE SAND SPEAKS — ONE SILVER". The queue is long and mostly losers.',
    choices: [
      {
        text: 'Pay for a reading on tonight\'s card', cost: [{ op: 'gold', amount: -5 }], enable: { gold: { min: 5 } }, hint: '5 gold',
        outcomes: [
          { weight: 1, text: '"The tide-woman stumbles." Probably nonsense. Probably.', effects: [rumor('ula_saltborn')] },
          { weight: 1, text: '"The fire-lizard burns too hot, too soon."', effects: [rumor('azhar_of_cinders')] },
          { weight: 1, text: '"The briar-witch is unhappy with her trees."', effects: [rumor('vessa_thornwhip')] },
          { weight: 1, text: '"Beware a tall stranger." She is reading a script.', effects: [] },
        ],
      },
      {
        text: 'Ask her to teach you how she really does it', badge: 'Divination', show: { school: { id: 'divination', rank: 1 } }, cost: [{ op: 'gold', amount: -40 }, { op: 'time', slots: 2 }], enable: { gold: { min: 40 } }, hint: '40 gold, 2 slots',
        check: { dc: 18, using: [{ school: 'divination' }, { attr: 'intellect' }], label: 'divination' },
        outcomes: {
          success: [{ text: 'She is a real seer hiding as a fake one. She shows you how to read a fighter\'s fate in the sand. Fighters\' odds will never look the same.', effects: [{ op: 'flag', id: 'arena_divination' }, { op: 'schoolXp', school: 'divination', amount: 8, source: 'trainer' }] }],
          fail: [{ text: 'You cannot see what she sees. She keeps the fee.', effects: [{ op: 'res', id: 'sanity', amount: -4 }] }],
        },
      },
      {
        text: 'Expose her as a fraud to the queue', check: { dc: 14, using: [{ attr: 'charisma' }, { attr: 'intellect' }], label: 'expose' },
        outcomes: {
          success: [{ text: 'The queue turns on her. She packs up, cursing you in a very real-sounding way.', effects: [{ op: 'meter', id: 'fame', amount: 2 }, { op: 'res', id: 'sanity', amount: -3 }] }],
          fail: [{ text: 'The queue turns on you instead. Hope is precious here.', effects: [{ op: 'meter', id: 'fame', amount: -2 }] }],
        },
      },
      { text: 'Walk past', outcomes: [{ text: 'The sand says nothing to you.', effects: [] }] },
    ],
  },
  {
    id: 'arena_sponsor_colors', title: 'Wear Our Colors', kind: 'merchant', decks: ['arena'], cooldown: 12,
    cond: { arenaBracket: { min: 'silver' } },
    text: 'An agent of the Tide Consortium lays out a sea-green tabard stitched with a silver fish. "Wear this for a year of bouts. The Consortium pays well and asks little. Mostly."',
    choices: [
      {
        text: 'Take their silver and wear the fish', outcomes: [{ text: 'Coin up front. The crowd starts calling you "the Herring".', effects: [{ op: 'gold', amount: 60 }, { op: 'meter', id: 'reputation', key: 'faction:tide_consortium', amount: 5 }, { op: 'meter', id: 'prestige', amount: -2 }, { op: 'flag', id: 'arena_sponsor:tide_consortium' }] }],
      },
      {
        text: 'Hold out for a better deal', check: { dc: 18, using: [{ attr: 'charisma' }, { meter: 'fame', per: 0.05 }], label: 'haggle' },
        outcomes: {
          success: [{ text: 'They double it, and drop the fish.', effects: [{ op: 'gold', amount: 110 }, { op: 'meter', id: 'reputation', key: 'faction:tide_consortium', amount: 3 }, { op: 'flag', id: 'arena_sponsor:tide_consortium' }] }],
          fail: [{ text: 'They take the offer to someone less greedy.', effects: [{ op: 'meter', id: 'reputation', key: 'faction:tide_consortium', amount: -2 }] }],
        },
      },
      { text: 'Fight under your own name', outcomes: [{ text: 'No master but the crowd. The purists cheer.', effects: [{ op: 'meter', id: 'honor', amount: 2 }, { op: 'meter', id: 'fame', amount: 1 }] }] },
    ],
  },
  {
    id: 'arena_royal_herald', title: 'The Royal Herald', kind: 'arena', decks: ['aldermere'], cooldown: 4,
    cond: { service: 'grand_arena', season: ['spring', 'summer'], arenaBracket: { min: 'silver' } },
    text: 'Trumpets in the Colosseum yard. A royal herald reads the lists for the summer tournament: three rounds before the throne, and a knighthood for a commoner who wins it.',
    choices: [
      {
        text: 'Spend a season preparing in the royal yard', cost: [{ op: 'time', slots: 2 }, { op: 'res', id: 'stamina', amount: -10 }],
        outcomes: [{ text: 'Long days at the pell, drilling against the knights who will be your opponents.', effects: [{ op: 'martialXp', amount: 10, source: 'trainer' }, { op: 'meter', id: 'honor', amount: 1 }] }],
      },
      {
        text: 'Buy a herald\'s mention for the crowd', cost: [{ op: 'gold', amount: -30 }], enable: { gold: { min: 30 } }, hint: '30 gold',
        outcomes: [{ text: 'Your name is cried at every gate in the capital. The crowd will know you before the bell.', effects: [{ op: 'meter', id: 'fame', amount: 6 }, { op: 'meter', id: 'prestige', amount: 1 }] }],
      },
      {
        text: 'Sound out the other entrants', check: { dc: 16, using: [{ attr: 'intellect' }, { attr: 'charisma' }], label: 'arena_scout' },
        outcomes: {
          success: [{ text: 'You learn who drinks, who limps and who is carrying a grudge.', effects: [rumor('dame_corvina_vale'), rumor('ysolde_the_red_queen'), rumor('kesh_stormcaller')] }],
          fail: [{ text: 'Ysolde\'s people catch you at it and make sure you hear about it.', effects: [{ op: 'meter', id: 'honor', amount: -1 }] }],
        },
      },
      { text: 'Tournaments are for nobles', outcomes: [{ text: 'You let the herald\'s voice fade behind you.', effects: [] }] },
    ],
  },
  {
    id: 'arena_challenger_ysolde', title: 'The Red Queen\'s Offer', kind: 'arena', decks: ['aldermere'], once: true,
    cond: { service: 'grand_arena', arenaBracket: { min: 'gold' } },
    text: 'Ysolde the Red Queen meets you in the armory, hammer across her knees. "Valdris has held that title too long. I need to know where he is weak. You fight him before I do. Share what you learn, and I share what I know."',
    choices: [
      {
        text: 'Trade what you know', outcomes: [{ text: 'An hour of plain talk between two professionals. You both leave knowing more.', effects: [rumor('valdris_unbroken'), rumor('ysolde_the_red_queen'), { op: 'meter', id: 'honor', amount: -1 }] }],
      },
      {
        text: 'Spar with her instead, to learn her rhythm', cost: [{ op: 'time', slots: 1 }],
        outcomes: [{ text: 'A blunt hammer, a blunt sword, no crowd.', effects: [{ op: 'combat', enemy: 'ysolde_the_red_queen', context: 'arena', onWin: [{ op: 'meter', id: 'fame', amount: 8 }, rumor('ysolde_the_red_queen')], onLose: [{ op: 'martialXp', amount: 6, source: 'sparring' }] }] }],
      },
      {
        text: 'Refuse. Valdris has been fair to you', outcomes: [{ text: '"Honor," she sighs. "It never pays the forge bills." But she respects it.', effects: [{ op: 'meter', id: 'honor', amount: 3 }] }],
      },
    ],
  },
  {
    id: 'arena_undead_promoter', title: 'A Contract Written in Bone', kind: 'arena', decks: ['duskhallow'], cooldown: 10,
    cond: { service: 'arena' },
    text: 'A wight in a promoter\'s silks offers you a slate. "One bout in the bone-pit, living one. The dead pay well to watch the living bleed. We do not require you to die. We merely hope."',
    choices: [
      {
        text: 'Fight a grave ghoul to the death for the purse', cost: [{ op: 'time', slots: 1 }],
        outcomes: [{ text: 'The pit gate rises. The ghoul is very hungry.', effects: [{ op: 'combat', enemy: 'grave_ghoul', context: 'arena', deadly: true, onWin: [{ op: 'gold', amount: 45, scale: true }, { op: 'meter', id: 'fame', amount: 4 }, { op: 'meter', id: 'reputation', key: 'underworld', amount: 3 }] }] }],
      },
      {
        text: 'Fight Marrow, non-lethally, for a smaller purse', cost: [{ op: 'time', slots: 1 }],
        outcomes: [{ text: 'Marrow grins with too many teeth.', effects: [{ op: 'combat', enemy: 'marrow', context: 'arena', onWin: [{ op: 'gold', amount: 25, scale: true }, { op: 'meter', id: 'fame', amount: 3 }], onLose: [{ op: 'res', id: 'sanity', amount: -5 }] }] }],
      },
      {
        text: 'Negotiate a seat in the promoter\'s box instead', check: { dc: 16, using: [{ attr: 'charisma' }, { meter: 'reputation', key: 'underworld', per: 0.1 }], label: 'persuade' },
        outcomes: {
          success: [{ text: 'You watch from the dead\'s best seats, and learn whom they favor.', effects: [rumor('marrow'), rumor('sir_ashgrave'), { op: 'meter', id: 'reputation', key: 'underworld', amount: 2 }] }],
          fail: [{ text: 'He takes offense. In the Underworld, that is noted.', effects: [{ op: 'meter', id: 'reputation', key: 'underworld', amount: -2 }] }],
        },
      },
      { text: 'Decline', outcomes: [{ text: '"Another time." He has eternity.', effects: [] }] },
    ],
  },

  // ================================================================== deck: arena_suspicion
  {
    id: 'arena_sus_enforcers', title: 'The House Wants a Word', kind: 'crime', decks: ['arena_suspicion'], cooldown: 4,
    text: 'Two broad men in house livery block the exit of the betting hall. "The Master of Wagers would like to understand your luck. This way."',
    choices: [
      {
        text: 'Go with them and explain honestly', check: { dc: 16, using: [{ attr: 'charisma' }, { meter: 'honor', per: 0.1 }], label: 'persuade' },
        outcomes: {
          success: [{ text: 'The Master of Wagers decides you are lucky, not crooked. For now.', effects: [{ op: 'meter', id: 'honor', amount: 1 }] }],
          partial: [{ text: 'He is not convinced. You leave a "goodwill deposit" with the house.', effects: [{ op: 'pay', amount: 40, allowDebt: true }] }],
          fail: [{ text: 'They throw you into the street and put your name in the house book.', effects: [{ op: 'res', id: 'health', amount: -10 }, { op: 'meter', id: 'fame', amount: -3 }, { op: 'flag', id: 'arena_house_watch' }] }],
        },
      },
      {
        text: 'Grease their palms on the way', cost: [{ op: 'gold', amount: -30 }], enable: { gold: { min: 30 } }, hint: '30 gold',
        outcomes: [{ text: 'They escort you right back out of the side door. "You were never here."', effects: [{ op: 'meter', id: 'honor', amount: -2 }] }],
      },
      {
        text: 'Refuse, and fight your way out', outcomes: [{ text: 'They reach for clubs.', effects: [{ op: 'combat', enemy: 'town_guard', context: 'brawl', onWin: [{ op: 'meter', id: 'infamy', amount: 4 }, { op: 'flag', id: 'arena_house_watch' }], onLose: [{ op: 'pay', amount: 50, allowDebt: true }, { op: 'meter', id: 'fame', amount: -4 }] }] }],
      },
      {
        text: 'Cloud their memories', badge: 'Mind', show: { any: [{ school: { id: 'mind', rank: 2 } }, { school: { id: 'illusion', rank: 2 } }] }, cost: [{ op: 'res', id: 'sanity', amount: -4 }],
        outcomes: [{ text: 'They blink, confused, and wander off looking for someone else entirely.', effects: [{ op: 'res', id: 'corruption', amount: 1 }] }],
      },
    ],
  },
  {
    id: 'arena_sus_robbers', title: 'Followed From the Windows', kind: 'crime', decks: ['arena_suspicion'], cooldown: 4,
    text: 'You collected your winnings in front of half the hall. Now three shapes are following you down a dark street, and they are not hiding it.',
    choices: [
      {
        text: 'Turn and fight', outcomes: [{ text: 'Knives come out.', effects: [{ op: 'combat', enemy: 'bandit', context: 'street', onWin: [{ op: 'loot', table: 'loot_bandit' }, { op: 'meter', id: 'fame', amount: 2 }], onLose: [{ op: 'pay', amount: 60, allowDebt: false }] }] }],
      },
      {
        text: 'Lose them in the crowds', check: { dc: 16, using: [{ attr: 'agility' }, { attr: 'luck' }], label: 'escape' },
        outcomes: {
          success: [{ text: 'A market crowd, a laundry line, a back stair. Gone.', effects: [] }],
          fail: [{ text: 'They corner you in an alley. Your purse goes; your teeth stay.', effects: [{ op: 'pay', amount: 40, allowDebt: false }, { op: 'res', id: 'health', amount: -8 }] }],
        },
      },
      {
        text: 'Hand over a decoy purse', outcomes: [
          { weight: 2, text: 'They grab it and run. It held twenty gold and a lot of copper washers.', effects: [{ op: 'pay', amount: 20, allowDebt: false }] },
          { weight: 1, text: 'One of them weighs it and laughs. "Nice try." They take the real one too.', effects: [{ op: 'pay', amount: 60, allowDebt: false }, { op: 'res', id: 'health', amount: -5 }] },
        ],
      },
      {
        text: 'Whistle for your beast', badge: 'Beast', show: { beastCount: { min: 1 } },
        outcomes: [{ text: 'Something large answers from the dark. The three shapes remember urgent business elsewhere.', effects: [{ op: 'beastBond', amount: 1, beast: '*' }] }],
      },
    ],
  },
  {
    id: 'arena_sus_bookmaker', title: 'The Bookmaker\'s Proposal', kind: 'intrigue', decks: ['arena_suspicion'], cooldown: 6,
    text: 'A bookmaker with rings on every finger buys you a drink. "You have an eye, friend. The house hates that. I don\'t. Bet my money, through my windows, and we split it. Or keep beating the house until it breaks your fingers."',
    choices: [
      {
        text: 'Become his agent', outcomes: [{ text: 'A retainer, a cut, and the house stops watching you. Now he does.', effects: [{ op: 'gold', amount: 50 }, { op: 'meter', id: 'infamy', amount: 3 }, { op: 'flag', id: 'underworld_contacts' }, { op: 'flag', id: 'arena_bookie_agent' }] }],
      },
      {
        text: 'Sell him your method instead', check: { dc: 16, using: [{ attr: 'intellect' }, { attr: 'charisma' }], label: 'haggle' },
        outcomes: {
          success: [{ text: 'He pays well for a few rules of thumb. Whether they work for him is his problem.', effects: [{ op: 'gold', amount: 35 }, { op: 'meter', id: 'honor', amount: -1 }] }],
          fail: [{ text: 'He finds your method thin and your company tiresome.', effects: [] }],
        },
      },
      {
        text: 'Report him to the house to clear your name', outcomes: [
          { weight: 2, text: 'The house takes him away and stops looking at you.', effects: [{ op: 'meter', id: 'honor', amount: 2 }, { op: 'flag', id: 'arena_bookie_grudge' }] },
          { weight: 1, text: 'The house takes him away and keeps looking at you anyway.', effects: [{ op: 'flag', id: 'arena_bookie_grudge' }] },
        ],
      },
      { text: 'Drink up and say nothing', outcomes: [{ text: 'He sighs. "Your fingers, your choice."', effects: [] }] },
    ],
  },
  {
    id: 'arena_sus_audit', title: 'The Wager Audit', kind: 'intrigue', decks: ['arena_suspicion'], cooldown: 6,
    text: 'A clerk of the Colosseum presents a writ: all your slips from the last year, to be examined for irregularities. He has a ledger and a guard and nothing else to do today.',
    choices: [
      {
        text: 'Submit the slips and sit through it', cost: [{ op: 'time', slots: 1 }], outcomes: [
          { weight: 3, text: 'Hours of dull questions. The clerk finds nothing and stamps your name clean.', effects: [{ op: 'meter', id: 'honor', amount: 1 }] },
          { weight: 1, text: 'He finds an "irregular" slip and fines you on principle.', effects: [{ op: 'pay', amount: 30, allowDebt: true }] },
        ],
      },
      {
        text: 'Lose a few slips first', check: { dc: 15, using: [{ attr: 'agility' }, { school: 'illusion' }], label: 'deceive' },
        outcomes: {
          success: [{ text: 'The ledger has gaps where your luckiest nights were.', effects: [{ op: 'meter', id: 'morality', amount: -1 }] }],
          fail: [{ text: 'Caught destroying evidence. The fine is heavy and the gossip worse.', effects: [{ op: 'pay', amount: 60, allowDebt: true }, { op: 'meter', id: 'infamy', amount: 4 }, { op: 'meter', id: 'fame', amount: -3 }] }],
        },
      },
      {
        text: 'Invoke a noble friend', badge: 'Influence', show: { meter: { id: 'influence', min: 10 } }, cost: [{ op: 'meter', id: 'influence', amount: -10 }],
        outcomes: [{ text: 'The writ is withdrawn with apologies. Favors spent are favors gone.', effects: [] }],
      },
    ],
  },
  {
    id: 'arena_sus_poisoned_cup', title: 'A Bitter Cup', kind: 'trap', decks: ['arena_suspicion'], cooldown: 8,
    text: 'The house sends a cup of wine "with compliments" to your table. It smells faintly of almonds. Around the room, nobody is quite looking at you.',
    choices: [
      {
        text: 'Pour it out and leave', outcomes: [{ text: 'The message was received. You do not linger.', effects: [{ op: 'res', id: 'stamina', amount: -3 }] }],
      },
      {
        text: 'Identify the poison', badge: 'Alchemy', show: { alchemyRank: { min: 1 } }, check: { dc: 14, using: [{ alchemy: true }, { attr: 'intellect' }], label: 'alchemy' },
        outcomes: {
          success: [{ text: 'Nightshade, a warning dose. You bottle the rest. It may be useful.', effects: [{ op: 'item', id: 'nightshade_vial' }] }],
          fail: [{ text: 'You sniff too deeply and the room spins.', effects: [{ op: 'res', id: 'health', amount: -6 }, { op: 'res', id: 'toxicity', amount: 5 }] }],
        },
      },
      {
        text: 'Drink it to show you are not afraid', check: { dc: 18, using: [{ attr: 'willpower' }, { attr: 'might' }], label: 'endure' },
        outcomes: {
          success: [{ text: 'You drain it, smile, and order another. The room goes very quiet. Then it applauds.', effects: [{ op: 'res', id: 'health', amount: -8 }, { op: 'meter', id: 'fame', amount: 6 }] }],
          fail: [{ text: 'You make it to the door before your knees go.', effects: [{ op: 'res', id: 'health', amount: -20 }, { op: 'res', id: 'toxicity', amount: 10 }, { op: 'meter', id: 'fame', amount: 2 }] }],
        },
      },
      {
        text: 'Purify it and drink', badge: 'Purify', show: { spell: 'tag:purify' }, cost: [{ op: 'res', id: 'stamina', amount: -4 }],
        outcomes: [{ text: 'The wine clears in your hand. You drink to the house\'s health.', effects: [{ op: 'meter', id: 'fame', amount: 3 }] }],
      },
    ],
  },
]);
