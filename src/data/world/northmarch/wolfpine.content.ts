import { content } from '../../schemas';
import { gold, pay, hp, sta, san, mana, vigor, time, injury, honor, fame, infamy, morality, rep, clan, piety, flag, enc, item, ingr, weapon, loot, egg, fight, mxp, sxp, schXp, alcXp, bond, cor, MARTIAL, AGILE, TALK, WITS, WILL, LUCK, MAGIC, TAMER, HUNT, SURVIVE } from './fx';
import { legendOpen } from '../../legends/kit';

/** The Wolfpine (wild, T2): 15+ events. Beasts, giant bones, blizzards, outlaws, Verdana's wild. */
export default content('event', [
  {
    id: 'nm_wp_snow_lynx', title: 'Tracks of the Snow Lynx', kind: 'beast', decks: ['wolfpine'],
    text: 'Paw-prints as wide as your hand cross the snow, then vanish up a pine. Somewhere above, a snow lynx is watching you decide.',
    choices: [
      {
        text: 'Follow the tracks quietly', cost: [time(1)], check: { dc: 15, using: HUNT },
        outcomes: {
          success: [{ text: 'You find its den and it does not flee. It wants to see what you are.', effects: [enc('snow_lynx')] }],
          fail: [{ text: 'It drops on you from a branch, rakes you, and is gone.', effects: [hp(-8)] }],
        },
      },
      { text: 'Leave meat on a stone and wait', show: { item: 'rations' }, cost: [item('rations', -1), time(1)], outcomes: [{ text: 'At dusk it comes down, eats, and stays to look at you.', effects: [enc('snow_lynx')] }] },
      { text: 'Hunt it for its pelt', badge: 'Cruel', check: { dc: 16, using: HUNT }, outcomes: {
        success: [{ text: 'A fine pelt. Verdana\'s faithful would not approve.', effects: [gold(30), morality(-3), piety(-4)] }],
        fail: [{ text: 'It hunts you instead.', effects: [hp(-12), injury('deep_scar')] }],
      } },
    ],
  },
  {
    id: 'nm_wp_thunder_ram', title: 'Thunder on the Greycliff', kind: 'beast', decks: ['wolfpine'],
    text: 'A crack of thunder from a clear sky: on a ledge above, a thunder-ram butts the cliff and sparks fall like snow.',
    choices: [
      { text: 'Climb to its ledge', show: { any: [{ itemTag: 'climbing_gear' }, { techniqueTag: 'climb' }, { beast: { ability: 'fly' } }] }, cost: [sta(-10)], outcomes: [{ text: 'You reach the ledge. The ram lowers its horns, curious, not angry. Yet.', effects: [enc('thunder_ram')] }] },
      {
        text: 'Climb bare-handed', check: { dc: 17, using: [{ attr: 'agility' }, { attr: 'might' }] },
        outcomes: {
          success: [{ text: 'Torn nails, but you made it.', effects: [enc('thunder_ram'), sta(-15)] }],
          fail: [{ text: 'You fall twenty feet into a drift. Lucky drift.', effects: [hp(-12), injury('broken_leg')] }],
        },
      },
      { text: 'Gather the spark-singed wool below', outcomes: [{ text: 'Crackling wool that traders call storm-fleece.', effects: [gold(12)] }] },
    ],
  },
  {
    id: 'nm_wp_frost_wolves', title: 'The White Pack', kind: 'combat', decks: ['wolfpine'],
    text: 'Pale shapes flow between the trees on both sides of you, silent. Frost wolves, hunting in a ring.',
    choices: [
      { text: 'Stand and fight', outcomes: [{ text: 'They come all at once.', effects: [fight('frost_wolf', [fame(2), loot('loot_beast'), mxp(10)], [hp(-10), injury('frostbitten_fingers')])] }] },
      { text: 'Outrun them through the deadfall', badge: 'Technique', show: { techniqueTag: 'outrun' }, cost: [vigor(-10)], outcomes: [{ text: 'You are gone before the ring closes.', effects: [sxp(10)] }] },
      { text: 'Fire and noise', show: { any: [{ item: 'torch' }, { school: { id: 'fire' } }] }, outcomes: [{ text: 'They hate the flame. They melt back into the white.', effects: [sta(-5)] }] },
      { text: 'Back away slowly, eyes down', check: { dc: 15, using: [{ tamer: true }, { attr: 'willpower' }] }, outcomes: {
        success: [{ text: 'The alpha lets you go. Today.', effects: [] }],
        fail: [{ text: 'They take it as weakness.', effects: [fight('frost_wolf', [loot('loot_beast')], [hp(-14)])] }],
      } },
    ],
  },
  {
    id: 'nm_wp_glimmer_fox', title: 'The Fox That Glimmers', kind: 'beast', decks: ['wolfpine'], cond: { time: ['dusk', 'night'] },
    text: 'A fox made of moonlight on snow dances at the edge of your torchlight, then trots away, looking back. It wants you to follow.',
    choices: [
      { text: 'Follow it', cost: [time(1)], check: { dc: 14, using: LUCK }, outcomes: {
        success: [{ text: 'It leads you to an old cache under a stone, then sits and watches you.', effects: [loot('loot_t2'), enc('glimmer_fox')] }],
        fail: [{ text: 'It leads you in circles until dawn. Fox laughter in the trees.', effects: [sta(-15), san(-4)] }],
      } },
      { text: 'Call it softly', badge: 'Tamer', show: { class: 'beast_tamer' }, outcomes: [{ text: 'It stops. It tilts its head. It waits.', effects: [enc('glimmer_fox')] }] },
      { text: 'Ignore it and keep to the path', outcomes: [{ text: 'It looks disappointed, which is absurd for a fox.', effects: [] }] },
    ],
  },
  {
    id: 'nm_wp_giant_bones', title: 'The Frost Giant\'s Ribs', kind: 'loot', decks: ['wolfpine'], rarity: 'uncommon',
    text: 'Ribs like longship keels rise from the snow, rimed with blue ice. Silver glints in the frozen marrow, and something has been gnawing the bones recently.',
    choices: [
      { text: 'Follow the map straight to the skull', show: { flag: 'nm_rumor_giantbones' }, cost: [time(1)], outcomes: [{ text: 'The trapper was right. The skull-hollow holds an old hoard.', effects: [loot('loot_t3'), fame(2)] }] },
      { text: 'Chip silver from the marrow', cost: [time(1), sta(-10)], outcomes: [
        { weight: 3, text: 'Cold work, rewarded.', effects: [loot('loot_t2')] },
        { weight: 1, text: 'The gnawer comes back: a troll, and annoyed.', effects: [fight('troll', [loot('loot_t3'), fame(3)], [hp(-15)])] },
      ] },
      { text: 'Read the runes cut into the giant\'s bones', badge: 'Magic', show: { anySchool: { rank: 2 } }, check: { dc: 16, using: MAGIC }, outcomes: {
        success: [{ text: 'A giant\'s cold-magic, written in its own bones.', effects: [schXp(35), flag('magic:access:ice')] }],
        fail: [{ text: 'The runes are a curse, and it was meant for whoever read them.', effects: [san(-10), cor(3)] }],
      } },
    ],
  },
  {
    id: 'nm_wp_troll_bridge', title: 'The Troll\'s Bridge', kind: 'combat', decks: ['wolfpine'],
    text: 'A log bridge over a black ravine. Under it, a troll, picking its teeth with a femur. "Toll," it says. "Or riddle. Or dinner."',
    choices: [
      { text: 'Pay the toll', cost: [pay(15)], outcomes: [{ text: 'It bites each coin and lets you pass.', effects: [] }] },
      { text: 'Riddle it', check: { dc: 15, using: [{ attr: 'intellect' }, { school: 'mind' }] }, outcomes: {
        success: [{ text: 'It thinks so hard it falls asleep. You cross, and take its hoard-sack.', effects: [loot('loot_t2'), fame(1)] }],
        fail: [{ text: 'It answers your riddle and asks one back. You do not know what has four legs and screams.', effects: [fight('troll', [loot('loot_t3'), fame(3)], [hp(-16)])] }],
      } },
      { text: 'Fight it', outcomes: [{ text: 'It is delighted.', effects: [fight('troll', [loot('loot_t3'), fame(4), mxp(20)], [hp(-15), injury('cracked_ribs')])] }] },
      { text: 'Go the long way round', cost: [time(1)], outcomes: [{ text: 'Half a day lost and the troll laughing.', effects: [sta(-5)] }] },
    ],
  },
  {
    id: 'nm_wp_bloodmoss', title: 'The Bloodmoss Hollow', kind: 'ingredient', decks: ['wolfpine'],
    text: 'In a hollow where an old battle was fought, the moss under the snow is red as fresh wounds. Alchemists pay well for bloodmoss. The hollow is very quiet.',
    choices: [
      { text: 'Gather it quickly', cost: [time(1)], outcomes: [{ weight: 3, text: 'Red-stained fingers, full pouch.', effects: [ingr('bloodmoss', 2)] }, { weight: 1, text: 'Old bones shift under the moss. You leave with what you have.', effects: [ingr('bloodmoss', 1), san(-6)] }] },
      { text: 'Gather it by the old rites', badge: 'Alchemist', show: { alchemyRank: { min: 2 } }, cost: [time(1)], outcomes: [{ text: 'Cut at dusk, salted, wrapped. Potent stuff.', effects: [ingr('bloodmoss', 3), alcXp(18)] }] },
      { text: 'Speak with the fallen', badge: 'Speak with dead', show: { spell: 'tag:speak_dead' }, outcomes: [{ text: 'A dead chieftain tells you where his clan hid its silver.', effects: [loot('loot_t2'), san(-5)] }] },
    ],
  },
  {
    id: 'nm_wp_lost_hunters', title: 'Smoke Signal', kind: 'npc', decks: ['wolfpine'],
    text: 'A thin smoke rises from a gully. Two Skaldhold hunters, one with a broken leg, three days out of food.',
    choices: [
      { text: 'Carry the hurt one back to Skaldhold', cost: [time(2), sta(-15)], outcomes: [{ text: 'A long walk. Their clan will remember it.', effects: [clan(6), morality(4), rep(3), honor(2)] }] },
      { text: 'Give them food and directions', show: { item: 'rations' }, cost: [item('rations', -1)], outcomes: [{ text: 'They\'ll make it now. Probably.', effects: [morality(2), clan(2)] }] },
      { text: 'Splint the leg', badge: 'Healing', show: { any: [{ school: { id: 'healing' } }, { class: 'alchemist' }] }, outcomes: [{ text: 'He walks out on his own feet.', effects: [clan(4), morality(3)] }] },
      { text: 'Take their furs, they won\'t need them', badge: 'Cruel', outcomes: [{ text: 'They will need them.', effects: [gold(15), morality(-8), honor(-6)] }] },
    ],
  },
  {
    id: 'nm_wp_witch_hut', title: 'The Hut on Chicken-Bone Stilts', kind: 'mystery', decks: ['wolfpine'], rarity: 'uncommon',
    text: 'A hut on stilts of bird-bone, smoke smelling of honey and iron. A crone opens the door before you knock. "Ask, then. Everything costs."',
    choices: [
      { text: 'Ask about your future', cost: [san(-8)], outcomes: [{ weight: 1, text: '"You will be remembered for a door you did not open." It nags at you, usefully.', effects: [flag('nm_prophecy'), fame(1)] }, { weight: 1, text: 'She tells you how you die. You will not repeat it.', effects: [san(-6), flag('nm_prophecy')] }] },
      { text: 'Trade her a pearl for a potion', show: { item: 'pearl' }, cost: [item('pearl', -1)], outcomes: [{ text: 'Something red in a stoppered bone.', effects: [{ op: 'potion', id: 'healing_draught', qty: 2 }] }] },
      { text: 'Steal from her shelves while she brews', badge: 'Crime', check: { dc: 16, using: AGILE }, outcomes: {
        success: [{ text: 'A jar of something. She smiles as you leave. That smile worries you.', effects: [loot('loot_arcane'), morality(-3)] }],
        fail: [{ text: 'She catches your wrist. Your arm goes grey to the elbow.', effects: [injury('cursed_arm'), morality(-2)] }],
      } },
      { text: 'Back away politely', outcomes: [{ text: '"Wise," says the hut. The hut said it.', effects: [san(-2)] }] },
    ],
  },
  {
    id: 'nm_wp_storm_nest', title: 'Nest in the Split Pine', kind: 'egg', decks: ['wolfpine'], rarity: 'uncommon',
    text: 'Lightning split a giant pine, and in the split, a nest. The parent is nowhere in sight. One egg remains, warm.',
    choices: [
      { text: 'Climb up and take it', check: { dc: 15, using: [{ attr: 'agility' }, { beastAbility: 'fly' }] }, outcomes: {
        success: [{ text: 'You climb down one-handed with the egg in your coat.', effects: [egg()] }],
        fail: [{ text: 'The parent comes back.', effects: [hp(-10), injury('deep_scar')] }],
      } },
      { text: 'Wait a day for the parent, to see what it is', cost: [time(1)], outcomes: [{ text: 'It never returns. You take the cold egg anyway.', effects: [egg(), san(-3)] }] },
      { text: 'Leave the nest alone', outcomes: [{ text: 'Verdana sees.', effects: [piety(2), morality(1)] }] },
    ],
  },
  {
    id: 'nm_wp_blizzard', title: 'Whiteout', kind: 'trap', decks: ['wolfpine'], cond: { season: ['winter', 'autumn'] },
    text: 'The wind turns and the world goes white. You cannot see your own hand, and the cold is already inside your boots.',
    choices: [
      { text: 'Dig a snow-hole and wait it out', cost: [time(1)], check: { dc: 14, using: SURVIVE }, outcomes: {
        success: [{ text: 'Cramped, dark, alive.', effects: [sta(-10)] }],
        fail: [{ text: 'You wake with dead fingers.', effects: [hp(-10), injury('frostbitten_fingers')] }],
      } },
      { text: 'Push on by compass and luck', check: { dc: 16, using: [{ attr: 'luck' }, { attr: 'willpower' }, { beastAbility: 'scout' }] }, outcomes: {
        success: [{ text: 'You walk out of the storm into sunshine, and a hidden glade.', effects: [loot('loot_t1')] }],
        fail: [{ text: 'Lost for two days.', effects: [time(2), hp(-12)] }],
      } },
      { text: 'Warm a shelter with fire magic', badge: 'Fire', show: { school: { id: 'fire' } }, cost: [mana(-15)], outcomes: [{ text: 'A circle of melt, a warm stone, a long night of practice.', effects: [schXp(20, 'fire')] }] },
      { text: 'Huddle against your beasts', show: { beastCount: { min: 1 } }, outcomes: [{ text: 'Fur and breath. The storm passes over you all.', effects: [bond(10), sta(-5)] }] },
    ],
  },
  {
    id: 'nm_wp_outlaws', title: 'The Exiles\' Fire', kind: 'combat', decks: ['wolfpine'],
    text: 'Around a fire in a cave-mouth: clan exiles, outlawed for feud-killings. They have bows on their knees and nothing left to lose.',
    choices: [
      { text: 'Parley in the old way', check: { dc: 15, using: [{ attr: 'charisma' }, { meter: 'honor', per: 0.15 }] }, outcomes: {
        success: [{ text: 'You share their fire and their stories. One tells you where Red Sigurd camps.', effects: [flag('nm_sigurd_lead'), honor(1)] }],
        fail: [{ text: 'They take your purse as guest-price and send you off.', effects: [pay(15)] }],
      } },
      { text: 'Attack', outcomes: [{ text: 'Steel in the firelight.', effects: [fight('bandit', [loot('loot_bandit'), clan(2)], [hp(-10)])] }] },
      { text: 'Join them on a raid', badge: 'Crime', cost: [time(1)], outcomes: [{ text: 'A merchant\'s sledge, a share of the take, and blood on the snow.', effects: [gold(35), infamy(6), morality(-5), clan(-4)] }] },
      { text: 'Slip past unseen', check: { dc: 13, using: AGILE }, outcomes: {
        success: [{ text: 'They never knew.', effects: [] }],
        fail: [{ text: 'An arrow whistles past your ear, then another into your arm.', effects: [hp(-8)] }],
      } },
    ],
  },
  {
    id: 'nm_wp_white_stag', title: 'The White Stag', kind: 'blessing', decks: ['wolfpine'], rarity: 'rare',
    text: 'A stag whiter than the snow stands in a clearing, antlers hung with frost like lanterns. The forest holds its breath. This is Verdana\'s own.',
    choices: [
      { text: 'Kneel', outcomes: [{ text: 'It looks at you for a long moment, then is gone. You feel seen.', effects: [piety(10), san(10)] }] },
      { text: 'Follow it', cost: [time(1)], outcomes: [{ text: 'It leads you to a spring that never freezes. You drink, and wounds close.', effects: [hp(25), piety(4)] }] },
      { text: 'Loose an arrow', badge: 'Sacrilege', check: { dc: 18, using: HUNT }, outcomes: {
        success: [{ text: 'A white hide worth a fortune. Every wolf in the Wolfpine howls that night.', effects: [gold(80), piety(-25), morality(-10), flag('nm_stag_slayer'), clan(-6)] }],
        fail: [{ text: 'The arrow turns in the air. Something in the trees laughs at you.', effects: [piety(-10), san(-8)] }],
      } },
    ],
  },
  {
    id: 'nm_wp_cracked_sky', title: 'Where the Sky Cracked', kind: 'calamity', decks: ['wolfpine'], cond: legendOpen('void_rift'),
    text: 'Pines frozen mid-fall hang in the air. Snowflakes go up. Above the clearing, a hairline crack in the sky, edged with nothing.',
    choices: [
      { text: 'Study the crack', cost: [san(-10)], check: { dc: 18, using: [{ attr: 'intellect' }, { school: 'space' }, { school: 'void' }] }, outcomes: {
        success: [{ text: 'You understand how it is spreading, and how to slow it. You report to anyone who will listen.', effects: [fame(3), flag('nm_void_lore')] }],
        fail: [{ text: 'The crack looks back at you.', effects: [san(-10), cor(4)] }],
      } },
      { text: 'Mark the place with warning cairns', cost: [time(1)], outcomes: [{ text: 'Hunters will avoid it now.', effects: [rep(3), morality(2)] }] },
      { text: 'Pick up the floating stones', outcomes: [{ text: 'Weightless stones fetch a price, and leave a hum in your ears.', effects: [gold(25), cor(3)] }] },
    ],
  },
  {
    id: 'nm_wp_frozen_warrior', title: 'The Warrior in the Ice', kind: 'artifact', decks: ['wolfpine'], rarity: 'rare', once: true,
    text: 'In a glacier-face, a warrior stands frozen in mid-stride, war-axe raised, eyes open. The ice around the axe glows faintly blue.',
    choices: [
      { text: 'Cut the axe free', cost: [time(1), sta(-15)], outcomes: [{ weight: 2, text: 'The axe comes free, and the warrior\'s eyes seem to follow it.', effects: [weapon('battle_axe'), loot('loot_arcane'), san(-5)] }, { weight: 1, text: 'The warrior comes free too.', effects: [fight('skeleton', [weapon('battle_axe'), loot('loot_t3')], [hp(-12)])] }] },
      { text: 'Ask the dead his name', badge: 'Speak with dead', show: { spell: 'tag:speak_dead' }, outcomes: [{ text: 'He gives you his name and his axe willingly, for a song in Skaldhold.', effects: [weapon('battle_axe'), honor(4), fame(3)] }] },
      { text: 'Leave him his weapon and honor him', outcomes: [{ text: 'You carve his likeness on a nearby stone. The clans will hear of it.', effects: [honor(4), clan(3), piety(2)] }] },
    ],
  },
  {
    id: 'nm_wp_bone_raven', title: 'The Raven of the Barrow', kind: 'beast', decks: ['wolfpine'], rarity: 'uncommon',
    text: 'On a barrow stone sits a raven with bone showing through its feathers. It speaks your name in a dead man\'s voice.',
    choices: [
      { text: 'Answer it', check: { dc: 15, using: WILL }, outcomes: {
        success: [{ text: 'It hops closer. It wants to come with you.', effects: [enc('bone_raven'), san(-3)] }],
        fail: [{ text: 'It laughs your own laugh back at you all night.', effects: [san(-10)] }],
      } },
      { text: 'Offer it grave salts', show: { item: 'grave_salts' }, cost: [item('grave_salts', -1)], outcomes: [{ text: 'It eats, and bows.', effects: [enc('bone_raven')] }] },
      { text: 'Throw a stone', outcomes: [{ text: 'It leaves. The barrow stone cracks behind it.', effects: [san(-2)] }] },
    ],
  },
]);
