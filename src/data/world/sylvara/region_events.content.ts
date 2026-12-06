import { content } from '../../schemas';
import {
  rep, court, fame, honor, morality, influence, prestige, gold, pay, hp, sta, san, time, flag, item, ing, loot, rel, encounter, egg, fight,
  schoolXp, martialXp, CHA, BEASTLY, WILDCRAFT, COURTLY,
} from './fx';

/**
 * Sylvara region and road events (decks "sylvara" and "road"), plus the personal/secret events of Sylvara's named
 * NPCs (deck "secret", reached through social_secrets or the NPC's `events`).
 */
const SYL = { region: 'sylvara' };

export default content('event', [
  // ------------------------------------------------------------ roads
  {
    id: 'sy_road_elven_patrol', title: 'An Elven Patrol', kind: 'npc', decks: ['road'], cond: SYL,
    text: 'Four wardens drop out of the canopy around you, bows half-drawn. "Name, purpose, and what you carry. The forest is listening."',
    choices: [
      { text: 'Answer plainly', outcomes: [
        { cond: { meter: { id: 'reputation', key: 'faction:sylvan_court', min: 10 } }, text: 'One of them knows your name. They escort you a mile, as an honour.', effects: [court(2)] },
        { cond: { meter: { id: 'reputation', key: 'faction:sylvan_court', max: 9 } }, text: 'They search your pack thoroughly and take a "forest tithe".', effects: [pay(10), time(1)] }] },
      { text: 'Talk your way past', check: { dc: 15, using: COURTLY, label: 'persuade' }, outcomes: {
        success: [{ text: 'They lower their bows. One even smiles.', effects: [court(3)] }],
        fail: [{ text: 'They escort you back the way you came.', effects: [time(1), court(-2)] }] } },
      { text: 'Run for it', check: { dc: 18, using: [{ attr: 'agility' }, { itemTag: 'veil', bonus: 4 }], label: 'flee' }, outcomes: {
        success: [{ text: 'Elven arrows hiss past. None find you.', effects: [court(-5), fame(1)] }],
        fail: [{ text: 'An arrow finds your shoulder.', effects: [hp(-14), court(-6)] }] } },
    ],
  },
  {
    id: 'sy_road_fallen_giant', title: 'The Fallen Giant', kind: 'trap', decks: ['road'], cond: SYL,
    text: 'A storm-felled tree, wide as a house, blocks the forest road. Carts are stacking up behind it. The elves say it must not be cut: it fell; it was not killed.',
    choices: [
      { text: 'Climb over and keep going', check: { dc: 13, using: [{ attr: 'agility' }, { itemTag: 'climbing_gear', bonus: 3 }], label: 'climb' }, outcomes: {
        success: [{ text: 'Over, and away.', effects: [] }],
        fail: [{ text: 'You slip on the moss.', effects: [hp(-6)] }] } },
      { text: 'Help the carters build a ramp over it', cost: [time(1), sta(-10)], outcomes: [{ text: 'Hard work. The carters share their meal and their gratitude.', effects: [rep(4), item('rations', 2)] }] },
      { text: 'Ask the tree to move', badge: 'Earth', show: { any: [{ school: { id: 'earth' } }, { school: { id: 'nature' } }, { school: { id: 'gravity' } }] }, outcomes: [{ text: 'The roots groan; the trunk rolls aside. The carters cheer; the wardens stare.', effects: [rep(6), fame(1), schoolXp(15, '*', 'practice')] }] },
      { text: 'Go around through the bracken', outcomes: [{ text: 'Ticks. So many ticks.', effects: [time(1), sta(-4)] }] },
    ],
  },
  {
    id: 'sy_road_ambush', title: 'Ambush at the Ford', kind: 'combat', decks: ['road'], cond: SYL,
    text: 'At the ford the water runs loud enough to hide footsteps. You notice the rope across the road just as it snaps taut.',
    choices: [
      { text: 'Fight', outcomes: [{ text: 'Bandits come splashing out of the reeds.', effects: [fight('bandit', [loot('loot_bandit'), martialXp(15, 'combat')], [pay(20), hp(-6)])] }] },
      { text: 'Throw them your purse and run', outcomes: [{ text: 'Lighter, and alive.', effects: [pay(25)] }] },
      { text: 'Let your beast go first', badge: 'Guard', show: { beast: { ability: 'guard' } }, outcomes: [{ text: 'They took one look and ran.', effects: [rep(2)] }] },
    ],
  },
  {
    id: 'sy_road_wandering_tinker', title: 'The Wandering Tinker', kind: 'merchant', decks: ['road'], cond: SYL,
    text: 'A gnome with a cart full of lanterns, rope, and dubious tonics flags you down. "Everything a traveller needs. Some of it even works."',
    choices: [
      { text: 'Buy climbing gear (25 gold)', cost: [gold(-25)], outcomes: [{ text: 'Sturdy hooks, good rope.', effects: [item('climbing_gear')] }] },
      { text: 'Buy a bag of beast treats (10 gold)', cost: [gold(-10)], outcomes: [{ text: 'They smell terrible. Beasts love them.', effects: [{ op: 'potion', id: 'beast_feed', qty: 1 }] }] },
      { text: 'Buy a mystery tonic (5 gold)', cost: [gold(-5)], outcomes: [
        { weight: 2, text: 'A real healing draught!', effects: [{ op: 'potion', id: 'healing_draught', qty: 1 }] },
        { weight: 1, text: 'Pond water with mint.', effects: [] }] },
      { text: 'Pass by', outcomes: [{ text: 'He waves cheerfully after you.', effects: [] }] },
    ],
  },
  // ------------------------------------------------------------ region
  {
    id: 'sy_reg_wild_hunt', title: 'The Wild Hunt', kind: 'mystery', decks: ['sylvara'], rarity: 'rare', cond: { season: 'winter' },
    text: 'Horns in the night. The fae Wild Hunt rides above the treetops, hounds of mist and riders crowned with antlers. They are looking for someone to hunt, or someone to ride with.',
    choices: [
      { text: 'Hide', check: { dc: 15, using: [{ attr: 'luck' }, { attr: 'agility' }, { itemTag: 'veil', bonus: 4 }], label: 'hide' }, outcomes: {
        success: [{ text: 'The Hunt passes over. Frost on your cloak in the shape of hoofprints.', effects: [] }],
        fail: [{ text: 'You are hunted all night. At dawn they let you go, laughing.', effects: [hp(-15), sta(-20), san(-10)] }] } },
      { text: 'Ride with them', check: { dc: 18, using: [{ attr: 'willpower' }, { tamer: true }, { martial: true }], label: 'ride' }, outcomes: {
        success: [{ text: 'You ride the sky until dawn. You come back changed, and famous in places that don\'t appear on maps.', effects: [fame(5), flag('sy_rode_the_hunt'), { op: 'attr', id: 'might', amount: 1 }] }],
        fail: [{ text: 'You fall from a great height into a snowbank. The Hunt finds this hilarious.', effects: [hp(-20)] }] } },
      { text: 'Offer them quarry: your worst enemy\'s name', show: { relTier: { min: 'enemy' } }, outcomes: [{ text: 'They take the name and ride off with it. You will not hear that name for a while.', effects: [morality(-8), flag('sy_hunt_sent'), san(-5)] }] },
    ],
  },
  {
    id: 'sy_reg_winter_lynx', title: 'Tracks in the Snow', kind: 'beast', decks: ['sylvara'], cond: { season: 'winter' },
    text: 'Big, soft-padded tracks cross yours in the snow. Ahead, a snow lynx sits on a branch, washing a paw, pretending not to have noticed you.',
    choices: [
      { text: 'Approach slowly', check: { dc: 15, using: BEASTLY, label: 'approach' }, outcomes: {
        success: [{ text: 'It lets you come within arm\'s reach, then leaps away, then waits.', effects: [encounter('snow_lynx')] }],
        fail: [{ text: 'A swipe, a hiss, gone.', effects: [hp(-5)] }] } },
      { text: 'Leave food and walk on', show: { item: 'rations' }, cost: [item('rations', -1)], outcomes: [{ text: 'The next morning it is sitting outside your camp.', effects: [encounter('snow_lynx')] }] },
      { text: 'Admire it and move on', outcomes: [{ text: 'Some beasts are better left wild.', effects: [san(3)] }] },
    ],
  },
  {
    id: 'sy_reg_spring_bloom', title: 'The First Bloom', kind: 'ingredient', decks: ['sylvara'], cond: { season: 'spring' },
    text: 'Spring comes to Sylvara all at once: one night the forest is grey, the next it is drowning in flowers. Herbalists from three kingdoms come to forage.',
    choices: [
      { text: 'Forage alongside them', cost: [time(1)], fatigue: 'sy_forage', check: { dc: 13, using: [{ alchemy: true }, { school: 'nature' }, { attr: 'intellect' }], label: 'forage' }, outcomes: {
        success: [{ text: 'A rich haul.', effects: [ing('silverleaf', 3), ing('sy_heartwood_sap', 1)] }],
        fail: [{ text: 'Mostly weeds, and one nettle sting.', effects: [ing('silverleaf', 1)] }] } },
      { text: 'Sell directions to the best patches', show: { flag: 'sy_deepwood_paths' }, outcomes: [{ text: 'Easy money. The wardens won\'t like it.', effects: [gold(25), court(-3)] }] },
      { text: 'Find an egg in the flowering hedges', check: { dc: 16, using: WILDCRAFT, label: 'search' }, outcomes: {
        success: [{ text: 'A small warm egg, hidden in blossoms.', effects: [egg('*')] }],
        fail: [{ text: 'Only petals.', effects: [] }] } },
    ],
  },
  {
    id: 'sy_reg_court_courier', title: 'The Sealed Message', kind: 'intrigue', decks: ['sylvara'], cooldown: 20,
    text: 'A wounded court courier stumbles out of the trees and presses a letter sealed with green wax into your hand. "To the High Speaker. Tell no one." Then she faints.',
    choices: [
      { text: 'Deliver it unopened', cost: [time(1)], outcomes: [{ text: 'Aelindra reads it, goes pale, and thanks you with real warmth.', effects: [court(8), rel('sy_aelindra', 10), honor(3)] }] },
      { text: 'Read it first', check: { dc: 14, using: [{ attr: 'agility' }, { attr: 'intellect' }], label: 'reseal' }, outcomes: {
        success: [{ text: 'House Ilvaren is moving soldiers. You reseal it perfectly. Knowledge is influence.', effects: [influence(5), court(4), flag('sy_ilvaren_secret')] }],
        fail: [{ text: 'The seal cracks. The Speaker knows. She thanks you coldly.', effects: [court(-6), rel('sy_aelindra', -10), honor(-3)] }] } },
      { text: 'Sell it to House Ilvaren', outcomes: [{ text: 'Cassiel pays very well for it, and asks no questions.', effects: [gold(60), rel('sy_ilvaren', 12), honor(-6), morality(-5)] }] },
      { text: 'Tend the courier instead', show: { any: [{ school: { id: 'healing' } }, { potion: 'healing_draught' }, { class: 'alchemist' }] }, outcomes: [{ text: 'She wakes and delivers it herself, and tells the Speaker who saved her.', effects: [court(6), morality(4), prestige(2)] }] },
    ],
  },
  // ------------------------------------------------------------ NPC personal / secret events
  {
    id: 'sy_lum_speaker_confidence', title: 'The Speaker\'s Confidence', kind: 'intrigue', decks: ['secret'], once: true, npc: { id: 'sy_aelindra' },
    text: 'Aelindra walks with you alone through her private grove. "House Ilvaren nets the stars faster than they can be replaced. One day the sky above Lumenhal will be dark. I need someone outside the houses."',
    choices: [
      { text: 'Pledge to help her', outcomes: [{ text: 'She gives you a leaf of green gold: the Speaker\'s token.', effects: [rel('$npc', 15), court(10), flag('sy_speaker_agent')] }] },
      { text: 'Ask what it pays', outcomes: [{ text: 'A thin smile. "Enough." A purse, and less trust.', effects: [gold(50), rel('$npc', -3), flag('sy_speaker_agent')] }] },
      { text: 'Decline: elven politics are not yours', outcomes: [{ text: '"No. I suppose they are not."', effects: [rel('$npc', -5)] }] },
    ],
  },
  {
    id: 'sy_lum_thalor_secret', title: 'The Starkeeper\'s Secret', kind: 'beast', decks: ['secret'], once: true, npc: { id: 'sy_thalor' },
    text: 'Thalor takes you to a locked greenhouse behind the Conservatory. Inside, a single egg glows like a captured sunrise. "Smuggled from the Moonwell. If the court finds out, I lose everything. Will you raise it?"',
    choices: [
      { text: 'Take the egg', outcomes: [{ text: 'It is warm, and heavier than it looks.', effects: [egg('sy_glimmer_egg'), rel('$npc', 10)] }] },
      { text: 'Persuade him to return it to the fae', check: { dc: 14, using: CHA, label: 'persuade' }, outcomes: {
        success: [{ text: 'He weeps a little and agrees. The fae will remember both of you kindly.', effects: [flag('sy_fae_favor'), rel('$npc', 8), morality(4)] }],
        fail: [{ text: 'He refuses, hurt.', effects: [rel('$npc', -6)] }] } },
    ],
  },
  {
    id: 'sy_lum_ilvaren_offer', title: 'Cassiel\'s Offer', kind: 'intrigue', decks: ['secret'], once: true, npc: { id: 'sy_ilvaren' },
    text: 'Cassiel pours wine that costs more than a farmhouse. "When I am Speaker, I will need friends. Friends get lands, titles, starlight. All you must do is lose a letter or two."',
    choices: [
      { text: 'Accept', outcomes: [{ text: 'He clasps your hand. Gold, and a promise you will be asked to keep.', effects: [gold(80), influence(8), rel('$npc', 15), morality(-6), flag('sy_ilvaren_ally')] }] },
      { text: 'Refuse to his face', outcomes: [{ text: '"A pity." His smile does not change. That is worse.', effects: [rel('$npc', -15), honor(3), flag('sy_ilvaren_enemy')] }] },
      { text: 'Pretend to accept, and report to the Speaker', check: { dc: 17, using: [{ attr: 'charisma' }, { school: 'illusion' }], label: 'deceive' }, outcomes: {
        success: [{ text: 'Cassiel never suspects. The Speaker now has a spy in his house: you.', effects: [court(10), influence(5), flag('sy_double_agent')] }],
        fail: [{ text: 'He sees it in your eyes.', effects: [rel('$npc', -25), flag('sy_ilvaren_enemy')] }] } },
    ],
  },
  {
    id: 'sy_lum_vaelith_prophecy', title: 'Vaelith\'s Prophecy', kind: 'mystery', decks: ['secret'], once: true, npc: { id: 'sy_vaelith' },
    text: 'The exiled astromancer spreads a star-chart across the floor. "I was banished for reading this. Your star is on it. Do you want to know how you die?"',
    choices: [
      { text: 'Yes', outcomes: [{ text: 'She tells you. It is very specific. You will never be quite as afraid of anything else again.', effects: [san(-10), { op: 'attr', id: 'willpower', amount: 1 }, flag('sy_knows_death')] }] },
      { text: 'No. Teach me to read it instead', outcomes: [{ text: 'She grins. "The first honest answer I have heard in a century."', effects: [schoolXp(40, 'divination', 'mentor'), rel('$npc', 10)] }] },
    ],
  },
  {
    id: 'sy_tho_marta_debt', title: 'Marta Calls in the Favour', kind: 'mystery', decks: ['secret', 'thornvale'], once: true, npc: { id: 'sy_marta' },
    cond: { flag: 'sy_marta_favor_owed' },
    text: 'Old Marta finds you at the inn, wrapped in a shawl that smells of smoke. "Remember the favour, dearie? The fae have taken a child from the mill. I\'m too old to go in after her."',
    choices: [
      { text: 'Go into the fae ring after the child', check: { dc: 17, using: [{ attr: 'willpower' }, { school: 'nature' }, { attr: 'luck' }], label: 'rescue' }, outcomes: {
        success: [{ text: 'You bring her back, a year older and humming a song no one taught her.', effects: [{ op: 'unflag', id: 'sy_marta_favor_owed' }, rel('$npc', 15), rep(10), fame(3), morality(6)] }],
        fail: [{ text: 'You come back alone, a season later. Marta goes in herself. She does not come back.', effects: [{ op: 'unflag', id: 'sy_marta_favor_owed' }, time(4), san(-15)] }] } },
      { text: 'Pay the fae for the child', show: { flag: 'sy_fae_favor' }, outcomes: [{ text: 'You trade your favour for hers. The fae are fair, in their way.', effects: [{ op: 'unflag', id: 'sy_marta_favor_owed' }, { op: 'unflag', id: 'sy_fae_favor' }, rel('$npc', 12), rep(8)] }] },
      { text: 'Refuse the favour', outcomes: [{ text: 'Marta says nothing. Her curse settles on you like damp.', effects: [{ op: 'unflag', id: 'sy_marta_favor_owed' }, rel('$npc', -30), { op: 'attr', id: 'luck', amount: -1 }, honor(-5)] }] },
    ],
  },
]);
