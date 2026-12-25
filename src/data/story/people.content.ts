/**
 * S2 "People of Millbrook" (opening-test lives only; docs/S2_SPEC.md): the guardian, the teacher and the four named adults. Never drawn at random: the morning system picks the
 * scene from saved state. Only `childActivity` pays (through the S1 ledger); `remember` keeps what that person knows, against their own id. Nobody states anything about talent
 * or anything they did not see, do with the hero, or hear from the hero.
 */
import { content } from '../schemas';
import type { Cond, Effect } from '../schemas';

type C = { text: string; reply: string; effects?: Effect[]; show?: Cond };
const scene = (id: string, title: string, text: string, choices: C[]) => ({
  id, title, text, decks: ['opening:story'], kind: 'npc' as const,
  choices: choices.map(c => ({ text: c.text, ...(c.show ? { show: c.show } : {}), outcomes: [{ text: c.reply, effects: c.effects ?? [] }] })),
});
const then = (event: string): Effect => ({ op: 'startEvent', event });
const remember = (key: string, value?: string): Effect => ({ op: 'remember', key, ...(value ? { value } : {}) });
const LEAVE: C = { text: 'I have to go', reply: '"All right."' };
/** Share time over something and keep what was chosen (`tell` brings it up on a later day). */
const shared = (activity: string, mem: string, minutes: number): Effect[] => [remember(`mem:${activity}`, mem), remember(`tell:${activity}`), { op: 'childActivity', id: activity, minutes }];
/** A later day: they bring it up once, then the usual talk follows. */
const ack = (id: string, activity: string, next: string, text: string) => scene(id, 'About the other day', text, [
  { text: 'Go on', reply: '"Now then."', effects: [{ op: 'forget', key: `tell:${activity}` }, then(next)] },
  { text: 'See you', reply: '"Mind how you go."', effects: [{ op: 'forget', key: `tell:${activity}` }] },
]);

/** S3: the further scene after five sessions together, or at once for the child's own focus. */
const toPractice = (d: string): Effect => ({ op: 'if', cond: { any: [{ knows: { key: `sessions:${d}`, min: 5 } }, { flagIs: { id: 'practise:focus', value: d } }] }, then: [then(`pr_${d}_more`)], else: [then(`pr_${d}`)] });
// ==================================================================== the guardian: helping at home
type Pick = { id: string; say: string; reply: string; later: string };
type Help = { id: string; activity: 'home_task' | 'home_trade'; title: string; text: string; picks: Pick[]; show: Cond };
const HELPS: Help[] = [
  { id: 'g_task_lean', activity: 'home_task', title: 'Before the rain', show: { familyClass: { max: 1 } },
    text: '"Rain by dark," they say, looking up. "The roof lets in over the bed, the meal sack is torn, and the wood is still out. I have two hands. What do you take?"',
    picks: [
      { id: 'drip', say: 'The bed, before it gets wet', reply: 'You drag it clear and set the big pot under the drip. They stuff moss in the gap. Everyone sleeps dry.', later: 'went for the bed first' },
      { id: 'meal', say: 'The torn sack of meal', reply: 'You stitch it crooked and tight. "Nothing lost," they say, and weigh it in their hands.', later: 'saved the meal first' },
      { id: 'wood', say: 'The wood', reply: 'You carry until your arms shake. The last load comes in as the first drops fall.', later: 'got the wood in first' },
    ] },
  { id: 'g_task_stores', activity: 'home_task', title: 'The winter shelves', show: { familyClass: { min: 2 } },
    text: '"Something has been at the shelves," they say. "Help me put the stores in order. How would you go about it?"',
    picks: [
      { id: 'oldest', say: 'Oldest to the front', reply: 'You shift every jar. At the back is a honey crock they had quite forgotten.', later: 'put the oldest to the front' },
      { id: 'count', say: 'Count it all and mark it down', reply: 'You chalk a row of strokes on the door. "Now we will know when it goes," they say.', later: 'counted and chalked everything' },
      { id: 'doubt', say: 'Pick out anything doubtful', reply: 'One lid bulges. They sniff it, pull a face and thank you with real feeling.', later: 'sniffed out the bad jar' },
    ] },
  { id: 'g_trade_farmer', activity: 'home_trade', title: 'Seed for spring', show: { guardianTrade: 'farmer' },
    text: 'They tip next spring\'s seed onto a cloth. "This is next year\'s bread. The hollow ones will not come up. How will you tell them?"',
    picks: [
      { id: 'water', say: 'Drop them in water and see which float', reply: '"That finds the hollow ones. Now dry the rest well, or they rot." You spread them by the hearth.', later: 'floated the seed to test it' },
      { id: 'look', say: 'Look and feel each one', reply: 'It takes a long while. By the end your fingers know a light one before your eyes do.', later: 'felt every seed by hand' },
      { id: 'ask', say: 'Ask to watch them first', reply: 'Their thumb flicks the bad ones aside without looking. You copy it, slowly.', later: 'watched me before trying' },
    ] },
  { id: 'g_trade_smith', activity: 'home_trade', title: 'The nail box', show: { guardianTrade: 'smith' },
    text: 'They set down a box of bent nails and old rivets. "Iron is money. Nothing that can be used again gets thrown out. Where do you start?"',
    picks: [
      { id: 'straight', say: 'Straighten the bent ones', reply: 'You hit your thumb once and then not again. Some of the nails come out nearly true.', later: 'straightened nails and only hit your thumb once' },
      { id: 'sort', say: 'Sort them by size first', reply: 'Little heaps cover the floor. "Now a person can find one," they admit.', later: 'sorted the whole box by size' },
      { id: 'ask', say: 'Ask which are worth saving', reply: 'They ring two against the anvil. One sings and one does not. "Hear that?" You nearly do.', later: 'listened for the sound of good iron' },
    ] },
  { id: 'g_trade_merchant', activity: 'home_trade', title: 'The accounts', show: { guardianTrade: 'merchant' },
    text: 'They open the account book beside a heap of goods. "What is written and what is there ought to agree. They seldom do. How will you check?"',
    picks: [
      { id: 'count', say: 'Count the goods, then look in the book', reply: 'You are two candles short. They find them in a coat pocket and look a little sheepish.', later: 'counted first and caught the missing candles' },
      { id: 'book', say: 'Read the book, then look for each thing', reply: 'You read the lines out and they fetch. Halfway down, you learn what a debt looks like on paper.', later: 'read the book out line by line' },
      { id: 'why', say: 'Ask why one price is higher than another', reply: '"Carriage," they say, and then talk about roads for a long time. It turns out to be the interesting part.', later: 'asked why things cost what they cost' },
    ] },
  { id: 'g_trade_healer', activity: 'home_trade', title: 'Bundles to dry', show: { guardianTrade: 'healer' },
    text: 'Green stalks cover the table. "These have to dry before they spoil, and I have to know which is which in midwinter. Show me how you would do it."',
    picks: [
      { id: 'small', say: 'Tie small bundles so the air gets through', reply: '"Yes. A fat bundle goes black in the middle." The rafters fill up with little tassels.', later: 'tied them small so they would not blacken' },
      { id: 'mark', say: 'Mark each bundle so it can be told apart', reply: 'You tie one knot, two knots, a twist of red thread. They copy your marks into their own book.', later: 'invented the knot marks I still use' },
      { id: 'ask', say: 'Ask what each one is for', reply: 'This one for a sore throat, that one for sleep, this one only if they say so. You remember the last part.', later: 'asked what each one was for' },
    ] },
  { id: 'g_trade_other', activity: 'home_trade', title: 'The family work', show: { not: { guardianTrade: ['farmer', 'smith', 'merchant', 'healer'] } },
    text: '"Sit by me," they say, "and I will show you what keeps a roof over us. Ask anything or just watch."',
    picks: [
      { id: 'watch', say: 'Watch quietly', reply: 'You see how much of it is waiting and checking.', later: 'sat and watched without fidgeting' },
      { id: 'ask', say: 'Ask why it is done that way', reply: 'Some of the reasons are good. Some, they admit, are only habit.', later: 'asked why until I had to think' },
    ] },
];
const home = HELPS.flatMap(h => [
  scene(h.id, h.title, h.text, [...h.picks.map(p => ({ text: p.say, reply: p.reply, effects: shared(h.activity, `${h.id.slice(2)}_${p.id}`, 120) })), LEAVE]),
  ...h.picks.flatMap(p => (['known', 'again'] as const).map(v => ack(`g_ack_${h.activity}_${h.id.slice(2)}_${p.id}_${v}`, h.activity, `m_guard_${v}`,
    `"I was thinking about the other day," they say. "You ${p.later}. I noticed."`))),
]);
const when = (cond: Cond, event: string, otherwise?: Effect[]): Effect => ({ op: 'if', cond, then: [then(event)], ...(otherwise ? { else: otherwise } : {}) });
const trades = HELPS.filter(h => h.activity === 'home_trade');
const helpMenu = scene('g_help', 'At home', '"There is always something," they say, though they do not sound as if they will mind if you would rather not.', [
  { text: 'Help with what needs doing', reply: '"Come on, then."', show: { childOpen: 'home_task' }, effects: [when({ familyClass: { max: 1 } }, 'g_task_lean', [then('g_task_stores')])] },
  { text: 'Learn the work that feeds us', reply: '"Wash your hands first."', show: { childOpen: 'home_trade' }, effects: trades.map(h => when(h.show, h.id)) },
  { text: 'Not today', reply: '"Then off you go."' },
]);
const observance = scene('g_observance', 'By the lamp', 'They turn down the other light and wait for you to settle.', [
  { text: 'Sit down with them', reply: '"Good."', effects: [{ op: 'if', cond: { any: [{ knows: { key: 'sessions:faith', min: 5 } }, { flagIs: { id: 'practise:focus', value: 'faith' } }] }, then: [then('pr_faith_more')], else: [then('pr_faith')] }] },
  { text: 'Not tonight', reply: '"Another night."' },
]);
const HOME_NEWS: [string, Cond, string][] = [
  ['bare', { familyClass: { max: 0 } }, '"Thin," they say, because they do not lie to you. "But there is supper tonight, and that is my worry and not yours."'],
  ['lean', { familyClass: { min: 1, max: 1 } }, '"Getting by. The rent in grain is paid. If the weather holds we will have a little over."'],
  ['steady', { familyClass: { min: 2, max: 2 } }, '"Well enough. A patched coat for me this winter instead of a new one. We have had worse."'],
  ['comfortable', { familyClass: { min: 3 } }, '"Comfortably, though the guild wants its dues and your boots want replacing again. Where do you put them?"'],
];
const homeNews = scene('g_home', 'How things are', 'They stop what they are doing to answer you properly.', HOME_NEWS.map(([, show, reply]) => ({ text: 'Tell me honestly', reply, show })));

const TOLD: { id: string; say: string; reply: string; when: Cond }[] = [
  { id: 'school', say: 'About the schoolroom', reply: '"A seat of your own and somebody to ask. I would have liked that." They want to know where you sit.', when: { flag: 'morning:lesson' } },
  { id: 'orchard', say: 'About the old road in the orchard', reply: '"That road? I climbed about there myself. Tell the teacher what you see, not what you wish you had seen."', when: { flag: 'orchard:materials' } },
  { id: 'friends', say: 'About the others, after school', reply: 'You talk until the light changes. They laugh in the right places and ask who said what.', when: { any: [{ flag: 'after:mem:wheel' }, { flag: 'after:mem:stone' }, { flag: 'after:mem:game' }, { flag: 'after:mem:tale' }] } },
  { id: 'town', say: 'About the grown-ups in town', reply: '"Making yourself known, are you? Good. It is a small place, and you will want friends who are taller than you."',
    when: { any: ['hl_miller_odo:mem:odo_weigh', 'hl_reeve_hollis:mem:hollis_race', 'hl_herbalist_wren:mem:wren_leaves', 'hl_tamer_bramble:mem:bramble_wait'].map(k => ({ flag: `know:${k}` })) } },
];
const untold = (t: (typeof TOLD)[number]): Cond => ({ all: [t.when, { not: { knows: { key: `told:${t.id}` } } }] });
const tellDay = scene('g_tell', 'Your days', '"Well? What have you been up to?"', [
  ...TOLD.map(t => ({ text: t.say, reply: t.reply, show: untold(t), effects: [remember(`told:${t.id}`)] })),
  { text: 'Nothing much', reply: '"Nothing much. I see."' },
]);

// ==================================================================== the teacher
const QUESTIONS = [
  { id: 'sky', say: 'Why is the sky red in the evening?', reply: '"I have an idea, but an idea is not an answer. Give me a day."', answer: '"Your evening sky. What I can tell you is that the light comes a longer way when the sun is low. Why the long way leaves red behind, I have read three accounts and trust none of them."' },
  { id: 'bread', say: 'Why does bread rise?', reply: '"Ask a baker and ask me, and see whether we agree. Give me a day."', answer: '"Your bread. Something in the dough breathes, and the breath is caught. What the something is, the baker calls luck. I call it alive, and cannot show you."' },
  { id: 'rain', say: 'Where does the rain go?', reply: '"Some of it I know. Give me a day for the rest."', answer: '"Your rain. Into the ground, into the race, back into the air off a warm stone. Watch a puddle tomorrow and mark its edge. You can check that part yourself."' },
] as const;
const INTERESTS: { id: string; say: string; reply: string; when: Cond }[] = [
  { id: 'wheel', say: 'How the mill wheel turns', reply: '"Then watch it with the sluice open and shut, and write down both."', when: { flag: 'after:mem:wheel' } },
  { id: 'plants', say: 'Plants, and telling them apart', reply: '"Draw the leaf before you name it. Wren will correct your names; let her."', when: { flag: 'know:hl_herbalist_wren:mem:wren_leaves' } },
  { id: 'animals', say: 'How animals make up their minds', reply: '"Then note what they did, not what you think they felt. The second can come after."', when: { flag: 'know:hl_tamer_bramble:mem:bramble_wait' } },
  { id: 'weights', say: 'Weights and measures', reply: '"A fine thing to care about. Half the quarrels in this town are a measure nobody checked."', when: { flag: 'know:hl_miller_odo:mem:odo_weigh' } },
  { id: 'town', say: 'How the town settles things', reply: '"Listen to both sides before you have a favourite. It is harder than it sounds."', when: { flag: 'know:hl_reeve_hollis:mem:hollis_race' } },
];
const fresh = (i: (typeof INTERESTS)[number]): Cond => ({ all: [i.when, { not: { knows: { key: `interest:${i.id}` } } }] });
const SAT: Cond = { any: [{ flag: 'morning:lesson' }, { knows: { key: 'lessons' } }] };
const note = (id: string, text: string) => scene(id, 'By the slate', text, [{ text: 'Thank you', reply: 'They pick up the chalk again.' }]);
const teacher = [
  scene('t_talk', 'By the slate', 'The teacher puts down the chalk and gives you their whole attention.', [
    { text: 'How am I getting on?', reply: 'They think about it honestly.', effects: [when({ knows: { key: 'lessons', min: 5 } }, 't_prog_many', [when(SAT, 't_prog_some', [then('t_prog_none')])])] },
    { text: 'What did you make of my orchard work?', show: { flag: 'orchard:report' }, reply: '"You went and looked before you told me anything. That is the part I cannot teach from a slate."' },
    { text: 'I have a question of my own', show: { not: { knows: { key: 'question' } } }, reply: '"Good. Ask it."', effects: [then('t_question')] },
    { text: 'Did you find out?', show: { all: [{ knows: { key: 'question' } }, { toldBefore: 'question' }] }, reply: '"I did what I could."',
      effects: QUESTIONS.map(q => when({ knows: { key: 'question', is: q.id } }, `t_answer_${q.id}`)) },
    { text: 'Something has caught my interest', show: { any: INTERESTS.map(fresh) }, reply: '"Tell me."', effects: [then('t_interest')] },
    { text: 'Can we practise something?', show: { all: [SAT, { childOpen: 'practice' }] }, reply: '"What shall it be?"', effects: [then('t_practise')] },
    { text: 'Goodbye', reply: '"Come when you like."' },
  ]),
  scene('t_practise', 'After lessons', '"Which?"', [
    { text: 'Study', reply: '"Sit here by the light."', effects: [toPractice('research')] },
    { text: 'Quiet attention', reply: '"Shut the door, then."', effects: [toPractice('magic')] },
    { text: 'Not now', reply: '"It keeps."' },
  ]),
  note('t_prog_none', '"You have not sat down with me yet. That is allowed. The seat will be there when you want it."'),
  note('t_prog_some', '"You have made a start. You look before you answer, when you remember to."'),
  note('t_prog_many', '"You keep coming back. I can teach almost anyone who does that."'),
  ...QUESTIONS.map(q => scene(`t_answer_${q.id}`, 'Your question', q.answer, [{ text: 'Thank you', reply: '"Bring me the next one."', effects: [{ op: 'forget', key: 'question' }, { op: 'forget', key: 'tell:question' }] }])),
  scene('t_question', 'A question of your own', '"Any question. I do not promise to know."', [
    ...QUESTIONS.map(q => ({ text: q.say, reply: q.reply, effects: [remember('question', q.id), remember('tell:question')] })),
    { text: 'Never mind', reply: '"It will keep."' },
  ]),
  scene('t_interest', 'What has caught your interest', '"Out of school counts too. What is it?"', [
    ...INTERESTS.map(i => ({ text: i.say, reply: i.reply, show: fresh(i), effects: [remember(`interest:${i.id}`)] })),
    { text: 'Never mind', reply: '"Another day."' },
  ]),
];

// ==================================================================== the four named adults
/** Their ordinary talk. The first choice is the question they could always be asked, with the answer and the small gain it always had. */
const oldTalk = (npc: string, text: string, reply: string): C => ({ text, reply, effects: [{ op: 'routineTalk', event: `sp_talk_${npc}` }] });
const offer = (activity: string, text: string, reply: string, next: string): C => ({ text, reply, show: { not: { knows: { key: `mem:${activity}` } } }, effects: [then(next)] });
const NOD: C = { text: 'Nod and move on', reply: 'They return to what they were doing.' };
const practiseWith = (activity: string, d: string, text: string, reply: string): C => ({ text, reply, show: { all: [{ knows: { key: `mem:${activity}` } }, { childOpen: 'practice' }] }, effects: [toPractice(d)] });

// ---------------------------------------------------------------- Odo, the miller
const ODO = [
  { id: 'tell', say: 'Tell the farmer it is short', reply: 'Odo winces, then calls across the yard and says it loud. The farmer looks cross, then looks in his cart, then finds the spilt grain. "Costs you a moment," Odo says. "Saves you a year."', later: 'would have told him to his face' },
  { id: 'fill', say: 'Make it up from your own bin', reply: '"From MY bin?" He laughs until flour comes off him. Then he does it, one scoop, grumbling. "Do not tell anyone. I have a name to lose."', later: 'spent my grain for me' },
  { id: 'again', say: 'Weigh it again first', reply: 'He thumps the scale, clears a pebble from under the beam and weighs again. Still short, but by less. "There. Now we know how short."', later: 'made me weigh it twice' },
] as const;
const odo = [
  scene('pa_odo', 'Odo Brakes', '"Look who has come to watch a man work," says Odo, not stopping.', [
    oldTalk('miller_odo', 'Ask how business is', '"Slow on the roads, steady in the square. Folk still need bread. They always do."'),
    { text: 'Ask about the mill', reply: '"My gran raised the wheel a hand\'s width after the big flood. Everyone laughed. Next flood, hers was the only one turning."' },
    offer('odo_weigh', 'Help him check a sack', '"Hands clean? Near enough."', 'pa_odo_weigh'),
    practiseWith('odo_weigh', 'smithing', 'Help with the mill ironwork', '"Under the floor with you."'),
    NOD,
  ]),
  scene('pa_odo_weigh', 'A light sack', 'You hang the weights while he calls them. The farmer\'s sack comes up a good two handfuls short. Odo looks at you sideways. "Well, young judge?"', [
    ...ODO.map(o => ({ text: o.say, reply: o.reply, effects: shared('odo_weigh', o.id, 60) })), LEAVE,
  ]),
  ...ODO.map(o => ack(`pa_ack_odo_weigh_${o.id}`, 'odo_weigh', 'pa_odo', `"My young judge. You ${o.later}. I have been thinking about that while I ought to have been adding up."`)),
];

// ---------------------------------------------------------------- Reeve Hollis
const RACE = [
  { id: 'hours', say: 'Give them an hour each', later: 'an hour each' },
  { id: 'first', say: 'Whoever asked first', later: 'whoever asked first' },
  { id: 'them', say: 'Make them sort it out together', later: 'let them sort it out' },
  { id: 'unsure', say: 'I would want to hear them both', later: 'hear them both' },
] as const;
const hollis = [
  scene('pa_hollis', 'Reeve Hollis', 'The reeve finishes her line in the ledger before she looks up. "Yes?"', [
    oldTalk('reeve_hollis', 'Ask what the town needs', '"Hands at harvest and a straight answer when I ask a question. You would be surprised how rare both are."'),
    { text: 'Ask what a reeve does', reply: '"I collect what the crown is owed and argue about the rest. Mostly I write things down, so that next year nobody can say they were never said."' },
    offer('hollis_race', 'Ask why she is frowning', '"Two households and one mill race. Sit, if you can sit still."', 'pa_hollis_race'),
    practiseWith('hollis_race', 'exploration', 'Walk the bounds with her', '"Boots on, then."'),
    NOD,
  ]),
  scene('pa_hollis_race', 'The mill race', '"The Kettles want the race in the morning to wash fleeces. The Thornes want it the same morning for their beans. Both have asked me to stop the other. What would you do?"', [
    ...RACE.map(r => ({ text: r.say, reply: r.id === 'unsure' ? '"So would I. That is most of the work, and nobody thanks you for it." She writes down both names.' : '"Hm." She does not say yes or no. "I will put that beside the others and decide by evening."', effects: shared('hollis_race', r.id, 60) })), LEAVE,
  ]),
  ...RACE.map(r => ack(`pa_ack_hollis_race_${r.id}`, 'hollis_race', 'pa_hollis', `"You said ${r.later}. In the end the fleeces went first and the beans had the afternoon. One household is still not speaking to me."`)),
];

// ---------------------------------------------------------------- Wren
const LOOK = [
  { id: 'smell', say: 'Crush one and smell it', reply: 'Sharp and warm from one, bitter from the other. "Nose first. Good. Now which would you put in a stew?"' },
  { id: 'under', say: 'Turn them over', reply: 'One is pale and furred underneath, one smooth and blue-green. "Most people never look underneath anything."' },
  { id: 'edge', say: 'Compare the edges', reply: 'One is finely pebbled all over, the other smooth with rounded lobes. "Eyes like a bee. Now which is which?"' },
] as const;
const NAMES_OF = [
  { id: 'grey', say: 'The soft grey-green one is sage', reply: '"It is. The other is rue, and it will blister you on a sunny day. You were right not to taste it."', later: 'knew the sage' },
  { id: 'blue', say: 'The smooth blue-green one is sage', reply: '"No. That is rue, and it can blister skin. Wash your hands. Now you will never mix them again, which is the point."', later: 'took the rue for sage' },
  { id: 'unsure', say: 'I would not like to guess', reply: '"Best thing anyone has said in my garden all week." She names them: grey sage, blue rue.', later: 'would not guess' },
] as const;
const wren = [
  scene('pa_wren', 'Wren Ashby', '"Stand on the path," says Wren, without turning round. "The bees do not know you."', [
    oldTalk('herbalist_wren', 'Ask about the garden', '"Sage keeps, mint spreads, and rue is not for beginners. Come back at harvest if you want to learn the rest."'),
    { text: 'Ask what the cuttings are for', reply: '"Apothecaries in Aldermere. They pay for leaves and complain about stalks. I send stalks."' },
    offer('wren_leaves', 'Look at two leaves with her', '"Come along the row. Touch nothing yet."', 'pa_wren_look'),
    practiseWith('wren_leaves', 'alchemy', 'Practise with the herbs', '"Wash first."'),
    NOD,
  ]),
  scene('pa_wren_look', 'Two leaves', 'She holds up two sprigs. "One is sage. One would make you sorry. What do you do first?"', [
    ...LOOK.map(l => ({ text: l.say, reply: l.reply, effects: [then('pa_wren_name')] })), LEAVE,
  ]),
  scene('pa_wren_name', 'Which is which', '"So," says Wren, and waits.', [
    ...NAMES_OF.map(n => ({ text: n.say, reply: n.reply, effects: shared('wren_leaves', n.id, 60) })), LEAVE,
  ]),
  ...NAMES_OF.map(n => ack(`pa_ack_wren_leaves_${n.id}`, 'wren_leaves', 'pa_wren', `"You ${n.later}," says Wren. "I told the bees. They were not interested."`)),
];

// ---------------------------------------------------------------- Bramble
const WAIT = [
  { id: 'still', say: 'Sit still and look somewhere else', reply: 'A long time passes. Something warm settles against your ankle. Bramble does not move at all, but his ears do.', later: 'sat so still she took you for a stump' },
  { id: 'soft', say: 'Talk to her, very quietly', reply: 'You tell her about your morning. Her ears turn. She comes halfway, listens to the end and goes.', later: 'told her all your business' },
  { id: 'hand', say: 'Hold out your hand', reply: 'She is gone before your arm is straight. "Too soon," says Bramble. You wait together until she peeps out again. She looks at you a long while.', later: 'reached too soon, and then waited' },
] as const;
const bramble = [
  scene('pa_bramble', 'Old Bramble', 'Bramble does not look round. "Walk slower," he says. "She saw you from the bridge."', [
    oldTalk('tamer_bramble', 'Ask about the creature', '"She is deciding whether you are worth knowing. Do not take it personally. It took her a year to decide about me."'),
    { text: 'Ask how he got so patient', reply: '"A boar. You cannot hurry a boar. I tried once, when I was young and had both ears whole."' },
    offer('bramble_wait', 'Wait with him for her', '"Sit, then. Downwind."', 'pa_bramble_wait'),
    practiseWith('bramble_wait', 'bond', 'Help look after the animals', '"Carry that."'),
    NOD,
  ]),
  scene('pa_bramble_wait', 'Waiting', 'You sit on the grass beside the stump. A small brown face watches from three strides off. Bramble says nothing at all. What do you do?', [
    ...WAIT.map(w => ({ text: w.say, reply: w.reply, effects: shared('bramble_wait', w.id, 60) })), LEAVE,
  ]),
  ...WAIT.map(w => ack(`pa_ack_bramble_wait_${w.id}`, 'bramble_wait', 'pa_bramble', `"She was looking for you," says Bramble. "You ${w.later}. She has not made up her mind. Neither have I."`)),
];

export default content('event', [helpMenu, observance, homeNews, tellDay, ...home, ...teacher, ...odo, ...hollis, ...wren, ...bramble]);
