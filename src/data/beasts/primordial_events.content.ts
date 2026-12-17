/**
 * PRIMORDIAL QUESTS — the late-game road to the Beast Tamer win path `primordial_bond` (Phase 4 tuning).
 *
 * Two short quest chains, one per Primordial beast. Each starts from a rare omen in any wild place, which only
 * comes to an accomplished tamer (two beasts in the party, one of them rare or better, age 25+). The middle step
 * earns the affinity the beast's taming rule asks for (flag `affinity:<x>`, see src/systems/beasts/NOTES.md); the
 * last step sits in the beast's habitat and offers a taming attempt with a situational DC bonus (`tame` op,
 * dcMod −6: it is half asleep and you know its song), or sets `encounter:<id>` so `tame_beast` can be tried at the
 * full DC this season. Failure hurts or angers the beast (taming rules); retries are possible every few seasons.
 *
 * Taming DC: base 18 + primordial 15 − affinity 2 − situation 6 = 25, then −2 calm (Bond 10+), −2 per earlier
 * partial (max −6). A rank-3 Tamer rolls d20+5: long odds on the first try, fair once trust has grown.
 */
import { content, type ContentInput, type Cond, type Effect } from '../schemas';

type Ev = ContentInput<'event'>;
const LEV = 'chain_primordial_leviathan';
const WYRM = 'chain_primordial_wyrm';

const flag = (id: string): Effect => ({ op: 'flag', id, value: true });
const chain = (id: string, to: string): Effect => ({ op: 'chain', id, to });
const res = (id: string, amount: number): Effect => ({ op: 'res', id, amount });
const time = (slots: number): Effect => ({ op: 'time', slots });
const gold = (amount: number): Effect => ({ op: 'gold', amount });
const bondAll = (amount: number): Effect => ({ op: 'beastBond', amount, beast: '*' });
const step = (id: string, s: string): Cond => ({ chain: { id, step: s } });

/** Who the Primordials notice at all. */
const WORTHY: Cond = { all: [{ beastCount: { min: 2 } }, { beast: { rarity: 'rare' } }, { age: { min: 25 } }] };

/** The taming attempt, and the immediate win if it worked. */
const attempt = (beast: string, chainId: string, winText: string): Effect[] => [
  { op: 'tame', beast, dcMod: -6 },
  { op: 'if', cond: { beast: { id: beast } }, then: [chain(chainId, 'done'), { op: 'win', path: 'primordial_bond', text: winText }], else: [] },
];

const events: Ev[] = [
  // ---------------------------------------------------------------- The Tide Leviathan
  {
    id: 'pb_lev_omen', title: 'The Tide Comes Early', kind: 'beast', decks: ['kind:wild'], rarity: 'rare', cooldown: 16,
    cond: { all: [WORTHY, { not: { chain: { id: LEV } } }, { notFlag: 'tamed_primordial' }] },
    text: 'Your beasts wake you before dawn, all of them facing south. Far away, past the hills, a tide is turning that should not turn for hours. Something enormous has rolled over in its sleep.',
    choices: [
      { text: 'Follow the pull south, to the sea', outcomes: [{ text: 'You set out for the Tidelands. Your beasts walk quietly, as if into a church.', effects: [chain(LEV, 'start')] }] },
      { text: 'Calm your beasts and stay', outcomes: [{ text: 'By noon they settle. Whatever turned in the deep goes back to sleep.', effects: [res('sanity', 3)] }] },
    ],
  },
  {
    id: 'pb_lev_call', title: 'The Song Under the Sea', kind: 'chain', decks: ['chain:primordial'], rarity: 'rare',
    text: 'An old tide-folk diver finds you on the road. "You feel it too. The Leviathan dreams again. It only ever rose for those who knew its song, and only the elders of Coralreach still remember the tune."',
    choices: [
      { text: 'Go to Coralreach', outcomes: [{ text: 'She draws you a map on the back of a fish-scale.', effects: [chain(LEV, 'song')] }] },
    ],
  },
  {
    id: 'pb_lev_song', title: 'The Elders’ Song', kind: 'chain', decks: ['coralreach'], cooldown: 2, cond: step(LEV, 'song'),
    text: 'Three tide-folk elders sit on the pier with their feet in the water. "The song is not for land-walkers," says the eldest. "Convince us otherwise."',
    choices: [
      { text: 'Let your beasts swim with their children', check: { dc: 15, using: [{ tamer: true }, { attr: 'charisma' }], label: 'command' }, outcomes: {
        success: [{ text: 'By evening the children are riding your beasts through the surf. The elders teach you the song without another word.', effects: [flag('affinity:tidefolk'), bondAll(15), chain(LEV, 'deep')] }],
        fail: [{ text: 'Your beasts will not go near the water. The elders shrug.', effects: [time(1)] }],
      } },
      { text: 'Persuade them the Leviathan needs a friend, not a master', check: { dc: 17, using: [{ attr: 'charisma' }, { meter: 'influence', per: 0.1 }, { tamer: true }], label: 'persuade' }, outcomes: {
        success: [{ text: 'They hum it once, low and slow. You will hear it in your sleep for the rest of your life.', effects: [flag('affinity:tidefolk'), chain(LEV, 'deep')] }],
        fail: [{ text: '"Words," says the eldest. "Come back with deeds."', effects: [time(1)] }],
      } },
      { text: 'Offer pearls and coin for the village (100 gold)', cost: [gold(-100)], outcomes: [{ text: 'They take the gift, and teach you the song badly. It will have to do.', effects: [flag('affinity:tidefolk'), chain(LEV, 'deep')] }] },
      { text: 'Give up the search', outcomes: [{ text: 'The sea keeps its oldest secret.', effects: [chain(LEV, 'failed')] }] },
    ],
  },
  {
    id: 'pb_lev_deep', title: 'The Leviathan Rises', kind: 'chain', decks: ['mangrove_mire', 'coralreach'], cooldown: 3, cond: { all: [step(LEV, 'deep'), { notFlag: 'tamed_primordial' }] },
    text: 'At slack tide the channel empties. Then the sea comes back all at once, and in the middle of it rises a back like an island, crusted with the wrecks of a thousand years. One eye, as large as a door, opens and finds you.',
    choices: [
      { text: 'Wade out and sing it the elders’ song', badge: 'Taming', cost: [res('stamina', -20)], outcomes: [
        { weight: 3, text: 'You sing. The eye does not close.', effects: attempt('tide_leviathan', LEV, 'The Tide Leviathan answers to you: the oldest thing in the sea calls you friend.') },
        { weight: 1, text: 'The wave comes before the song ends. It throws you half a mile up the channel.', effects: [res('health', -20)] },
      ] },
      { text: 'Mark where it rises, and wait for it in the shallows', outcomes: [{ text: 'You will have one chance before the tide turns this season.', effects: [{ op: 'flag', id: 'encounter:tide_leviathan', value: true }] }] },
      { text: 'Back away and let it sleep', outcomes: [{ text: 'The eye closes. The sea goes flat. It will rise again, some other season.', effects: [res('sanity', -4)] }] },
    ],
  },

  // ---------------------------------------------------------------- The Ashen Wyrm
  {
    id: 'pb_wyrm_omen', title: 'The Mountain Breathes', kind: 'beast', decks: ['kind:wild'], rarity: 'rare', cooldown: 16,
    cond: { all: [WORTHY, { not: { chain: { id: WYRM } } }, { notFlag: 'tamed_primordial' }] },
    text: 'Ash falls out of a clear sky, warm as breath. Your beasts lie flat, ears back, the way they do before a storm. Far to the east, the Ashen Slopes are smoking, and the smoke moves like something breathing.',
    choices: [
      { text: 'Go east, toward the smoke', outcomes: [{ text: 'You set out for the Ironpeaks. The ash follows you the whole way.', effects: [chain(WYRM, 'start')] }] },
      { text: 'Shelter your beasts and wait it out', outcomes: [{ text: 'The ash stops at dusk. The mountain sleeps again.', effects: [res('sanity', 3)] }] },
    ],
  },
  {
    id: 'pb_wyrm_call', title: 'The First Fire', kind: 'chain', decks: ['chain:primordial'], rarity: 'rare',
    text: 'A soot-black priest of Ferrum stops you on the road. "The First Fire stirs beneath the Slopes. It knows the smell of dragons and of nothing else. Come to the forge-temples: we can teach you to smell like one, if you survive the lesson."',
    choices: [
      { text: 'Go to the forge-temples', outcomes: [{ text: 'He presses a cinder into your palm. It does not burn you. Yet.', effects: [chain(WYRM, 'rite')] }] },
    ],
  },
  {
    id: 'pb_wyrm_rite', title: 'The Rite of Cinders', kind: 'chain', decks: ['hammerdeep', 'cinderpass'], cooldown: 2, cond: step(WYRM, 'rite'),
    text: 'In the deepest forge-temple the priests of Ferrum keep a bed of coals that has burned since before the dwarves. "The Wyrm knows its own fire. Walk the coals and carry it on you."',
    choices: [
      { text: 'Walk the coals', check: { dc: 16, using: [{ attr: 'willpower' }, { tamer: true }, { school: 'fire' }], label: 'courage' }, outcomes: {
        success: [{ text: 'You come out the far side scorched and smelling of dragon. The priests bow.', effects: [flag('affinity:dragonkin'), res('health', -8), chain(WYRM, 'slopes')] }],
        fail: [{ text: 'You stumble. They pull you out burned and ashamed.', effects: [res('health', -18)] }],
      } },
      { text: 'Forge a cinder-charm in their sacred fire', show: { smithRank: { min: 1 } }, check: { dc: 16, using: [{ smithing: true }, { attr: 'might' }], label: 'forge' }, outcomes: {
        success: [{ text: 'The charm glows like a dragon’s eye. The priests nod: that will do.', effects: [flag('affinity:dragonkin'), chain(WYRM, 'slopes')] }],
        fail: [{ text: 'The charm cracks in the quench.', effects: [time(1)] }],
      } },
      { text: 'Pay for the temple’s blessing (120 gold)', cost: [gold(-120)], outcomes: [{ text: 'They anoint you with dragon-ash. It stings for a week.', effects: [flag('affinity:dragonkin'), chain(WYRM, 'slopes')] }] },
      { text: 'Leave the First Fire to sleep', outcomes: [{ text: 'Some fires should not be woken.', effects: [chain(WYRM, 'failed')] }] },
    ],
  },
  {
    id: 'pb_wyrm_slopes', title: 'The Ashen Wyrm', kind: 'chain', decks: ['ashen_slopes'], cooldown: 3, cond: { all: [step(WYRM, 'slopes'), { notFlag: 'tamed_primordial' }] },
    text: 'The slope opens like an eyelid. Beneath the crust lies a dragon older than mountains, coiled around the world’s first fire. Its breath makes the air shimmer for a mile. It has not yet decided whether you are food.',
    choices: [
      { text: 'Climb to its head and speak to it in fire', badge: 'Taming', cost: [res('stamina', -20)], outcomes: [
        { weight: 3, text: 'It watches you climb. It lets you.', effects: attempt('ashen_wyrm', WYRM, 'The Ashen Wyrm bows its head to you: the First Fire has a keeper again.') },
        { weight: 1, text: 'It exhales in its sleep. You are thrown burning down the scree.', effects: [res('health', -25)] },
      ] },
      { text: 'Make camp in its warmth and wait for it to wake', outcomes: [{ text: 'You will have one chance before it sleeps again.', effects: [{ op: 'flag', id: 'encounter:ashen_wyrm', value: true }] }] },
      { text: 'Back away down the slope', outcomes: [{ text: 'The eyelid of stone closes. Not today.', effects: [res('sanity', -4)] }] },
    ],
  },
];

export default [
  content('eventChain', [
    {
      id: LEV, name: 'The Tide Leviathan', desc: 'The oldest thing in the sea is dreaming. Learn its song and meet it when it rises.',
      steps: [
        { id: 'call', desc: 'Hear the diver out.', event: 'pb_lev_call' },
        { id: 'song', desc: 'Learn the Leviathan’s song from the tide-folk elders of Coralreach.' },
        { id: 'deep', desc: 'Meet the Leviathan when it rises in the Mangrove Mire or off Coralreach.' },
      ],
    },
    {
      id: WYRM, name: 'The Ashen Wyrm', desc: 'The first dragon stirs beneath the Ashen Slopes. Carry its fire and wake it.',
      steps: [
        { id: 'call', desc: 'Hear Ferrum’s priest out.', event: 'pb_wyrm_call' },
        { id: 'rite', desc: 'Pass the Rite of Cinders in Hammerdeep or Cinderpass.' },
        { id: 'slopes', desc: 'Climb to the Ashen Wyrm on the Ashen Slopes.' },
      ],
    },
  ]),
  content('event', events),
];
