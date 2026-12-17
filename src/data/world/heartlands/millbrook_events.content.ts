import { content } from '../../schemas';
import { hiddenDeed } from '../../standing/witness';
import {
  gold, rep, crown, fame, honor, infamy, influence, morality, piety, hp, stam, sanity, time, flag, item, potion, ingredient,
  loot, rel, meet, injury, chain, encounter, fight, CHA, INT, AGI, MIG, LUCK, FIGHT, TALK, ARCANA, BREW, FORGE, TAME, TRACK,
} from './hl_helpers';

/** Millbrook, the crossroads market town (deck `millbrook`): 20 events — gossip, harvest, crime, one per core class. */
export default content('event', [
  {
    id: 'hl_mb_market_day', title: 'Market Day at the Crossroads', kind: 'merchant', decks: ['millbrook'],
    text: 'Three roads meet in Millbrook square and every cart in the Heartlands seems to have stopped here. Rope, rations, pots, pigs and a great deal of shouting.',
    choices: [
      { text: 'Stock up on travel supplies (12 gold)', cost: [gold(-12)], outcomes: [{ text: 'Rope, rations and two torches, wrapped in sacking.', effects: [item('rope'), item('rations', 2), item('torch', 2)] }] },
      { text: 'Haggle for a reagent pouch', check: { dc: 14, using: CHA },
        outcomes: {
          success: [{ text: 'Eight gold, and the herb-wife throws in a sprig of silverleaf.', effects: [gold(-8), item('reagent_pouch'), ingredient('silverleaf')] }],
          fail: [{ text: 'Twenty gold, and she still looks insulted.', effects: [gold(-20), item('reagent_pouch')] }],
        },
      },
      { text: 'Sell your surplus from a borrowed stall', cost: [time(1)], outcomes: [
        { weight: 2, text: 'A brisk afternoon. Farmers pay in copper and cheese.', effects: [gold(14)] },
        { weight: 1, text: 'Rain. Nobody buys anything.', effects: [gold(2), sanity(-1)] },
      ] },
      { text: 'Just enjoy the noise', outcomes: [{ text: 'Hot chestnuts and gossip. You feel almost normal.', effects: [sanity(3), stam(3)] }] },
    ],
  },
  {
    id: 'hl_mb_mill_fire', title: 'Fire at the Upper Mill', kind: 'social', decks: ['millbrook'], rarity: 'uncommon',
    text: 'Smoke pours from the upper mill. Flour dust burns like oil, and someone is still inside: Odo Brakes\'s apprentice, by the screaming.',
    choices: [
      { text: 'Run in after him', check: { dc: 16, using: [{ attr: 'might' }, { attr: 'agility' }, { attr: 'willpower' }] },
        outcomes: {
          success: [{ text: 'You come out coughing with the lad over your shoulder. Millbrook will buy your drinks for a year.', effects: [rep(8), fame(5), morality(4), hp(-6), rel('hl_miller_odo', 15)] }],
          fail: [{ text: 'You get him out, but the beam that falls on you leaves its mark.', effects: [rep(8), morality(4), injury('burn_scars'), hp(-12), rel('hl_miller_odo', 15)] }],
        },
      },
      { text: 'Smother the flames with magic', badge: 'Water/Ice', show: { any: [{ school: { id: 'water', rank: 1 } }, { school: { id: 'ice', rank: 1 } }, { school: { id: 'air', rank: 2 } }] }, outcomes: [{ text: 'Steam, hiss, silence. The mill stands, blackened but whole.', effects: [rep(10), fame(4), { op: 'schoolXp', school: '*', amount: 12, source: 'practice' }, rel('hl_miller_odo', 20)] }] },
      { text: 'Organize a bucket line', cost: [stam(-10), time(1)], outcomes: [{ text: 'Thirty villagers, one rhythm. The lad is pulled through a window and the fire is held.', effects: [rep(6), honor(2), rel('hl_miller_odo', 8)] }] },
      { text: 'Pocket the flour-tax coins in the confusion', outcomes: [{ text: 'The tax box was by the door. Nobody will look for it in the ashes.', effects: [gold(25), ...hiddenDeed(-12, 0.25, { reputation: -10, infamy: 5 })] }] },
    ],
  },
  {
    id: 'hl_mb_gossip', title: 'Odo\'s Long Table', kind: 'rumor', decks: ['millbrook'], npc: { id: 'hl_miller_odo' },
    text: 'At the Wheel & Sheaf, Odo Brakes the miller holds court over a long table of farmers. Nothing happens in three roads\' distance that Odo does not hear first.',
    choices: [
      { text: 'Buy a round and listen (6 gold)', cost: [gold(-6)], outcomes: [
        { weight: 1, text: 'Bandits on the Thornvale road; a new toll, and a captain with a scar.', effects: [meet('$npc'), rel('$npc', 4), flag('hl_heard_toll')] },
        { weight: 1, text: 'A herb-woman by the millpond grows things no one else can.', effects: [meet('$npc'), rel('$npc', 4), meet('hl_herbalist_wren')] },
        { weight: 1, text: 'Something walks in the Greywood at night: lights that move like foxes.', effects: [meet('$npc'), rel('$npc', 4), flag('hl_heard_foxlights')] },
      ] },
      { text: 'Trade gossip of your own', check: { dc: 12, using: CHA },
        outcomes: {
          success: [{ text: 'Your tale of the capital is a hit. Odo slaps the table and adopts you as a regular.', effects: [meet('$npc'), rel('$npc', 8), rep(2)] }],
          fail: [{ text: 'Your story falls flat. Odo tells it better, from memory, an hour later.', effects: [meet('$npc'), rel('$npc', 2)] }],
        },
      },
      { text: 'Sit in the corner and keep your counsel', outcomes: [{ text: 'You eat well and are left alone. Sometimes that is enough.', effects: [sanity(2)] }] },
    ],
  },
  {
    id: 'hl_mb_old_soldier', title: 'The Old Soldier\'s Story', kind: 'rumor', decks: ['millbrook'], once: true,
    cond: { not: { chain: { id: 'chain_heartlands_iron_door' } } },
    text: 'A one-legged veteran by the inn fire says he served on the Greywood patrol forty years ago. "There\'s an iron door in a hill out there. We were told to guard it. We were never told from what."',
    choices: [
      { text: 'Buy him a meal and hear it all', cost: [gold(-3), time(1)], outcomes: [{ text: 'He tells of a key carried off to the Royal Archive, and of knocking. From the inside. You resolve to find that door.', effects: [chain('chain_heartlands_iron_door', 'start'), morality(1)] }] },
      { text: 'Ask about it with a seer\'s eye', badge: 'Divination', show: { spell: 'tag:scry' }, outcomes: [{ text: 'In his memory you see the hillside clearly: a split oak, a stream, the door. He was not lying.', effects: [chain('chain_heartlands_iron_door', 'start'), flag('hl_door_located')] }] },
      { text: 'Laugh it off as an old man\'s ghost story', outcomes: [{ text: 'He shrugs. "Your loss. Or your luck."', effects: [] }] },
    ],
  },
  {
    id: 'hl_mb_herbalist', title: 'Wren\'s Garden by the Millpond', kind: 'ingredient', decks: ['millbrook'], npc: { id: 'hl_herbalist_wren' },
    text: 'Wren Ashby\'s garden is a riot of herbs fenced with bee-skeps. The halfling herbalist looks up from her rows. "Buying, weeding, or stealing?"',
    choices: [
      { text: 'Buy herbs (10 gold)', cost: [gold(-10)], outcomes: [{ text: 'Silverleaf for the wound, bloodmoss for the blood.', effects: [ingredient('silverleaf', 2), ingredient('bloodmoss'), meet('$npc')] }] },
      { text: 'Weed for her in exchange', cost: [time(1), stam(-6)], outcomes: [{ text: 'Your back aches; your satchel is full; she talks the whole time about soil.', effects: [ingredient('silverleaf', 2), meet('$npc'), rel('$npc', 6)] }] },
      { text: 'Trade recipes, alchemist to herbalist', badge: 'Alchemist', show: { alchemyRank: { min: 1 } }, outcomes: [{ text: 'She shows you how she makes her antidote, and laughs at how you make yours.', effects: [{ op: 'learnRecipe', recipe: 'antidote' }, { op: 'alchemyXp', amount: 10 }, rel('$npc', 6), meet('$npc')] }] },
      { text: 'Pinch a handful while she\'s turned away', check: { dc: 12, using: AGI },
        outcomes: {
          success: [{ text: 'A fistful of emberroot, unnoticed.', effects: [ingredient('emberroot'), ...hiddenDeed(-3, 0.2, { reputation: -2 })] }],
          fail: [{ text: 'A bee-skep falls. The bees have opinions.', effects: [hp(-6), rel('hl_herbalist_wren', -12)] }],
        },
      },
    ],
  },
  {
    id: 'hl_mb_fox_henhouse', title: 'Light in the Henhouse', kind: 'beast', decks: ['millbrook'],
    text: 'Every night a hen goes missing from the Kettle farm, and every night a faint light flickers in the henhouse. Farmer Kettle has a pitchfork and no patience.',
    choices: [
      { text: 'Wait up and catch the thief', cost: [time(1)], check: { dc: 14, using: TRACK },
        outcomes: {
          success: [{ text: 'A glimmer fox, its tail shedding sparks like dust. It freezes in your lantern light, curious.', effects: [encounter('glimmer_fox'), gold(6)] }],
          fail: [{ text: 'You doze off. Another hen gone.', effects: [stam(-4)] }],
        },
      },
      { text: 'Set a snare and kill it', outcomes: [{ text: 'It is a beautiful thing, dead. Kettle pays you and mutters about luck.', effects: [gold(10), morality(-3)] }] },
      { text: 'Feed it so it leaves the hens alone', show: { item: 'rations' }, cost: [item('rations', -1)], outcomes: [{ text: 'It takes the food and watches you with clever eyes. It will remember you.', effects: [encounter('glimmer_fox'), morality(2)] }] },
      { text: 'Tell Kettle to buy a dog', outcomes: [{ text: 'Good advice. Unwelcome.', effects: [] }] },
    ],
  },
  {
    id: 'hl_mb_harvest_fair', title: 'The Harvest Fair', kind: 'social', decks: ['millbrook'], cond: { season: 'autumn' },
    text: 'Bunting, cider, a greased pole and a wrestling ring. The Millbrook harvest fair is the best day of the year for half the Heartlands.',
    choices: [
      { text: 'Enter the wrestling ring', check: { dc: 14, using: MIG },
        outcomes: {
          success: [{ text: 'You throw the blacksmith\'s son in the final. A wheel of cheese and a cheer.', effects: [fame(3), rep(3), gold(8)] }],
          fail: [{ text: 'The blacksmith\'s son throws you. Into the cider.', effects: [hp(-4), sanity(2)] }],
        },
      },
      { text: 'Buy a ticket in the egg raffle (5 gold)', cost: [gold(-5)], outcomes: [
        { weight: 1, text: 'Your number! A speckled egg, warm, in a straw basket.', effects: [{ op: 'egg', id: '*' }] },
        { weight: 3, text: 'The reeve\'s cousin wins. Again.', effects: [] },
      ] },
      { text: 'Climb the greased pole', check: { dc: 16, using: AGI },
        outcomes: {
          success: [{ text: 'The ham at the top is yours, and the crowd\'s respect.', effects: [item('rations', 3), fame(2)] }],
          fail: [{ text: 'Grease, gravity, ground.', effects: [hp(-3)] }],
        },
      },
      { text: 'Help the reeve keep the peace', cost: [time(1)], outcomes: [{ text: 'You break up two fights and one marriage proposal gone wrong. Reeve Hollis is grateful.', effects: [rep(4), rel('hl_reeve_hollis', 8)] }] },
    ],
  },
  {
    id: 'hl_mb_tax_collector', title: 'The Levy Man', kind: 'crime', decks: ['millbrook'],
    text: 'A crown levy collector and two hired bruisers are hauling the loom out of a weaver\'s cottage. "Three seasons arrears," he says. The weaver says she paid. Nobody can read his ledger but him.',
    choices: [
      { text: 'Pay her arrears (20 gold)', cost: [gold(-20)], outcomes: [{ text: 'The loom goes back in. The weaver cries. The collector pockets the coins with a smirk you will remember.', effects: [rep(5), morality(4)] }] },
      { text: 'Read his ledger yourself', check: { dc: 14, using: INT },
        outcomes: {
          success: [{ text: 'Double entries. You read them out loud to the street. He leaves fast and the reeve will hear of it.', effects: [rep(6), honor(2), crown(-1), flag('hl_levy_fraud')] }],
          fail: [{ text: 'It is gibberish to you too. The loom goes on the cart.', effects: [] }],
        },
      },
      { text: 'Lean on the bruisers', check: { dc: 14, using: FIGHT },
        outcomes: {
          success: [{ text: 'They decide this job doesn\'t pay enough. The collector follows them out.', effects: [rep(5), crown(-4), infamy(2)] }],
          fail: [{ text: 'The bruisers earn their wage on you.', effects: [hp(-10), crown(-2)] }],
        },
      },
      { text: 'Stay out of the crown\'s business', outcomes: [{ text: 'The loom rolls past you up the road.', effects: [morality(-1)] }] },
    ],
  },
  {
    id: 'hl_mb_bandit_toll', title: 'A Toll on the Thornvale Road', kind: 'combat', decks: ['millbrook'],
    text: 'A rope across the Thornvale road and five men with crossbows. "Toll\'s ten gold, by order of nobody." A scarred captain lounges on a stolen milestone.',
    choices: [
      { text: 'Pay the toll (10 gold)', cost: [gold(-10)], outcomes: [{ text: 'Cheaper than a bolt in the leg.', effects: [] }] },
      { text: 'Fight through', outcomes: [{ text: 'The captain stands and draws.', effects: [fight('bandit_captain', [rep(6), fame(4), { op: 'loot', table: 'loot_bandit' }], [gold(-15)])] }] },
      { text: 'Talk them into a better mark', check: { dc: 16, using: TALK },
        outcomes: {
          success: [{ text: 'You describe a fat wine merchant two hours behind you. You feel slightly bad. They let you pass.', effects: [morality(-2)] }],
          fail: [{ text: '"Nice try." The toll is now twenty.', effects: [gold(-20)] }],
        },
      },
      { text: 'Go around through the fields', cost: [time(1)], outcomes: [{ text: 'Mud to the knee, but your purse is intact.', effects: [stam(-6)] }] },
      { text: 'Report the toll to the Adventurers\' Guild', outcomes: [{ text: 'A bounty will be posted. Maybe you will take it.', effects: [item('bounty_notice')] }] },
    ],
  },
  {
    id: 'hl_mb_wayside_shrine', title: 'The Wayside Sun', kind: 'blessing', decks: ['millbrook'],
    text: 'A weathered shrine to Solenne stands at the crossroads, its sun-disc dulled with moss and bird-lime. Farmers touch it for luck as they pass.',
    choices: [
      { text: 'Scrub it clean', cost: [time(1)], outcomes: [{ text: 'By evening the disc catches the sun again. A farmer stops to stare, then smiles at you.', effects: [piety(6), rep(2), sanity(2)] }] },
      { text: 'Leave an offering (5 gold)', cost: [gold(-5)], outcomes: [{ text: 'The coin is gone by morning. Some god, or some boy, is grateful.', effects: [piety(3)] }] },
      { text: 'Pray for guidance', outcomes: [
        { weight: 2, text: 'Only birdsong. But you feel steadier.', effects: [sanity(3)] },
        { weight: 1, text: 'The sun breaks through the clouds exactly as you finish. You choose to believe it.', effects: [sanity(5), piety(2)] },
      ] },
      { text: 'Pry the copper sun-disc loose', outcomes: [{ text: 'It sells for scrap in the next town. Something follows you a while, watching.', effects: [gold(8), piety(-10), ...hiddenDeed(-8, 0.3, { reputation: -6 })] }] },
    ],
  },
  {
    id: 'hl_mb_lost_ledger', title: 'The Miller\'s Missing Ledger', kind: 'mystery', decks: ['millbrook'], npc: { id: 'hl_miller_odo' },
    text: 'Odo Brakes\'s ledger has vanished: every debt owed to him in three villages. "Whoever has it can burn their own line, or sell everyone else\'s."',
    choices: [
      { text: 'Investigate', cost: [time(1)], check: { dc: 14, using: [{ attr: 'intellect' }, { beastAbility: 'scout' }] },
        outcomes: {
          success: [{ text: 'Flour on the windowsill, a heavy boot, a debtor\'s son. You recover it quietly.', effects: [rel('$npc', 12), gold(10), rep(2)] }],
          fail: [{ text: 'You question the wrong family and half the village is offended.', effects: [rep(-3)] }],
        },
      },
      { text: 'Question the suspects with your companion', badge: 'Beast', show: { beast: { ability: 'detect_lies' } }, outcomes: [{ text: 'Your beast bristles at one man\'s answer. He confesses before you ask twice.', effects: [rel('$npc', 12), gold(10), { op: 'beastBond', amount: 6 }] }] },
      { text: 'Find it, and keep a copy for yourself', check: { dc: 16, using: INT },
        outcomes: {
          success: [{ text: 'Odo gets his ledger. You get to know who owes what in the whole valley.', effects: [rel('$npc', 8), influence(4), ...hiddenDeed(-4, 0.15, { honor: -3 })] }],
          fail: [{ text: 'Odo catches you copying it.', effects: [rel('$npc', -15)] }],
        },
      },
      { text: 'Tell him to keep his own books', outcomes: [{ text: 'He grunts. Not a friend today.', effects: [rel('$npc', -3)] }] },
    ],
  },
  {
    id: 'hl_mb_quack', title: 'Doctor Fennimore\'s Miracle Tonic', kind: 'merchant', decks: ['millbrook'],
    text: 'A painted wagon, a top hat, and a voice like warm syrup. "Cures gout, grief and goblin-fever! Two gold the bottle!" A crowd is buying.',
    choices: [
      { text: 'Buy a bottle (2 gold)', cost: [gold(-2)], outcomes: [
        { weight: 1, text: 'Against all odds, it is a real healing draught, if a weak one.', effects: [potion('healing_draught')] },
        { weight: 2, text: 'Coloured water and brandy. You feel briefly wonderful.', effects: [sanity(1)] },
        { weight: 1, text: 'Something in it disagrees with you.', effects: [{ op: 'res', id: 'toxicity', amount: 8 }, hp(-3)] },
      ] },
      { text: 'Expose him by testing the tonic', check: { dc: 14, using: BREW },
        outcomes: {
          success: [{ text: 'You show the crowd what\'s in it. Doctor Fennimore leaves town without his hat.', effects: [rep(4), fame(2), { op: 'alchemyXp', amount: 8 }] }],
          fail: [{ text: 'Your analysis is inconclusive. The crowd boos you.', effects: [rep(-1)] }],
        },
      },
      { text: 'Offer to brew him something real, for a cut', badge: 'Alchemist', show: { class: 'alchemist' }, cost: [time(1)], outcomes: [{ text: 'He pays well and sells your work at triple. Not quite honest, not quite a lie.', effects: [gold(25), { op: 'alchemyXp', amount: 12, source: 'brew' }, honor(-1)] }] },
      { text: 'Ignore him', outcomes: [{ text: 'A fool and his money.', effects: [] }] },
    ],
  },
  {
    id: 'hl_mb_scarecrow', title: 'The Scarecrow That Turns', kind: 'mystery', decks: ['millbrook'], rarity: 'uncommon',
    text: 'In the Pell family\'s barley field, the scarecrow faces a different way each morning. This morning it faces the house, and one of its arms is raised.',
    choices: [
      { text: 'Watch it through the night', cost: [time(1), sanity(-4)], outcomes: [
        { weight: 1, text: 'At midnight it turns. Toward the Greywood. Then it is just straw again. You find a hex-knot sewn inside.', effects: [flag('hl_scarecrow_hex'), gold(6)] },
        { weight: 1, text: 'Nothing happens. In the morning it faces you.', effects: [sanity(-4)] },
      ] },
      { text: 'Burn it', outcomes: [{ text: 'It screams, briefly, like wind in a flue. The Pells pay you and never speak of it.', effects: [gold(8), sanity(-3)] }] },
      { text: 'Ask it who made it', badge: 'Speak with dead', show: { spell: 'tag:speak_dead' }, outcomes: [{ text: 'A dead hedge-witch answers: she wanted the field guarded, and nobody told her to stop. You release her.', effects: [morality(3), piety(3), { op: 'schoolXp', school: 'necromancy', amount: 8 }] }] },
      { text: 'Lift the hex', badge: 'Purify', show: { spell: 'tag:purify' }, outcomes: [{ text: 'A sour smell, a snap of cold, and the straw slumps. Just a scarecrow.', effects: [rep(3), { op: 'schoolXp', school: '*', amount: 8 }] }] },
    ],
  },
  {
    id: 'hl_mb_dry_well', title: 'The Village Well Runs Dry', kind: 'mystery', decks: ['millbrook'],
    text: 'The well on the green has gone dry overnight, in a wet spring. The water-sellers from Thornvale have already raised their price.',
    choices: [
      { text: 'Climb down and look', check: { dc: 14, using: [{ attr: 'agility' }, { itemTag: 'climbing_gear', bonus: 4 }] },
        outcomes: {
          success: [{ text: 'Fresh mortar blocks the old spring channel. Someone did this on purpose.', effects: [flag('hl_well_sabotage'), { op: 'offerContract', contract: 'hl_c_well_mystery' }] }],
          fail: [{ text: 'The rope slips. You find the bottom faster than you meant.', effects: [hp(-8)] }],
        },
      },
      { text: 'Call the water up', badge: 'Water/Earth', show: { any: [{ school: { id: 'water', rank: 2 } }, { school: { id: 'earth', rank: 2 } }, { spell: 'tag:dig' }] }, outcomes: [{ text: 'Stone grinds, water gurgles. The village toasts you in it.', effects: [rep(8), fame(3), { op: 'schoolXp', school: '*', amount: 12, source: 'practice' }] }] },
      { text: 'Have your beast dig at the old channel', badge: 'Beast', show: { beast: { ability: 'dig' } }, outcomes: [{ text: 'Mud flies. Water follows.', effects: [rep(6), { op: 'beastBond', amount: 8 }] }] },
      { text: 'Leave it to the reeve', outcomes: [{ text: 'The reeve posts a notice. Someone will be paid to solve it.', effects: [{ op: 'offerContract', contract: 'hl_c_well_mystery' }] }] },
    ],
  },
  {
    id: 'hl_mb_recruiting_sergeant', title: 'The King\'s Shilling', kind: 'recruitment', decks: ['millbrook'],
    text: 'A sergeant with a drum and a purse sets up outside the inn. "A season on the levy! Food, boots, a silver penny a week, and the King\'s eternal gratitude!"',
    choices: [
      { text: 'Serve one season on the levy', cost: [time(4)], outcomes: [
        { weight: 3, text: 'Drill, marching, and bad food. You come back harder.', effects: [{ op: 'martialXp', amount: 40, source: 'drill' }, gold(12), crown(6), honor(2)] },
        { weight: 1, text: 'Your company runs into bandits on the Cinderpass road.', effects: [{ op: 'martialXp', amount: 40, source: 'combat' }, gold(12), crown(8), hp(-15), fame(3)] },
      ] },
      { text: 'Spend a day drilling with the recruits', cost: [time(1), stam(-8)], outcomes: [{ text: 'You learn a pike-wall and how to curse in four dialects.', effects: [{ op: 'martialXp', amount: 12, source: 'drill' }] }] },
      { text: 'Talk a frightened lad out of signing', check: { dc: 12, using: CHA },
        outcomes: {
          success: [{ text: 'He goes home to his mother\'s farm. The sergeant glares.', effects: [morality(3), crown(-2)] }],
          fail: [{ text: 'He signs anyway, chin high.', effects: [] }],
        },
      },
      { text: 'Walk past', outcomes: [{ text: 'The drum follows you down the street.', effects: [] }] },
    ],
  },
  // ------------------------------------------------------------ class events (one per core class)
  {
    id: 'hl_mb_wizard_sparks', title: 'The Farmhand Who Burns Things', kind: 'class', decks: ['millbrook'], cond: { class: 'wizard' },
    text: 'The Pell barn has caught fire three times this month. The cause, you quickly realize, is the farmhand Tobin: untrained, terrified, and leaking raw fire-magic whenever he is angry.',
    choices: [
      { text: 'Teach him to ground it', cost: [time(1)], check: { dc: 14, using: ARCANA },
        outcomes: {
          success: [{ text: 'By evening he can hold a candle flame without screaming. He looks at you like a saint.', effects: [{ op: 'meetNpc', role: 'apprentice' }, morality(3), rep(3), { op: 'schoolXp', school: '*', amount: 10, source: 'practice' }] }],
          fail: [{ text: 'His fear spikes and the hayloft goes up. Again.', effects: [hp(-6), rep(-2)] }],
        },
      },
      { text: 'Write him a letter for the Royal Arcanum', outcomes: [{ text: 'The Arcanum takes such cases. Whether he survives their exams is another matter.', effects: [morality(2), prestige1()] }] },
      { text: 'Seal his talent away', badge: 'Warding', show: { school: { id: 'warding', rank: 2 } }, outcomes: [{ text: 'It is safer. He will never feel that warmth again, and he thanks you through tears.', effects: [rep(4), morality(-2), { op: 'schoolXp', school: 'warding', amount: 10 }] }] },
      { text: 'Leave; not your problem', outcomes: [{ text: 'You hear about the fourth fire later.', effects: [morality(-2)] }] },
    ],
  },
  {
    id: 'hl_mb_alchemist_murrain', title: 'Murrain in the Herds', kind: 'class', decks: ['millbrook'], cond: { class: 'alchemist' },
    text: 'Cattle are dropping in the pastures south of Millbrook, bellies swollen, eyes milky. The farmers are talking about burning the herds, and then about burning whoever cursed them.',
    choices: [
      { text: 'Brew a drench for the herds', cost: [time(1), ingredient('silverleaf', -1)], check: { dc: 16, using: BREW },
        outcomes: {
          success: [{ text: 'Two days of stirring vats. The herds recover. Millbrook owes you.', effects: [rep(10), gold(20), { op: 'alchemyXp', amount: 20, source: 'brew' }] }],
          fail: [{ text: 'The drench saves half. The other half die, and some farmers blame your vats.', effects: [rep(-2), { op: 'alchemyXp', amount: 8 }] }],
        },
      },
      { text: 'Trace the sickness to its source', check: { dc: 14, using: [{ alchemy: true }, { attr: 'intellect' }] },
        outcomes: {
          success: [{ text: 'Bloodmoss choking the watering pond. You clear it, and keep a sackful.', effects: [rep(5), ingredient('bloodmoss', 3), { op: 'alchemyXp', amount: 10 }] }],
          fail: [{ text: 'Wrong pond. Wrong guess.', effects: [time(1)] }],
        },
      },
      { text: 'Sell "cures" at a steep price', outcomes: [{ text: 'Desperate people pay anything. Your tonic does little.', effects: [gold(40), ...hiddenDeed(-10, 0.35, { reputation: -8, infamy: 4 })] }] },
    ],
  },
  {
    id: 'hl_mb_swordsman_sellsword', title: 'The Crossroads Blade', kind: 'class', decks: ['millbrook'], cond: { class: 'swordsman' },
    text: 'A grey-haired sellsword sits on the crossroads milestone, sword across her knees. "I test every blade that passes. Three touches. Win, and I teach you something. Lose, and you buy dinner."',
    choices: [
      { text: 'Accept the test', check: { dc: 16, using: [{ martial: true }, { style: 'flowing_river' }, { style: 'gale_step' }, { style: 'iron_mountain' }] },
        outcomes: {
          success: [{ text: 'Three touches to two. She grins, and shows you a footwork trick from the northern wars.', effects: [{ op: 'styleXp', style: '*', amount: 20, source: 'master' }, fame(2)] }],
          fail: [{ text: 'She plays with you. Dinner is on you, and you learn more from losing.', effects: [gold(-5), { op: 'martialXp', amount: 12, source: 'spar' }] }],
        },
      },
      { text: 'Ask her to teach you for coin (20 gold)', cost: [gold(-20), time(1)], outcomes: [{ text: 'A hard afternoon. Your arms are lead; your guard is better.', effects: [{ op: 'martialXp', amount: 25, source: 'master' }] }] },
      { text: 'Recognize her style and name it', show: { martialLevel: { min: 4 } }, outcomes: [{ text: '"Few know that style lives." She shares wine and stories of the last Sword Saint.', effects: [{ op: 'styleXp', style: '*', amount: 12 }, sanity(3), honor(1)] }] },
      { text: 'Walk on by', outcomes: [{ text: '"Coward or wise," she calls. "Can\'t tell yet."', effects: [] }] },
    ],
  },
  {
    id: 'hl_mb_smith_ploughs', title: 'A Village Without a Smith', kind: 'class', decks: ['millbrook'], cond: { class: 'blacksmith' }, npc: { id: 'hl_reeve_hollis' },
    text: 'Millbrook\'s smith died at midsummer and the harvest is near. Reeve Hollis stands by a heap of broken ploughshares and bent sickles. "Name your price."',
    choices: [
      { text: 'Work the dead man\'s forge for a week', cost: [time(2), stam(-10)], outcomes: [{ text: 'Hammer, quench, hammer. The harvest goes in on time.', effects: [gold(25), rep(8), { op: 'smithXp', amount: 22, source: 'commission' }, rel('$npc', 10), meet('$npc')] }] },
      { text: 'Fix only the ploughs, quickly', cost: [time(1)], check: { dc: 12, using: FORGE },
        outcomes: {
          success: [{ text: 'Neat work. The reeve pays and asks you back.', effects: [gold(12), rep(4), { op: 'smithXp', amount: 10, source: 'repair' }, meet('$npc')] }],
          fail: [{ text: 'A share cracks in the furrow on the first day.', effects: [rep(-2), { op: 'smithXp', amount: 4 }, meet('$npc')] }],
        },
      },
      { text: 'Buy the old smith\'s anvil and iron (30 gold)', cost: [gold(-30)], outcomes: [{ text: 'Good iron, a little rust. The widow is glad of the coin.', effects: [{ op: 'material', id: 'iron', qty: 4 }, meet('$npc')] }] },
      { text: 'Decline; you have bigger work', outcomes: [{ text: 'The reeve nods tightly. Millbrook will remember who was too busy.', effects: [rep(-2)] }] },
    ],
  },
  {
    id: 'hl_mb_tamer_snare', title: 'Caught in a Poacher\'s Snare', kind: 'class', decks: ['millbrook'], cond: { class: 'beast_tamer' },
    text: 'In a hedgerow by the Kettle farm, a young mossback boar thrashes in a wire snare, its leg torn. Somewhere nearby, the poacher is coming to check his line.',
    choices: [
      { text: 'Free it and dress the wound', cost: [time(1)], check: { dc: 14, using: TAME },
        outcomes: {
          success: [{ text: 'It lets you work, trembling. Afterwards it will not leave your side.', effects: [encounter('mossback_boar'), { op: 'beastBond', amount: 6, beast: '*' }, morality(3)] }],
          fail: [{ text: 'Freed, it gores your thigh in panic and crashes away.', effects: [hp(-10), morality(2)] }],
        },
      },
      { text: 'Wait for the poacher', outcomes: [{ text: 'He arrives with a cudgel and bad manners.', effects: [fight('bandit', [encounter('mossback_boar'), rep(3)], [])] }] },
      { text: 'Use healing on its leg', badge: 'Healing', show: { school: { id: 'healing', rank: 1 } }, outcomes: [{ text: 'The torn leg knits under your hands. The boar sniffs you thoroughly, then trots after you.', effects: [encounter('mossback_boar'), { op: 'schoolXp', school: 'healing', amount: 8 }] }] },
      { text: 'Leave it to the hedgerow', outcomes: [{ text: 'You walk away from the squealing. It stays with you for a while.', effects: [sanity(-3), morality(-2)] }] },
    ],
  },
  // ------------------------------------------------------------ chain: the Crown's Knife, step 2 (courier)
  {
    id: 'hl_mb_knife_courier', title: 'The Courier at the Wheel & Sheaf', kind: 'chain', decks: ['millbrook'], once: true,
    cond: { chain: { id: 'chain_heartlands_crowns_knife', step: 'overheard' } },
    text: 'The courier you heard about drinks alone at the Wheel & Sheaf, a leather satchel chained to his wrist. He watches the door. He is waiting for someone, and it is not you.',
    choices: [
      { text: 'Lift the letters from his satchel', check: { dc: 16, using: [{ attr: 'agility' }, { itemTag: 'lockpicks', bonus: 3 }] },
        outcomes: {
          success: [{ text: 'Ciphered letters, and a map of a camp in the Greywood marked with a wolf\'s head.', effects: [chain('chain_heartlands_crowns_knife', 'the_camp')] }],
          fail: [{ text: 'He feels the tug, draws steel, and bolts. You get one torn page: a wolf\'s head and the word GREYWOOD.', effects: [chain('chain_heartlands_crowns_knife', 'the_camp'), flag('hl_knife_warned')] }],
        },
      },
      { text: 'Buy him drinks until he talks', cost: [gold(-12), time(1)], check: { dc: 14, using: CHA },
        outcomes: {
          success: [{ text: 'By midnight he is weeping about a camp in the Greywood and men who will kill him if he fails.', effects: [chain('chain_heartlands_crowns_knife', 'the_camp')] }],
          fail: [{ text: 'He drinks your ale and tells you nothing. In the morning he is gone, and so is your trail.', effects: [chain('chain_heartlands_crowns_knife', 'failed')] }],
        },
      },
      { text: 'Turn him in to Reeve Hollis', outcomes: [{ text: 'The reeve\'s men take him. Under questioning he names a Greywood camp, but word of the arrest will spread.', effects: [chain('chain_heartlands_crowns_knife', 'the_camp'), flag('hl_knife_warned'), rel('hl_reeve_hollis', 6)] }] },
    ],
  },
]);

function prestige1() { return { op: 'meter' as const, id: 'prestige', amount: 1 }; }
