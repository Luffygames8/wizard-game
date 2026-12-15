import { content } from '../../schemas';
import { hiddenDeed } from '../../standing/witness';
import { rep, court, fame, honor, morality, piety, gold, hp, sta, san, corrupt, time, flag, item, ing, loot, encounter, bond, egg, fight, schoolXp, martialXp, alchemyXp, BEASTLY, CLIMB, HERBAL, WILDCRAFT } from './fx';
import { anyLegendReached } from '../../legends/kit';

/** The Deepwood (wild, T2, danger 3) and the hidden Moonwell. Decks = "deepwood", "sy_moonwell". */
export default content('event', [
  {
    id: 'sy_dw_shifting_paths', title: 'The Paths Move', kind: 'trap', decks: ['deepwood'],
    text: 'You are sure the stream was on your left. Now it is on your right, and the oak you passed an hour ago is ahead of you again. The Deepwood is playing.',
    choices: [
      { text: 'Find your way by the stars and moss', check: { dc: 16, using: WILDCRAFT, label: 'navigate' }, outcomes: {
        success: [{ text: 'You stop trusting your eyes and trust the forest instead. It lets you through.', effects: [flag('sy_deepwood_paths')] }],
        fail: [{ text: 'Two days lost. You come out hungry, scratched and certain the trees were laughing.', effects: [time(1), sta(-15), san(-6)] }] } },
      { text: 'Follow your scout', badge: 'Scout', show: { beast: { ability: 'scout' } }, outcomes: [{ text: 'Your beast ignores the paths and follows its nose. The forest sulks.', effects: [bond(6)] }] },
      { text: 'Mark trees as you go with rope and blade', show: { item: 'rope' }, outcomes: [{ text: 'Slow, but the marks stay put even when the trees do not.', effects: [time(1)] }] },
      { text: 'Ask the forest politely to stop', badge: 'Elf', show: { race: ['elf', 'fae_touched'] }, outcomes: [{ text: 'A pause. The path straightens, a little sheepishly.', effects: [] }] },
    ],
  },
  {
    id: 'sy_dw_glimmer_fox', title: 'Light Between the Trees', kind: 'beast', decks: ['deepwood'],
    text: 'A fox made of candlelight watches you from a hollow log. When you blink, it is on the other side of the clearing. When you blink again, it is sitting on your pack.',
    choices: [
      { text: 'Try to tame it', outcomes: [{ text: 'You hold very still and offer your hand.', effects: [encounter('glimmer_fox'), { op: 'tame', beast: 'glimmer_fox' }] }] },
      { text: 'Play its game: blink, chase, hide', cost: [time(1)], outcomes: [{ text: 'An hour of nonsense. It decides you are fun. It will be back.', effects: [encounter('glimmer_fox'), san(6)] }] },
      { text: 'Shoo it off your pack', outcomes: [
        { weight: 2, text: 'It vanishes, and so does your lunch.', effects: [item('rations', -1)] },
        { weight: 1, text: 'It vanishes, and so does your purse. You find it later in a tree, minus a few coins.', effects: [gold(-5)] }] },
    ],
  },
  {
    id: 'sy_dw_moth_swarm', title: 'The Moth Migration', kind: 'beast', decks: ['deepwood'], cond: { time: ['dusk', 'night'] },
    text: 'Thousands of moon moths rise from the undergrowth at once, a slow silver river flowing up into the canopy. One, enormous and old, lands on your shoulder.',
    choices: [
      { text: 'Hold still and let it choose', check: { dc: 15, using: BEASTLY, label: 'tame' }, outcomes: {
        success: [{ text: 'It stays as the swarm passes. When the sky is empty, it is still there.', effects: [encounter('moon_moth'), { op: 'tame', beast: 'moon_moth', dcMod: -3 }] }],
        fail: [{ text: 'It leaves with the others. Silver dust on your coat glows for a week.', effects: [san(4)] }] } },
      { text: 'Gather fallen cocoons in the moss', cost: [time(1)], outcomes: [
        { weight: 1, text: 'One cocoon is still warm.', effects: [egg('sy_starlit_cocoon')] },
        { weight: 2, text: 'Empty husks, but the silk is worth something.', effects: [gold(12)] }] },
      { text: 'Just watch', outcomes: [{ text: 'You will remember this when you are old.', effects: [san(10)] }] },
    ],
  },
  {
    id: 'sy_dw_troll_bridge', title: 'Under the Root-Bridge', kind: 'combat', decks: ['deepwood'],
    text: 'A great root arches over a black stream, and under it lives a troll with a moss beard and a pile of travellers\' boots. "Toll," it rumbles. "Toll is one leg."',
    choices: [
      { text: 'Fight it', outcomes: [{ text: 'It surges out of the water.', effects: [fight('troll', [martialXp(40, 'combat'), loot('loot_t2'), fame(3), rep(4)], [hp(-15)], true)] }] },
      { text: 'Riddle it into letting you pass', check: { dc: 16, using: [{ attr: 'intellect' }, { attr: 'charisma' }], label: 'riddle' }, outcomes: {
        success: [{ text: 'It scratches its head so long you simply walk past.', effects: [] }],
        fail: [{ text: 'It gets the answer, and is offended.', effects: [fight('troll', [loot('loot_t2')], [hp(-15)])] }] } },
      { text: 'Pay in something it wants more than a leg', show: { item: 'fine_wine' }, cost: [item('fine_wine', -1)], outcomes: [{ text: 'It drinks the bottle, glass and all, and waves you on.', effects: [] }] },
      { text: 'Take the long way round', outcomes: [{ text: 'A whole day of bog.', effects: [time(1), sta(-8)] }] },
    ],
  },
  {
    id: 'sy_dw_heartwood_sap', title: 'The Bleeding Oak', kind: 'ingredient', decks: ['deepwood'],
    text: 'A lightning-split oak, older than any kingdom, weeps amber sap from its wound. It smells of honey and rain. The sap is precious; so is the tree.',
    choices: [
      { text: 'Collect what has already fallen', cost: [time(1)], outcomes: [{ text: 'Slow work, but honest.', effects: [ing('sy_heartwood_sap', 2)] }] },
      { text: 'Cut deeper for a full harvest', outcomes: [{ text: 'The tree groans. You fill every jar you carry.', effects: [ing('sy_heartwood_sap', 5), ...hiddenDeed(-6, 0.3, { reputation: -8 })] }] },
      { text: 'Bind the oak\'s wound first', badge: 'Healing', show: { any: [{ school: { id: 'nature' } }, { school: { id: 'healing' } }, { alchemyRank: { min: 2 } }] }, check: { dc: 14, using: HERBAL, label: 'heal' }, outcomes: {
        success: [{ text: 'The bark knits. The oak gives you sap freely, and something stirs in the forest\'s memory.', effects: [ing('sy_heartwood_sap', 3), piety(6), court(3)] }],
        fail: [{ text: 'You do your best. The tree is very old.', effects: [ing('sy_heartwood_sap', 1)] }] } },
    ],
  },
  {
    id: 'sy_dw_elven_ruin', title: 'The Overgrown Spire', kind: 'artifact', decks: ['deepwood'], rarity: 'uncommon',
    text: 'A white spire rises through the canopy, swallowed by vines: an elven watchtower from before Lumenhal. A pale shape drifts at its top window.',
    choices: [
      { text: 'Climb in by the vines', check: { dc: 17, using: CLIMB, label: 'climb' }, outcomes: {
        success: [{ text: 'You reach the top room. The pale shape is a wraith, and it is guarding something.', effects: [fight('wraith', [loot('loot_arcane'), fame(2)], [hp(-10), san(-8)])] }],
        fail: [{ text: 'A vine gives way.', effects: [hp(-12)] }] } },
      { text: 'Search the ground floor only', cost: [time(1)], outcomes: [{ text: 'Old coins, a cracked lens, a mosaic of stars.', effects: [loot('loot_t1'), schoolXp(10, '*', 'study')] }] },
      { text: 'Lay the ghost to rest', badge: 'Spirit', show: { any: [{ school: { id: 'spirit' } }, { school: { id: 'light' } }, { item: 'holy_symbol' }] }, check: { dc: 16, using: [{ school: 'spirit' }, { school: 'light' }, { attr: 'willpower' }], label: 'banish' }, outcomes: {
        success: [{ text: 'The elf-ghost bows and fades. In its window lies the watchman\'s bow, unstrung for a thousand years.', effects: [{ op: 'weapon', id: 'hunting_bow' }, court(6), morality(4)] }],
        fail: [{ text: 'It screams. Your ears ring for days.', effects: [san(-12)] }] } },
      { text: 'Leave the dead their tower', outcomes: [{ text: 'Behind you, the ghost watches you go.', effects: [] }] },
    ],
  },
  {
    id: 'sy_dw_thornless_court', once: true, title: 'The Thornless Court', kind: 'mystery', decks: ['deepwood'], rarity: 'rare',
    text: 'You step through a curtain of willow into a hall of living roses with no thorns. On a throne of moss sits the Thornless Queen of the fae. "A guest! Guests must play."',
    choices: [
      { text: 'Play her game of questions', check: { dc: 18, using: [{ attr: 'intellect' }, { attr: 'willpower' }, { school: 'fate' }], label: 'riddle' }, outcomes: {
        crit: [{ text: 'You win. She is delighted. She gives you an egg of hardened light.', effects: [egg('sy_glimmer_egg'), flag('sy_fae_favor'), fame(3)] }],
        success: [{ text: 'A draw. She lets you leave with a gift of dust and a riddle to ponder.', effects: [ing('sy_glamour_dust', 3), flag('sy_fae_favor')] }],
        fail: [{ text: 'You lose. The price is a season of your life, spent dancing.', effects: [time(4), { op: 'age', seasons: 1 }, san(-10)] }] } },
      { text: 'Offer a bargain: your service for her blessing', outcomes: [{ text: 'She smiles too widely. "Done." You feel luckier. You also feel owned.', effects: [{ op: 'attr', id: 'luck', amount: 2 }, flag('sy_fae_debt'), corrupt(3)] }] },
      { text: 'Call in the favour the fae owe you', show: { flag: 'sy_fae_favor' }, outcomes: [{ text: '"Fair is fair." She grants you safe paths through the Deepwood forever, and a cocoon besides.', effects: [flag('sy_deepwood_paths'), egg('sy_starlit_cocoon'), { op: 'unflag', id: 'sy_fae_favor' }] }] },
      { text: 'Back out through the willow, eyes down', check: { dc: 14, using: [{ attr: 'willpower' }, { attr: 'luck' }], label: 'escape' }, outcomes: {
        success: [{ text: 'Rude, but free.', effects: [] }],
        fail: [{ text: 'The willow leads back into the hall. Twice. You leave shaken.', effects: [san(-10)] }] } },
    ],
  },
  {
    id: 'sy_dw_tree_remembers', title: 'The Tree That Remembers', kind: 'blessing', decks: ['deepwood'],
    text: 'A vast ash tree, its trunk carved with faces worn smooth by centuries. When you touch it, you hear a voice that sounds like many voices: "Who are you, to the forest?"',
    choices: [
      { text: 'Answer truthfully', outcomes: [
        { cond: { meter: { id: 'morality', min: 10 } }, text: 'The tree hums. Warmth flows up your arm.', effects: [hp(15), san(10), piety(5)] },
        { cond: { meter: { id: 'morality', max: 9 } }, text: 'The tree is silent a long while. Then: "Do better." Your hand comes away cold.', effects: [san(-5)] }] },
      { text: 'Listen to its memories', badge: 'Nature', show: { school: { id: 'nature' } }, cost: [time(1)], outcomes: [{ text: 'A thousand years of seasons pass through you. You understand growth now.', effects: [schoolXp(35, 'nature', 'study'), san(-4)] }] },
      { text: 'Carve your own face into it', outcomes: [{ text: 'The bark closes over the cut by morning. The forest does not forget the insult.', effects: [court(-4), flag('sy_forest_insult')] }] },
    ],
  },
  {
    id: 'sy_dw_poacher_snare', title: 'The Poacher\'s Snare', kind: 'beast', decks: ['deepwood'],
    text: 'A shadow cat thrashes in a steel snare, black fur bristling. Fresh tracks lead away: the poachers will be back soon. A shadow cat pelt is worth a season\'s wages in Aldermere.',
    choices: [
      { text: 'Free it', check: { dc: 15, using: BEASTLY, label: 'calm' }, outcomes: {
        success: [{ text: 'It limps into the shadows, then turns its green eyes back to you.', effects: [encounter('shadow_cat'), morality(4)] }],
        fail: [{ text: 'It claws you on the way out.', effects: [hp(-10), encounter('shadow_cat'), morality(3)] }] } },
      { text: 'Wait for the poachers', outcomes: [{ text: 'They arrive, crossbows ready.', effects: [fight('bandit', [court(6), rep(5), gold(15), encounter('shadow_cat')], [hp(-10)])] }] },
      { text: 'Take the pelt yourself', outcomes: [{ text: 'Grim work. The pelt sells well.', effects: [gold(45), ...hiddenDeed(-10, 0.3, { reputation: -12, infamy: 3 })] }] },
    ],
  },
  {
    id: 'sy_dw_moth_trail', title: 'Follow the Moths', kind: 'rumor', decks: ['deepwood'], cond: { notFlag: 'sy_moonwell_found' },
    text: 'At midnight, the moths all fly the same way: past a weeping oak, down a slope you are sure was not there by daylight.',
    choices: [
      { text: 'Follow them', check: { dc: 14, using: WILDCRAFT, label: 'track' }, outcomes: {
        success: [{ text: 'A glade. A spring. The moon in it, though the moon is behind clouds. You have found the Moonwell.', effects: [{ op: 'discover', location: 'sy_moonwell' }, flag('sy_moonwell_found')] }],
        fail: [{ text: 'The slope is gone at dawn.', effects: [time(1)] }] } },
      { text: 'Let your moth lead', badge: 'Moth', show: { beast: { id: 'moon_moth' } }, outcomes: [{ text: 'It knows the way home.', effects: [{ op: 'discover', location: 'sy_moonwell' }, flag('sy_moonwell_found'), bond(8)] }] },
      { text: 'Camp and sleep', outcomes: [{ text: 'You dream of silver water.', effects: [sta(10)] }] },
    ],
  },
  {
    id: 'sy_dw_abandoned_nest', title: 'An Abandoned Nest', kind: 'egg', decks: ['deepwood'],
    text: 'In the crook of a fallen tree: a nest, cold, the parent gone. One egg is still warm.',
    choices: [
      { text: 'Take the egg', outcomes: [{ text: 'You tuck it inside your coat.', effects: [egg('*')] }] },
      { text: 'Wait to see if the parent returns', cost: [time(1)], outcomes: [
        { weight: 1, text: 'It returns: a meadow hawk, wary but curious about the stranger who guarded its nest.', effects: [encounter('meadow_hawk'), morality(2)] },
        { weight: 1, text: 'Nothing comes. You take the egg at dusk.', effects: [egg('*')] }] },
      { text: 'Leave it', outcomes: [{ text: 'The forest has its own ways.', effects: [] }] },
    ],
  },
  {
    id: 'sy_dw_black_pool', title: 'The Black Pool', kind: 'combat', decks: ['deepwood'],
    text: 'A still black pool, ringed by bones of deer. A heron stands in it, perfectly still. Herons do not have six legs.',
    choices: [
      { text: 'Fight the lurker', outcomes: [{ text: 'It unfolds from the water.', effects: [fight('bog_lurker', [loot('loot_beast'), martialXp(20, 'combat')], [hp(-10)])] }] },
      { text: 'Skirt the pool at a distance', check: { dc: 13, using: [{ attr: 'agility' }, { beastAbility: 'scout' }], label: 'sneak' }, outcomes: {
        success: [{ text: 'You pass. It watches.', effects: [] }],
        fail: [{ text: 'A long limb lashes out of the water.', effects: [hp(-8)] }] } },
      { text: 'Harvest the bloodmoss on its bank', outcomes: [{ text: 'The moss is rich here. Something stirs as you work.', effects: [ing('bloodmoss', 3), fight('bog_lurker', [], [hp(-10)])] }] },
    ],
  },
  {
    id: 'sy_dw_grey_rot', title: 'The Grey Rot', kind: 'calamity', decks: ['deepwood'], cond: anyLegendReached(1),
    text: 'A patch of the Deepwood has gone grey: trees without colour, birds without song, moss that crumbles like ash. It is spreading, an inch a day.',
    choices: [
      { text: 'Study the rot', check: { dc: 17, using: [{ attr: 'intellect' }, { school: 'nature' }, { school: 'void' }, { alchemy: true }], label: 'study' }, outcomes: {
        success: [{ text: 'It is not disease. It is absence: something feeding on the world. You learn how to slow it.', effects: [flag('sy_calamity_lore'), schoolXp(15, '*', 'study')] }],
        fail: [{ text: 'You touch it. Your fingertips stay grey for a month.', effects: [corrupt(6), san(-6)] }] } },
      { text: 'Burn a firebreak around it', cost: [time(1), sta(-10)], outcomes: [{ text: 'The rot halts at the char. The wardens are horrified, then grateful.', effects: [court(-2), rep(3)] }] },
      { text: 'Warn the court at Lumenhal', outcomes: [{ text: 'The Speaker listens, for once.', effects: [court(5)] }] },
    ],
  },
  {
    id: 'sy_dw_hermit', title: 'The Hermit of the Ash', kind: 'npc', decks: ['deepwood'],
    text: 'An elf so old her skin looks like birch bark lives in a hut grown from one living tree. She has not spoken to anyone in eighty years and would like you to leave.',
    choices: [
      { text: 'Chop her wood and haul her water, and say nothing', cost: [time(2), sta(-10)], outcomes: [{ text: 'On the second day she speaks. On the third she teaches.', effects: [schoolXp(25, 'nature', 'mentor'), alchemyXp(20, 'mentor'), morality(2)] }] },
      { text: 'Ask her about the old forest', check: { dc: 16, using: [{ attr: 'charisma' }, { meter: 'morality', per: 0.1 }], label: 'persuade' }, outcomes: {
        success: [{ text: 'She tells you of the Moonwell, and the fae, and what the elves have forgotten.', effects: [{ op: 'discover', location: 'sy_moonwell' }, flag('sy_moonwell_found')] }],
        fail: [{ text: 'She shuts the door.', effects: [] }] } },
      { text: 'Leave her in peace', outcomes: [{ text: 'A rare kindness. She notices.', effects: [honor(1)] }] },
    ],
  },
  {
    id: 'sy_dw_wolf_king', title: 'The Grey King', kind: 'beast', decks: ['deepwood'], rarity: 'uncommon',
    text: 'A dire wolf the size of a pony steps onto the path. Behind it, in the ferns, a dozen eyes. It does not attack. It is deciding.',
    choices: [
      { text: 'Meet its gaze and hold your ground', check: { dc: 17, using: [{ tamer: true }, { attr: 'willpower' }], label: 'stare' }, outcomes: {
        success: [{ text: 'It lowers its head, once. The pack lets you pass, and the forest is a little safer for you.', effects: [flag('sy_wolf_respect'), fame(2)] }],
        fail: [{ text: 'It decides.', effects: [fight('dire_wolf', [martialXp(25, 'combat'), loot('loot_beast')], [hp(-14)], true)] }] } },
      { text: 'Offer it meat', show: { any: [{ item: 'rations' }, { itemTag: 'beast_feed' }] }, outcomes: [{ text: 'It eats, and walks into the ferns. A gift accepted is a debt.', effects: [flag('sy_wolf_respect')] }] },
      { text: 'Draw steel', outcomes: [{ text: 'The pack answers.', effects: [fight('dire_wolf', [martialXp(30, 'combat'), fame(3)], [hp(-18)], true)] }] },
      { text: 'Back away slowly', outcomes: [{ text: 'It lets you. This time.', effects: [time(1)] }] },
    ],
  },
  // ------------------------------------------------------------ the Moonwell (hidden)
  {
    id: 'sy_mw_moonwell', once: true, title: 'The Moonwell', kind: 'blessing', decks: ['sy_moonwell'],
    text: 'The spring is perfectly round and perfectly still, and the full moon floats in it at noon. Drinking from it, the stories say, shows you who you will become.',
    choices: [
      { text: 'Drink', outcomes: [
        { weight: 2, text: 'You see yourself, old and powerful. The vision steadies you.', effects: [san(15), { op: 'attr', id: 'willpower', amount: 1 }] },
        { weight: 1, text: 'You see yourself dead, young. You come up gasping.', effects: [san(-12), { op: 'attr', id: 'willpower', amount: 1 }] }] },
      { text: 'Bathe your beasts in the moonlight', show: { beastCount: { min: 1 } }, cost: [time(1)], outcomes: [{ text: 'They come out sleek and luminous.', effects: [bond(20)] }] },
      { text: 'Draw on the well\'s power', badge: 'Magic', show: { anySchool: { rank: 2 } }, check: { dc: 16, using: [{ school: '*' }, { attr: 'willpower' }], label: 'channel' }, outcomes: {
        success: [{ text: 'Mana floods you, cool and silver.', effects: [schoolXp(40, '*', 'practice')] }],
        fail: [{ text: 'The moon looks back at you. You faint.', effects: [san(-10), time(1)] }] } },
    ],
  },
  {
    id: 'sy_mw_fae_guardians', title: 'The Keepers of the Well', kind: 'mystery', decks: ['sy_moonwell'],
    text: 'Three fae with antlers of white bark step from the trees. "Mortals do not come here twice without paying."',
    choices: [
      { text: 'Pay in silver', show: { item: 'silver_ring' }, cost: [item('silver_ring', -1)], outcomes: [{ text: 'They accept, and the well is yours this season.', effects: [flag('sy_fae_favor')] }] },
      { text: 'Pay in song', check: { dc: 15, using: [{ attr: 'charisma' }, { school: 'sound' }], label: 'perform' }, outcomes: {
        success: [{ text: 'They weep silver tears and grant you a gift: a glimmer egg.', effects: [egg('sy_glimmer_egg')] }],
        fail: [{ text: 'They do not weep. They take a year from you instead.', effects: [{ op: 'age', seasons: 2 }] }] } },
      { text: 'Refuse, and stand your ground', check: { dc: 18, using: [{ attr: 'willpower' }, { school: 'warding' }], label: 'resist' }, outcomes: {
        success: [{ text: 'They laugh, and let you be. "Bold. We like bold. Once."', effects: [fame(1)] }],
        fail: [{ text: 'You wake at the forest edge, a week later, with no memory of the walk.', effects: [time(2), san(-10)] }] } },
    ],
  },
  {
    id: 'sy_mw_moonlit_herbs', title: 'Moon-Silvered Herbs', kind: 'ingredient', decks: ['sy_moonwell'],
    text: 'Around the well, silverleaf grows as tall as your knee, and starbloom opens at noon.',
    choices: [
      { text: 'Harvest carefully', cost: [time(1)], fatigue: 'sy_moonwell_herbs', outcomes: [{ text: 'A full satchel.', effects: [ing('silverleaf', 3), ing('sy_starbloom', 1)] }] },
      { text: 'Take everything you can carry', outcomes: [{ text: 'The keepers notice.', effects: [ing('silverleaf', 5), ing('sy_starbloom', 2), flag('sy_fae_grudge'), san(-6)] }] },
      { text: 'Leave them for the fae', outcomes: [{ text: 'Somewhere, a keeper smiles. The fae remember courtesy.', effects: [flag('sy_fae_favor'), san(4)] }] },
    ],
  },
]);
