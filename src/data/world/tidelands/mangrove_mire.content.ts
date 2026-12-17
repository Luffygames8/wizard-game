import { content } from '../../schemas';
import { meter, rep, gold, res, flag, time, loot, encounter, hiddenDeed } from './helpers';

/** The Mangrove Mire (wild, T2, danger 3): smugglers' channels, beasts, the serpent. 15 events on deck `mangrove_mire`. */
export default content('event', [
  {
    id: 'td_mm_bog_lurker', title: 'Something Under the Roots', kind: 'combat', decks: ['mangrove_mire'],
    text: 'The water between the mangrove roots goes still. Then a mud-coloured head the size of a barrel rises, and the smell of rot rolls over you.',
    choices: [
      { text: 'Fight', outcomes: [{ text: 'It lunges.', effects: [{ op: 'combat', enemy: 'bog_lurker', onWin: [loot('loot_beast'), meter('fame', 1)], onLose: [res('health', -10)] }] }] },
      { text: 'Retreat along the roots', check: { dc: 14, using: [{ attr: 'agility' }, { style: 'gale_step' }], label: 'escape' }, outcomes: {
        success: [{ text: 'You skip root to root and leave it snapping at air.', effects: [res('stamina', -5)] }],
        fail: [{ text: 'You slip. It gets a mouthful of leg before you kick free.', effects: [res('health', -14), res('toxicity', 4)] }],
      } },
      { text: 'Throw it your rations', cost: [{ op: 'item', id: 'rations', qty: -1 }], outcomes: [{ text: 'It takes the bribe and sinks.', effects: [] }] },
    ],
  },
  {
    id: 'td_mm_otter_holt', title: 'The Otter Holt', kind: 'beast', decks: ['mangrove_mire'],
    text: 'Under a bank of tangled roots, a family of river otters is playing with a stolen smuggler\'s bottle. One of them is bolder than the rest and comes to inspect your boots.',
    choices: [
      { text: 'Sit quietly and let it come to you', cost: [time(1)], outcomes: [{ text: 'It decides you are interesting.', effects: [encounter('river_otter'), res('sanity', 4)] }] },
      { text: 'Take the bottle', outcomes: [{ text: 'Fine Saltmere brandy. The otters scold you all the way back to the channel.', effects: [gold(8)] }] },
      { text: 'Leave them in peace', outcomes: [{ text: 'A small, good thing in a dark place.', effects: [{ op: 'meter', id: 'piety', key: 'verdana', amount: 2 }] }] },
    ],
  },
  {
    id: 'td_mm_drake_nest', title: 'The Drake\'s Clutch', kind: 'egg', decks: ['mangrove_mire'], rarity: 'rare',
    text: 'On a mudbank warmed by rotting leaves, a coral drake guards a clutch of eggs. She is asleep. Probably.',
    choices: [
      { text: 'Steal an egg', check: { dc: 18, using: [{ attr: 'agility' }, { school: 'shadow' }, { beastAbility: 'scout' }], label: 'stealth' }, outcomes: {
        success: [{ text: 'You are three channels away before she wakes.', effects: [{ op: 'egg', id: '*' }, meter('morality', -2)] }],
        fail: [{ text: 'She was not asleep.', effects: [{ op: 'combat', enemy: 'coral_drake', onWin: [{ op: 'egg', id: '*' }, meter('morality', -4)], onLose: [res('health', -15)] }] }],
      } },
      { text: 'Approach the mother calmly', show: { class: 'beast_tamer' }, outcomes: [{ text: 'She raises her crest, then lowers it. She is tired, and you are no threat.', effects: [encounter('coral_drake'), res('bond', 5)] }] },
      { text: 'Back away', outcomes: [{ text: 'Some treasures are not for taking.', effects: [{ op: 'meter', id: 'piety', key: 'verdana', amount: 3 }] }] },
    ],
  },
  {
    id: 'td_mm_bloodmoss_beds', title: 'Bloodmoss Beds', kind: 'ingredient', decks: ['mangrove_mire'], cooldown: 4,
    text: 'The roots here are furred with dark red moss that weeps when you touch it. Bloodmoss: worth good money in Saltmere, and toxic to careless hands.',
    choices: [
      { text: 'Harvest by hand', fatigue: 'td_bloodmoss', outcomes: [
        { weight: 2, text: 'A good haul and stained fingers.', effects: [{ op: 'ingredient', id: 'bloodmoss', qty: 2 }, res('toxicity', 5)] },
        { weight: 1, text: 'The sap gets into a cut and burns like fire.', effects: [{ op: 'ingredient', id: 'bloodmoss', qty: 1 }, res('toxicity', 12)] },
      ] },
      { text: 'Harvest it properly', badge: 'Alchemy', show: { alchemyRank: { min: 1 } }, cost: [time(1)], outcomes: [{ text: 'Gloves, a bone knife, the sap caught in a vial. Clean work.', effects: [{ op: 'ingredient', id: 'bloodmoss', qty: 3 }, { op: 'alchemyXp', amount: 12, source: 'gather' }] }] },
      { text: 'Search for rarer growths nearby', check: { dc: 16, using: [{ alchemy: true }, { attr: 'intellect' }, { school: 'nature' }], label: 'forage' }, outcomes: {
        success: [{ text: 'Under the moss, something rarer.', effects: [{ op: 'ingredient', id: '*', qty: 2 }] }],
        fail: [{ text: 'Leeches. So many leeches.', effects: [res('health', -6)] }],
      } },
    ],
  },
  {
    id: 'td_mm_smuggler_skiff', title: 'The Skiff in the Channel', kind: 'crime', decks: ['mangrove_mire'],
    text: 'A flat-bottomed skiff glides out of the mist, poled by two hard-faced women. Crates under tarpaulin. One raises a crossbow. "Toll\'s ten. Or you never saw us."',
    choices: [
      { text: 'Pay the toll', cost: [gold(-10)], outcomes: [{ text: 'They pole on. One tosses you a bottle for being sensible.', effects: [res('sanity', 2)] }] },
      { text: 'Offer to work a run with them', outcomes: [{ text: 'A night poling contraband through the roots. Good pay, no questions.', effects: [gold(30), time(1), meter('infamy', 3), flag('td_black_tide_known')] }] },
      { text: 'Fight them', outcomes: [{ text: 'The crossbow twangs.', effects: [{ op: 'combat', enemy: 'bandit', onWin: [loot('loot_bandit'), gold(20), rep(2)], onLose: [res('health', -10), { op: 'gold', amount: -20 }] }] }] },
      { text: 'Flash your Shadowhand token', badge: 'Shadowhand', show: { guild: { id: 'shadowhand' } }, outcomes: [{ text: '"Should have said." They let you pass and share a rumour about the Black Tide.', effects: [flag('td_black_tide_known'), { op: 'guildRep', amount: 2 }] }] },
    ],
  },
  {
    id: 'td_mm_sunken_shrine', title: 'The Drowned Shrine', kind: 'artifact', decks: ['mangrove_mire'], rarity: 'uncommon',
    text: 'A green-stone shrine to Verdana lies half-sunk in black water. Roots have grown through its altar. Offerings still glint on it, old and new.',
    choices: [
      { text: 'Take the offerings', outcomes: [
        { weight: 2, text: 'Coins, rings, a carved tooth. And a feeling of being watched.', effects: [loot('loot_t2'), { op: 'meter', id: 'piety', key: 'verdana', amount: -8 }, res('corruption', 3)] },
        { weight: 1, text: 'The roots close around your wrist and do not let go for an hour.', effects: [res('health', -8), { op: 'injury', id: 'nightmares' }] },
      ] },
      { text: 'Leave an offering of your own (5 gold)', cost: [gold(-5)], outcomes: [{ text: 'A bird sings, somewhere, though nothing sings in the Mire.', effects: [{ op: 'meter', id: 'piety', key: 'verdana', amount: 6 }, res('sanity', 5)] }] },
      { text: 'Study the carvings', badge: 'Nature', show: { any: [{ school: { id: 'nature', rank: 1 } }, { school: { id: 'divination', rank: 1 } }] }, cost: [time(1)], outcomes: [{ text: 'The carvings tell of a sea-serpent bound here by a bell. The bell was the binding.', effects: [flag('td_serpent_binding'), { op: 'schoolXp', school: '*', amount: 12, source: 'study' }] }] },
    ],
  },
  {
    id: 'td_mm_marsh_lights', title: 'Lights over the Water', kind: 'trap', decks: ['mangrove_mire'], cond: { time: ['dusk', 'night'] },
    text: 'Pale lights bob between the trees, always just ahead. Follow them and the path seems drier. Somewhere behind you, your own voice calls your name.',
    choices: [
      { text: 'Follow the lights', outcomes: [
        { weight: 1, text: 'They lead you to a smugglers\' cache, as if in apology.', effects: [loot('loot_t1')] },
        { weight: 2, text: 'They lead you into deep water and go out.', effects: [res('health', -10), res('sanity', -8), time(1)] },
      ] },
      { text: 'Light your own way', show: { any: [{ itemTag: 'light' }, { spell: 'tag:light' }] }, outcomes: [{ text: 'In honest light, the marsh-lights fade. You keep to the path.', effects: [res('sanity', 2)] }] },
      { text: 'Stand still until dawn', check: { dc: 14, using: [{ attr: 'willpower' }], label: 'resolve' }, outcomes: {
        success: [{ text: 'You do not move. Neither do they. Dawn comes.', effects: [time(1)] }],
        fail: [{ text: 'You walk toward your own voice before you know it.', effects: [res('sanity', -12), time(1)] }],
      } },
    ],
  },
  {
    id: 'td_mm_moon_moths', title: 'The Moth Swarm', kind: 'beast', decks: ['mangrove_mire'], cond: { time: 'night' }, rarity: 'uncommon',
    text: 'A thousand moths with wings like silver coins rise from the reeds and spiral up toward the moon. One lands on your sleeve and stays.',
    choices: [
      { text: 'Stay still and let it rest', outcomes: [{ text: 'It folds its wings. It seems to have chosen you.', effects: [encounter('moon_moth')] }] },
      { text: 'Collect wing-dust for alchemy', cost: [time(1)], outcomes: [{ text: 'Shimmering dust, lunar and strange.', effects: [{ op: 'ingredient', id: '*', qty: 1 }, { op: 'alchemyXp', amount: 6, source: 'gather' }] }] },
      { text: 'Watch, and remember', outcomes: [{ text: 'You will think of this when things are worse.', effects: [res('sanity', 8)] }] },
    ],
  },
  {
    id: 'td_mm_serpent_wake', title: 'The Wake', kind: 'beast', decks: ['mangrove_mire'], rarity: 'rare',
    text: 'The channel ahead swells into a long, slow wave that moves against the current. Something under it is longer than three boats. The birds have gone silent.',
    choices: [
      { text: 'Hide in the roots and wait', check: { dc: 14, using: [{ attr: 'willpower' }, { attr: 'luck' }], label: 'hide' }, outcomes: {
        success: [{ text: 'It passes. You see one eye, gold and ancient, sliding by.', effects: [flag('td_serpent_seen'), res('sanity', -4)] }],
        fail: [{ text: 'It knows you are there. It wants you to know it knows.', effects: [res('sanity', -12)] }],
      } },
      { text: 'Strike at it', show: { martialLevel: { min: 4 } }, outcomes: [{ text: 'You are either very brave or very foolish.', effects: [{ op: 'combat', enemy: 'sea_serpent', deadly: true, onWin: [meter('fame', 15), loot('loot_t4'), { op: 'feat', id: 'named_slayer' }], onLose: [res('health', -25)] }] }] },
      { text: 'Flee back to Saltmere', outcomes: [{ text: 'You do not stop running until you see harbour lights.', effects: [{ op: 'travel', location: 'saltmere' }, res('stamina', -10)] }] },
    ],
  },
  {
    id: 'td_mm_hermit_brewer', title: 'Mother Sedge', kind: 'npc', decks: ['mangrove_mire'],
    text: 'A stilt-hut over black water, smoke from a pipe, and an old lizardfolk woman who calls herself Mother Sedge. "Bring me moss, I teach you something. Bring me nothing, I teach you to leave."',
    choices: [
      { text: 'Trade bloodmoss for a recipe', cost: [{ op: 'ingredient', id: 'bloodmoss', qty: -2 }], hint: 'Needs 2 bloodmoss', outcomes: [{ text: 'She teaches you an antidote her people have used for a thousand years.', effects: [{ op: 'learnRecipe', recipe: 'antidote' }, { op: 'alchemyXp', amount: 15, source: 'mentor' }] }] },
      { text: 'Pay for a cure (15 gold)', cost: [gold(-15)], outcomes: [{ text: 'She brews something foul. You feel better instantly.', effects: [res('toxicity', -20), res('health', 10)] }] },
      { text: 'Ask about the serpent', outcomes: [{ text: '"The bell sang it to sleep. Bell sank. Serpent woke. Smugglers feed it, so it leaves them be."', effects: [flag('td_serpent_binding'), flag('td_serpent_rumor')] }] },
      { text: 'Leave', outcomes: [{ text: 'She laughs a long time.', effects: [] }] },
    ],
  },
  {
    id: 'td_mm_sucking_mud', title: 'Sucking Mud', kind: 'trap', decks: ['mangrove_mire'],
    text: 'One step and you are knee-deep. Two and it is at your waist. The mud is warm and patient.',
    choices: [
      { text: 'Throw a rope to a root', cost: [{ op: 'item', id: 'rope', qty: -1 }], hint: 'Needs rope', outcomes: [{ text: 'You haul yourself free. The rope stays behind.', effects: [res('stamina', -5)] }] },
      { text: 'Lie flat and swim through it', check: { dc: 15, using: [{ attr: 'agility' }, { attr: 'intellect' }], label: 'escape' }, outcomes: {
        success: [{ text: 'Slow, filthy, alive.', effects: [res('stamina', -10)] }],
        fail: [{ text: 'You lose your boots, your dignity, and half the day.', effects: [res('health', -8), time(1), { op: 'gold', amount: -10 }] }],
      } },
      { text: 'Float yourself out', badge: 'Featherfall', show: { any: [{ spell: 'tag:featherfall' }, { spell: 'tag:fly' }, { beast: { ability: 'fly' } }] }, outcomes: [{ text: 'You rise out of the mud with a sound like a cork leaving a bottle.', effects: [] }] },
    ],
  },
  {
    id: 'td_mm_swamp_fever', title: 'Swamp Fever', kind: 'curse', decks: ['mangrove_mire'],
    text: 'You wake shivering in the heat, mosquito bites swollen and hot. The trees lean in when you aren\'t looking.',
    choices: [
      { text: 'Drink an antidote', cost: [{ op: 'potion', id: 'antidote', qty: -1 }], hint: 'Needs an antidote', outcomes: [{ text: 'The fever breaks within the hour.', effects: [res('health', 5)] }] },
      { text: 'Sweat it out', outcomes: [
        { weight: 2, text: 'Two days of fever dreams.', effects: [res('health', -10), res('sanity', -6), time(1)] },
        { weight: 1, text: 'It goes into your blood and stays.', effects: [res('health', -10), { op: 'injury', id: 'poisoned_blood' }] },
      ] },
      { text: 'Heal yourself', badge: 'Healing', show: { school: { id: 'healing', rank: 1 } }, cost: [res('mana', -15)], outcomes: [{ text: 'Warm light and the fever melts away.', effects: [{ op: 'schoolXp', school: 'healing', amount: 8, source: 'practice' }] }] },
    ],
  },
  {
    id: 'td_mm_shadow_cat', title: 'Eyes in the Canopy', kind: 'beast', decks: ['mangrove_mire'], rarity: 'uncommon',
    text: 'For an hour something has followed you through the branches overhead, silent as smoke. When you finally look up, a black cat the size of a wolf looks back.',
    choices: [
      { text: 'Meet its gaze and hold still', check: { dc: 15, using: [{ tamer: true }, { attr: 'willpower' }], label: 'tame' }, outcomes: {
        success: [{ text: 'It drops to the root beside you and sniffs your hand.', effects: [encounter('shadow_cat')] }],
        fail: [{ text: 'It decides you are prey. Claws open your shoulder before it vanishes.', effects: [res('health', -12)] }],
      } },
      { text: 'Offer it meat', cost: [{ op: 'item', id: 'rations', qty: -1 }], outcomes: [{ text: 'It takes the meat. It keeps following you, which may or may not be good.', effects: [encounter('shadow_cat')] }] },
      { text: 'Hurry on', outcomes: [{ text: 'It loses interest, or pretends to.', effects: [res('sanity', -3)] }] },
    ],
  },
  {
    id: 'td_mm_drowned_rite', title: 'The Drowned Rite', kind: 'calamity', decks: ['mangrove_mire'], rarity: 'uncommon', cond: { calamityStage: { min: 1 } },
    text: 'Robed figures stand waist-deep in black water, chanting to something below. The water around them is glowing a sick violet. The chant speaks of the end of things.',
    choices: [
      { text: 'Break up the rite', outcomes: [{ text: 'The nearest cultist turns with a sacrificial knife.', effects: [{ op: 'combat', enemy: 'cultist', onWin: [{ op: 'doom', amount: -2 }, meter('fame', 3), loot('loot_arcane')], onLose: [res('health', -10), { op: 'doom', amount: 1 }] }] }] },
      { text: 'Disrupt it from afar with a ward', badge: 'Warding', show: { any: [{ school: { id: 'warding', rank: 2 } }, { spell: 'tag:ward' }] }, cost: [res('mana', -20)], outcomes: [{ text: 'The violet light gutters and dies. The cultists scatter.', effects: [{ op: 'doom', amount: -3 }, meter('fame', 2)] }] },
      { text: 'Report it in Saltmere', cost: [time(1)], outcomes: [{ text: 'The temple sends knights. By the time they come, the water is still.', effects: [{ op: 'doom', amount: -1 }, rep(2)] }] },
      { text: 'Listen to the chant', cost: [res('sanity', -10)], outcomes: [{ text: 'You understand more than you wanted to.', effects: [res('corruption', 6), { op: 'schoolXp', school: '*', amount: 15, source: 'study' }] }] },
    ],
  },
  {
    id: 'td_mm_lost_scholar', title: 'The Lost Scholar', kind: 'npc', decks: ['mangrove_mire'],
    text: 'A gnome in a Tidewright gown is up a tree, surrounded by circling bog-gar. "I came for a rare fern," he says. "I have found many rare fish. They have found me."',
    choices: [
      { text: 'Drive off the fish and help him down', cost: [res('stamina', -8)], outcomes: [{ text: 'He insists on writing to the College about you.', effects: [flag('sponsor:tidewright_college'), meter('prestige', 2), { op: 'meetNpc', role: 'scholar' }] }] },
      { text: 'Help him, for his fern', outcomes: [{ text: 'He pays in rare specimens.', effects: [{ op: 'ingredient', id: '*', qty: 2 }, { op: 'meetNpc', role: 'scholar' }] }] },
      { text: 'Rob him and leave him there', outcomes: [{ text: 'A purse and a satchel of notes. His cries follow you a long way.', effects: [gold(20), ...hiddenDeed(-12, 0.2, { reputation: -6, infamy: 4 })] }] },
    ],
  },
]);
