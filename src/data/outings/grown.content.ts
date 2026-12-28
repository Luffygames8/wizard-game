/** Millbrook at sixteen and older (src/systems/outings/grown.ts): later chapters, calling finds and town work. */
import { content } from '../schemas';
import type { Effect } from '../schemas';

type Choice = [say: string, reply: string, step?: string];
const out = (step: string): Effect => ({ op: 'outing', step } as unknown as Effect);
const scene = (id: string, title: string, text: string, choices: Choice[], kind: 'npc' | 'mystery' = 'npc') => ({
  id, title, text, decks: ['outing:scene'], kind,
  choices: choices.map(([say, reply, step]) => ({ text: say, outcomes: [{ text: reply, effects: step ? [out(step)] : [] }] })),
});
/** A later chapter: it opens differently for each way the childhood story ended. */
const chapter = (key: string, title: string, openings: Record<string, string>, accept: string, there: string, sight: string, end: string, choices: [string, string][]) => [
  ...Object.entries(openings).map(([ending, text]) => scene(`ou_ch_${key}_${ending}`, title, text, [['Say you will look', accept, `chapter.${key}`], ['Another day', '"It has waited this long."']])),
  scene(`ou_ch_${key}_there`, title, there, [[sight, 'You take your time over it, so that you can tell it properly.', `chapter.${key}`]], 'mystery'),
  scene(`ou_ch_${key}_end`, title, end, choices.map(([say, reply], i): Choice => [say, reply, `chapter.${key}.${i ? 'second' : 'first'}`])),
];
/** What that person says afterwards; ordinary talk, so it gains nothing. */
const after = (npc: string, key: string, choice: 'first' | 'second', text: string) => ({
  id: `sp_chapter_${key}_${choice}`, title: 'Between the two of you', text, decks: [`talk:${npc}`], kind: 'npc' as const, cooldown: 1,
  cond: { flagIs: { id: `outing:chapter:${key}`, value: choice } },
  choices: [{ text: 'Stay a moment', outcomes: [{ text: 'You do.', effects: [] }] }],
});
const find = (key: string, title: string, first: string, look: string, second: string, take: string) => [
  scene(`ou_find_${key}_1`, title, first, [[look, 'There is more to this than one place.', `find.${key}.1`]], 'mystery'),
  scene(`ou_find_${key}_2`, title, second, [[take, 'It was left to be found by someone who would know what they were looking at.', `find.${key}.2`]], 'mystery'),
];
const work = (id: string, brief: string, there: string, act: string, reply: string) => [
  scene(`ou_work_${id}`, 'Town work', brief, [['Take it on', '"Good. Come and tell me when it is done."', 'work.take'], ['Not this time', '"It will keep."']]),
  scene(`ou_work_${id}_there`, 'Town work', there, [[act, reply, 'work.do']]),
];

export default content('event', [
  ...chapter('odo', 'The second wheel', {
    stay: '"You found her weight," says Odo. "So you have an eye. She drew a second wheel, below the bridge. I always called it a daydream."',
    tell: '"My sister came," says Odo, still surprised. "She remembers a second wheel below the bridge. Says Father showed her."',
  }, '"Look for dressed stone. Rivers do not cut square."', 'Under the bridge, where the water runs slack, two squared blocks face each other exactly a wheel\'s width apart.', 'Measure it with your arm',
  '"Square," says Odo, and has to sit down. "She was not daydreaming. There is flour for two villages in that footing."',
  [['"Build it"', '"With what knees?" But he is already counting timber on his fingers.'], ['"Leave her drawing be"', 'He nods slowly. "Some things are good to know are true."']]),

  ...chapter('wren', 'The walk she owes', {
    walk: '"We walked once, and I did not fall over," says Wren. "There is a meadow my mother cut at first light. Go and see what is left of it."',
    leave: '"I let the moonwort be," says Wren. "I cannot say the same of the meadow my mother cut. I should like to know."',
  }, '"Early, while the dew is on. Later it all looks like grass."', 'With the dew on it the meadow shows its old rows: yarrow, comfrey and selfheal still growing in the lines someone planted.', 'Walk the rows to the end',
  '"Still in rows." Wren is quiet for a long time. "She made me straighten them. I hated every one."',
  [['"We could cut them again"', '"We," she says, and lets the word stand.'], ['"Let them seed"', '"Yes. She would be furious. Good."']]),

  ...chapter('bramble', 'The young heron', {
    help: '"Our fish have stopped going," says Bramble. "Either she is well, or she is not. You see for me."',
    watch: '"I let her be, as you said," says Bramble. "Now the reeds are quiet. I find I need to know."',
  }, '"Dawn. Sit lower than you think."', 'The old heron is not there. A young one stands in her place, on both legs, and watches you exactly as she did.', 'Let it look at you',
  '"Both legs," says Bramble. He rubs his own. "Hers, then. She taught it where to stand."',
  [['"You will have to teach it about you"', '"That takes thirty years." He looks at you. "It had better learn about you instead."'], ['"It already knows this town"', '"So it does," he says, and is comforted.']]),

  ...chapter('hollis', 'The other side of the line', {
    honest: '"Because you wrote it true, the neighbour trusts our book," says the Reeve. "Now they ask us to judge their western line. Go and look."',
    asked: '"Four paces, written down," says the Reeve. "The neighbour has found a line of their own to argue, west. I want it seen before I am told about it."',
  }, '"Look at the stone, not at what either of us would like."', 'The west stone has been turned: the moss is on the wrong face. Someone moved it, long ago, and in Millbrook\'s favour.', 'Note which way it was turned',
  'The Reeve hears you out. "Ours," she says at last. "Our people moved it."',
  [['"Give it back"', '"Yes," she says, "and I shall say who found it." She does not sound sorry.'], ['"Tell them and let them choose"', '"Harder, and better." She writes for a long time.']]),

  after('hl_miller_odo', 'odo', 'first', '"Two posts in already," says Odo. "Do not ask about my knees."'),
  after('hl_miller_odo', 'odo', 'second', '"I walk down and look at the stones some evenings," says Odo. "Square as anything."'),
  after('hl_herbalist_wren', 'wren', 'first', '"Row three is yours," says Wren. "You are behind."'),
  after('hl_herbalist_wren', 'wren', 'second', '"It seeded all over the path," says Wren, delighted and pretending not to be.'),
  after('hl_tamer_bramble', 'bramble', 'first', '"It waits for you, not me," says Bramble. "As it should."'),
  after('hl_tamer_bramble', 'bramble', 'second', '"Stands where she stood," says Bramble. "Every morning, I am told."'),
  after('hl_reeve_hollis', 'hollis', 'first', '"The neighbour sent cheese," says the Reeve. "I have entered it in the book."'),
  after('hl_reeve_hollis', 'hollis', 'second', '"They took half," says the Reeve. "Half. I would not have thought of it."'),

  ...find('wizard', 'The writing that moves', 'The scratches on the east stone are not scratches. When you hold your mana still they crawl, and point back across the town.', 'Follow where they point', 'In the dusk the old tree\'s bark carries the same hand, bright and slow. In the hollow of it sits a chip of clear stone.', 'Take the lens'),
  ...find('alchemist', 'The blue silt', 'A streak of blue runs through the mud. Rubbed, it smells of struck iron and turns a sour leaf green. It is washing down from the bridge.', 'Trace it upstream', 'Under the arch a seam of the blue clay lies open, and beside it, weighted with a stone, a pair of stained gloves and a jar long broken.', 'Take the gloves'),
  ...find('beast_tamer', 'The den under the green', 'Not a goat\'s prints: a vixen\'s, careful, and doubling back. She is feeding someone.', 'Mark the way she goes', 'At dusk three cubs tumble at the mouth of the log. You stay very still. When they have gone in, a cord of red hair is caught on the bark.', 'Take the cord'),
  ...find('swordsman', 'The practice posts', 'Under the ivy the orchard wall has a row of notches at the height of a guard\'s elbow. Someone drilled here, facing the inn.', 'Stand as they stood', 'In the early light three rotten posts show in the clearing, worn on one side only. A wrist wrap is nailed to the last, oiled once, carefully.', 'Take the wrap'),
  ...find('blacksmith', 'The millers\' iron', 'A strap of iron holds the old sluice. It has not rusted through in eighty years, and it was never made by a village smith. There is a punch mark on it.', 'Take a rubbing of the mark', 'The same mark is cut low on the north stone, and beneath a flat rock beside it lies a folded hide apron with a gauge in its pocket.', 'Take the apron'),
  ...find('none', 'The walker\'s mark', 'Among the old cuts on the tree is a small arrow with a knot drawn through it, newer than the rest and older than you.', 'Go the way it points', 'At the foot of the north stone, under a flat rock, someone left a knotted cord for whoever bothered to follow.', 'Take the cord'),

  ...work('stone', '"The north marker is down," says the Reeve. "Carters are cutting the corner over our barley."', 'The stone lies flat in its own socket. It takes a lever, your shoulder and some language.', 'Heave it upright', 'It drops home with a thump you feel in your teeth.'),
  ...work('coop', '"Something is at the hens," says the Reeve. "The owners blame each other. Find me a better culprit."', 'Feathers, a scrape under the fence and prints too small for a dog. A stoat.', 'Stop up the scrape', 'You pack it with stones. Two neighbours may speak again.'),
  ...work('plank', '"A cart went through the bridge boards in my dream," says the Reeve. "Humour me and look underneath."', 'One beam is soft as cake at the far end. The dream was owed something.', 'Chalk the bad beam', 'You mark it large enough that the carpenter cannot pretend.'),
  ...work('sluice', '"The mill race is backing up and Odo says it is fine," says the Reeve. "It is not fine."', 'A drowned branch and a season of leaves are jammed in the gate.', 'Rake it clear', 'The water goes through with a great glad noise.'),
  ...work('sage', '"The schoolroom smells of wet boots," says the Reeve. "The teacher has asked for sage, twice, in writing."', 'The clearing has sage to spare.', 'Cut an armful', 'You will smell of it for a day.'),
  ...work('lamps', '"The boundary lamps," says the Reeve. "Walk them after dusk and tell me which are dark."', 'Two are out and one is full of wasps, mercifully asleep.', 'Trim and light them', 'From here you can see the whole town with its windows on.'),
  scene('ou_work_done', 'Reported', 'The Reeve listens, asks one question you had hoped she would not, and counts out your pay. "Done properly. There will be something else next season. Keep your eyes open while you walk. You will notice things now."', [['Take the pay', '"Good day to you."', 'work.report']]),
]);
