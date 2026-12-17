import { content } from '../../schemas';
import {
  gold, pay, hp, sta, san, mana, vigor, tox, stag, time, injury, doom, honor, fame, infamy, prestige, influence, morality, rep, clan, crown,
  piety, rel, flag, unflag, enc, item, ingr, weapon, loot, egg, log, schedule, offer, fight, random, mxp, sxp, schXp, alcXp, smXp, bond,
  learnStyle, MARTIAL, DUEL, MIGHT, AGILE, TALK, WITS, WILL, LUCK, MAGIC, TAMER, ALCH, SMITH, HUNT,
} from './fx';

/** Skaldhold (city, T2): 25+ events. Feuds, holmgangs, oaths, the Thing, the Skald Dojo, winter hardship. Honor matters here. */
export default content('event', [
  {
    id: 'nm_sk_blood_feud', title: 'Blood in the Mead-Hall', kind: 'intrigue', decks: ['skaldhold'],
    text: 'A Greymane cousin lies dead in the snow and the Ironbraids will not pay blood-price. Hands drift to axes along both benches. Someone looks at you: an outsider, owing neither clan.',
    choices: [
      {
        text: 'Stand between the benches and argue for blood-price', check: { dc: 16, using: TALK },
        outcomes: {
          crit: [{ text: 'You name a price both clans can swallow. The old men toast you by name.', effects: [clan(8), honor(4), fame(3), influence(2)] }],
          success: [{ text: 'Silver is weighed. Axes go back on their pegs. Grudging nods all round.', effects: [clan(5), honor(3), fame(1)] }],
          partial: [{ text: 'The talking holds until a cup flies. You leave with a split lip and half a peace.', effects: [clan(1), hp(-5)] }],
          fail: [{ text: 'Both clans decide the outsider is the problem. You are thrown into the snow.', effects: [clan(-4), hp(-8)] }],
        },
      },
      {
        text: 'Side with the Ironbraids: the jarl\'s kin', hint: 'The Greymanes will remember',
        outcomes: [{ text: 'Jarl Ragna\'s steward presses silver into your hand. Across the hall, the Greymanes memorize your face.', effects: [gold(20), rel('nm_jarl_ragna', 6), honor(-2), flag('nm_feud_sided', 'ironbraid')] }],
      },
      {
        text: 'Offer to stand as champion for the dead man', badge: 'Martial', show: { martialLevel: { min: 2 } }, check: { dc: 18, using: MARTIAL },
        outcomes: {
          success: [{ text: 'You fight the Ironbraid champion to first blood and win. The feud ends in the old way.', effects: [honor(6), fame(5), clan(4), mxp(35), sxp(20)] }],
          partial: [{ text: 'You lose on your feet. The Greymanes call it honorable; your ribs disagree.', effects: [honor(3), hp(-12), mxp(15)] }],
          fail: [{ text: 'The champion\'s axe finds your shoulder. The feud goes on, and so does your limp.', effects: [hp(-18), injury('torn_shoulder'), honor(1)] }],
        },
      },
      { text: 'Finish your drink and leave before it starts', outcomes: [{ text: 'Behind you, the shouting turns to the sound of benches breaking.', effects: [clan(-1)] }] },
    ],
  },
  {
    id: 'nm_sk_holmgang', title: 'Holmgang', kind: 'combat', decks: ['skaldhold'],
    text: 'A young warrior slaps a hide down at your feet: the holmgang square. "You looked at me like a southerner looks at a goat. Three shields each, until one yields."',
    choices: [
      {
        text: 'Step onto the hide', cost: [sta(-10)], check: { dc: 16, using: DUEL, label: 'duel' },
        outcomes: {
          crit: [{ text: 'You split all three of his shields and he yields laughing. The crowd chants your name.', effects: [honor(5), fame(5), mxp(40), sxp(25), clan(3)] }],
          success: [{ text: 'He yields with blood in his beard. Fair fight, fair win.', effects: [honor(4), fame(3), mxp(30), sxp(15)] }],
          partial: [{ text: 'Both of you bleed; the elders call it even. Respect, not glory.', effects: [honor(2), hp(-8), mxp(15)] }],
          fail: [{ text: 'You yield on your knees. No shame in a fair loss, but no song either.', effects: [hp(-14), honor(1), fame(-1), mxp(10)] }],
        },
      },
      {
        text: 'Kick sand in his eyes before the horn', badge: 'Dishonor', check: { dc: 12, using: AGILE },
        outcomes: {
          success: [{ text: 'He goes down blind and you claim the win. Nobody cheers.', effects: [fame(2), honor(-10), infamy(3), clan(-3)] }],
          fail: [{ text: 'He blinks it away and beats you bloody while the crowd jeers.', effects: [hp(-16), honor(-8), clan(-4)] }],
        },
      },
      {
        text: 'Answer with sorcery instead of steel', badge: 'Wizard', show: { class: 'wizard' }, cost: [mana(-10)], check: { dc: 15, using: MAGIC },
        outcomes: {
          success: [{ text: 'His shields freeze and shatter. He yields, white-faced. The elders mutter that holmgang is for steel.', effects: [fame(3), honor(-2), schXp(25)] }],
          fail: [{ text: 'Your spell fizzles in the cold and he breaks your nose with a shield rim.', effects: [hp(-12), fame(-1)] }],
        },
      },
      { text: 'Decline the challenge', outcomes: [{ text: '"Southern blood," he spits. The story is around the hall by supper.', effects: [honor(-3), clan(-2)] }] },
    ],
  },
  {
    id: 'nm_sk_saga_night', title: 'Saga Night', kind: 'social', decks: ['skaldhold'], npc: { id: 'nm_skald_eydis' },
    text: 'Eydis Silvertongue stands by the long fire and the hall goes still. Between sagas, warriors stand to boast of their own deeds. She glances your way.',
    choices: [
      {
        text: 'Stand and boast of your deeds', check: { dc: 15, using: [{ attr: 'charisma' }, { meter: 'fame', per: 0.05 }] },
        outcomes: {
          success: [{ text: 'Your tale lands. Eydis repeats a line of it back, which is how sagas begin.', effects: [fame(4), rel('$npc', 5), clan(2)] }],
          partial: [{ text: 'Polite thumping of cups. Nobody will remember it.', effects: [fame(1)] }],
          fail: [{ text: 'You stretch the truth and an old warrior who was there corrects you, loudly.', effects: [fame(-2), honor(-2), rel('$npc', -2)] }],
        },
      },
      { text: 'Pay her to compose a verse about you', cost: [pay(30)], outcomes: [{ text: 'A fine verse. By spring, children in Frostford are singing it wrong.', effects: [fame(6), rel('$npc', 4)] }] },
      { text: 'Sit back and listen to the old sagas', cost: [time(1)], outcomes: [{ text: 'Frost giants, sea-serpents, oath-brothers. You walk out lighter.', effects: [san(10), stag(-10)] }] },
    ],
  },
  {
    id: 'nm_sk_dojo_gate', title: 'The Snow Before the Gate', kind: 'recruitment', decks: ['skaldhold'], cond: { enrolled: false },
    text: 'Applicants to the Skald Dojo kneel in the snow before its gate until an elder notices them. Some kneel a day. Some lose toes.',
    choices: [
      {
        text: 'Kneel and wait', cost: [time(1), sta(-15)], check: { dc: 16, using: WILL },
        outcomes: {
          success: [{ text: 'At dusk on the third day Hakon himself opens the gate. "Stubborn. Good." He will speak for you.', effects: [flag('sponsor:skald_dojo'), honor(3), rel('nm_sensei_hakon', 5)] }],
          partial: [{ text: 'You last two days and crawl home. An elder noted your name, at least.', effects: [hp(-6), honor(1)] }],
          fail: [{ text: 'Your fingers go white, then black at the tips.', effects: [hp(-10), injury('frostbitten_fingers')] }],
        },
      },
      { text: 'Slip a "gate gift" to a junior elder', badge: 'Dishonor', cost: [pay(40)], outcomes: [{ text: 'Your name goes on the list. Hakon will learn how it got there, eventually.', effects: [flag('sponsor:skald_dojo'), honor(-5), rel('nm_sensei_hakon', -4)] }] },
      { text: 'Walk on. You have no toes to spare', outcomes: [{ text: 'The kneeling hopefuls watch you go.', effects: [] }] },
    ],
  },
  {
    id: 'nm_sk_jarl_court', title: 'The Jarl\'s High Seat', kind: 'npc', decks: ['skaldhold'], npc: { id: 'nm_jarl_ragna' }, cond: { notFlag: 'nm_oath_ragna' },
    text: 'Jarl Ragna Ironbraid receives you from a seat carved with wolves. "I have gold and I have enemies. I lack people who keep their word. Will you swear to me?"',
    choices: [
      { text: 'Swear an oath of service on her ring', hint: 'She will call on it', outcomes: [{ text: 'The hall witnesses. Your word is now hers to spend.', effects: [flag('nm_oath_ragna'), honor(5), rel('$npc', 10), clan(5), gold(25), schedule('nm_sk_oath_called', 3, 'skaldhold')] }] },
      {
        text: 'Offer counsel instead of service', check: { dc: 16, using: [{ attr: 'intellect' }, { meter: 'prestige', per: 0.05 }] },
        outcomes: {
          success: [{ text: 'You lay out her rivals\' debts. She listens, and later uses every word.', effects: [influence(3), prestige(3), rel('$npc', 5)] }],
          fail: [{ text: 'She thanks you in the tone used for dogs that bring back the wrong stick.', effects: [rel('$npc', -3)] }],
        },
      },
      { text: 'Decline politely', outcomes: [{ text: '"Free folk are rarer than oath-folk," she says, not unkindly.', effects: [] }] },
    ],
  },
  {
    id: 'nm_sk_oath_called', title: 'The Oath Is Called', kind: 'intrigue', decks: ['skaldhold'], once: true, cond: { flag: 'nm_oath_ragna' },
    text: 'A rider with the Ironbraid wolf on his shield finds you. "Raiders burned a steading on the fjord. The jarl calls her sworn."',
    choices: [
      {
        text: 'Ride with the jarl\'s warband', cost: [time(2)],
        outcomes: [{ text: 'You run the raiders down at the waterline.', effects: [fight('bandit_captain', [honor(6), rep(5), rel('nm_jarl_ragna', 10), gold(40), loot('loot_bandit')], [hp(-10), honor(3), rel('nm_jarl_ragna', 3)])] }],
      },
      { text: 'Send silver in your place', cost: [pay(40)], outcomes: [{ text: 'Accepted, coldly. Silver is not a sword.', effects: [honor(-3), rel('nm_jarl_ragna', -5)] }] },
      { text: 'Break your oath', badge: 'Dishonor', outcomes: [{ text: 'You do not ride. By spring the whole Northmarch calls you oathless.', effects: [unflag('nm_oath_ragna'), honor(-15), rel('nm_jarl_ragna', -30), clan(-10)] }] },
    ],
  },
  {
    id: 'nm_sk_lean_winter', title: 'The Lean Winter', kind: 'social', decks: ['skaldhold'], cond: { season: 'winter' },
    text: 'The grain-stores rotted in an autumn thaw. By midwinter, families queue at the jarl\'s hall for gruel, and prices in the market triple.',
    choices: [
      { text: 'Buy grain for the queue', cost: [pay(30)], outcomes: [{ text: 'Your name is said with warmth in cold houses.', effects: [morality(5), rep(6), fame(2)] }] },
      { text: 'Sell your rations at famine prices', show: { item: 'rations' }, cost: [item('rations', -1)], outcomes: [{ text: 'Silver for bread. People pay, and remember.', effects: [gold(25), morality(-4), rep(-3)] }] },
      {
        text: 'Hunt in the snow for the hall', cost: [time(1), sta(-12)], check: { dc: 16, using: HUNT },
        outcomes: {
          success: [{ text: 'You drag an elk to the hall doors. Cheering, and the smell of roasting meat.', effects: [rep(5), morality(3), mxp(15)] }],
          fail: [{ text: 'Three days in drifts and nothing but a cough to show for it.', effects: [hp(-8), sta(-10)] }],
        },
      },
      {
        text: 'Brew preserving tinctures for the stores', badge: 'Alchemist', show: { class: 'alchemist' }, check: { dc: 14, using: ALCH },
        outcomes: {
          success: [{ text: 'What is left of the grain will keep. Gunnar Half-Hand grunts approvingly.', effects: [alcXp(25), rep(6), rel('nm_gunnar_halfhand', 4)] }],
          fail: [{ text: 'The tincture turns the grain blue. Edible, mostly.', effects: [alcXp(8), rep(-1)] }],
        },
      },
    ],
  },
  {
    id: 'nm_sk_forge_contest', title: 'Hammer Against Hammer', kind: 'class', decks: ['skaldhold'], cond: { class: 'blacksmith' }, npc: { id: 'nm_smith_torvald' },
    text: 'Torvald Emberhand bangs his hammer on your anvil. "Word is you think you can forge. At the Thing, before the clans: one axe each. The loser buys the coal for a year."',
    choices: [
      {
        text: 'Accept the contest', cost: [pay(10), time(1)], check: { dc: 16, using: SMITH },
        outcomes: {
          crit: [{ text: 'Your axe bites through his. Torvald laughs until he coughs and shakes your hand.', effects: [smXp(40), fame(6), prestige(4), rel('$npc', 10), clan(3)] }],
          success: [{ text: 'The jarl names your axe the better. Torvald demands a rematch next winter.', effects: [smXp(30), fame(3), rel('$npc', 5)] }],
          partial: [{ text: 'A draw. Both axes go to the warband; both smiths sulk.', effects: [smXp(18)] }],
          fail: [{ text: 'Your edge chips on the first block. Torvald does not let you forget.', effects: [smXp(10), prestige(-3), pay(15)] }],
        },
      },
      { text: 'Pay to learn his quenching secret instead', cost: [pay(40), time(1)], outcomes: [{ text: 'Whale-oil and snowmelt, in that order. Your next blades come out harder.', effects: [smXp(35), rel('$npc', 4)] }] },
      { text: 'Refuse: your forge is not a show', outcomes: [{ text: '"Afraid," he tells the market. Some believe him.', effects: [rel('$npc', -3), fame(-1)] }] },
    ],
  },
  {
    id: 'nm_sk_wizard_runestones', title: 'The Humming Stones', kind: 'class', decks: ['skaldhold'], cond: { class: 'wizard' },
    text: 'On the hill above Skaldhold stand runestones older than the clans. In the cold before dawn they hum, and your mana hums back.',
    choices: [
      {
        text: 'Study the runes through the night', cost: [time(1), sta(-8)], check: { dc: 16, using: [{ school: 'runecraft' }, { school: '*' }, { attr: 'intellect' }] },
        outcomes: {
          crit: [{ text: 'The pattern opens like a door. Runecraft is no longer closed to you.', effects: [schXp(40), flag('magic:access:runecraft'), san(-4)] }],
          success: [{ text: 'You grasp a rune of binding and feel your own spells tighten.', effects: [schXp(35)] }],
          fail: [{ text: 'The runes look back. You wake at noon with frost in your hair and voices in your ears.', effects: [san(-10), schXp(5)] }],
        },
      },
      { text: 'Copy the runes to sell to southern scholars', cost: [time(1)], outcomes: [{ text: 'Ilse Quill pays well. A clan elder saw you at the stones.', effects: [gold(30), clan(-4), rel('nm_ilse_quill', 4)] }] },
      { text: 'Leave an offering and go', cost: [pay(5)], outcomes: [{ text: 'The humming softens. Verdana\'s priests nod as you pass.', effects: [piety(3), mana(10)] }] },
    ],
  },
  {
    id: 'nm_sk_tamer_wolfhall', title: 'The Wolf-Hall', kind: 'class', decks: ['skaldhold'], cond: { class: 'beast_tamer' }, npc: { id: 'nm_brynja_wolfsister' },
    text: 'Brynja Wolfsister keeps the jarl\'s war-hounds in a hall of straw and bone. She circles your beasts, sniffing. "Let\'s see whose pack trusts whom."',
    choices: [
      {
        text: 'Let her test your bond', cost: [time(1)], check: { dc: 15, using: TAMER },
        outcomes: {
          success: [{ text: 'Your beasts hold still under her growl and come at your whisper. Brynja grins with too many teeth.', effects: [bond(20), rel('$npc', 8)] }],
          fail: [{ text: 'Your lead beast bolts for the door. It comes back, sulking.', effects: [bond(-10), rel('$npc', -2)] }],
        },
      },
      { text: 'Trade beast-feed for the lynx-trail she knows', show: { item: 'rations' }, cost: [item('rations', -2)], outcomes: [{ text: 'She draws a map in the dirt: a snow lynx dens two ridges into the Wolfpine.', effects: [enc('snow_lynx'), rel('$npc', 3)] }] },
      { text: 'Lend your beasts to her hound-training', cost: [time(1)], outcomes: [{ text: 'Your beasts come back tired, leaner, and a little wilder.', effects: [bond(8), gold(15), rel('$npc', 4)] }] },
    ],
  },
  {
    id: 'nm_sk_mead_of_courage', title: 'The Mead of Courage', kind: 'class', decks: ['skaldhold'], cond: { class: 'alchemist' },
    text: 'The mead-hall brewer wants a mead "that makes cowards into heroes for one night". Gunnar Half-Hand, listening, snorts into his cup.',
    choices: [
      {
        text: 'Brew it properly', cost: [time(1)], check: { dc: 15, using: ALCH },
        outcomes: {
          crit: [{ text: 'A golden mead that warms without blinding. The brewer orders a barrel a season.', effects: [gold(40), alcXp(30), rep(3), fame(2)] }],
          success: [{ text: 'Strong, sweet and only mildly dangerous. Paid in full.', effects: [gold(30), alcXp(25)] }],
          fail: [{ text: 'You test it yourself. Half the hall carries you home.', effects: [tox(12), hp(-5), alcXp(10)] }],
        },
      },
      { text: 'Spike the rival hall\'s barrels for the brewer', badge: 'Crime', outcomes: [{ text: 'Half of Skaldhold is sick for a week. The brewer pays double; Gunnar knows.', effects: [gold(45), infamy(4), morality(-5), honor(-4), rel('nm_gunnar_halfhand', -8)] }] },
      { text: 'Ask Gunnar to brew it with you', cost: [time(1)], outcomes: [{ text: 'He swears through every step and teaches you three things.', effects: [alcXp(30), rel('nm_gunnar_halfhand', 6), ingr('bloodmoss', 2)] }] },
    ],
  },
  {
    id: 'nm_sk_swordsman_dawn', title: 'Steel Before Breakfast', kind: 'class', decks: ['skaldhold'], cond: { class: 'swordsman' }, npc: { id: 'nm_sensei_hakon' },
    text: 'Hakon Stillwater stands barefoot on the frozen fjord at dawn, wooden sword in hand. "You. Come. Show me what your teacher forgot to teach you."',
    choices: [
      {
        text: 'Step onto the ice', cost: [time(1), sta(-12)], check: { dc: 17, using: MARTIAL, label: 'spar' },
        outcomes: {
          success: [{ text: 'You keep your feet and land one touch. "Hm," says Hakon. High praise.', effects: [mxp(50), sxp(30), rel('$npc', 6)] }],
          partial: [{ text: 'You fall twice and learn twice.', effects: [mxp(25), hp(-5)] }],
          fail: [{ text: 'You spend the lesson on your back, watching the sky.', effects: [hp(-10), mxp(10), honor(1)] }],
        },
      },
      {
        text: 'Ask him to teach you the Iron Mountain', badge: 'Honor', show: { meter: { id: 'honor', min: 30 } }, enable: { notFlag: 'martial_dishonored' }, cost: [pay(40), time(1)],
        outcomes: [{ text: 'He makes you stand like a mountain until sunset. Then, a first form.', effects: [learnStyle('iron_mountain'), rel('$npc', 4)] }],
      },
      { text: 'Bow and decline', outcomes: [{ text: 'He shrugs and returns to the ice alone.', effects: [rel('$npc', -1)] }] },
    ],
  },
  {
    id: 'nm_sk_berserker', title: 'Berserker in the Hall', kind: 'combat', decks: ['skaldhold'],
    text: 'A warrior who drank the wrong mushroom tears the mead-hall apart: tables, benches, a cousin. Everyone wants someone else to stop him.',
    choices: [
      {
        text: 'Wrestle him down', check: { dc: 15, using: MIGHT },
        outcomes: {
          success: [{ text: 'You pin him until the rage leaves. The hall-keeper pours you a free horn.', effects: [fame(2), rep(3), mxp(15)] }],
          fail: [{ text: 'He throws you through a table.', effects: [hp(-12), injury('cracked_ribs')] }],
        },
      },
      {
        text: 'Talk him down from the fury', check: { dc: 15, using: [{ attr: 'willpower' }, { attr: 'charisma' }, { school: 'mind' }] },
        outcomes: {
          success: [{ text: 'Your voice cuts through. He sits, weeping, and the hall exhales.', effects: [rep(4), morality(2), fame(1)] }],
          fail: [{ text: 'He hears a challenge in your tone.', effects: [hp(-8)] }],
        },
      },
      {
        text: 'Cow him with a killer\'s stare', badge: 'Technique', show: { techniqueTag: 'intimidate' }, cost: [vigor(-10)],
        outcomes: [{ text: 'Something old in him recognizes something older in you. He backs into a corner.', effects: [fame(2), rep(2), sxp(10)] }],
      },
      { text: 'Bet with the crowd on how many tables he breaks', cost: [pay(10)], outcomes: [{ weight: 1, text: 'Seven! You called seven.', effects: [gold(25)] }, { weight: 1, text: 'He passes out after four.', effects: [] }] },
    ],
  },
  {
    id: 'nm_sk_ice_market', title: 'The Ice-Market', kind: 'merchant', decks: ['skaldhold'], npc: { id: 'nm_ulfar_saltbeard' },
    text: 'Ulfar Saltbeard\'s stalls stand right on the frozen fjord: amber, walrus ivory, furs, and sealed crates "from a longship that will not miss them".',
    choices: [
      { text: 'Buy a sealed crate, unopened', cost: [pay(35)], outcomes: [
        { weight: 3, text: 'Salt fish and a moldy fur.', effects: [item('rations', 2)] },
        { weight: 2, text: 'Under the fish: a pouch of pearls.', effects: [item('pearl', 1)] },
        { weight: 1, text: 'Someone\'s war-chest.', effects: [loot('loot_t2')] },
      ] },
      {
        text: 'Haggle for amber to sell south', check: { dc: 14, using: [{ attr: 'charisma' }, { attr: 'luck' }] },
        outcomes: {
          success: [{ text: 'Ulfar sighs theatrically and gives you the good price.', effects: [item('gemstone', 1), pay(20), rel('$npc', 2)] }],
          fail: [{ text: 'You pay southern prices for northern amber, and only later realize it.', effects: [item('gemstone', 1), pay(45)] }],
        },
      },
      { text: 'Sell him your spare furs and kit', show: { item: 'rope' }, cost: [item('rope', -1)], outcomes: [{ text: 'A fair price, for once.', effects: [gold(10), rel('$npc', 1)] }] },
      { text: 'Just browse and listen', outcomes: [{ text: 'Traders say the passes north of the Wolfpine are open early this year.', effects: [rel('$npc', 1)] }] },
    ],
  },
  {
    id: 'nm_sk_bone_dice', title: 'The Bone-Throwers', kind: 'crime', decks: ['skaldhold'], cond: { time: ['dusk', 'night'] },
    text: 'Behind the smokehouse, warriors throw knucklebones for silver. One of them throws far too many sixes.',
    choices: [
      { text: 'Play a few honest rounds', cost: [pay(10)], outcomes: [{ weight: 2, text: 'You lose it all, slowly and cheerfully.', effects: [stag(-5)] }, { weight: 1, text: 'A lucky streak.', effects: [gold(25)] }] },
      {
        text: 'Cheat better than he does', badge: 'Dishonor', check: { dc: 15, using: [{ attr: 'agility' }, { attr: 'luck' }] },
        outcomes: {
          success: [{ text: 'You clean them out. Nobody can say how.', effects: [gold(35), honor(-4)] }],
          fail: [{ text: 'A bone falls from your sleeve. Fists follow.', effects: [hp(-10), honor(-6), infamy(3)] }],
        },
      },
      { text: 'Call out the cheat', check: { dc: 14, using: TALK }, outcomes: {
        success: [{ text: 'You show the weighted bone to the circle. The cheat is thrown in the fjord.', effects: [honor(3), rep(2)] }],
        fail: [{ text: 'He says you\'re a sore loser and his friends agree, with boots.', effects: [hp(-8)] }],
      } },
    ],
  },
  {
    id: 'nm_sk_fixer', title: 'A Quiet Word from Hrolf', kind: 'intrigue', decks: ['skaldhold'], npc: { id: 'nm_hrolf_oathless' },
    text: 'Hrolf Oathless falls into step beside you. "The Thing holds a holmgang next week. Big wagers. One of the fighters would lose, for the right coin. You could carry the coin."',
    choices: [
      { text: 'Carry the coin', badge: 'Crime', outcomes: [{ text: 'The fight goes as paid. Your purse fattens; your name darkens where it matters.', effects: [gold(45), honor(-10), infamy(5), rel('$npc', 8), flag('nm_fixed_holmgang')] }] },
      { text: 'Refuse him', outcomes: [{ text: '"Pity," Hrolf says, and remembers you.', effects: [honor(2), rel('$npc', -5)] }] },
      { text: 'Tell the jarl', outcomes: [{ text: 'Ragna\'s men turn the fighting ground inside out. Hrolf vanishes for a season and promises you a knife.', effects: [rel('nm_jarl_ragna', 6), clan(3), honor(3), rel('$npc', -25)] }] },
    ],
  },
  {
    id: 'nm_sk_verdana_rite', title: 'The Midwinter Run', kind: 'blessing', decks: ['skaldhold'], cond: { season: 'winter' },
    text: 'At midwinter Verdana\'s faithful run barefoot from the grove-temple to the fjord and back, in nothing but antler masks. Sigrun the Seer blesses those who finish.',
    choices: [
      { text: 'Run with them', cost: [sta(-15), hp(-4)], outcomes: [{ text: 'Your feet are blue, your heart is pounding, and Sigrun marks your brow with ash.', effects: [piety(8), san(6), rel('nm_volva_sigrun', 3)] }] },
      { text: 'Give an antler-gift at the temple', cost: [pay(15)], outcomes: [{ text: 'A quieter devotion, still counted.', effects: [piety(5)] }] },
      { text: 'Watch from the warm side of a window', outcomes: [{ text: 'You see the steam rise off the runners. It is quite something.', effects: [stag(-3)] }] },
    ],
  },
  {
    id: 'nm_sk_dragon_sails', title: 'Scorched Sails', kind: 'calamity', decks: ['skaldhold'], cond: { calamity: 'dragon_war' },
    text: 'Longships limp into the fjord with sails burned to rags. The crews talk of wings over the northern sea and towns that are now only smoke.',
    choices: [
      { text: 'Help house the survivors', cost: [pay(20), time(1)], outcomes: [{ text: 'They will fight again, and they will remember who fed them.', effects: [rep(5), morality(4)] }] },
      {
        text: 'Question the crews about the dragon', check: { dc: 15, using: WITS },
        outcomes: {
          success: [{ text: 'A pattern: it hunts fleets by moonlight and rests where the sea steams. Knowledge for the war.', effects: [doom(-1), flag('nm_dragon_lore'), fame(1)] }],
          fail: [{ text: 'Terror and contradictions. One sailor swears it had three heads.', effects: [san(-4)] }],
        },
      },
      { text: 'Buy their salvage cheap', cost: [pay(20)], outcomes: [{ text: 'Charred, but some of it is good.', effects: [loot('loot_t2'), morality(-2)] }] },
    ],
  },
  {
    id: 'nm_sk_draugr_rising', title: 'The Barrows Open', kind: 'calamity', decks: ['skaldhold'], cond: { calamity: 'lich_ascendant' },
    text: 'The old barrows beyond the hall are open from the inside. Sigrun says the dead heard a voice from the south and answered it.',
    choices: [
      {
        text: 'Join the barrow-watch for a night', cost: [time(1)],
        outcomes: [{ text: 'At midnight the dead walk out of the hill.', effects: [fight('skeleton', [honor(3), rep(4), doom(-1), loot('loot_undead')], [hp(-10), san(-6)])] }],
      },
      {
        text: 'Seal a barrow with light', badge: 'Light', show: { spell: 'tag:light' }, cost: [mana(-15)],
        outcomes: [{ text: 'The barrow-door blazes and stays shut. The watch salutes you.', effects: [doom(-2), rep(5), schXp(20)] }],
      },
      { text: 'Ask Sigrun what the voice said', outcomes: [{ text: '"It said: soon." She will not say more.', effects: [san(-5), flag('nm_lich_omen'), rel('nm_volva_sigrun', 2)] }] },
    ],
  },
  {
    id: 'nm_sk_blademasters', title: 'The Blademasters\' Sparring Ring', kind: 'guild', decks: ['skaldhold'],
    text: 'The Blademasters\' Hall keeps an open ring in its yard. Anyone may step in. Most step out holding something.',
    choices: [
      {
        text: 'Spar with a hall veteran', cost: [sta(-12)], check: { dc: 15, using: MARTIAL, label: 'spar' },
        outcomes: {
          success: [{ text: 'You hold your own. The hall-master writes your name on a slate.', effects: [mxp(25), sxp(15), honor(2), offer('nm_c_sk_hall_bodyguard')] }],
          fail: [{ text: 'You are taught a lesson. Painfully.', effects: [hp(-8), mxp(10)] }],
        },
      },
      {
        text: 'Run drills with your guild brothers', show: { guild: { id: 'blademasters_hall' } }, cost: [time(1)],
        outcomes: [{ text: 'Your hall-mates note your progress.', effects: [{ op: 'guildRep', amount: 12 }, mxp(20)] }],
      },
      { text: 'Watch and learn', cost: [time(1)], outcomes: [{ text: 'You pick up a footwork trick or two.', effects: [sxp(8)] }] },
    ],
  },
  {
    id: 'nm_sk_frost_egg', title: 'An Egg in the Nets', kind: 'egg', decks: ['skaldhold'], rarity: 'uncommon',
    text: 'A fisherman hauls in a frost-rimed egg the size of a helm. It is warm in the middle and it ticks, faintly.',
    choices: [
      { text: 'Buy it from him', cost: [pay(45)], outcomes: [{ text: 'Wrapped in fur, it comes home with you.', effects: [egg()] }] },
      {
        text: 'Convince him it is cursed and take it off his hands', check: { dc: 15, using: [{ attr: 'charisma' }, { school: 'illusion' }] },
        outcomes: {
          success: [{ text: 'He practically pays you to take it.', effects: [egg(), honor(-3)] }],
          fail: [{ text: 'He sells it to Ulfar instead, laughing at you.', effects: [] }],
        },
      },
      { text: 'Tamers know eggs: let your beast judge it', badge: 'Tamer', show: { class: 'beast_tamer' }, cost: [pay(25)], outcomes: [{ text: 'Your beast nuzzles it. A good one, and cheap.', effects: [egg(), bond(5)] }] },
    ],
  },
  {
    id: 'nm_sk_fjord_horn', title: 'The Horn in the Fjord', kind: 'artifact', decks: ['skaldhold'], rarity: 'rare', once: true,
    text: 'The spring melt uncovers a drowned longship off the hall\'s jetty, and in its prow a drinking-horn bound in tarnished silver. Two clans claim the find; you saw it first.',
    choices: [
      {
        text: 'Dive for it before anyone else', cost: [sta(-15)], check: { dc: 16, using: [{ attr: 'might' }, { attr: 'willpower' }, { school: 'water' }] },
        outcomes: {
          success: [{ text: 'The water is knife-cold. The horn is yours, and so is the argument.', effects: [loot('loot_arcane'), item('silver_ring', 1), clan(-3), fame(2)] }],
          fail: [{ text: 'The cold takes your breath. Someone else hauls you, and the horn, out.', effects: [hp(-12), injury('frostbitten_fingers')] }],
        },
      },
      { text: 'Give the find to the Thing to judge', outcomes: [{ text: 'The lawspeaker awards it to the jarl, and thanks you in front of everyone.', effects: [honor(4), clan(5), rel('nm_jarl_ragna', 5), influence(2)] }] },
      { text: 'Sell the location to Ulfar', outcomes: [{ text: 'Coin now; the clans will figure out who sold it later.', effects: [gold(40), clan(-5), honor(-3)] }] },
    ],
  },
  {
    id: 'nm_sk_dying_oath', title: 'A Last Request', kind: 'npc', decks: ['skaldhold'],
    text: 'An old raider, coughing blood in the hall\'s sick-room, presses his war-axe into your hands. "My oath-brother waits at Frostford. Give him this. Tell him I died with my boots on."',
    choices: [
      { text: 'Swear you will deliver it', outcomes: [{ text: 'He dies easier. The axe is heavy with more than iron.', effects: [honor(4), flag('nm_axe_promise'), time(1), log('You carry a dead man\'s axe to Frostford.')] }] },
      { text: 'Keep the axe for yourself', badge: 'Dishonor', outcomes: [{ text: 'A fine axe. His ghost, if he has one, will have words.', effects: [weapon('battle_axe'), honor(-8), morality(-3)] }] },
      { text: 'Sell it before it is cold', badge: 'Dishonor', outcomes: [{ text: 'Torvald buys it without asking. He gives you a long look.', effects: [gold(30), honor(-10), rel('nm_smith_torvald', -3)] }] },
    ],
  },
  {
    id: 'nm_sk_giant_rumor', title: 'Bones in the Wolfpine', kind: 'rumor', decks: ['skaldhold'],
    text: 'An old trapper swears he found a frost giant\'s ribcage in the Wolfpine, big enough to camp in, with silver veins in the ice around it.',
    choices: [
      { text: 'Buy his map', cost: [pay(15)], outcomes: [{ text: 'Smudged charcoal and a lot of arrows. It might be real.', effects: [item('map_fragment', 1), flag('nm_rumor_giantbones')] }] },
      { text: 'Buy him a drink and get it for free', check: { dc: 13, using: TALK }, outcomes: {
        success: [{ text: 'Three drinks later he draws it on the table for you.', effects: [flag('nm_rumor_giantbones'), pay(3)] }],
        fail: [{ text: 'Five drinks later he is asleep. You paid for all of them.', effects: [pay(8)] }],
      } },
      { text: 'Scry the bones from here', badge: 'Divination', show: { spell: 'tag:scry' }, cost: [mana(-10)], outcomes: [{ text: 'You see them: real, vast, and guarded by something that is not a wolf.', effects: [flag('nm_rumor_giantbones'), schXp(10)] }] },
      { text: 'Laugh it off', outcomes: [{ text: 'He shrugs. "Your loss, southerner."', effects: [] }] },
    ],
  },
  {
    id: 'nm_sk_the_thing', title: 'The Thing Assembles', kind: 'intrigue', decks: ['skaldhold'], cond: { season: ['spring', 'summer'] },
    text: 'Once a year the clans gather at the Thing-stone to make law. This year: whether blood-price may be paid by southern coin. Every voice counts, even yours.',
    choices: [
      {
        text: 'Speak at the stone', check: { dc: 16, using: [{ attr: 'charisma' }, { meter: 'prestige', per: 0.05 }, { meter: 'honor', per: 0.1 }] },
        outcomes: {
          success: [{ text: 'The lawspeaker repeats your words into the law. Chiefs seek you out after.', effects: [influence(4), clan(5), prestige(2)] }],
          fail: [{ text: 'A clan elder asks who let the foreigner talk. Laughter.', effects: [clan(-2), prestige(-2)] }],
        },
      },
      { text: 'Buy a lawspeaker\'s vote', badge: 'Dishonor', cost: [pay(40)], outcomes: [{ text: 'The law swings your way. One more debt in a land that never forgets debts.', effects: [influence(5), honor(-5), infamy(2)] }] },
      { text: 'Back the crown\'s envoy who is watching', outcomes: [{ text: 'Aldermere will remember. The clans will too.', effects: [crown(6), clan(-5)] }] },
      { text: 'Watch from the edge', outcomes: [{ text: 'You learn which chiefs owe which. Useful.', effects: [stag(-4)] }] },
    ],
  },
  {
    id: 'nm_sk_pit_challenge', title: 'Redaxe Calls You Out', kind: 'arena', decks: ['skaldhold'], npc: { id: 'nm_astrid_redaxe' }, cond: { meter: { id: 'fame', min: 15 } },
    text: 'Astrid Redaxe sinks both axes into the bar in front of you. "Heard your name in a song. Pit, tonight. If you are what they say, we both earn."',
    choices: [
      {
        text: 'Fight her in the mead-hall pit', cost: [sta(-15)],
        outcomes: [{ text: 'The pit roars.', effects: [fight('duelist', [fame(8), gold(30), honor(3), rel('$npc', 10), mxp(30)], [hp(-10), fame(1), rel('$npc', 4)])] }],
      },
      { text: 'Offer to train with her instead', show: { martialLevel: { min: 1 } }, cost: [time(1), sta(-10)], outcomes: [{ text: 'She fights like a forest fire. You learn what it is to be burned.', effects: [sxp(25, 'red_ember'), mxp(20), hp(-6), rel('$npc', 5)] }] },
      { text: 'Buy her a drink and decline', cost: [pay(5)], outcomes: [{ text: '"Coward. Thank you for the drink."', effects: [rel('$npc', 1), honor(-1)] }] },
    ],
  },
  {
    id: 'nm_sk_dojo_rival', title: 'A Rival in the Dojo', kind: 'social', decks: ['academy:skald_dojo'],
    text: 'Leif, a jarl\'s nephew and the dojo\'s best student, has decided you are his rival. He waits for you after drills with two live blades.',
    choices: [
      {
        text: 'Duel him off the grounds', badge: 'Misconduct', check: { dc: 16, using: DUEL },
        outcomes: {
          success: [{ text: 'You win cleanly. The elders find out, of course.', effects: [fame(3), mxp(30), flag('misconduct:dueling')] }],
          fail: [{ text: 'You lose, bloody, and the elders find out.', effects: [hp(-12), flag('misconduct:dueling')] }],
        },
      },
      { text: 'Challenge him to a wooden-sword bout in front of Hakon', check: { dc: 16, using: MARTIAL }, outcomes: {
        success: [{ text: 'Hakon nods once. Leif bows, stiffly. You have made a respectful enemy.', effects: [{ op: 'credits', amount: 2 }, honor(3), mxp(25)] }],
        fail: [{ text: 'Leif wins and Hakon tells you why, at length.', effects: [mxp(15), prestige(-1)] }],
      } },
      { text: 'Ignore him', outcomes: [{ text: 'He calls you a coward in the dining hall all season.', effects: [honor(-1), stag(3)] }] },
    ],
  },
]);
