import { content } from '../../schemas';
import { hiddenDeed } from '../../standing/witness';
import {
  gold, rep, crown, dawn, fame, honor, infamy, morality, piety, hp, stam, sanity, time, flag, item, ingredient,
  loot, rel, injury, encounter, fight, AGI, CHA, INT, WIL, FIGHT, SNEAK, TALK, TAME, TRACK, FORGE,
} from './hl_helpers';

/** The Greywood (deck `greywood`, wild) — 15 events — plus Heartlands region and road events (decks `heartlands`, `road`). */
export default [
  content('event', [
    {
      id: 'hl_gw_wolves_at_dusk', title: 'Wolves at Dusk', kind: 'combat', decks: ['greywood'],
      text: 'Grey shapes slip between grey trunks. One howl, then three more, closer. The Greywood wolves have found your scent.',
      choices: [
        { text: 'Stand and fight', outcomes: [{ text: 'The pack leader comes first.', effects: [fight('wolf', [{ op: 'loot', table: 'loot_beast' }], [])] }] },
        { text: 'Climb a tree and wait them out', check: { dc: 12, using: [{ attr: 'agility' }, { itemTag: 'climbing_gear', bonus: 4 }] },
          outcomes: {
            success: [{ text: 'A cold, long night in an oak. They leave at dawn.', effects: [time(1), stam(-8)] }],
            fail: [{ text: 'A wolf catches your boot on the way up.', effects: [hp(-8), time(1)] }],
          },
        },
        { text: 'Face them down beside your beast', badge: 'Beast', show: { beast: { ability: 'guard' } }, outcomes: [{ text: 'Your companion plants itself between you and the pack. The wolves decide on easier meat.', effects: [{ op: 'beastBond', amount: 8 }] }] },
        { text: 'Meet the pack leader\'s eyes', badge: 'Tamer', show: { class: 'beast_tamer' }, check: { dc: 16, using: TAME },
          outcomes: {
            success: [{ text: 'Long seconds. The leader lowers its head and leads the pack away. Something passed between you.', effects: [{ op: 'meter', id: 'fame', amount: 1 }, { op: 'beastBond', amount: 6, beast: '*' }] }],
            fail: [{ text: 'It takes your stare as a challenge.', effects: [fight('dire_wolf')] }],
          },
        },
      ],
    },
    {
      id: 'hl_gw_hawk_crag', title: 'The Hawk Crag', kind: 'beast', decks: ['greywood'],
      text: 'Above a rockfall, a pair of meadow hawks wheel and scream at you. Their fledgling, nearly grown, sits on a ledge watching everything.',
      choices: [
        { text: 'Sit quietly and let them get used to you', cost: [time(1)], outcomes: [{ text: 'By afternoon the young hawk lands on a rock beside you, head cocked.', effects: [encounter('meadow_hawk'), sanity(3)] }] },
        { text: 'Climb to the ledge', check: { dc: 14, using: [{ attr: 'agility' }, { itemTag: 'climbing_gear', bonus: 4 }] },
          outcomes: {
            success: [{ text: 'You reach the ledge. The fledgling does not fly.', effects: [encounter('meadow_hawk')] }],
            fail: [{ text: 'The parents dive at your face. You retreat, bleeding.', effects: [hp(-6)] }],
          },
        },
        { text: 'Take the fledgling to sell', outcomes: [{ text: 'A falconer in Aldermere will pay well. The parents scream for an hour.', effects: [gold(20), morality(-4)] }] },
      ],
    },
    {
      id: 'hl_gw_boar_wallow', title: 'The Mossback Wallow', kind: 'beast', decks: ['greywood'],
      text: 'A mud wallow among the beeches, churned and stinking. A mossback boar the size of a pony lifts its green-furred head and huffs at you.',
      choices: [
        { text: 'Approach slowly, palms open', check: { dc: 14, using: TAME },
          outcomes: {
            success: [{ text: 'It snuffles your hands, then goes back to wallowing, unafraid. It would follow you.', effects: [encounter('mossback_boar')] }],
            fail: [{ text: 'It charges. You are not where you were standing, mostly.', effects: [hp(-8)] }],
          },
        },
        { text: 'Hunt it for meat and hide', outcomes: [{ text: 'It does not go quietly.', effects: [fight('wolf', [item('rations', 3), gold(8)], [hp(-5)])] }] },
        { text: 'Leave it be', outcomes: [{ text: 'You give the wallow a wide berth.', effects: [] }] },
      ],
    },
    {
      id: 'hl_gw_bandit_camp', title: 'Smoke Among the Pines', kind: 'combat', decks: ['greywood'],
      text: 'Woodsmoke and laughter: a bandit camp in a hollow, a dozen tents, stolen crown livery drying on a line. The sentry is asleep.',
      choices: [
        { text: 'Sneak in and steal their strongbox', check: { dc: 16, using: SNEAK },
          outcomes: {
            success: [{ text: 'Heavy, clinking, yours.', effects: [{ op: 'loot', table: 'loot_bandit' }, gold(15)] }],
            partial: [{ text: 'You get out with a purse and a crossbow bolt in your pack.', effects: [gold(10), hp(-6)] }],
            fail: [{ text: 'The sentry was not asleep.', effects: [fight('bandit', [gold(8)], [gold(-15)])] }],
          },
        },
        { text: 'Challenge their captain', outcomes: [{ text: 'The camp forms a ring. The captain steps in.', effects: [fight('bandit_captain', [fame(5), rep(5), { op: 'loot', table: 'loot_bandit' }], [gold(-20)])] }] },
        { text: 'Report the camp to the Aldermere watch', outcomes: [{ text: 'A patrol rides out. You get a reward and the bandits get a grudge.', effects: [gold(10), crown(4), rel('hl_captain_brannoch', 4)] }] },
        { text: 'Walk in and ask to join', show: { meter: { id: 'morality', max: -10 } }, outcomes: [{ text: 'They laugh, then share their stew and a job.', effects: [gold(15), infamy(6), crown(-4)] }] },
      ],
    },
    {
      id: 'hl_gw_iron_door', title: 'The Iron Door', kind: 'mystery', decks: ['greywood'], rarity: 'uncommon',
      text: 'In a hillside under a split oak stands a door of black iron, rust-streaked, with no handle and no lock you can see. The air before it is cold. Something on the other side is very patient.',
      choices: [
        { text: 'Put your ear to the iron', outcomes: [
          { weight: 2, text: 'Far below: water, and slow footsteps.', effects: [sanity(-3), flag('hl_door_heard')] },
          { weight: 1, text: 'Three knocks, from the other side. You run.', effects: [sanity(-8), stam(-6)] },
        ] },
        { text: 'Try to force it', check: { dc: 24, using: [{ attr: 'might' }, { smithing: true }] },
          outcomes: {
            success: [{ text: 'The hinges groan an inch and a breath of grave-cold air pours out. You let it close again.', effects: [sanity(-6), fame(2)] }],
            fail: [{ text: 'The iron does not care about you.', effects: [stam(-10)] }],
          },
        },
        { text: 'Mark the place and leave', outcomes: [{ text: 'You cut a sign into the oak. You will find it again.', effects: [flag('hl_door_located')] }] },
        { text: 'Ask the dead behind it', badge: 'Speak with dead', show: { spell: 'tag:speak_dead' }, outcomes: [{ text: 'A thousand voices answer at once. One says: "The gate at the bottom is Bonegate. Come down."', effects: [sanity(-10), { op: 'discover', location: 'bonegate' }, { op: 'schoolXp', school: 'necromancy', amount: 10 }] }] },
      ],
    },
    {
      id: 'hl_gw_herb_glade', title: 'A Silverleaf Glade', kind: 'ingredient', decks: ['greywood'],
      text: 'Sun falls through a gap in the canopy onto a glade silver with leaves. Silverleaf, and in the shade beneath the roots, dark red bloodmoss.',
      choices: [
        { text: 'Gather carefully', cost: [time(1)], outcomes: [{ text: 'A full satchel, sorted and wrapped.', effects: [ingredient('silverleaf', 3), ingredient('bloodmoss', 1)] }] },
        { text: 'Gather fast and move on', outcomes: [{ text: 'A handful of leaves; some torn.', effects: [ingredient('silverleaf', 1)] }] },
        { text: 'Read the glade as an alchemist', badge: 'Alchemy', show: { alchemyRank: { min: 2 } }, outcomes: [{ text: 'You spot emberroot runners among the bloodmoss that most would miss.', effects: [ingredient('silverleaf', 2), ingredient('bloodmoss', 2), ingredient('emberroot', 1), { op: 'alchemyXp', amount: 8, source: 'gather' }] }] },
      ],
    },
    {
      id: 'hl_gw_charcoal_burners', title: 'The Charcoal Burners', kind: 'npc', decks: ['greywood'],
      text: 'Smoke rises in slow columns from turf-covered mounds. The charcoal burners are a soot-black, tight-lipped family who have lived in the Greywood longer than the crown has owned it.',
      choices: [
        { text: 'Ask for shelter for the night', check: { dc: 12, using: CHA },
          outcomes: {
            success: [{ text: 'A dry bed by the mound, and a warning: "Don\'t go near the iron door after dark."', effects: [hp(8), stam(10), flag('hl_door_located')] }],
            fail: [{ text: 'A door closes. You sleep under a tree.', effects: [stam(-4)] }],
          },
        },
        { text: 'Buy charcoal for your forge (10 gold)', badge: 'Smith', show: { class: 'blacksmith' }, cost: [gold(-10)], outcomes: [{ text: 'Good, hard-burned stuff. Your next work runs hotter.', effects: [{ op: 'smithXp', amount: 10, source: 'forge' }] }] },
        { text: 'Help rake a burn', cost: [time(1), stam(-8)], outcomes: [{ text: 'Hot, filthy work. They pay you in coin and trust.', effects: [gold(6), rep(2)] }] },
        { text: 'Move on', outcomes: [{ text: 'They watch you go without a word.', effects: [] }] },
      ],
    },
    {
      id: 'hl_gw_gallows_oak', title: 'The Gallows Oak', kind: 'curse', decks: ['greywood'],
      text: 'An ancient oak at a crossroads of deer-paths, its lowest branch worn smooth by old ropes. Bone ravens crowd its crown, and every one of them is looking at you.',
      choices: [
        { text: 'Bury the bones beneath it', cost: [time(1)], outcomes: [{ text: 'The ravens watch in silence. When you finish, one lands on your shoulder, light as ash.', effects: [encounter('bone_raven'), morality(3), piety(2), sanity(-2)] }] },
        { text: 'Search the roots for hanged men\'s coin', outcomes: [
          { weight: 2, text: 'Old coins, and a chill that follows you for days.', effects: [gold(12), sanity(-5), { op: 'res', id: 'corruption', amount: 2 }] },
          { weight: 1, text: 'A skeleton claws its way out of the roots.', effects: [fight('skeleton', [gold(12)], [])] },
        ] },
        { text: 'Ask the hanged their story', badge: 'Speak with dead', show: { spell: 'tag:speak_dead' }, outcomes: [{ text: 'They were innocent, all eleven, hanged on a Chancellor\'s word sixty years ago. You leave with names, and the ravens follow.', effects: [encounter('bone_raven'), sanity(-4), flag('hl_gallows_names')] }] },
        { text: 'Hurry past', outcomes: [{ text: 'The ravens\' eyes follow you a long way.', effects: [sanity(-1)] }] },
      ],
    },
    {
      id: 'hl_gw_moon_moths', title: 'Moths Like Falling Moonlight', kind: 'beast', decks: ['greywood'], cond: { any: [{ season: 'summer' }, { time: 'night' }] },
      text: 'A clearing full of moon moths, pale wings wide as your hand, drifting in a slow spiral above a pool. One is larger than the rest, its wings faintly glowing.',
      choices: [
        { text: 'Stay still and let it come', check: { dc: 16, using: [{ tamer: true }, { attr: 'willpower' }] },
          outcomes: {
            success: [{ text: 'The great moth lands on your wrist and stays.', effects: [encounter('moon_moth'), sanity(6)] }],
            fail: [{ text: 'You twitch. The cloud scatters into the dark.', effects: [sanity(2)] }],
          },
        },
        { text: 'Collect their shed wing-dust', outcomes: [{ text: 'Glittering stuff. Alchemists in the capital will pay for it.', effects: [gold(10)] }] },
        { text: 'Just watch', outcomes: [{ text: 'You forget, for a while, everything you are afraid of.', effects: [sanity(8)] }] },
      ],
    },
    {
      id: 'hl_gw_fox_lights', title: 'Fox-Lights', kind: 'mystery', decks: ['greywood'],
      text: 'Little lights bob between the trees at the edge of sight, always ahead, always just out of reach. The charcoal burners call them fox-lights. They say following them is how you get lost, or rich.',
      choices: [
        { text: 'Follow the lights', cost: [time(1)], outcomes: [
          { weight: 2, text: 'They lead you to a glimmer fox den, and the fox stays to look at you.', effects: [encounter('glimmer_fox')] },
          { weight: 1, text: 'They lead you to a moss-covered cairn with a cache of old coin.', effects: [{ op: 'loot', table: 'loot_t1' }] },
          { weight: 1, text: 'They lead you in circles until dawn.', effects: [stam(-12), sanity(-4)] },
        ] },
        { text: 'Send your scout after them', badge: 'Beast', show: { beast: { ability: 'scout' } }, outcomes: [{ text: 'Your companion returns at dawn, smug, and leads you straight to a fox den.', effects: [encounter('glimmer_fox'), { op: 'beastBond', amount: 6 }] }] },
        { text: 'Turn your back on them', outcomes: [{ text: 'Wisdom, probably.', effects: [] }] },
      ],
    },
    {
      id: 'hl_gw_watchtower', title: 'The Fallen Watchtower', kind: 'loot', decks: ['greywood'],
      text: 'A crown watchtower, abandoned two reigns ago, its stair collapsed halfway up. Crows nest in the arrow-slits. The top room still has a door.',
      choices: [
        { text: 'Climb the broken stair', check: { dc: 14, using: [{ attr: 'agility' }, { itemTag: 'climbing_gear', bonus: 4 }, { itemTag: 'rope', bonus: 2 }] },
          outcomes: {
            success: [{ text: 'The top room: a rotted map chest, and a sword-rack with something still on it.', effects: [{ op: 'loot', table: 'loot_t1' }, item('map_fragment')] }],
            fail: [{ text: 'The stair finishes collapsing, with you on it.', effects: [hp(-10), injury('broken_leg')] }],
          },
        },
        { text: 'Search the cellar', outcomes: [{ text: 'Something rattles in the dark.', effects: [fight('skeleton', [{ op: 'loot', table: 'loot_t1' }], [])] }] },
        { text: 'Float up', badge: 'Air', show: { any: [{ spell: 'tag:featherfall' }, { spell: 'tag:fly' }] }, outcomes: [{ text: 'You drift up past the broken steps as if climbing water.', effects: [{ op: 'loot', table: 'loot_t1' }, item('map_fragment'), { op: 'schoolXp', school: '*', amount: 6 }] }] },
      ],
    },
    {
      id: 'hl_gw_troll_bridge', title: 'The Troll at Cold Beck', kind: 'combat', decks: ['greywood'], rarity: 'uncommon',
      text: 'The only bridge over Cold Beck has a troll under it, as bridges in stories do. It is very large and very hungry and, unusually, very polite. "Toll, please. A pig, or a riddle, or you."',
      choices: [
        { text: 'Pay in food', show: { item: { id: 'rations', qty: 3 } }, cost: [item('rations', -3)], outcomes: [{ text: '"Lovely." It waves you across.', effects: [] }] },
        { text: 'Trade riddles', check: { dc: 16, using: INT },
          outcomes: {
            success: [{ text: 'It cannot answer yours. It weeps, thanks you, and gives you a shiny thing from its hoard.', effects: [item('gemstone')] }],
            fail: [{ text: 'It answers yours and you cannot answer its. "Ah," it says. "You, then."', effects: [fight('troll', [fame(8)], [hp(-10)])] }],
          },
        },
        { text: 'Fight it', outcomes: [{ text: 'It sighs, apologizes, and comes up the bank.', effects: [fight('troll', [fame(10), { op: 'loot', table: 'loot_t2' }], [])] }] },
        { text: 'Wade the beck upstream', cost: [time(1), stam(-10)], outcomes: [{ text: 'Freezing, but nobody eats you.', effects: [] }] },
      ],
    },
    {
      id: 'hl_gw_deserter', title: 'A Deserter in Crown Colours', kind: 'npc', decks: ['greywood'],
      text: 'A young soldier in torn crown livery holds a spear on you with shaking hands. "I\'m not going back. They hanged my sergeant for a lost wagon. I\'m not going back."',
      choices: [
        { text: 'Turn him in for the bounty', outcomes: [{ text: 'Fifteen gold and the crown\'s thanks. He doesn\'t look at you on the way to the cart.', effects: [gold(15), crown(4), morality(-4), honor(1)] }] },
        { text: 'Give him food and a route to Thornvale', show: { item: 'rations' }, cost: [item('rations', -1)], outcomes: [{ text: 'He goes west, alive. Maybe he will remember you.', effects: [morality(4), crown(-2), { op: 'meetNpc', role: 'guard' }] }] },
        { text: 'Talk him into returning with you, under your word', check: { dc: 16, using: TALK },
          outcomes: {
            success: [{ text: 'You speak for him before Captain Brannoch. He is flogged, not hanged.', effects: [honor(4), crown(2), rel('hl_captain_brannoch', 4)] }],
            fail: [{ text: 'He runs. You hear later he was caught.', effects: [sanity(-2)] }],
          },
        },
        { text: 'Disarm him and take his kit', outcomes: [{ text: 'A good spear and a wretched boy left in the woods.', effects: [{ op: 'weapon', id: 'iron_spear' }, ...hiddenDeed(-8, 0.1, { honor: -4 })] }] },
      ],
    },
    {
      id: 'hl_gw_ghoul_tracks', title: 'Tracks That Walk Backward', kind: 'calamity', decks: ['greywood'], cond: { any: [{ calamityStage: { min: 1 } }, { flag: 'hl_door_heard' }] },
      text: 'Bare footprints in the mud, leading away from the iron door\'s hillside, heels and toes reversed. The smell of an opened grave hangs in the air. The Underworld is leaking.',
      choices: [
        { text: 'Follow and hunt it', outcomes: [{ text: 'You find it chewing on a charcoal burner\'s mule.', effects: [fight('grave_ghoul', [fame(5), rep(4), { op: 'doom', amount: -1 }], [])] }] },
        { text: 'Warn the charcoal burners', cost: [time(1)], outcomes: [{ text: 'They bar their doors. One gives you a smoked ham and a blessing.', effects: [rep(3), morality(2), item('rations', 2)] }] },
        { text: 'Seal the trail with holy light', badge: 'Light', show: { any: [{ school: { id: 'light', rank: 2 } }, { spell: 'tag:purify' }] }, outcomes: [{ text: 'The prints smoke and fade. Whatever walked here will not walk back easily.', effects: [{ op: 'doom', amount: -2 }, piety(4), { op: 'schoolXp', school: '*', amount: 10 }] }] },
        { text: 'Leave; this is beyond you', outcomes: [{ text: 'You hear that a burner went missing that night.', effects: [sanity(-3)] }] },
      ],
    },
    {
      id: 'hl_gw_hollow_nest', title: 'A Nest in a Hollow Log', kind: 'egg', decks: ['greywood'],
      text: 'Inside a fallen, hollow beech, wrapped in moss and feathers: an egg, still faintly warm. Whatever laid it has not come back in some time.',
      choices: [
        { text: 'Take the egg', outcomes: [{ text: 'You wrap it in your cloak against your chest.', effects: [{ op: 'egg', id: '*' }] }] },
        { text: 'Wait to see if the parent returns', cost: [time(1)], outcomes: [
          { weight: 1, text: 'It does not. You take the egg with a clear conscience.', effects: [{ op: 'egg', id: '*' }, morality(1)] },
          { weight: 1, text: 'It does, and it is large. You back away slowly.', effects: [hp(-4)] },
        ] },
        { text: 'Leave it in the wild', outcomes: [{ text: 'Some things should stay where they are.', effects: [morality(1)] }] },
      ],
    },
    // ------------------------------------------------------------ region & road
    {
      id: 'hl_rd_toll_knights', title: 'Knights at the King\'s Bridge', kind: 'intrigue', decks: ['road'], cond: { region: 'heartlands' },
      text: 'Two knights in a minor lord\'s colours bar the King\'s Bridge. "Lord Asquith\'s toll. Five gold, or a reason we should care who you are."',
      choices: [
        { text: 'Pay five gold', cost: [gold(-5)], outcomes: [{ text: 'They wave you on without looking.', effects: [] }] },
        { text: 'Remind them this is a royal road', check: { dc: 14, using: [{ attr: 'charisma' }, { meter: 'prestige', per: 0.03 }, { meter: 'fame', per: 0.03 }] },
          outcomes: {
            success: [{ text: 'They know your name. Hats come off; no toll.', effects: [prestige(2)] }],
            fail: [{ text: '"Never heard of you." Ten gold now.', effects: [gold(-10)] }],
          },
        },
        { text: 'Show your rank', show: { nobleRank: { min: 'knight' } }, badge: 'Noble', outcomes: [{ text: 'They bow. One will report to Lord Asquith that you were courteous.', effects: [crown(1)] }] },
        { text: 'Ride through them', check: { dc: 16, using: FIGHT },
          outcomes: {
            success: [{ text: 'You are across before they get their shields up.', effects: [infamy(2), fame(1)] }],
            fail: [{ text: 'A lance-butt to the chest.', effects: [hp(-10), gold(-5)] }],
          },
        },
      ],
    },
    {
      id: 'hl_rd_pilgrims', title: 'Pilgrims to the Sunfane', kind: 'npc', decks: ['road', 'heartlands'], cond: { region: 'heartlands' },
      text: 'A slow column of pilgrims singing hymns to Solenne, bound for the Sunfane in Aldermere. Their elder asks if you\'ll walk with them; bandits have been watching the column.',
      choices: [
        { text: 'Escort them', cost: [time(1)], outcomes: [
          { weight: 2, text: 'An uneventful walk, full of hymns and bad bread. They bless you at the gate.', effects: [piety(6), rep(3), morality(2)] },
          { weight: 1, text: 'Bandits strike at the ford.', effects: [fight('bandit', [piety(8), rep(5), fame(2)], [hp(-5)])] },
        ] },
        { text: 'Give them coin for the road (5 gold)', cost: [gold(-5)], outcomes: [{ text: 'They sing your name, slightly wrong.', effects: [piety(3)] }] },
        { text: 'Lead them in prayer', badge: 'Devout', show: { meter: { id: 'piety', key: 'solenne', min: 25 } }, outcomes: [{ text: 'The elder hands you the sun-staff. For one afternoon you are their priest.', effects: [piety(8), { op: 'meter', id: 'fame', amount: 2 }] }] },
        { text: 'Pass them by', outcomes: [{ text: 'The hymn fades behind you.', effects: [] }] },
      ],
    },
    {
      id: 'hl_rd_broken_axle', title: 'A Broken Axle', kind: 'merchant', decks: ['road'], cond: { region: 'heartlands' },
      text: 'A merchant\'s wagon lies tilted in the ditch, axle snapped, a fortune in Coralreach dye going nowhere. The merchant is close to tears.',
      choices: [
        { text: 'Help lift and lash it', cost: [stam(-10), time(1)], outcomes: [{ text: 'It will reach Aldermere. She pays you in coin and dye.', effects: [gold(12), rep(2)] }] },
        { text: 'Forge-weld a new pin on the spot', badge: 'Smith', show: { smithRank: { min: 1 } }, check: { dc: 12, using: FORGE },
          outcomes: {
            success: [{ text: 'A proper repair. She tells everyone in the Merchants\' Consortium about you.', effects: [gold(20), { op: 'smithXp', amount: 10, source: 'repair' }, rep(3)] }],
            fail: [{ text: 'It holds a mile. She is not pleased.', effects: [gold(5)] }],
          },
        },
        { text: 'Have your beast haul it', badge: 'Beast', show: { beast: { ability: 'carry' } }, outcomes: [{ text: 'Your companion hauls the wagon out of the ditch like a toy.', effects: [gold(15), { op: 'beastBond', amount: 6 }] }] },
        { text: 'Help yourself to a bolt of dye while she weeps', outcomes: [{ text: 'It sells in the next town.', effects: [gold(18), ...hiddenDeed(-6, 0.3, { reputation: -4 })] }] },
      ],
    },
    {
      id: 'hl_rd_highwayman', title: 'Stand and Deliver', kind: 'combat', decks: ['road'], cond: { region: 'heartlands' },
      text: 'A masked rider bursts from a hedge with a crossbow levelled. "Your purse, your rings and your good opinion of the King\'s roads!"',
      choices: [
        { text: 'Hand over a purse (15 gold)', cost: [gold(-15)], outcomes: [{ text: 'She tips her hat and gallops off.', effects: [] }] },
        { text: 'Fight', outcomes: [{ text: 'She fires and draws.', effects: [fight('bandit', [{ op: 'loot', table: 'loot_bandit' }, fame(2)], [gold(-20)])] }] },
        { text: 'Charm her into a deal', check: { dc: 16, using: CHA },
          outcomes: {
            success: [{ text: 'She laughs, lowers the crossbow and tells you which inns on this road water their wine.', effects: [sanity(3)] }],
            fail: [{ text: 'She is not charmed. Now it is twenty.', effects: [gold(-20)] }],
          },
        },
        { text: 'Vanish from her sight', badge: 'Veil', show: { any: [{ spell: 'tag:veil' }, { item: 'veil_amulet' }] }, outcomes: [{ text: 'She blinks at an empty road and rides off swearing.', effects: [] }] },
      ],
    },
    {
      id: 'hl_rd_dying_courier', title: 'A Royal Courier in the Ditch', kind: 'intrigue', decks: ['road'], cond: { region: 'heartlands' }, rarity: 'uncommon',
      text: 'A royal courier lies in the ditch with an arrow in his back and a sealed dispatch in his fist. He is still breathing, barely.',
      choices: [
        { text: 'Save him', check: { dc: 14, using: [{ school: 'healing' }, { alchemy: true }, { attr: 'intellect' }] },
          outcomes: {
            success: [{ text: 'He lives. At the palace, the crown is grateful in gold and in words.', effects: [gold(25), crown(8), morality(3)] }],
            fail: [{ text: 'He dies with your hands on the wound.', effects: [sanity(-4), morality(1)] }],
          },
        },
        { text: 'Deliver the dispatch to the palace', outcomes: [{ text: 'The steward pays for the delivery and asks no questions about the blood.', effects: [gold(15), crown(5), item('letter_of_introduction')] }] },
        { text: 'Sell the dispatch to the Duchess\'s people', outcomes: [{ text: 'The Duchess pays very well for the crown\'s secrets.', effects: [gold(50), rel('hl_duchess_maelis', 10), crown(-8), ...hiddenDeed(-10, 0.3, { infamy: 8 })] }] },
        { text: 'Leave him', outcomes: [{ text: 'Somebody else\'s king, somebody else\'s problem.', effects: [morality(-4)] }] },
      ],
    },
    {
      id: 'hl_rd_summer_storm', title: 'Storm over the Wheatfields', kind: 'social', decks: ['heartlands'], cond: { season: ['summer', 'autumn'] },
      text: 'A black wall of cloud rolls across the Heartlands. The farmers you passed are racing to get the harvest in before the hail.',
      choices: [
        { text: 'Help bring in the sheaves', cost: [time(1), stam(-12)], outcomes: [{ text: 'You beat the hail by minutes. Supper, a bed, and a family\'s gratitude.', effects: [rep(4), hp(5), item('rations', 2)] }] },
        { text: 'Turn the storm aside', badge: 'Air/Lightning', show: { any: [{ school: { id: 'air', rank: 3 } }, { school: { id: 'lightning', rank: 3 } }] }, outcomes: [{ text: 'You stand in the field with your arms raised and the storm bends round you. They will tell this story for a generation.', effects: [rep(8), fame(6), { op: 'schoolXp', school: '*', amount: 15, source: 'practice' }, stam(-10)] }] },
        { text: 'Take shelter in a barn', outcomes: [{ text: 'You listen to the hail flatten a year of work.', effects: [sanity(-1)] }] },
      ],
    },
    {
      id: 'hl_rd_tinker', title: 'The Tinker\'s Cart', kind: 'merchant', decks: ['heartlands', 'road'], cond: { region: 'heartlands' },
      text: 'A tinker\'s cart hung with pots, lanterns and mysterious bundles creaks along the lane. "Everything a traveller needs, and some things they don\'t."',
      choices: [
        { text: 'Buy a lantern (15 gold)', cost: [gold(-15)], outcomes: [{ text: 'Brass, well made, with a spare wick.', effects: [item('lantern')] }] },
        { text: 'Buy climbing gear (25 gold)', cost: [gold(-25)], outcomes: [{ text: 'Spikes, hooks and good rope.', effects: [item('climbing_gear')] }] },
        { text: 'Ask about the "mysterious bundles" (20 gold)', cost: [gold(-20)], outcomes: [
          { weight: 2, text: 'Something useful, by the tinker\'s standards.', effects: [{ op: 'loot', table: 'loot_t1' }] },
          { weight: 1, text: 'A bundle of rags around a very nice gem.', effects: [item('gemstone')] },
          { weight: 1, text: 'Rags all the way down.', effects: [] },
        ] },
        { text: 'Sell him your odds and ends', outcomes: [{ text: 'He pays in copper and stories.', effects: [gold(5)] }] },
      ],
    },
    {
      id: 'hl_rd_rumor_hearth', title: 'Talk at a Roadside Hearth', kind: 'rumor', decks: ['rumor', 'heartlands'], cond: { region: 'heartlands' },
      text: 'Drovers swap news around a roadside fire: the price of salt, the King\'s health, and stranger things.',
      choices: [
        { text: 'Ask about the Greywood', outcomes: [{ text: '"An iron door in a hill, under a split oak. Don\'t knock."', effects: [flag('hl_door_located')] }] },
        { text: 'Ask about the court', outcomes: [{ text: '"The Chancellor and the Duchess are at each other\'s throats. Somebody will end up dead."', effects: [{ op: 'meter', id: 'influence', amount: 1 }] }] },
        { text: 'Ask about work', outcomes: [{ text: '"Millbrook\'s well ran dry. The reeve\'s paying."', effects: [{ op: 'offerContract', contract: 'hl_c_well_mystery' }] }] },
      ],
    },
  ]),
];

function prestige(n: number) { return { op: 'meter' as const, id: 'prestige', amount: n }; }
