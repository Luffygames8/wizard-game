import { content } from '../../schemas';
import {
  gold, pay, hp, sta, san, mana, vigor, tox, stag, time, injury, doom, honor, fame, infamy, prestige, influence, morality, rep, clan, crown,
  piety, rel, flag, unflag, enc, item, ingr, weapon, loot, offer, fight, mxp, sxp, schXp, alcXp, smXp, bond, learnStyle, learnRecipe,
  MARTIAL, DUEL, MIGHT, AGILE, TALK, WITS, WILL, LUCK, TAMER, ALCH, SMITH, HUNT, SURVIVE,
} from './fx';

/** Frostford (town, T1): 20+ events. Tolls, smugglers, two laws on two banks, the southern road meeting clan land. */
export default content('event', [
  {
    id: 'nm_ff_toll', title: 'The River\'s Price', kind: 'npc', decks: ['frostford'], npc: { id: 'nm_osk_ferrywarden' },
    text: 'Osk the Ferrywarden blocks the ford-chain with his spear. "Clan folk cross for a copper. Southerners, two silver. The river sets the price."',
    choices: [
      { text: 'Pay the toll', cost: [pay(4)], outcomes: [{ text: 'He lifts the chain. "The river thanks you."', effects: [rel('$npc', 1)] }] },
      {
        text: 'Argue you are no southerner', check: { dc: 14, using: TALK },
        outcomes: {
          success: [{ text: 'He squints, laughs, and charges you clan rates.', effects: [rel('$npc', 3), clan(1)] }],
          fail: [{ text: 'The toll doubles again for wasting his time.', effects: [pay(8), rel('$npc', -2)] }],
        },
      },
      {
        text: 'Wade the ford beside the chain', check: { dc: 14, using: [{ attr: 'might' }, { attr: 'agility' }, { school: 'ice' }] },
        outcomes: {
          success: [{ text: 'Waist-deep, numb, across. Osk applauds slowly.', effects: [sta(-10), rel('$npc', 2)] }],
          fail: [{ text: 'The current takes your feet. You crawl out half-frozen downstream.', effects: [hp(-8), sta(-15), injury('frostbitten_fingers')] }],
        },
      },
      { text: 'Stare him down', badge: 'Technique', show: { techniqueTag: 'intimidate' }, cost: [vigor(-8)], outcomes: [{ text: 'He lifts the chain without a word. He will not forget it.', effects: [rel('$npc', -4), honor(-1)] }] },
    ],
  },
  {
    id: 'nm_ff_caravan', title: 'Wine from the South', kind: 'merchant', decks: ['frostford'],
    text: 'A caravan from Aldermere unloads casks of fine wine on the near bank. The clans pay triple for it in Skaldhold, if it gets there unbroken.',
    choices: [
      { text: 'Buy two casks to carry north', cost: [pay(30)], outcomes: [{ text: 'Strapped to your pack, sloshing.', effects: [item('fine_wine', 2)] }] },
      { text: 'Hire on as a guard to the inn and back', cost: [time(1)], outcomes: [{ weight: 3, text: 'An uneventful day. Paid in coin and wine.', effects: [gold(12), item('fine_wine', 1)] }, { weight: 1, text: 'Cutpurses try their luck.', effects: [fight('cutpurse', [gold(20)], [hp(-6)])] }] },
      { text: 'Sell them your silver ring for southern prices', show: { item: 'silver_ring' }, cost: [item('silver_ring', -1)], outcomes: [{ text: 'They pay well for "authentic clan silver".', effects: [gold(35)] }] },
    ],
  },
  {
    id: 'nm_ff_ice_breaks', title: 'The Ice Breaks', kind: 'social', decks: ['frostford'], cond: { season: ['winter', 'spring'] },
    text: 'A crack like an axe-blow: a cart and its driver are through the river ice, horse screaming, man clinging to the edge.',
    choices: [
      {
        text: 'Crawl out on the ice to him', check: { dc: 15, using: [{ attr: 'agility' }, { attr: 'might' }, { beastAbility: 'carry' }] },
        outcomes: {
          success: [{ text: 'You drag him out by the collar. The whole bank cheers.', effects: [rep(5), morality(3), fame(2)] }],
          partial: [{ text: 'You both go in, and both come out, barely.', effects: [hp(-8), rep(3), morality(3)] }],
          fail: [{ text: 'The ice gives under you. Others pull you both out.', effects: [hp(-12), injury('frostbitten_fingers'), morality(2)] }],
        },
      },
      { text: 'Freeze the water solid around him', badge: 'Ice', show: { school: { id: 'ice' } }, cost: [mana(-12)], outcomes: [{ text: 'The river locks hard. He walks out. The townsfolk look at you differently now.', effects: [rep(6), fame(2), schXp(15, 'ice')] }] },
      { text: 'Shout for help and hold a rope', show: { item: 'rope' }, outcomes: [{ text: 'Slow, safe, and he lives, though the cart is lost.', effects: [rep(2), morality(2)] }] },
      { text: 'Look away', outcomes: [{ text: 'Others go. Someone notes that you did not.', effects: [rep(-2), morality(-2)] }] },
    ],
  },
  {
    id: 'nm_ff_smugglers', title: 'A Barge at Midnight', kind: 'crime', decks: ['frostford'], cond: { time: ['dusk', 'night'] },
    text: 'A flat barge noses into the reeds below the ford. The crates smell of grave-dirt: necromancers\' reagents, banned in the Northmarch, bound for somewhere south.',
    choices: [
      { text: 'Help them unload, for a cut', badge: 'Crime', outcomes: [{ text: 'An hour\'s work, a heavy purse, and a smell that will not wash out.', effects: [gold(35), infamy(4), morality(-3)] }] },
      { text: 'Tip off Osk and the ford-guard', outcomes: [{ text: 'The barge burns at dawn. Osk shakes your hand. Someone downstream curses your name.', effects: [rep(4), honor(2), rel('nm_osk_ferrywarden', 6)] }] },
      {
        text: 'Shake them down yourself', check: { dc: 15, using: [{ attr: 'might' }, { martial: true }, { meter: 'infamy', per: 0.1 }] },
        outcomes: {
          success: [{ text: 'They pay you to forget them.', effects: [gold(25), infamy(2), honor(-2)] }],
          fail: [{ text: 'They have more knives than you thought.', effects: [fight('bandit', [gold(20)], [hp(-10)])] }],
        },
      },
      { text: 'Pocket a grave-reagent for study', badge: 'Necromancy', show: { school: { id: 'necromancy' } }, outcomes: [{ text: 'Bone-salt and corpse-wax. Illegal, and very instructive.', effects: [schXp(20, 'necromancy'), item('reagent_pouch', 1), infamy(2)] }] },
    ],
  },
  {
    id: 'nm_ff_inn_brawl', title: 'Brawl at the Warm Hearth', kind: 'social', decks: ['frostford'], npc: { id: 'nm_maren_hearth' },
    text: 'Clansmen and southern teamsters at the Warm Hearth have reached the "your mother" stage of the debate. Maren Hearthkeeper reaches under the bar for her club.',
    choices: [
      { text: 'Back the clansmen', check: { dc: 13, using: MIGHT }, outcomes: {
        success: [{ text: 'Southerners in the snow. Clan cheers. Maren\'s bill for the window.', effects: [clan(3), crown(-2), pay(5), mxp(10)] }],
        fail: [{ text: 'A teamster lays you out with a stool.', effects: [hp(-8), injury('concussion')] }],
      } },
      { text: 'Help Maren break it up', check: { dc: 14, using: [{ attr: 'might' }, { attr: 'charisma' }] }, outcomes: {
        success: [{ text: 'Order restored. Maren pours you one on the house, and remembers.', effects: [rel('$npc', 8), rep(2)] }],
        fail: [{ text: 'Both sides turn on you.', effects: [hp(-10), rel('$npc', 2)] }],
      } },
      { text: 'Lift a purse in the chaos', badge: 'Crime', check: { dc: 13, using: AGILE }, outcomes: {
        success: [{ text: 'A teamster\'s week of wages.', effects: [gold(18), morality(-3)] }],
        fail: [{ text: 'Maren sees. You are not welcome here for a while.', effects: [rel('$npc', -12), infamy(2)] }],
      } },
      { text: 'Finish your stew outside', outcomes: [{ text: 'It is cold. So is the stew.', effects: [] }] },
    ],
  },
  {
    id: 'nm_ff_refugees', title: 'Folk from the North', kind: 'social', decks: ['frostford'], cond: { calamityStage: { min: 1 } },
    text: 'A column of families from the far steadings shuffles to the ford: whatever is happening in the world has reached the north too. They want to cross south, and Osk wants a toll.',
    choices: [
      { text: 'Pay their toll', cost: [pay(20)], outcomes: [{ text: 'They cross, blessing you in a dialect you barely follow.', effects: [morality(5), rep(4), fame(1)] }] },
      { text: 'Escort them to Aldermere', cost: [time(2), sta(-10)], outcomes: [{ text: 'Long days, short food, and nobody lost.', effects: [morality(6), crown(3), rep(3), honor(2)] }] },
      { text: 'Share your rations', show: { item: 'rations' }, cost: [item('rations', -2)], outcomes: [{ text: 'It is not much. It is noticed.', effects: [morality(3), rep(2)] }] },
      { text: 'Hire the strongest as porters, cheap', outcomes: [{ text: 'Useful hands for little coin. Fair, if you squint.', effects: [gold(10), morality(-2)] }] },
    ],
  },
  {
    id: 'nm_ff_scholar_runes', title: 'The Shivering Scholar', kind: 'class', decks: ['frostford'], npc: { id: 'nm_ilse_quill' },
    text: 'Ilse Quill of the Royal Arcanum sits wrapped in four blankets, copying clan runes from a rubbing. "Nobody here will translate for a crown scholar. Please."',
    choices: [
      { text: 'Compare notes, mage to mage', badge: 'Wizard', show: { class: 'wizard' }, cost: [time(1)], outcomes: [{ text: 'Her ice theory and your intuition meet halfway. Both of you learn.', effects: [schXp(35), rel('$npc', 8), prestige(2)] }] },
      {
        text: 'Translate for her among the clans', cost: [time(1)], check: { dc: 14, using: TALK },
        outcomes: {
          success: [{ text: 'A week of tea with suspicious elders. She pays, and writes your name in her report.', effects: [gold(20), prestige(3), rel('$npc', 6)] }],
          fail: [{ text: 'An elder decides she is a spy and you are her accomplice.', effects: [clan(-3), rel('$npc', 2)] }],
        },
      },
      { text: 'Warn the clans a crown scholar is copying sacred runes', outcomes: [{ text: 'Her rubbings go into the fire. The clans approve. She does not.', effects: [clan(4), crown(-3), rel('$npc', -15)] }] },
    ],
  },
  {
    id: 'nm_ff_trapper', title: 'Kol\'s Trapline', kind: 'class', decks: ['frostford'], npc: { id: 'nm_kol_greymantle' },
    text: 'Kol Greymantle is skinning hares on his porch. He knows every trail in the Wolfpine and talks about them only to people he likes.',
    choices: [
      { text: 'Ask about rare beasts on his trails', badge: 'Tamer', show: { class: 'beast_tamer' }, cost: [pay(10)], outcomes: [{ text: '"Thunder-rams on the Greycliff. Mind the wind." He marks the path.', effects: [enc('thunder_ram'), rel('$npc', 3)] }] },
      { text: 'Pay him to teach you the bow', cost: [pay(35), time(1)], outcomes: [{ text: 'Breathe out, then loose. Hawk-eyed, they call it.', effects: [learnStyle('hawk_eye'), rel('$npc', 4)] }] },
      { text: 'Walk his traps with him', cost: [time(1), sta(-10)], outcomes: [{ text: 'Cold work, honest pay, and a few words from a quiet man.', effects: [gold(10), rel('$npc', 6), mxp(8)] }] },
    ],
  },
  {
    id: 'nm_ff_ice_fishing', title: 'Ice Fishing', kind: 'loot', decks: ['frostford'], cond: { season: 'winter' },
    text: 'Holes in the river ice, a line, a stool and silence. The old men say the river gives what it wants to give.',
    choices: [
      { text: 'Fish all day', cost: [time(1)], outcomes: [
        { weight: 4, text: 'Enough fish to eat well and sell a few.', effects: [item('rations', 2), san(6)] },
        { weight: 1, text: 'A river-mussel with a pearl inside.', effects: [item('pearl', 1), san(6)] },
        { weight: 1, text: 'Something big pulls you halfway into the hole.', effects: [hp(-6), sta(-10)] },
      ] },
      { text: 'Sit with the old men and listen', outcomes: [{ text: 'Gossip from both banks. A clan feud here, a smuggler there.', effects: [san(8), stag(-6)] }] },
    ],
  },
  {
    id: 'nm_ff_wanted', title: 'Wanted: Red Sigurd', kind: 'rumor', decks: ['frostford'],
    text: 'A bounty notice is nailed to the ford-post: Red Sigurd, outlaw chief, robbing carts on the southern road. The reward is signed by both Osk and a crown magistrate, which is a first.',
    choices: [
      { text: 'Take the notice', outcomes: [{ text: 'Folded into your coat. The bounty board will honor it.', effects: [item('bounty_notice', 1), offer('nm_c_ff_red_sigurd')] }] },
      { text: 'Ask Maren where Sigurd drinks', check: { dc: 13, using: TALK }, outcomes: {
        success: [{ text: 'She knows. She charges you a silver to say it.', effects: [pay(2), offer('nm_c_ff_red_sigurd'), flag('nm_sigurd_lead')] }],
        fail: [{ text: '"Never heard of him," she lies.', effects: [] }],
      } },
      { text: 'Leave it for braver fools', outcomes: [{ text: 'Somebody else will try.', effects: [] }] },
    ],
  },
  {
    id: 'nm_ff_two_shrines', title: 'Two Shrines at the Ford', kind: 'blessing', decks: ['frostford'],
    text: 'On the south bank, a sunburst shrine to Solenne. On the north bank, an antler cairn to Verdana. Travellers bow to one, or the other, rarely both.',
    choices: [
      { text: 'Leave an offering at Solenne\'s shrine', cost: [pay(5)], outcomes: [{ text: 'Warmth on your face for a moment, though the sky is grey.', effects: [piety(5, 'solenne'), crown(1)] }] },
      { text: 'Add a stone to Verdana\'s cairn', outcomes: [{ text: 'A crow lands on the cairn and watches you go.', effects: [piety(4), clan(1)] }] },
      { text: 'Honor both, loudly', outcomes: [{ text: 'Both sets of faithful think you are mocking them.', effects: [piety(1), piety(1, 'solenne'), rep(-1)] }] },
    ],
  },
  {
    id: 'nm_ff_silverleaf', title: 'Silverleaf Under the Snow', kind: 'ingredient', decks: ['frostford'],
    text: 'Along the riverbank, silver-green leaves poke up through the snow where warm springs seep out. Silverleaf, and plenty of it.',
    choices: [
      { text: 'Gather what you can', cost: [time(1), sta(-5)], outcomes: [{ text: 'Cold fingers, full pouch.', effects: [ingr('silverleaf', 2)] }] },
      { text: 'Harvest it properly, roots and all', badge: 'Alchemist', show: { alchemyRank: { min: 1 } }, cost: [time(1)], outcomes: [{ text: 'You know which leaves to leave. The patch will grow back stronger.', effects: [ingr('silverleaf', 3), alcXp(15)] }] },
      { text: 'Sell the patch\'s location to a herbalist', outcomes: [{ text: 'Easy coin. The patch is stripped bare by spring.', effects: [gold(12)] }] },
    ],
  },
  {
    id: 'nm_ff_two_taxes', title: 'Two Tax-Men', kind: 'intrigue', decks: ['frostford'],
    text: 'A clan collector and a crown collector arrive at the ford on the same morning, both demanding the season\'s tax from every traveller. Neither will budge.',
    choices: [
      { text: 'Pay the clan', cost: [pay(10)], outcomes: [{ text: 'The clan man nods. The crown man writes your name down.', effects: [clan(4), crown(-3)] }] },
      { text: 'Pay the crown', cost: [pay(10)], outcomes: [{ text: 'A stamped receipt. The clan man spits near your boots.', effects: [crown(4), clan(-3)] }] },
      {
        text: 'Broker a split between them', check: { dc: 16, using: [{ attr: 'charisma' }, { meter: 'influence', per: 0.2 }] },
        outcomes: {
          success: [{ text: 'Half each. Both grumble; neither draws steel. Word gets around.', effects: [influence(3), clan(2), crown(2)] }],
          fail: [{ text: 'They agree on one thing: you should pay both.', effects: [pay(20)] }],
        },
      },
      { text: 'Slip across the ice before either sees you', check: { dc: 13, using: AGILE }, outcomes: {
        success: [{ text: 'Free passage, cold feet.', effects: [sta(-5)] }],
        fail: [{ text: 'Both see you. Both fine you.', effects: [pay(15), infamy(1)] }],
      } },
    ],
  },
  {
    id: 'nm_ff_lost_pilgrim', title: 'Lost in the Whiteout', kind: 'social', decks: ['frostford'], cond: { season: 'winter' },
    text: 'A pilgrim set out for Skaldhold\'s grove-temple at noon. By dusk the snow is sideways and she has not arrived. Her companions beg for help.',
    choices: [
      {
        text: 'Search the road in the storm', cost: [time(1), sta(-12)], check: { dc: 15, using: SURVIVE },
        outcomes: {
          success: [{ text: 'You find her huddled behind a cairn and carry her back.', effects: [morality(4), rep(4), piety(3)] }],
          fail: [{ text: 'You find nothing but the storm, and it nearly finds you.', effects: [hp(-10), injury('frostbitten_fingers')] }],
        },
      },
      { text: 'Send your beast to track her', show: { beast: { ability: 'scout' } }, outcomes: [{ text: 'Your beast returns at a run and leads you to her.', effects: [morality(4), rep(4), bond(8)] }] },
      { text: 'Light a beacon on the ford-tower', show: { itemTag: 'light' }, cost: [time(1)], outcomes: [{ text: 'She walks out of the snow toward your light at midnight.', effects: [morality(3), rep(3)] }] },
      { text: 'Wait for the storm to pass', outcomes: [{ text: 'They find her in spring.', effects: [morality(-2), san(-5)] }] },
    ],
  },
  {
    id: 'nm_ff_ram_fair', title: 'The Spring Ram Fair', kind: 'beast', decks: ['frostford'], cond: { season: 'spring' },
    text: 'Herders bring their beasts to the ford to trade. Tethered apart from the goats, a young thunder-ram stamps sparks from the stones.',
    choices: [
      { text: 'Buy the thunder-ram', cost: [pay(90)], outcomes: [{ text: 'It head-butts you once, then follows you home.', effects: [{ op: 'beast', id: 'thunder_ram', bond: 1 }] }] },
      { text: 'Calm it enough to try a taming', badge: 'Tamer', show: { class: 'beast_tamer' }, cost: [pay(20)], outcomes: [{ text: 'The herder lets you try, for a fee.', effects: [enc('thunder_ram')] }] },
      { text: 'Bet on the ram-butting contest', cost: [pay(10)], outcomes: [{ weight: 1, text: 'Your ram wins!', effects: [gold(25)] }, { weight: 1, text: 'Your ram wanders off mid-bout.', effects: [] }] },
    ],
  },
  {
    id: 'nm_ff_southern_duel', title: 'A Knight\'s Insult', kind: 'combat', decks: ['frostford'],
    text: 'A knight of Aldermere, on his way north, declares clan duels "butchery for goatherds" and offers to teach anyone present a civilized duel: first blood, southern rules.',
    choices: [
      {
        text: 'Accept, and win it northern-style', check: { dc: 18, using: DUEL, label: 'duel' },
        outcomes: {
          success: [{ text: 'First blood is his. The clansmen carry you on their shoulders.', effects: [honor(4), fame(4), clan(4), crown(-2), mxp(35)] }],
          partial: [{ text: 'You draw blood at the same moment. He bows; so do you.', effects: [honor(3), fame(2), mxp(20), hp(-5)] }],
          fail: [{ text: 'He is very good. He bows over you as you bleed.', effects: [hp(-12), honor(1), mxp(10)] }],
        },
      },
      { text: 'Answer his insult with wit', check: { dc: 15, using: TALK }, outcomes: {
        success: [{ text: 'Laughter from both banks. He leaves red-faced and unbled.', effects: [clan(2), fame(1)] }],
        fail: [{ text: 'He out-talks you as well.', effects: [clan(-1)] }],
      } },
      { text: 'Let him have his say', outcomes: [{ text: 'He rides on, pleased with himself.', effects: [honor(-1)] }] },
    ],
  },
  {
    id: 'nm_ff_frost_fever', title: 'Frost Fever', kind: 'class', decks: ['frostford'], cond: { season: ['winter', 'autumn'] },
    text: 'Half of Frostford is coughing blue. The healer from Skaldhold is snowed in. Somebody says you know herbs.',
    choices: [
      {
        text: 'Brew a cure in Maren\'s kitchen', badge: 'Alchemist', show: { class: 'alchemist' }, cost: [time(1)], check: { dc: 15, using: ALCH },
        outcomes: {
          crit: [{ text: 'The fever breaks in a night. You work out a new remedy in the process.', effects: [alcXp(30), rep(6), fame(3), learnRecipe('antidote')] }],
          success: [{ text: 'Bitter, foul, and effective. The town owes you.', effects: [alcXp(25), rep(5), gold(15)] }],
          fail: [{ text: 'Your brew helps a little, and you catch the fever yourself.', effects: [alcXp(10), hp(-8), tox(5)] }],
        },
      },
      { text: 'Heal the worst cases with magic', badge: 'Healing', show: { school: { id: 'healing' } }, cost: [mana(-20)], outcomes: [{ text: 'Your hands are warm in a cold town.', effects: [schXp(25, 'healing'), rep(5), morality(3)] }] },
      { text: 'Fetch Gunnar Half-Hand from Skaldhold', cost: [time(2), sta(-10)], outcomes: [{ text: 'Through the drifts and back with a grumbling surgeon.', effects: [rep(4), rel('nm_gunnar_halfhand', 4), morality(2)] }] },
      { text: 'Leave town before you catch it', outcomes: [{ text: 'Healthy, and remembered as the one who left.', effects: [rep(-3)] }] },
    ],
  },
  {
    id: 'nm_ff_wolf_night', title: 'Wolves at the Palisade', kind: 'beast', decks: ['frostford'], cond: { time: ['dusk', 'night'] },
    text: 'Howling, then scratching at the town palisade. A lean pack has come down from the Wolfpine, hungry enough to be bold.',
    choices: [
      { text: 'Go out and meet them', outcomes: [{ text: 'Eyes in the dark, then teeth.', effects: [fight('wolf', [rep(4), fame(1), loot('loot_beast')], [hp(-8), injury('deep_scar')])] }] },
      { text: 'Throw them meat to draw them off', show: { item: 'rations' }, cost: [item('rations', -1)], outcomes: [{ text: 'They take it and slink away. They will remember the easy meal.', effects: [morality(1)] }] },
      { text: 'Calm the pack with a tamer\'s call', badge: 'Tamer', show: { class: 'beast_tamer' }, check: { dc: 14, using: TAMER }, outcomes: {
        success: [{ text: 'The lead wolf sits. Then the pack turns for the trees.', effects: [bond(10), rep(5), morality(2)] }],
        fail: [{ text: 'They do not listen. You barely make it back over the wall.', effects: [hp(-8)] }],
      } },
      { text: 'Bar your door', outcomes: [{ text: 'In the morning, two goats are missing.', effects: [rep(-1)] }] },
    ],
  },
  {
    id: 'nm_ff_ford_chains', title: 'The Ford-Chains Snap', kind: 'class', decks: ['frostford'], cond: { class: 'blacksmith' },
    text: 'The great chains that guide carts across the ford have snapped in the frost. Frostford has no smith, and Osk is looking at your hands.',
    choices: [
      {
        text: 'Forge new links on a borrowed anvil', cost: [time(1)], check: { dc: 14, using: SMITH },
        outcomes: {
          success: [{ text: 'Links that will outlast the ferrywarden. Osk pays in silver and free crossings.', effects: [smXp(30), gold(20), rel('nm_osk_ferrywarden', 8), rep(4)] }],
          fail: [{ text: 'The cold makes the iron brittle. A link snaps on the first cart.', effects: [smXp(12), rep(-2)] }],
        },
      },
      { text: 'Patch them quickly for double pay', outcomes: [{ text: 'They will hold a season. Probably.', effects: [gold(30), smXp(10), honor(-2), flag('nm_bad_chains')] }] },
      { text: 'Refuse: send for Torvald', outcomes: [{ text: 'Torvald comes, eventually, and tells everyone you would not.', effects: [rel('nm_smith_torvald', 3), rep(-1)] }] },
    ],
  },
  {
    id: 'nm_ff_veteran', title: 'The Old Shield-Wall', kind: 'class', decks: ['frostford'], cond: { class: 'swordsman' },
    text: 'An old clan veteran with one eye watches you train by the river. "You fight like a duelist. Duelists die in shield-walls. Want to know why?"',
    choices: [
      { text: 'Learn the shield-wall from him', cost: [time(1), sta(-12)], outcomes: [{ text: 'Shoulder to shoulder, he makes you take blows rather than dodge them. Your body learns.', effects: [mxp(40), sxp(15), hp(-4)] }] },
      { text: 'Spar with him for coin', check: { dc: 14, using: MARTIAL }, outcomes: {
        success: [{ text: 'He pays up, laughing. "Not bad, duelist."', effects: [gold(10), mxp(20)] }],
        fail: [{ text: 'One eye is plenty, it turns out.', effects: [hp(-6), pay(10), mxp(15)] }],
      } },
      { text: 'Buy him a drink and hear his stories', cost: [pay(3)], outcomes: [{ text: 'Forty years of battles. You learn more about fear than technique.', effects: [san(6), mxp(10)] }] },
    ],
  },
  {
    id: 'nm_ff_crown_levy', title: 'The Crown\'s Recruiter', kind: 'recruitment', decks: ['frostford'],
    text: 'A crown recruiter sets up a table on the south bank, offering a silver bonus to northerners who join the royal levy. The clans call it poaching.',
    choices: [
      { text: 'Sign up for a season of patrols', cost: [time(4)], outcomes: [{ text: 'A season of southern roads and southern pay.', effects: [gold(30), crown(8), clan(-4), mxp(30)] }] },
      { text: 'Talk young clansmen out of signing', check: { dc: 14, using: TALK }, outcomes: {
        success: [{ text: 'The table empties. The recruiter glares.', effects: [clan(4), crown(-3)] }],
        fail: [{ text: 'They sign anyway, to spite you.', effects: [] }],
      } },
      { text: 'Expose his "bonus" as half what the crown pays', check: { dc: 15, using: WITS }, outcomes: {
        success: [{ text: 'He was skimming. The magistrate is interested; so is the clan.', effects: [crown(2), clan(3), honor(2), gold(10)] }],
        fail: [{ text: 'You can\'t prove it. He threatens to report you for sedition.', effects: [crown(-2)] }],
      } },
    ],
  },
  {
    id: 'nm_ff_silent_travelers', title: 'The Silent Travellers', kind: 'calamity', decks: ['frostford'], cond: { calamity: 'plague_of_silence' },
    text: 'A family crosses the ford from the south. None of them speak. They smile, and point, and their eyes are wet. Maren will not let them into the inn.',
    choices: [
      { text: 'Turn them back at the ford', outcomes: [{ text: 'They go without a sound. The town breathes again.', effects: [doom(-1), morality(-3), rep(2)] }] },
      { text: 'House them in the barn and watch them', cost: [time(1)], outcomes: [{ weight: 2, text: 'You learn something: the silence spreads by song, not breath.', effects: [flag('nm_silence_lore'), san(-6), doom(-1)] }, { weight: 1, text: 'You wake unable to speak for a day.', effects: [san(-12)] }] },
      { text: 'Purify them', badge: 'Purify', show: { spell: 'tag:purify' }, cost: [mana(-20)], outcomes: [{ text: 'One of them says "thank you". It is the first word in weeks.', effects: [doom(-2), fame(3), morality(4)] }] },
    ],
  },
  {
    id: 'nm_ff_axe_delivery', title: 'A Dead Man\'s Axe', kind: 'relationship', decks: ['frostford'], once: true, cond: { flag: 'nm_axe_promise' },
    text: 'You find the oath-brother mending nets by the ford: grey, broad, alone. He sees the axe in your hands before you speak, and sits down slowly.',
    choices: [
      { text: 'Give him the axe and the words', outcomes: [{ text: '"Boots on," he repeats, and laughs, and weeps. He presses a silver ring into your hand: his brother\'s.', effects: [unflag('nm_axe_promise'), honor(6), item('silver_ring', 1), clan(3)] }] },
      { text: 'Ask a price for the delivery', outcomes: [{ text: 'He pays without a word. It is the silence you remember.', effects: [unflag('nm_axe_promise'), gold(20), honor(-2)] }] },
    ],
  },
]);
