import { content } from '../../schemas';
import { hiddenDeed } from '../../standing/witness';
import {
  gold, rep, crown, dawn, fame, honor, infamy, prestige, influence, morality, piety, hp, stam, sanity, time, flag, item,
  potion, loot, rel, meet, injury, chain, encounter, fight, chance, schoolXp, CHA, INT, AGI, MIG, WIL, LUCK, FIGHT, SNEAK, LOCKS,
  TALK, COURT, ARCANA, BREW, FORGE, TAME,
} from './hl_events_kit';

/** Aldermere, the royal capital (deck `aldermere`): 25+ events — court, colosseum, guilds, crime, one per core class. */
export default content('event', [
  // ------------------------------------------------------------ crime & streets
  {
    id: 'hl_al_cutpurse', title: 'Light Fingers in Coronation Square', kind: 'crime', decks: ['aldermere'],
    text: 'A tug at your belt, a flash of a grey sleeve, and your purse is running away through the crowd at the fountain.',
    choices: [
      {
        text: 'Give chase through the crowd', check: { dc: 14, using: AGI },
        outcomes: {
          success: [{ text: 'You corner the thief in a fish-stall alley. He drops the purse and bolts.', effects: [stam(-6)] }],
          partial: [{ text: 'You catch him, and he pulls a knife.', effects: [stam(-6), fight('cutpurse', [], [gold(-12)])] }],
          fail: [{ text: 'He is gone. So are twelve of your coins.', effects: [gold(-12), stam(-6)] }],
        },
      },
      { text: 'Shout for the watch', outcomes: [
        { weight: 1, text: 'Two guards tackle the boy. You get your purse back, minus a "finder\'s fee".', effects: [gold(-4), crown(1)] },
        { weight: 1, text: 'The watch is busy elsewhere. Your purse is not coming back.', effects: [gold(-12)] },
      ] },
      {
        text: 'Make the hand-sign the Gutterward uses', badge: 'Shadowhand', show: { guild: { id: 'shadowhand' } },
        outcomes: [{ text: 'The thief stops, pales, and hands the purse back with a bow. Professional courtesy.', effects: [infamy(1)] }],
      },
      { text: 'Let it go; it is only coin', outcomes: [{ text: 'You shrug. The city takes its toll one way or another.', effects: [gold(-12), sanity(2)] }] },
    ],
  },
  {
    id: 'hl_al_fence', title: 'Tallow\'s Bargain Bin', kind: 'crime', decks: ['aldermere'], npc: { id: 'hl_fence_tallow' },
    text: 'Under a bridge in the Gutterward, Tallow spreads a velvet cloth: a silver ring, a set of picks, a nobleman\'s seal. "All honest goods, friend. Honestly stolen."',
    choices: [
      { text: 'Buy the silver ring cheap (15 gold)', cost: [gold(-15)], outcomes: [{ text: 'It still has a name engraved inside. You turn it outward.', effects: [item('silver_ring'), meet('$npc'), ...hiddenDeed(-4, 0.2, { infamy: 2 })] }] },
      { text: 'Buy a set of lockpicks (20 gold)', cost: [gold(-20)], outcomes: [{ text: '"Oiled and quiet. Don\'t say where you got them."', effects: [item('lockpicks'), meet('$npc'), rel('$npc', 4)] }] },
      {
        text: 'Ask whose seal that is', check: { dc: 16, using: TALK },
        outcomes: {
          success: [{ text: 'Tallow grins: "Duchess Corve\'s steward lost it at dice." A useful thing to know.', effects: [flag('hl_knows_corve_seal'), influence(3), meet('$npc')] }],
          fail: [{ text: '"Curious types don\'t last long down here." The cloth folds up and Tallow is gone.', effects: [rel('$npc', -4)] }],
        },
      },
      { text: 'Report the fence to the watch', outcomes: [
        { weight: 2, text: 'The watch raids the bridge. Tallow escapes, and will remember your face.', effects: [crown(2), honor(2), rel('hl_fence_tallow', -20)] },
        { weight: 1, text: 'The sergeant takes Tallow\'s bribe in front of you. Nothing happens, except that Tallow now hates you.', effects: [rel('hl_fence_tallow', -20)] },
      ] },
    ],
  },
  {
    id: 'hl_al_salt_riot', title: 'The Salt Tax Riot', kind: 'intrigue', decks: ['aldermere'], rarity: 'uncommon',
    text: 'A new tax on salt has the Gutterward in the streets. Barrels burn by the Customs House, and a line of pikes forms at the end of Tallow Lane.',
    choices: [
      { text: 'Stand with the crowd', outcomes: [
        { weight: 2, text: 'You help hold the barricade until the pikes withdraw. The poor quarter will not forget.', effects: [rep(5), crown(-6), honor(1), hp(-5)] },
        { weight: 1, text: 'The pikes charge. You drag a baker out from under the hooves and take a blow for it.', effects: [rep(6), crown(-6), hp(-12), morality(3)] },
      ] },
      { text: 'Help the watch restore order', check: { dc: 14, using: FIGHT },
        outcomes: {
          success: [{ text: 'You break the barricade with minimal blood. The captain notes your name.', effects: [crown(6), rep(-4), rel('hl_captain_brannoch', 6)] }],
          fail: [{ text: 'A thrown cobble finds your temple.', effects: [crown(3), rep(-4), injury('concussion')] }],
        },
      },
      { text: 'Calm the crowd with a speech', check: { dc: 18, using: TALK },
        outcomes: {
          success: [{ text: 'You promise to carry their grievance to court, and they believe you. Now you must.', effects: [rep(6), crown(2), fame(3), flag('hl_salt_promise')] }],
          fail: [{ text: 'Someone throws a cabbage. Then a brick.', effects: [hp(-6), fame(-1)] }],
        },
      },
      { text: 'Slip into the abandoned Customs House', outcomes: [{ text: 'Strongboxes stand open in the chaos. Your pockets grow heavy.', effects: [gold(35), ...hiddenDeed(-10, 0.3, { infamy: 6, reputation: -6 })] }] },
    ],
  },
  {
    id: 'hl_al_sewer_rats', title: 'Something in the Undercroft Drains', kind: 'combat', decks: ['aldermere'],
    text: 'A grate in Tanner\'s Row has been chewed through from below. The tanners pay in coin and in the promise of never smelling them again.',
    choices: [
      { text: 'Go down with a torch', show: { item: 'torch' }, cost: [item('torch', -1)], outcomes: [{ text: 'The torchlight sends most of them scattering. The biggest stays.', effects: [fight('giant_rat', [gold(12), rep(1)], [])] }] },
      { text: 'Go down in the dark', outcomes: [{ text: 'You hear them before you see them. You never quite see them.', effects: [sanity(-4), fight('giant_rat', [gold(12), rep(1)], [injury('poisoned_blood')])] }] },
      { text: 'Send your beast into the pipes', badge: 'Beast', show: { beastCount: { min: 1 } }, outcomes: [{ text: 'A furious squealing, then quiet. Your companion comes back filthy and proud.', effects: [gold(10), { op: 'beastBond', amount: 8 }, time(1)] }] },
      { text: 'Refuse; that is guild work', outcomes: [{ text: 'The tanners grumble and post a notice at the Adventurers\' Guild.', effects: [{ op: 'offerContract', contract: 'hl_c_sewer_hunt' }] }] },
    ],
  },
  // ------------------------------------------------------------ court & intrigue
  {
    id: 'hl_al_sealed_note', title: 'A Note Passed at the Gala', kind: 'intrigue', decks: ['aldermere'], cond: { any: [{ meter: { id: 'prestige', min: 20 } }, { meter: { id: 'social_class', min: 3 } }] },
    text: 'At a garden gala in the Lindenmark, a footman in Corve livery presses a sealed note into your hand. "For the Lord Chancellor\'s secretary. No one else." Then he melts away.',
    choices: [
      { text: 'Deliver it as asked', outcomes: [
        { weight: 3, text: 'The secretary reads it, burns it, and pays you for your discretion.', effects: [gold(20), influence(4), rel('hl_duchess_maelis', 6)] },
        { weight: 1, text: 'The secretary is arrested an hour later. Someone saw you with him.', effects: [crown(-8), infamy(4), rel('hl_duchess_maelis', 6)] },
      ] },
      { text: 'Take it to the Chancellor himself', outcomes: [{ text: 'Orrin Vale reads it twice, very still. "You have done the crown a service. And made an enemy."', effects: [crown(8), influence(6), rel('hl_chancellor_orrin', 10), rel('hl_duchess_maelis', -15)] }] },
      {
        text: 'Steam the seal open', check: { dc: 16, using: [{ attr: 'agility' }, { attr: 'intellect' }] },
        outcomes: {
          success: [{ text: 'It names a cellar in Millbrook and a date. You reseal it cleanly; now you know something.', effects: [flag('hl_knows_cellar'), influence(4)] }],
          fail: [{ text: 'The wax smears. You cannot deliver it now, and the Duchess will hear why.', effects: [rel('hl_duchess_maelis', -10)] }],
        },
      },
      { text: 'Read it with an unseen eye', badge: 'Divination', show: { spell: 'tag:scry' }, outcomes: [{ text: 'You read the letter through the wax without breaking it, then deliver it untouched.', effects: [flag('hl_knows_cellar'), influence(6), rel('hl_duchess_maelis', 6), { op: 'schoolXp', school: 'divination', amount: 10 }] }] },
      { text: 'Drop it in a fountain', outcomes: [{ text: 'Some games are not worth sitting at.', effects: [honor(1)] }] },
    ],
  },
  {
    id: 'hl_al_petition_day', title: 'Petition Day at the Sunlit Hall', kind: 'intrigue', decks: ['aldermere'], cooldown: 6,
    text: 'Once a season the throne hears petitions. The queue runs out of the Sunlit Hall and down the Processional. A clerk asks your business.',
    choices: [
      { text: 'Wait your turn and petition for a royal favour', cost: [time(2)], check: { dc: 16, using: COURT },
        outcomes: {
          crit: [{ text: 'The throne is amused by you. A purse and a writ of royal favour.', effects: [gold(40), influence(10), crown(5)] }],
          success: [{ text: 'A small grant, coolly given. It is a start.', effects: [gold(15), influence(5), crown(2)] }],
          fail: [{ text: 'The chamberlain cuts you off mid-sentence. Next.', effects: [prestige(-2)] }],
        },
      },
      { text: 'Speak for the salt rioters', show: { flag: 'hl_salt_promise' }, badge: 'Promise', cost: [time(2)], check: { dc: 18, using: COURT },
        outcomes: {
          success: [{ text: 'The tax is "reviewed". In Aldermere that means halved. The Gutterward cheers your name.', effects: [rep(10), fame(6), honor(4), { op: 'unflag', id: 'hl_salt_promise' }, crown(-2)] }],
          fail: [{ text: 'You are heard and dismissed. You kept your word; it was not enough.', effects: [honor(3), rep(2), { op: 'unflag', id: 'hl_salt_promise' }] }],
        },
      },
      { text: 'Pay a clerk to move you up the queue (10 gold)', cost: [gold(-10)], outcomes: [{ text: 'You are heard before lunch. The favour is small and the clerk winks.', effects: [influence(3), honor(-1)] }] },
      { text: 'Kneel and swear your sword to the crown', show: { nobleRank: { min: 'knight' } }, badge: 'Knight', cost: [time(1)], outcomes: [{ text: 'Your oath rings in the hall. Old knights nod. You will be called on.', effects: [crown(8), honor(4), prestige(5)] }] },
    ],
  },
  {
    id: 'hl_al_chancellor_offer', title: 'The Chancellor\'s Errand', kind: 'intrigue', decks: ['aldermere'], npc: { id: 'hl_chancellor_orrin' },
    cond: { meter: { id: 'fame', min: 30 } },
    text: 'Lord Chancellor Orrin Vale receives you among maps and cold tea. "A magistrate in Millbrook is skimming the grain levy. I want him frightened, not dead. Discreetly."',
    choices: [
      { text: 'Frighten him with words', cost: [time(2)], check: { dc: 16, using: [{ attr: 'charisma' }, { meter: 'infamy', per: 0.15 }] },
        outcomes: {
          success: [{ text: 'The magistrate repays the levy in a week. Orrin sends a curt note of thanks and a fat purse.', effects: [gold(35), influence(5), rel('$npc', 10)] }],
          fail: [{ text: 'The magistrate runs to the Duchess. Orrin is displeased.', effects: [rel('$npc', -8), rel('hl_duchess_maelis', -4)] }],
        },
      },
      { text: 'Frighten him with a little fire', badge: 'Magic', show: { anySchool: { rank: 2 } }, cost: [time(1)], outcomes: [{ text: 'His curtains catch, just a little. He repays everything by morning.', effects: [gold(35), rel('$npc', 12), ...hiddenDeed(-4, 0.2, { infamy: 3 })] }] },
      { text: 'Refuse; you are no one\'s bully', outcomes: [{ text: '"Principles," Orrin sighs. "So expensive." He does not ask again soon.', effects: [honor(3), rel('$npc', -6)] }] },
      { text: 'Warn the magistrate instead, for a fee', outcomes: [{ text: 'He pays well. Orrin will learn of it eventually; men like Orrin always do.', effects: [gold(25), ...hiddenDeed(-6, 0.4, { honor: -5 }), rel('$npc', -2)] }] },
    ],
  },
  {
    id: 'hl_al_rooftop_blade', title: 'A Blade on the Rooftops', kind: 'intrigue', decks: ['aldermere'], rarity: 'rare',
    cond: { any: [{ meter: { id: 'fame', min: 80 } }, { nobleRank: { min: 'knight' } }] },
    text: 'Walking home past the Corve townhouse, you see a black shape crouched on the eaves above the Duchess\'s window. Steel catches the moon.',
    choices: [
      { text: 'Climb and confront the assassin', outcomes: [{ text: 'The killer turns on you with practiced speed.', effects: [fight('assassin', [fame(10), rel('hl_duchess_maelis', 20), prestige(6)], [rel('hl_duchess_maelis', 4)])] }] },
      { text: 'Raise the alarm', outcomes: [{ text: 'Shutters slam, guards pour out, the shape vanishes. The Duchess lives, and owes you something.', effects: [rel('hl_duchess_maelis', 10), crown(2)] }] },
      { text: 'Ward the window from the street', badge: 'Warding', show: { spell: 'tag:ward' }, outcomes: [{ text: 'A pale sigil blooms on the glass. The blade skitters off it. The assassin flees and so do you.', effects: [rel('hl_duchess_maelis', 14), { op: 'schoolXp', school: 'warding', amount: 12 }] }] },
      { text: 'Keep walking. Not your quarrel.', outcomes: [
        { weight: 1, text: 'In the morning the Duchess is alive; her maid is not.', effects: [sanity(-3), morality(-2)] },
        { weight: 1, text: 'In the morning the court is in mourning colours. The Chancellor looks rested.', effects: [sanity(-3), morality(-3), flag('hl_duchess_dead')] },
      ] },
    ],
  },
  {
    id: 'hl_al_ruined_baronet', title: 'A Gentleman Down on His Luck', kind: 'social', decks: ['aldermere'],
    text: 'A baronet in a mended coat sits outside a moneylender\'s with a long box on his knees. "My grandfather\'s blade. Seventy gold, and you\'ll never see a finer."',
    choices: [
      { text: 'Buy the sword (70 gold)', cost: [gold(-70)], outcomes: [{ text: 'Good steel, honestly made. He weeps a little, and thanks you.', effects: [{ op: 'weapon', id: 'steel_sword' }, prestige(1)] }] },
      { text: 'Lend him 30 gold and let him keep it', cost: [gold(-30)], outcomes: [
        { weight: 2, text: 'He repays you a year later with interest and a seat at his table. A friend at court.', effects: [{ op: 'schedule', event: 'hl_al_baronet_repays', inSeasons: 4 }, honor(2), morality(3)] },
        { weight: 1, text: 'You never see him again. Gambling debts eat men whole.', effects: [morality(2)] },
      ] },
      { text: 'Haggle hard', check: { dc: 14, using: CHA },
        outcomes: {
          success: [{ text: 'Forty-five gold. He hates you, but he takes it.', effects: [gold(-45), { op: 'weapon', id: 'steel_sword' }, honor(-1)] }],
          fail: [{ text: '"I am poor, sir, not desperate." He walks off with his box.', effects: [] }],
        },
      },
      { text: 'Judge the blade first', badge: 'Smith', show: { class: 'blacksmith' }, outcomes: [{ text: 'A flaw near the tang; it will snap within a season. You tell him so. He is grateful, and ashamed.', effects: [{ op: 'smithXp', amount: 10 }, honor(2), rep(1)] }] },
    ],
  },
  {
    id: 'hl_al_baronet_repays', title: 'A Debt Remembered', kind: 'relationship', decks: ['hl_scheduled'], once: true,
    text: 'The baronet you helped finds you, in a coat that is no longer mended. He presses a purse into your hand and an invitation into the other.',
    choices: [
      { text: 'Accept both gratefully', outcomes: [{ text: 'Forty gold and a door into the minor nobility.', effects: [gold(40), prestige(5), influence(4)] }] },
      { text: 'Take only the invitation', outcomes: [{ text: '"You are a strange one." He likes you more for it.', effects: [prestige(5), influence(6), honor(2)] }] },
    ],
  },
  {
    id: 'hl_al_gala', title: 'A Gala at the Lindenmark', kind: 'social', decks: ['aldermere'], cond: { meter: { id: 'social_class', min: 3 } },
    text: 'Chandeliers, string quartets, and three hundred people pretending not to watch each other. A gala is a battlefield where nobody draws steel.',
    choices: [
      { text: 'Work the room', cost: [time(1)], check: { dc: 16, using: TALK },
        outcomes: {
          success: [{ text: 'By midnight, two lords know your name and one owes you a favour.', effects: [prestige(6), influence(5)] }],
          fail: [{ text: 'You spill wine on a marquess. It will be told for years.', effects: [prestige(-4)] }],
        },
      },
      { text: 'Gift the host a fine bottle', show: { item: 'fine_wine' }, cost: [item('fine_wine', -1)], outcomes: [{ text: 'The host toasts you before the room. Exactly the right gesture.', effects: [prestige(8), influence(3)] }] },
      { text: 'Listen for secrets by the punch bowl', check: { dc: 14, using: [{ attr: 'intellect' }, { attr: 'luck' }] },
        outcomes: {
          success: [{ text: 'You learn which houses are short of coin and which are short of patience.', effects: [influence(6)] }],
          fail: [{ text: 'You learn a great deal about a viscount\'s gout.', effects: [] }],
        },
      },
      { text: 'Perform a small marvel for the guests', badge: 'Illusion', show: { any: [{ school: { id: 'illusion', rank: 1 } }, { school: { id: 'light', rank: 1 } }] }, outcomes: [{ text: 'Glass birds of light circle the chandeliers. You are the talk of the season.', effects: [prestige(10), fame(4), { op: 'schoolXp', school: '*', amount: 8 }] }] },
      { text: 'Leave early; the price of staying is too high', outcomes: [{ text: 'You save your coin and your dignity, and lose a little standing.', effects: [prestige(-1), sanity(3)] }] },
    ],
  },
  {
    id: 'hl_al_court_seat', title: 'A Vacant Seat in the Privy Council', kind: 'intrigue', decks: ['aldermere', 'court'], rarity: 'rare', cond: { nobleRank: { min: 'baron' } },
    text: 'Old Lord Harth has died, and his council seat stands empty. Chancellor Vale and Duchess Corve each want their own creature in it. Both have sent you wine.',
    choices: [
      { text: 'Back the Chancellor\'s man', outcomes: [{ text: 'Vale\'s candidate wins. The crown\'s ministers will remember who counted votes.', effects: [rel('hl_chancellor_orrin', 12), rel('hl_duchess_maelis', -12), crown(5), influence(8)] }] },
      { text: 'Back the Duchess\'s man', outcomes: [{ text: 'Corve\'s candidate wins. The old guard is furious; the young lords cheer.', effects: [rel('hl_duchess_maelis', 12), rel('hl_chancellor_orrin', -12), influence(8), crown(-2)] }] },
      { text: 'Seek the seat yourself', cost: [{ op: 'meter', id: 'influence', amount: -30 }], enable: { meter: { id: 'influence', min: 30 } }, hint: 'Needs 30 Influence', check: { dc: 20, using: COURT },
        outcomes: {
          success: [{ text: 'Both factions underestimated you. You take the seat, and the stipend.', effects: [prestige(20), crown(6), flag('hl_privy_council'), rel('hl_chancellor_orrin', -8), rel('hl_duchess_maelis', -8)] }],
          fail: [{ text: 'You split the vote and both factions blame you.', effects: [prestige(-6), rel('hl_chancellor_orrin', -10), rel('hl_duchess_maelis', -10)] }],
        },
      },
      { text: 'Abstain and drink both wines', outcomes: [{ text: 'Neutral, and nearly forgotten. The wine was very good.', effects: [influence(-2), sanity(2)] }] },
    ],
  },
  // ------------------------------------------------------------ colosseum
  {
    id: 'hl_al_colosseum_scout', title: 'The Talent Scout of the Grand Colosseum', kind: 'arena', decks: ['aldermere'], npc: { id: 'hl_arena_master_dov' },
    cond: { not: { arenaBracket: {} } },
    text: 'Dov Harrowgate, a scarred old gladiator with a ledger, watches you cross the plaza. "You walk like you can take a hit. The Bronze sands always need fresh blood."',
    choices: [
      { text: 'Sign the bronze roll', outcomes: [{ text: 'Your name goes in the ledger. The crowd does not know it yet.', effects: [{ op: 'arenaInvite', bracket: 'bronze' }, meet('$npc')] }] },
      { text: 'Show him, right here', check: { dc: 14, using: FIGHT },
        outcomes: {
          success: [{ text: 'You put his sparring boy on the cobbles. Dov laughs and writes your name in big letters.', effects: [{ op: 'arenaInvite', bracket: 'bronze' }, fame(3), rel('$npc', 8), meet('$npc')] }],
          fail: [{ text: 'The sparring boy puts YOU on the cobbles. "Come back when you\'ve eaten," says Dov.', effects: [hp(-6), meet('$npc')] }],
        },
      },
      { text: 'Offer your beast for the pits instead', badge: 'Beast', show: { beastCount: { min: 1 } }, outcomes: [{ text: '"Beasts draw a different crowd. Richer." He signs you for the pits.', effects: [{ op: 'arenaInvite', bracket: 'bronze' }, rel('$npc', 4), meet('$npc')] }] },
      { text: 'Decline. Blood for coin is not your trade.', outcomes: [{ text: '"They all say that," Dov says. "Until rent day."', effects: [honor(1)] }] },
    ],
  },
  {
    id: 'hl_al_bookmaker', title: 'A Sure Thing', kind: 'arena', decks: ['aldermere'],
    text: 'Outside the Colosseum gates a bookmaker in a peacock hat hisses at you. "Tip for the afternoon card, friend. Ten gold. Fixed, guaranteed, never fails."',
    choices: [
      { text: 'Buy the tip and bet on it (10 gold + 20 stake)', cost: [gold(-30)], outcomes: [
        { weight: 1, text: 'The tip is real. Your stake comes back fourfold, and you feel dirty about it.', effects: [gold(80), honor(-2)] },
        { weight: 3, text: 'The "sure thing" is carried off on a stretcher in the first round.', effects: [] },
      ] },
      { text: 'Look into his eyes with a seer\'s sight', badge: 'Divination', show: { school: { id: 'divination', rank: 2 } }, outcomes: [{ text: 'You see the con plainly: he sells a different "sure thing" to every mark. You tell the house.', effects: [gold(10), { op: 'schoolXp', school: 'divination', amount: 8 }, honor(1)] }] },
      { text: 'Have your beast sniff him out', badge: 'Beast', show: { beast: { ability: 'detect_lies' } }, outcomes: [{ text: 'Your companion growls the moment he opens his mouth. He backs away fast.', effects: [{ op: 'beastBond', amount: 6 }] }] },
      { text: 'Walk on', outcomes: [{ text: 'The peacock hat bobs away toward the next mark.', effects: [] }] },
    ],
  },
  {
    id: 'hl_al_tournament_heralds', title: 'Heralds of the Royal Tournament', kind: 'arena', decks: ['aldermere'], cond: { season: ['spring', 'summer'] },
    text: 'Trumpets on the Processional. Heralds in sun-gold tabards announce the summer Royal Tournament: three rounds before the throne, and a knighthood for a worthy commoner who wins.',
    choices: [
      { text: 'Seek a silver-bracket invitation', enable: { meter: { id: 'fame', min: 60 } }, hint: 'Needs 60 Fame', check: { dc: 16, using: TALK },
        outcomes: {
          success: [{ text: 'The marshal remembers your bouts. You are moved up to the silver sands.', effects: [{ op: 'arenaInvite', bracket: 'silver' }, fame(4)] }],
          fail: [{ text: '"Win more first," says the marshal, not unkindly.', effects: [] }],
        },
      },
      { text: 'Buy a squire\'s seat near the royal box (25 gold)', cost: [gold(-25)], outcomes: [{ text: 'You watch the best fighters in the realm up close, and learn.', effects: [{ op: 'martialXp', amount: 15 }, prestige(2), time(1)] }] },
      { text: 'Train hard for next year', cost: [stam(-15), time(1)], outcomes: [{ text: 'Sweat in the practice yards beside hopefuls from every province.', effects: [{ op: 'martialXp', amount: 20 }, { op: 'styleXp', style: '*', amount: 10 }] }] },
      { text: 'Ignore the trumpets', outcomes: [{ text: 'There are other ways to be remembered.', effects: [] }] },
    ],
  },
  // ------------------------------------------------------------ guilds & academy
  {
    id: 'hl_al_dawn_recruiters', title: 'The Order of Dawn Recruits', kind: 'guild', decks: ['aldermere'], npc: { id: 'hl_dame_sorrel' },
    text: 'On the steps of the Dawnspire chapterhouse, Dame Annick Sorrel watches a line of hopefuls. She stops you with a gauntleted hand. "You. What would you die for?"',
    choices: [
      { text: '"The innocent."', show: { meter: { id: 'honor', min: 10 } }, outcomes: [{ text: '"Good answer. Mean it." She enters your name for the Order\'s trial.', effects: [dawn(6), rel('$npc', 8), meet('$npc'), flag('hl_dawn_noticed')] }] },
      { text: 'Join the Order now', show: { not: { guild: {} } }, enable: { meter: { id: 'honor', min: 0 } }, hint: 'Honor too low', cost: [gold(-20)], outcomes: [{ text: 'You kneel in the cold chapel and rise a Dawn initiate.', effects: [{ op: 'joinGuild', guild: 'order_of_dawn' }, dawn(8), piety(4), meet('$npc')] }] },
      { text: '"Nothing. I intend to live."', outcomes: [{ text: 'She laughs, which you did not expect. "Honest, at least."', effects: [rel('$npc', 2), meet('$npc')] }] },
      { text: 'Spar with her for the crowd', check: { dc: 18, using: [{ martial: true }, { style: 'iron_mountain' }, { style: 'flowing_river' }, { attr: 'might' }] },
        outcomes: {
          success: [{ text: 'You hold her for a full minute. The crowd roars; Sorrel salutes.', effects: [fame(4), rel('$npc', 10), meet('$npc'), { op: 'martialXp', amount: 15, source: 'spar' }] }],
          fail: [{ text: 'She disarms you in three moves. "Again, in a year."', effects: [hp(-5), meet('$npc'), { op: 'martialXp', amount: 8, source: 'spar' }] }],
        },
      },
    ],
  },
  {
    id: 'hl_al_conclave_debate', title: 'The Conclave Disputation', kind: 'guild', decks: ['aldermere'],
    text: 'The Mages\' Conclave holds an open disputation in the Amber Rotunda: can a school of magic be learned from a book alone? The floor is open to anyone brave enough.',
    choices: [
      { text: 'Argue from experience', check: { dc: 16, using: ARCANA },
        outcomes: {
          crit: [{ text: 'A standing ovation, and an invitation to join the Conclave.', effects: [prestige(8), { op: 'schoolXp', school: '*', amount: 15 }, flag('hl_conclave_invite')] }],
          success: [{ text: 'You win the room. Old magisters scribble notes.', effects: [prestige(5), { op: 'schoolXp', school: '*', amount: 10 }] }],
          fail: [{ text: 'You are politely dismantled by a ninety-year-old.', effects: [prestige(-2), { op: 'schoolXp', school: '*', amount: 4 }] }],
        },
      },
      { text: 'Join the Mages\' Conclave', show: { all: [{ not: { guild: {} } }, { anySchool: { rank: 2 } }] }, cost: [gold(-30)], outcomes: [{ text: 'Your name is inked in the Conclave rolls in silver ink.', effects: [{ op: 'joinGuild', guild: 'mages_conclave' }, prestige(3)] }] },
      { text: 'Sell an old tome to a collector', show: { item: 'old_tome' }, cost: [item('old_tome', -1)], outcomes: [{ text: 'A magister pays far above market.', effects: [gold(45)] }] },
      { text: 'Just listen from the gallery', cost: [time(1)], outcomes: [{ text: 'You learn more by watching clever people argue than from a month of reading.', effects: [{ op: 'schoolXp', school: '*', amount: 6 }, sanity(1)] }] },
    ],
  },
  {
    id: 'hl_al_guild_brawl', title: 'Brawl at the Adventurers\' Board', kind: 'guild', decks: ['aldermere'],
    text: 'Two crews of the Adventurers\' Guild are fighting over the same notice: a well-paid hunt. Fists are flying and a halberd is being considered.',
    choices: [
      { text: 'Break it up', check: { dc: 14, using: [{ attr: 'might' }, { martial: true }, { techniqueTag: 'intimidate' } as never].filter(Boolean) as never },
        outcomes: {
          success: [{ text: 'Both crews back down, and the guildmaster offers you the hunt instead.', effects: [{ op: 'offerContract', contract: 'hl_c_sewer_hunt' }, fame(2)] }],
          fail: [{ text: 'You take a halberd shaft to the ribs from both sides.', effects: [injury('cracked_ribs')] }],
        },
      },
      { text: 'Join the Adventurers\' Guild while they\'re distracted', show: { not: { guild: {} } }, cost: [gold(-15)], outcomes: [{ text: 'The clerk stamps your token without looking up.', effects: [{ op: 'joinGuild', guild: 'adventurers_guild' }, item('guild_token')] }] },
      { text: 'Steal the notice off the board', check: { dc: 12, using: AGI },
        outcomes: {
          success: [{ text: 'While they fight, the job is yours.', effects: [{ op: 'offerContract', contract: 'hl_c_sewer_hunt' }, honor(-2)] }],
          fail: [{ text: 'Both crews stop fighting and turn to you.', effects: [hp(-10), fame(-1)] }],
        },
      },
      { text: 'Bet on the bigger crew', cost: [gold(-10)], outcomes: [
        { weight: 1, text: 'The bigger crew wins. So do you.', effects: [gold(20)] },
        { weight: 1, text: 'The smaller crew had a wizard.', effects: [] },
      ] },
    ],
  },
  // ------------------------------------------------------------ class events (one per core class)
  {
    id: 'hl_al_wizard_lecture', title: 'A Lecture at the Royal Arcanum', kind: 'class', decks: ['aldermere'], cond: { class: 'wizard' }, npc: { id: 'hl_magister_quill' },
    text: 'Magister Ottilie Quill lectures on resonance between schools in the Arcanum\'s public hall. She makes a deliberate error in the third proof and looks straight at you.',
    choices: [
      { text: 'Correct her publicly', check: { dc: 16, using: ARCANA },
        outcomes: {
          success: [{ text: '"Finally, someone awake." She offers to sponsor your entrance exam.', effects: [flag('sponsor:royal_arcanum'), rel('$npc', 10), meet('$npc'), prestige(3)] }],
          fail: [{ text: 'Your correction has its own error. The hall titters.', effects: [prestige(-3), meet('$npc'), { op: 'schoolXp', school: '*', amount: 5 }] }],
        },
      },
      { text: 'Correct her privately afterwards', cost: [time(1)], outcomes: [{ text: 'She smiles thinly. "Tact. Rarer than talent." You talk theory until the lamps gutter.', effects: [rel('$npc', 8), meet('$npc'), { op: 'schoolXp', school: '*', amount: 12, source: 'mentor' }] }] },
      { text: 'Take careful notes and say nothing', outcomes: [{ text: 'The error is a lesson in itself.', effects: [{ op: 'schoolXp', school: '*', amount: 8 }] }] },
      { text: 'Ask to read in the Arcanum stacks (15 gold)', cost: [gold(-15), time(1)], outcomes: [{ text: 'An afternoon among chained books.', effects: [{ op: 'schoolXp', school: '*', amount: 14, source: 'tome' }] }] },
    ],
  },
  {
    id: 'hl_al_alchemist_taster', title: 'The Taster Falls', kind: 'class', decks: ['aldermere'], cond: { class: 'alchemist' },
    text: 'At a guild feast, Lord Pellam\'s food taster collapses, foaming. Every eye in the hall turns to the one alchemist present. You.',
    choices: [
      { text: 'Treat the taster on the spot', check: { dc: 16, using: BREW },
        outcomes: {
          success: [{ text: 'Charcoal, an emetic, a steady hand. He lives, and you name the poison: nightcap from the Tidelands.', effects: [{ op: 'alchemyXp', amount: 18 }, rep(4), fame(4), flag('hl_poison_named')] }],
          fail: [{ text: 'He dies in your arms. The guards are already reaching for you.', effects: [sanity(-5), { op: 'startEvent', event: 'standing_arrest' }] }],
        },
      },
      { text: 'Use an antidote from your kit', show: { item: 'reagent_pouch' }, cost: [potion('antidote', -1)], outcomes: [{ text: 'He gasps back to life. Lord Pellam pays you, and asks where you were last night.', effects: [gold(25), rep(3), meet('hl_captain_brannoch')] }] },
      { text: 'Point out the poisoner\'s sleeves (stained)', check: { dc: 18, using: [{ attr: 'intellect' }, { alchemy: true }] },
        outcomes: {
          success: [{ text: 'The wine steward\'s cuffs are stained blue. He confesses under the watch\'s questions.', effects: [rep(6), crown(3), rel('hl_captain_brannoch', 8), fame(3)] }],
          fail: [{ text: 'You accuse the wrong man. He is a cousin of the Duchess.', effects: [rel('hl_duchess_maelis', -10), prestige(-4)] }],
        },
      },
      { text: 'Slip out the kitchen door', outcomes: [{ text: 'Running looks guilty. Your description is posted by morning.', effects: [infamy(6), rep(-4)] }] },
    ],
  },
  {
    id: 'hl_al_swordsman_challenge', title: 'Steel in Lantern Row', kind: 'class', decks: ['aldermere'], cond: { class: 'swordsman' },
    text: 'A young lordling with a dueling sash blocks Lantern Row. "They say you\'re quick. My tutor says you\'re a peasant with a butter knife. First blood, before witnesses."',
    choices: [
      { text: 'Accept: first blood', check: { dc: 16, using: [{ martial: true }, { style: 'gale_step' }, { style: 'flowing_river' }] },
        outcomes: {
          crit: [{ text: 'A flick of your wrist, a red line on his cheek, and he never touched you. Lantern Row erupts.', effects: [fame(8), honor(3), { op: 'martialXp', amount: 20, source: 'combat' }] }],
          success: [{ text: 'You draw first blood in a hard exchange. He bows stiffly.', effects: [fame(4), honor(2), { op: 'martialXp', amount: 15, source: 'combat' }] }],
          fail: [{ text: 'His tutor was good. You bleed first, and the street laughs.', effects: [hp(-8), fame(-2), { op: 'martialXp', amount: 8, source: 'combat' }] }],
        },
      },
      { text: 'Disarm him without a scratch', badge: 'Technique', show: { techniqueTag: 'disarm' }, outcomes: [{ text: 'His sword clatters into a gutter. You hand it back hilt-first. He becomes, against his will, a friend.', effects: [fame(6), honor(4), prestige(3)] }] },
      { text: 'Decline; brawling in the street is beneath you', outcomes: [{ text: '"Coward," he says, loud enough. The word follows you down the Row.', effects: [honor(-2), fame(-1)] }] },
      { text: 'Make it real: to the death', show: { meter: { id: 'honor', max: -20 } }, outcomes: [{ text: 'The color leaves his face. He withdraws, and the street remembers what you are.', effects: [infamy(5), fame(3)] }] },
    ],
  },
  {
    id: 'hl_al_smith_guardblade', title: 'The Sergeant\'s Broken Blade', kind: 'class', decks: ['aldermere'], cond: { class: 'blacksmith' }, npc: { id: 'hl_captain_brannoch' },
    text: 'Captain Brannoch brings you a watch-issue sword snapped at the fuller. "Half my barracks carry this rubbish. The Royal Armory won\'t look at us. Can you?"',
    choices: [
      { text: 'Reforge it properly', cost: [time(1)], check: { dc: 14, using: FORGE },
        outcomes: {
          success: [{ text: 'Better than new. The captain orders a dozen more, at a fair price.', effects: [{ op: 'smithXp', amount: 18, source: 'commission' }, gold(30), rel('$npc', 10), crown(2)] }],
          fail: [{ text: 'It cracks again in the quench. Brannoch sighs and takes it back.', effects: [{ op: 'smithXp', amount: 6 }, rel('$npc', -3)] }],
        },
      },
      { text: 'Patch it fast and cheap', outcomes: [{ text: 'It will hold for a season or two. He pays.', effects: [gold(12), { op: 'smithXp', amount: 6, source: 'repair' }] }] },
      { text: 'Tell him who supplies the rubbish', show: { smithRank: { min: 2 } }, outcomes: [{ text: 'The stamp is from a forge owned by the Chancellor\'s cousin. Brannoch goes very quiet.', effects: [rel('$npc', 8), flag('hl_armory_graft'), rel('hl_chancellor_orrin', -4)] }] },
      { text: 'Charge him the Royal Armory price', outcomes: [{ text: 'He pays, and does not come back.', effects: [gold(40), rel('$npc', -8)] }] },
    ],
  },
  {
    id: 'hl_al_tamer_menagerie', title: 'Loose on the Rooftops', kind: 'class', decks: ['aldermere'], cond: { class: 'beast_tamer' },
    text: 'A Corve menagerie keeper runs past, wailing: the Duchess\'s shadow cat has slipped its jewelled collar and is somewhere on the roofs of the Lindenmark.',
    choices: [
      { text: 'Coax it down', check: { dc: 16, using: TAME },
        outcomes: {
          success: [{ text: 'It comes to your hand, purring like distant thunder. The keeper looks at you strangely: it never does that for him.', effects: [encounter('shadow_cat'), { op: 'beastBond', amount: 6, beast: '*' }, rel('hl_duchess_maelis', 4)] }],
          fail: [{ text: 'It rakes your arm and vanishes over the ridge.', effects: [hp(-6)] }],
        },
      },
      { text: 'Return it to the Duchess for the reward', show: { beastCount: { min: 1 } }, check: { dc: 14, using: [{ tamer: true }, { beastAbility: 'scout' }, { attr: 'agility' }] },
        outcomes: {
          success: [{ text: 'Your companion corners it; you return it collared. The Duchess pays in gold and favour.', effects: [gold(40), rel('hl_duchess_maelis', 10), influence(3)] }],
          fail: [{ text: 'A long, fruitless chase over wet slate.', effects: [stam(-10)] }],
        },
      },
      { text: 'Help it escape the city for good', outcomes: [{ text: 'You open the Wicket Gate at dusk. It looks back once.', effects: [morality(4), encounter('shadow_cat'), rel('hl_duchess_maelis', -6)] }] },
      { text: 'Leave it to the keeper', outcomes: [{ text: 'Not every loose animal is your problem.', effects: [] }] },
    ],
  },
  // ------------------------------------------------------------ temple, merchants, mysteries, beasts
  {
    id: 'hl_al_noon_bells', title: 'The Noon Bells of Solenne', kind: 'blessing', decks: ['aldermere'], npc: { id: 'hl_priest_amaury' },
    text: 'The great bells of the Sunfane ring noon and the square falls silent. Brother Amaury tends the sick on the temple steps, short-handed as always.',
    choices: [
      { text: 'Help with the sick', cost: [time(1), stam(-8)], outcomes: [{ text: 'Bandages, broth and patience. Amaury blesses you by name.', effects: [piety(6), morality(3), rel('$npc', 6), meet('$npc')] }] },
      { text: 'Heal what you can', badge: 'Healing', show: { any: [{ school: { id: 'healing', rank: 1 } }, { school: { id: 'light', rank: 1 } }] }, cost: [time(1)], outcomes: [{ text: 'A queue forms before you. You leave hollow-eyed and holy.', effects: [piety(8), rep(4), { op: 'schoolXp', school: '*', amount: 10, source: 'practice' }, rel('$npc', 8), meet('$npc')] }] },
      { text: 'Donate healing draughts', show: { item: 'reagent_pouch' }, cost: [potion('healing_draught', -1)], outcomes: [{ text: 'A coughing woman drinks it and breathes freely.', effects: [piety(5), rep(3), rel('$npc', 4)] }] },
      { text: 'Kneel in the noon light (5 gold offering)', cost: [gold(-5)], outcomes: [{ text: 'Warmth on your face, quiet in your head.', effects: [piety(3), sanity(4)] }] },
    ],
  },
  {
    id: 'hl_al_auction', title: 'The Belcastre Auction', kind: 'merchant', decks: ['aldermere'], npc: { id: 'hl_merchant_belcastre' },
    text: 'Ines Belcastre auctions a dead collector\'s estate in her marble hall. Lot 14: a crumbling tome. Lot 22: half a map. Lot 31: a cut gemstone. The bidding is quick and polite and vicious.',
    choices: [
      { text: 'Bid on the tome (45 gold)', cost: [gold(-45)], outcomes: [{ text: 'It smells of smoke. The margins are full of fire-sigils.', effects: [item('old_tome'), meet('$npc')] }] },
      { text: 'Bid on the map fragment (30 gold)', cost: [gold(-30)], outcomes: [{ text: 'A coastline, a cross, and Greywood written in an old hand.', effects: [item('map_fragment'), meet('$npc')] }] },
      { text: 'Bid on the gemstone (60 gold)', cost: [gold(-60)], outcomes: [
        { weight: 3, text: 'A good stone at a fair price.', effects: [item('gemstone'), meet('$npc')] },
        { weight: 1, text: 'A good stone at a bargain. Ines raises an eyebrow at the hammer.', effects: [item('gemstone'), gold(20), meet('$npc')] },
      ] },
      { text: 'Bid up a rival collector and drop out', check: { dc: 16, using: [{ attr: 'charisma' }, { attr: 'luck' }] },
        outcomes: {
          success: [{ text: 'He pays double for a book he didn\'t want. Ines slips you a commission.', effects: [gold(15), rel('$npc', 6), meet('$npc')] }],
          fail: [{ text: 'He drops out first. You now own a very expensive book.', effects: [gold(-55), item('old_tome'), meet('$npc')] }],
        },
      },
      { text: 'Just watch the room', outcomes: [{ text: 'You note who has money and who pretends to.', effects: [influence(1)] }] },
    ],
  },
  {
    id: 'hl_al_beggar_prophet', title: 'The Beggar at the Dawn Gate', kind: 'calamity', decks: ['aldermere'], cond: { calamityStage: { min: 1 } },
    text: 'A blind beggar clutches your sleeve at the Dawn Gate. "It is closer than they say. I hear it in the stones at night. The clock is running, and the king is counting coins."',
    choices: [
      { text: 'Sit and listen to all of it', cost: [time(1)], outcomes: [{ text: 'Mad, mostly. But some of it matches what the Arcanum will not say aloud.', effects: [sanity(-4), flag('hl_prophet_heard'), { op: 'doom', amount: -1 }] }] },
      { text: 'Give him a coin and move on', cost: [gold(-2)], outcomes: [{ text: '"Thank you. Run, when it comes. Run east."', effects: [morality(1)] }] },
      { text: 'Scry what he sees', badge: 'Divination', show: { spell: 'tag:scry' }, outcomes: [{ text: 'You glimpse it through his milky eyes. You will not sleep well, but you know where to look.', effects: [sanity(-8), { op: 'doom', amount: -2 }, { op: 'schoolXp', school: 'divination', amount: 12 }] }] },
      { text: 'Report him for spreading panic', outcomes: [{ text: 'The watch drags him off. The crowd mutters.', effects: [crown(2), rep(-2), morality(-3)] }] },
    ],
  },
  {
    id: 'hl_al_archive', title: 'The Locked Case in the Royal Archive', kind: 'artifact', decks: ['aldermere'], rarity: 'uncommon',
    text: 'A dozing archivist lets you into the lower stacks for a coin. At the back, behind iron mesh, a book is chained with three locks and stamped FORBIDDEN in royal red.',
    choices: [
      { text: 'Pick the locks', check: { dc: 18, using: LOCKS },
        outcomes: {
          success: [{ text: 'Three clicks. The codex is cold, and heavier than it looks.', effects: [item('forbidden_codex'), ...hiddenDeed(-5, 0.25, { infamy: 6, reputation: -4 })] }],
          fail: [{ text: 'A bell rings somewhere. You leave very quickly.', effects: [infamy(3), stam(-5)] }],
        },
      },
      { text: 'Read it through the mesh with an unseen eye', badge: 'Divination', show: { spell: 'tag:scry' }, outcomes: [{ text: 'You read a chapter without opening it. Your head aches with a cold knowledge.', effects: [{ op: 'schoolXp', school: '*', amount: 15, source: 'tome' }, sanity(-5), corruptionFx()] }] },
      { text: 'Browse the open shelves instead', cost: [time(1)], outcomes: [
        { weight: 2, text: 'A crumbling map of the old Greywood roads, filed under "agriculture".', effects: [item('map_fragment')] },
        { weight: 1, text: 'Nothing but tax rolls. Centuries of tax rolls.', effects: [sanity(-1)] },
      ] },
      { text: 'Report the archivist for sleeping', outcomes: [{ text: 'He is fired. His replacement does not let anyone in.', effects: [crown(1), morality(-1)] }] },
    ],
  },
  {
    id: 'hl_al_banner_hawk', title: 'A Hawk in the Banners', kind: 'beast', decks: ['aldermere'],
    text: 'A young meadow hawk has tangled itself in the royal banners above the Processional. It screams at the crowd. A guard is fetching a crossbow.',
    choices: [
      { text: 'Climb up and free it', check: { dc: 14, using: [{ attr: 'agility' }, { itemTag: 'climbing_gear', bonus: 4 }] },
        outcomes: {
          success: [{ text: 'It is loose and furious and alive. It circles you once before it goes.', effects: [encounter('meadow_hawk'), fame(2), morality(2)] }],
          fail: [{ text: 'You fall into a fruit cart. The hawk frees itself.', effects: [hp(-5), fame(-1)] }],
        },
      },
      { text: 'Talk the guard out of shooting', check: { dc: 12, using: CHA },
        outcomes: {
          success: [{ text: 'A ladder is found. The hawk is freed and watches you from the gatehouse.', effects: [encounter('meadow_hawk')] }],
          fail: [{ text: 'Thunk. The crowd groans.', effects: [sanity(-2)] }],
        },
      },
      { text: 'Call it down', badge: 'Tamer', show: { class: 'beast_tamer' }, outcomes: [{ text: 'You whistle low. It stops fighting the cloth and lets you cut it free.', effects: [encounter('meadow_hawk'), { op: 'beastBond', amount: 4 }] }] },
      { text: 'Watch the show', outcomes: [{ text: 'Aldermere does love a spectacle.', effects: [] }] },
    ],
  },
  // ------------------------------------------------------------ chain starter: the Crown's Knife
  {
    id: 'hl_al_cloakroom', title: 'Voices in the Cloakroom', kind: 'intrigue', decks: ['aldermere'], once: true, rarity: 'uncommon',
    cond: { not: { chain: { id: 'chain_heartlands_crowns_knife' } } },
    text: 'Fetching your cloak at a guildhall banquet, you hear two voices behind the coats. "...the King\'s Road, the first day of the harvest progress. Twelve men. The captain\'s bought." Then footsteps.',
    choices: [
      { text: 'Stay hidden and memorize every word', check: { dc: 14, using: SNEAK },
        outcomes: {
          success: [{ text: 'You hear a name: a courier in Millbrook who carries their letters. A plot against the crown itself.', effects: [chain('chain_heartlands_crowns_knife', 'start'), flag('hl_knife_courier')] }],
          fail: [{ text: 'A coat hanger clatters. A cloaked man sees your face before he vanishes.', effects: [chain('chain_heartlands_crowns_knife', 'start'), flag('hl_knife_seen')] }],
        },
      },
      { text: 'Step out and confront them', outcomes: [{ text: 'Two masked men push past you and are gone. One drops a cipher-wheel.', effects: [chain('chain_heartlands_crowns_knife', 'start'), flag('hl_knife_seen'), flag('hl_knife_courier')] }] },
      { text: 'Pretend you heard nothing', outcomes: [{ text: 'You collect your cloak. Some doors are better left shut.', effects: [sanity(-1)] }] },
    ],
  },
]);

function corruptionFx() { return { op: 'res' as const, id: 'corruption', amount: 2 }; }
