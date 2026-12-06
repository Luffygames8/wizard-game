import { content } from '../../schemas';
import {
  gold, hp, stam, san, tox, rep, fame, honor, moral, prestige, piety, flag, time, loot, item,
  ingr, mat, smithXp, alcXp, schoolXp, bond, injury, doom, fight, encounter, ifDragon,
  MIGHT, AGI, INT, WIL, LUCK, SMITH, ALC, TAMER, MAGIC, school, CLASS,
} from './ip_lib';

/** The Ashen Slopes (wild, T3, danger 4): 15 events on deck "ashen_slopes". */
export default content('event', [
  {
    id: 'ip_as_salamander_pool', title: 'The Salamander in the Lava Pool', kind: 'beast', decks: ['ashen_slopes'],
    text: 'In a pool of slow lava, an ember salamander basks like a cat in a sunbeam. It watches you with small, bright, interested eyes.',
    choices: [
      { text: 'Approach slowly and offer warmth', check: { dc: 15, using: [TAMER, WIL, { school: 'fire' }], label: 'tame' }, outcomes: {
        success: [{ text: 'It climbs onto your arm. It is very hot. You do not flinch, and that is the test.', effects: [{ op: 'tame', beast: 'ember_salamander', dcMod: 3 }] }],
        fail: [{ text: 'It spits a gob of molten rock and vanishes under the crust.', effects: [hp(-8), encounter('ember_salamander')] }],
      } },
      { text: 'Mark the pool and return prepared', outcomes: [{ text: 'You memorize the rocks around it. It will be here this season.', effects: [encounter('ember_salamander')] }] },
      { text: 'Introduce your fire-beast', badge: 'Fire beast', show: { beast: { element: 'fire' } }, outcomes: [{ text: 'The two flick tongues and settle. The salamander follows you at a distance.', effects: [encounter('ember_salamander'), bond(10)] }] },
      { text: 'Scoop the cooling crust for opals', check: { dc: 14, using: [AGI, LUCK] }, outcomes: {
        success: [{ text: 'A fire opal, still glowing, in the slag.', effects: [item('ip_fire_opal')] }],
        fail: [{ text: 'The crust breaks. Your boot does not survive. Your foot nearly does not either.', effects: [hp(-10), injury('burn_scars')] }],
      } },
    ],
  },
  {
    id: 'ip_as_hound_pack', title: 'Ash Hounds on the Ridge', kind: 'beast', decks: ['ashen_slopes'],
    text: 'Five ash hounds trot along the ridge above you, smoke trailing from their jaws. The leader stops and looks straight at you.',
    choices: [
      { text: 'Stand your ground and meet its eye', check: { dc: 14, using: [TAMER, WIL], label: 'tame' }, outcomes: {
        success: [{ text: 'The pack circles, sniffs, and moves on. The youngest stays behind, curious.', effects: [encounter('ash_hound'), { op: 'tame', beast: 'ash_hound', dcMod: 2 }] }],
        fail: [{ text: 'The pack decides you are prey.', effects: [fight('ash_hound', [loot('loot_beast')], [hp(-6)])] }],
      } },
      { text: 'Throw them meat and back away', cost: [item('rations', -1)], outcomes: [{ text: 'They take the food and let you go. One follows for a mile, tail high.', effects: [encounter('ash_hound')] }] },
      { text: 'Fight the leader', outcomes: [{ text: 'You draw.', effects: [fight('ash_hound', [fame(1), loot('loot_beast')], [hp(-8)])] }] },
      { text: 'Retreat downhill', outcomes: [{ text: 'You lose an hour circling around them.', effects: [stam(-8)] }] },
    ],
  },
  {
    id: 'ip_as_thunder_ram', title: 'The Ram on the Crag', kind: 'beast', decks: ['ashen_slopes'],
    text: 'Thunder rolls out of a clear sky. On a crag above the ash, a great ram with storm-blue horns butts a boulder into pieces, purely for fun.',
    choices: [
      { text: 'Climb to it', cost: [stam(-12)], check: { dc: 17, using: [TAMER, AGI, { itemTag: 'climbing_gear', bonus: 3 }], label: 'tame' }, outcomes: {
        success: [{ text: 'It considers you. It decides you are amusing enough.', effects: [{ op: 'tame', beast: 'thunder_ram', dcMod: 2 }] }],
        fail: [{ text: 'A bolt from its horns. You slide fifty feet down the scree.', effects: [hp(-12), encounter('thunder_ram')] }],
      } },
      { text: 'Watch where it beds down', cost: [time(1)], outcomes: [{ text: 'A sheltered hollow. You will know where to find it.', effects: [encounter('thunder_ram')] }] },
      { text: 'Call lightning back at it', badge: 'Lightning', show: { school: { id: 'lightning', rank: 1 } }, outcomes: [{ text: 'It bleats in delight and charges your bolt like a game. Kindred spirits.', effects: [encounter('thunder_ram'), schoolXp('lightning', 20)] }] },
    ],
  },
  {
    id: 'ip_as_cinder_nest', title: 'A Nest in the Hot Ash', kind: 'egg', decks: ['ashen_slopes'], rarity: 'uncommon',
    text: 'In a hollow of warm ash: three black eggs with orange seams, ticking softly. Something large and warm-blooded made this nest. It is not here. Yet.',
    choices: [
      { text: 'Take one egg and go', check: { dc: 14, using: [AGI, LUCK] }, outcomes: {
        success: [{ text: 'You are a mile away before the scream behind you.', effects: [{ op: 'egg', id: 'ip_cinder_egg' }, moral(-1)] }],
        fail: [{ text: 'The mother returns.', effects: [{ op: 'egg', id: 'ip_cinder_egg' }, fight('ash_salamander', [], [hp(-8)])] }],
      } },
      { text: 'Take all three', outcomes: [{ text: 'Greed. The mother is waiting by the trail out.', effects: [{ op: 'egg', id: 'ip_cinder_egg' }, { op: 'egg', id: 'ip_cinder_egg' }, fight('ash_salamander', [moral(-3)], [hp(-12)], true)] }] },
      { text: 'Guard the nest until the mother returns', badge: 'Tamer', show: CLASS.tamer, cost: [time(1)], outcomes: [{ text: 'She returns, sees you guarding it, and does not attack. She lets you hold one egg, then leaves it with you.', effects: [{ op: 'egg', id: 'ip_cinder_egg' }, moral(3)] }] },
      { text: 'Leave them', outcomes: [{ text: 'The slopes have enough orphans.', effects: [moral(1)] }] },
    ],
  },
  {
    id: 'ip_as_sulfur_field', title: 'The Sulfur Gardens', kind: 'ingredient', decks: ['ashen_slopes'],
    text: 'A field of yellow sulfur blooms spreads over steaming vents, beautiful and choking. Ash lichen crusts the old lava between them.',
    choices: [
      { text: 'Harvest carefully', cost: [time(1)], check: { dc: 13, using: [ALC, AGI] }, outcomes: {
        success: [{ text: 'A satchel of blooms and lichen, no burns.', effects: [ingr('ip_sulfur_bloom', 3), ingr('ip_ash_lichen', 2), alcXp(10)] }],
        fail: [{ text: 'The vent coughs as you lean over it.', effects: [ingr('ip_sulfur_bloom', 1), tox(8), hp(-5)] }],
      } },
      { text: 'Scrape lichen at the edge', outcomes: [{ text: 'Safe, slow and modest.', effects: [ingr('ip_ash_lichen', 2), stam(-5)] }] },
      { text: 'Map the vents for an alchemist\'s notes', badge: 'Alchemist', show: CLASS.alchemist, outcomes: [{ text: 'You note which vents bloom heat and which bloom poison. Pure learning.', effects: [alcXp(30), ingr('emberroot', 2)] }] },
    ],
  },
  {
    id: 'ip_as_dragon_cult', title: 'Chanting in the Smoke', kind: 'combat', decks: ['ashen_slopes'],
    text: 'Robed figures dance around a bonfire on a basalt shelf, chanting to the mountain. Their masks are carved like dragon skulls. One of them spots you.',
    choices: [
      { text: 'Attack before they rally', outcomes: [{ text: 'Steel in the smoke.', effects: [fight('dragon_cultist', [fame(3), loot('loot_t3'), ifDragon([doom(-2)])], [hp(-10)], true)] }] },
      { text: 'Hide and listen', check: { dc: 15, using: [AGI, { itemTag: 'veil', bonus: 4 }] }, outcomes: {
        success: [{ text: 'They speak of "waking the Sleeper under Hammerdeep" and of a foreman who digs for them.', effects: [flag('ip_cult_plan_known'), flag('ip_brask_suspect')] }],
        fail: [{ text: 'A sentry steps on your hand.', effects: [fight('dragon_cultist', [loot('loot_t2')], [hp(-8)])] }],
      } },
      { text: 'Walk in and pretend to be one of them', badge: 'Dragon', show: { any: [{ school: { id: 'dragon' } }, { race: 'dragonkin' }] }, outcomes: [{ text: 'They fall to their knees. They tell you everything, and offer you gold to bless their work.', effects: [flag('ip_cult_plan_known'), gold(40), moral(-2)] }] },
      { text: 'Back away', outcomes: [{ text: 'The chanting follows you for a mile.', effects: [san(-3)] }] },
    ],
  },
  {
    id: 'ip_as_lava_flow', title: 'The Ground Turns Red', kind: 'trap', decks: ['ashen_slopes'],
    text: 'The crust under your feet cracks and glows. A new lava flow is breaking out downhill, and it is faster than it looks.',
    choices: [
      { text: 'Run uphill', cost: [stam(-15)], check: { dc: 14, using: [AGI, MIGHT] }, outcomes: {
        success: [{ text: 'You reach bare rock with seconds to spare, lungs on fire.', effects: [] }],
        fail: [{ text: 'You stumble. The heat takes the skin off your shins.', effects: [hp(-15), injury('burn_scars')] }],
      } },
      { text: 'Freeze a bridge across', badge: 'Ice', show: { school: { id: 'ice', rank: 2 } }, outcomes: [{ text: 'Your frost-bridge hisses and holds for three heartbeats. Enough.', effects: [schoolXp('ice', 25), fame(1)] }] },
      { text: 'Ride your beast out', badge: 'Mount', show: { any: [{ beast: { ability: 'carry' } }, { beast: { ability: 'fly' } }] }, outcomes: [{ text: 'Your beast carries you clear at a gallop.', effects: [bond(12)] }] },
      { text: 'Pray to Ferrum', check: { dc: 18, using: [WIL, { meter: 'piety', key: 'ferrum', per: 0.2 }] }, outcomes: {
        success: [{ text: 'The flow splits around your rock like a river round a stone.', effects: [piety(5)] }],
        fail: [{ text: 'Ferrum helps those who run.', effects: [hp(-12)] }],
      } },
    ],
  },
  {
    id: 'ip_as_wyvern', title: 'Wings Over the Ash', kind: 'combat', decks: ['ashen_slopes'], rarity: 'rare',
    text: 'A shadow passes over. A wyvern lands on the ridge ahead, tail-sting raised, and screams. You are standing between it and its kill.',
    choices: [
      { text: 'Fight it', outcomes: [{ text: 'It comes down on you.', effects: [fight('wyvern', [fame(5), item('ip_wyvern_scale', 2), loot('loot_t4')], [hp(-12)], true)] }] },
      { text: 'Back away from the kill', check: { dc: 15, using: [WIL, TAMER] }, outcomes: {
        success: [{ text: 'It lets you go. As it feeds, a loose scale skitters down the slope to your feet.', effects: [item('ip_wyvern_scale')] }],
        fail: [{ text: 'It decides you are a second course.', effects: [fight('wyvern', [fame(4), item('ip_wyvern_scale')], [hp(-10)], true)] }],
      } },
      { text: 'Shoot it from cover', badge: 'Hawk Eye', show: { style: { id: 'hawk_eye' } }, check: { dc: 18, using: [{ style: 'hawk_eye' }, AGI] }, outcomes: {
        success: [{ text: 'Through the eye. It drops thrashing.', effects: [fame(5), item('ip_wyvern_scale', 2), { op: 'styleXp', style: 'hawk_eye', amount: 30 }] }],
        fail: [{ text: 'It sees where the arrow came from.', effects: [fight('wyvern', [fame(4)], [hp(-10)], true)] }],
      } },
    ],
  },
  {
    id: 'ip_as_fallen_knight', title: 'The Knight in the Glass', kind: 'artifact', decks: ['ashen_slopes'], rarity: 'uncommon',
    text: 'A knight in Aldermere colors lies half-fused into a sheet of volcanic glass, his blade still in his hand, his face turned toward the summit.',
    choices: [
      { text: 'Chip the blade free', cost: [time(1), stam(-10)], outcomes: [
        { weight: 2, text: 'Good steel, slightly warped. And a purse.', effects: [loot('loot_t3')] },
        { weight: 1, text: 'As the blade comes free the glass cracks, and something in the knight\'s helm sighs.', effects: [loot('loot_t3'), san(-6)] },
      ] },
      { text: 'Read his last letter', outcomes: [{ text: '"It sleeps beneath the dwarves. The cult will wake it. Warn the Thane." The rest is ash.', effects: [flag('ip_cult_plan_known'), ifDragon([doom(-1)])] }] },
      { text: 'Bury him with honor', cost: [time(1)], outcomes: [{ text: 'A cairn of black glass. You feel watched over on the way down.', effects: [honor(3), piety(2), moral(2)] }] },
      { text: 'Study the glass for a smith\'s secret', badge: 'Smith', show: { smithRank: { min: 3 } }, outcomes: [{ text: 'The heat that fused him was hotter than any forge. You learn what such fire does to steel.', effects: [smithXp(35)] }] },
    ],
  },
  {
    id: 'ip_as_obsidian_cliff', title: 'The Black-Glass Cliff', kind: 'material', decks: ['ashen_slopes'],
    text: 'A cliff of obsidian and rust-red iron ore, split by an old quake. Prospectors\' picks lie abandoned at its foot.',
    choices: [
      { text: 'Pick ore from the seam', cost: [stam(-15), time(1)], outcomes: [{ text: 'Hard, good iron.', effects: [mat('iron', 3)] }] },
      { text: 'Find the opal pockets', check: { dc: 16, using: [INT, LUCK, { school: 'earth' }] }, outcomes: {
        success: [{ text: 'Behind the glass, a pocket of fire opals.', effects: [item('ip_fire_opal', 2)] }],
        fail: [{ text: 'A slab of glass shears off. Very sharp.', effects: [hp(-8), injury('deep_scar')] }],
      } },
      { text: 'Sense the vein with earth magic', badge: 'Earth', show: { school: { id: 'earth', rank: 2 } }, outcomes: [{ text: 'You feel the iron like a pulse and pull it free in clean bars.', effects: [mat('iron', 4), schoolXp('earth', 20)] }] },
      { text: 'Ask why the picks were abandoned', outcomes: [{ text: 'Claw marks on the rock answer you. You do not stay.', effects: [san(-2)] }] },
    ],
  },
  {
    id: 'ip_as_ash_storm', title: 'Ash Storm', kind: 'curse', decks: ['ashen_slopes'],
    text: 'The sky goes from grey to black. Hot ash falls like snow, then like hail. You cannot see your own hands.',
    choices: [
      { text: 'Hunker down and wait it out', cost: [time(1)], outcomes: [{ text: 'Hours of choking dark. You emerge grey as a ghost.', effects: [tox(5), san(-4)] }] },
      { text: 'Push through to shelter', check: { dc: 15, using: [WIL, MIGHT] }, outcomes: {
        success: [{ text: 'You find a lava tube and wait in relative comfort.', effects: [stam(-8)] }],
        fail: [{ text: 'You wander for hours and breathe too much ash.', effects: [hp(-10), tox(8)] }],
      } },
      { text: 'Light the way', badge: 'Light', show: { any: [{ itemTag: 'light' }, { spell: 'tag:light' }] }, outcomes: [{ text: 'Your light cuts the dark enough to find the trail.', effects: [stam(-4)] }] },
      { text: 'Let your beast lead', badge: 'Scout', show: { beast: { ability: 'scout' } }, outcomes: [{ text: 'It finds a cave by smell. You owe it dinner.', effects: [bond(10)] }] },
    ],
  },
  {
    id: 'ip_as_young_dragon', title: 'The Sleeper Stirs', kind: 'calamity', decks: ['ashen_slopes'], rarity: 'epic',
    text: 'The summit splits with a sound like the world tearing. Out of the crater crawls a young dragon, red as a forge, blinking at the light. It has not noticed you. Yet.',
    choices: [
      { text: 'Challenge it now, while it is weak', outcomes: [{ text: 'Madness. Glorious madness.', effects: [fight('young_dragon', [fame(20), flag('great_deed'), loot('loot_t5', 2), ifDragon([doom(-8)])], [hp(-20)], true)] }] },
      { text: 'Watch, and learn where it nests', check: { dc: 18, using: [AGI, WIL, { itemTag: 'veil', bonus: 4 }] }, outcomes: {
        success: [{ text: 'It flies to a cave on the northern face. Knowledge the Thane would pay dearly for.', effects: [flag('ip_dragon_nest_known'), ifDragon([doom(-3)]), prestige(3)] }],
        fail: [{ text: 'It notices you. Its breath misses you by the width of a prayer.', effects: [hp(-18), injury('burn_scars')] }],
      } },
      { text: 'Run for Hammerdeep and raise the alarm', cost: [stam(-20)], outcomes: [{ text: 'The gongs sound in every hold. Fewer die than might have.', effects: [fame(4), { op: 'travel', location: 'hammerdeep' }, ifDragon([doom(-2)])] }] },
      { text: 'Speak to it', badge: 'Dragon', show: { any: [{ school: { id: 'dragon' } }, { race: 'dragonkin' }] }, outcomes: [{ text: 'It answers, in a voice like a landslide. It is hungry, lonely, and very curious about you.', effects: [flag('ip_dragon_spoken'), schoolXp('*', 40), san(-6)] }] },
    ],
  },
  {
    id: 'ip_as_fire_hermit', title: 'The Hermit of the Fumaroles', kind: 'npc', decks: ['ashen_slopes'],
    text: 'An old human in a burnt robe sits cross-legged on a steaming vent, eyes closed, completely unharmed. "Sit," she says. "The mountain is talking."',
    choices: [
      { text: 'Sit and meditate with her', cost: [time(1)], check: { dc: 14, using: [WIL, MAGIC] }, outcomes: {
        success: [{ text: 'You feel the slow heartbeat of the mountain. Your magic burns steadier for it.', effects: [schoolXp('*', 35), san(5)] }],
        fail: [{ text: 'You get very hot and very bored.', effects: [hp(-5)] }],
      } },
      { text: 'Ask her to teach you fire', badge: 'Fire', show: { school: { id: 'fire', rank: 1 } }, cost: [gold(-20)], outcomes: [{ text: 'She teaches by burning you, very slightly, until you stop flinching.', effects: [schoolXp('fire', 45), hp(-4)] }] },
      { text: 'Ask what the mountain says', outcomes: [{ text: '"That something under it is waking, and the dwarves have forgotten why they sealed the old forge."', effects: [flag('ip_heard_ancestor_forge')] }] },
      { text: 'Leave her bread and go', outcomes: [{ text: 'She nods without opening her eyes.', effects: [moral(1)] }] },
    ],
  },
  {
    id: 'ip_as_salamander_ambush', title: 'Something in the Crust', kind: 'combat', decks: ['ashen_slopes'],
    text: 'The lava crust heaves and an ash salamander the size of a cart bursts out, jaws dripping fire.',
    choices: [
      { text: 'Fight', outcomes: [{ text: 'Heat and teeth.', effects: [fight('ash_salamander', [loot('loot_beast'), fame(2)], [hp(-8)])] }] },
      { text: 'Douse it', badge: 'Water', show: { school: { id: 'water', rank: 1 } }, check: { dc: 15, using: [school('water'), WIL] }, outcomes: {
        success: [{ text: 'It hisses into a sulking, steaming lump and flees.', effects: [schoolXp('water', 20)] }],
        fail: [{ text: 'You make it angrier and wetter.', effects: [fight('ash_salamander', [loot('loot_beast')], [hp(-8)])] }],
      } },
      { text: 'Run across the hot crust', check: { dc: 14, using: [AGI] }, outcomes: {
        success: [{ text: 'You get clear. It loses interest.', effects: [stam(-8)] }],
        fail: [{ text: 'It catches your cloak and your leg.', effects: [hp(-12)] }],
      } },
    ],
  },
  {
    id: 'ip_as_basalt_egg', title: 'An Egg Like a Cannonball', kind: 'egg', decks: ['ashen_slopes'], rarity: 'rare',
    text: 'Under a ledge where thunder rams shelter you find an egg of ribbed basalt, heavy as an anvil, humming with a faint static charge.',
    choices: [
      { text: 'Carry it down', cost: [stam(-20)], outcomes: [{ text: 'Your shoulders will never forgive you. Your beast collection might.', effects: [{ op: 'egg', id: 'ip_basalt_egg' }] }] },
      { text: 'Roll it carefully to a cart', check: { dc: 13, using: [MIGHT, INT] }, outcomes: {
        success: [{ text: 'Patience and leverage. It arrives intact.', effects: [{ op: 'egg', id: 'ip_basalt_egg' }] }],
        fail: [{ text: 'It bounces down the scree and cracks. Something inside sparks and goes still.', effects: [san(-4)] }],
      } },
      { text: 'Leave it with its herd', outcomes: [{ text: 'The rams will keep it. You mark the ledge.', effects: [encounter('thunder_ram'), moral(1)] }] },
    ],
  },
]);
