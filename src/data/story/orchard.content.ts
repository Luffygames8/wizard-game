/**
 * P2B-1 "The Orchard Investigation" (opening-test lives only). Short authored scenes, never drawn at random (deck `opening:story`), one outcome per choice.
 * Keep apart what is seen, what the old painting shows and what might be inferred; nothing here says what the place was.
 */
import { content } from '../schemas';
import type { Cond } from '../schemas';

type C = { text: string; reply: string; flags?: [string, string | boolean][]; rel?: number; show?: Cond; then?: string };
const scene = (id: string, title: string, text: string, choices: C[]) => ({
  id, title, text, decks: ['opening:story'], kind: 'npc' as const,
  choices: choices.map(c => ({
    text: c.text, ...(c.show ? { show: c.show } : {}),
    outcomes: [{ text: c.reply, effects: [...(c.flags ?? []).map(([f, v]) => ({ op: 'flag' as const, id: f, value: v })), ...(c.rel ? [{ op: 'rel' as const, npc: '$npc', amount: c.rel }] : []), ...(c.then ? [{ op: 'startEvent' as const, event: c.then }] : [])] }],
  })),
});

const SEEN = { road: { flag: 'orchard:seen:road' }, steps: { flag: 'orchard:seen:steps' }, match: { flag: 'orchard:match' } } as const;
const UNTOLD = { notFlag: 'morning:told:teacher' };
// S2: the way to ordinary talk, beside whatever the orchard scene asks
const talkTeacher: C = { text: 'Talk about something else', reply: '"Of course."', show: { openingChild: true }, then: 't_talk' };
const tellTeacher: C = { text: 'Tell them that you awakened', reply: '"Thank you for telling me. I will enter it in the class record, and nothing you have not said yourself."', flags: [['morning:told:teacher', 'told'], ['morning:met', true]], show: UNTOLD };

/** The conclusions on offer. Which appear depends on what the hero has actually seen; `rel` is given only with the first report. */
const conclusions = (rel?: number): C[] => {
  const say = (id: string, c: Omit<C, 'flags' | 'rel'>): C => ({ ...c, flags: [['orchard:report', id]], ...(rel ? { rel } : {}) });
  return [
    say('landing', { text: 'Boats may have landed here: steps go down, and the painting shows water', show: { all: [SEEN.steps, SEEN.match] },
      reply: '"That is well argued. You saw the steps, and many feet used them. The water you have only from the painter. So: an old landing, very possibly. If there was water, where it went and when, neither of us knows."' }),
    say('elsewhere', { text: 'The road stops short. It may have led somewhere that is gone now', show: SEEN.road,
      reply: '"It may. A road that stops once went somewhere, or was meant to. I would not strike that out. See that your answer explains everything you saw there."' }),
    say('unsure', { text: 'I cannot tell yet. There is not enough to be certain',
      reply: '"Saying so is sound work. A guess you know is a guess is worth more than a certainty you borrowed."' }),
    say('more', { text: 'I want to look further before I decide',
      reply: '"Good. Take the copy with you, walk the road to where it stops, and look to either side of it. There is no last day for it."' }),
  ];
};
const again = (id: string, recall: string) => scene(`o_again_${id}`, 'About the orchard', `${recall} Has your thinking moved?`, [
  ...conclusions(), { text: 'Leave it as it is', reply: '"Then it stands. You can always bring it back to me."' }, tellTeacher, talkTeacher,
]);
const look = (id: string, title: string, text: string, choice: string, reply: string, ...flags: string[]) =>
  // kind stays 'npc' like other talk: a 'mystery' would write an Activity Log line at every look
  scene(id, title, text, [{ text: choice, reply, flags: flags.map(f => [f, true] as [string, boolean]) }]);

/** What the teacher says aloud for each report: a thought, never a known thing. */
const THOUGHT = {
  landing: 'The thought is that boats may once have landed there. It is a thought, not a known thing, and I would not call it one.',
  elsewhere: 'The thought is that the road may have led somewhere that is gone. It is a thought, not a known thing.',
  unsure: 'What I was told is that nobody can be certain yet. I would have all of you say so when it is true.',
} as const;
const HOW = {
  named: '"One of you has been looking at the old road in the orchard." They nodded towards your seat.',
  unnamed: '"Someone has been looking at the old road in the orchard." Their eyes did not settle on anyone.',
} as const;
const mentions = Object.entries(HOW).flatMap(([how, opening]) => Object.entries(THOUGHT).map(([report, thought]) =>
  scene(`o_class_${how}_${report}`, 'In front of the class', `Before today's lesson began, while the class was still settling, the teacher tapped the slate. ${opening} "${thought}"`, [{ text: 'Listen', reply: 'The teacher wiped the slate, and the lesson began.' }])));
const leave = (text: string, reply: string, value: string, report?: string): C => ({ text, reply, flags: [['orchard:class', value], ...(report ? [['orchard:class:for', report] as [string, string]] : [])] });
/** The conclusion as the hero would hear it repeated back. */
const YOURS = { landing: 'that boats may once have landed there', elsewhere: 'that the road may have led somewhere that is gone', unsure: 'that you cannot be certain yet' } as const;
const answers = (report?: string): C[] => [
  leave('Yes, and say it was me', '"Then I will, one of these mornings."', 'named', report),
  leave('Yes, but leave my name out', '"No name. I will see to it."', 'unnamed', report),
  leave('No, keep it between us', '"Between us, then. It is no less good for that."', 'no'),
  { text: 'Ask me another time', reply: '"I will."' },
];
const permissions = Object.entries(YOURS).flatMap(([report, yours]) => [
  scene(`o_ask_class_${report}`, 'May I mention it?', `After the lesson the teacher speaks quietly. "About the orchard road. You told me ${yours}. I would like to tell the class that, if you will let me."`, answers(report)),
  scene(`o_leave_${report}`, 'Before I tell them', `"I have your leave to tell the class ${yours}, and I have not done it yet."`, [
    { text: 'Yes, go ahead', reply: '"I will, one of these mornings."' },
    leave('No, please do not mention it', '"Then I will not. It stays between us."', 'no'),
    { text: 'I want to think about my answer again', reply: '"Then I will say nothing until you have. Come and tell me."', flags: [['orchard:class', '']] },
    tellTeacher, talkTeacher,
  ]),
]);

export default content('event', [
  // ---------------------------------------------------------------- the three things in the orchard
  look('o_look_road', 'Where the road stops', 'The old cobbled road runs on between the trees, and then it stops. Past the last stones there is only grass and trunks.',
    'Look at the last stones', 'They lie in a straight line across the road. Whether it ended here or once went on, the stones do not say.', 'orchard:seen:road'),
  look('o_look_steps', 'Steps off the road', 'A short flight of stone steps goes down from the side of the road into the grass.',
    'Crouch beside them', 'Every step is worn hollow in the middle. It takes a great many feet to do that to stone.', 'orchard:seen:steps'),
  look('o_look_rock', 'A forked rock', 'A tall grey rock stands by itself, split near the top into two prongs.',
    'Walk around it', 'Moss on one side, lichen on the other. It is a striking shape.', 'orchard:seen:rock'),
  look('o_look_rock_copy', 'A forked rock', 'You hold the copy up. Two prongs, the left one taller: it is the rock in the painting.',
    'Compare the rest', 'In the painting, wavy blue lines run all round its foot. Where you stand there is only grass. The water is what the painter showed, not something you can see.', 'orchard:seen:rock', 'orchard:match'),
  // ---------------------------------------------------------------- the teacher
  scene('o_nothing', 'The orchard road', '"Go and look first. The gate is in the far south-west of town. There is no hurry at all."', [
    { text: 'What was in the copy again?', reply: '"A tall rock split in two, and wavy blue lines around its foot. Take it with you and see what you see."' },
    { text: 'I will go and look', reply: '"Good."' }, tellTeacher, talkTeacher,
  ]),
  scene('o_report', 'What did you find?', '"Have you been out to the orchard? Tell me what you saw, and what you make of it. Keep the two apart if you can."', [
    ...conclusions(1), { text: 'Not ready to say', reply: '"Then take your time."' }, tellTeacher, talkTeacher,
  ]),
  again('landing', '"You told me you thought boats may once have landed there."'),
  again('elsewhere', '"You told me the road may have led somewhere that is gone."'),
  again('unsure', '"You told me you could not be certain."'),
  again('more', '"You told me you wanted to look further."'),
  scene('o_lesson_ack', 'A quiet word', 'As the lesson ends, the teacher stops beside your seat. "That was careful looking, out at the orchard. I wanted to say so."', [
    { text: 'Thank you', reply: 'They nod and go back to the slate.', flags: [['orchard:ack', true]] },
  ]),
  // ---------------------------------------------------------------- the class (P2B-2)
  // the question as first built: only so that a save with it open can still be answered
  scene('o_ask_class', 'May I mention it?', 'After the lesson the teacher speaks quietly. "About the orchard road. I would like to tell the class what was found, if you will let me."', answers()),
  ...permissions,
  ...mentions,
  scene('o_mate_named', 'About the orchard road', '"So that was you, out at the orchard road. I had never thought to look at where it stops."', [{ text: 'Nod', reply: 'You leave them to it.' }]),
  scene('o_mate_unnamed', 'About the orchard road', '"Did you hear that about the orchard road? Somebody has been out there looking. I wonder who."', [{ text: 'Say nothing', reply: 'You leave them to it.' }]),
]);
