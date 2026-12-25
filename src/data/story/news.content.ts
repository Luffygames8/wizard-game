/** S6 "News of the Assessment" (opening-test lives only; docs/S6_SPEC.md): the notice, the teacher's answers, and one response each from the guardian and a classmate. Announcement only. */
import { content } from '../schemas';
import type { Effect } from '../schemas';

type C = { text: string; reply: string; effects?: Effect[] };
const scene = (id: string, title: string, text: string, choices: C[]) => ({
  id, title, text, decks: ['opening:story'], kind: 'npc' as const,
  choices: choices.map(c => ({ text: c.text, outcomes: [{ text: c.reply, effects: c.effects ?? [] }] })),
});
const feel = (v: string): Effect => ({ op: 'flag', id: 'assessment:feeling', value: v });
const ask = (id: string): Effect => ({ op: 'startEvent', event: `wa_q_${id}` });
const NOTICE = 'A rider pinned a printed sheet in the square this morning, and you are not the only one who cannot stop looking at it. "World Awakening Assessment," it begins, in very large letters. "To all who have awakened."';
const FEEL: C[] = [
  { text: 'I want to sit it', reply: '"Then we have time to be ready, and no need to be frightened in the meantime."', effects: [feel('eager')] },
  { text: 'I am not sure I want to', reply: '"Nobody is made to. You may decide late, or decide no."', effects: [feel('unsure')] },
  { text: 'It is a very long word', reply: '"It is. You will be tired of it before long."', effects: [feel('young')] },
];
const QUESTIONS: [string, string, string][] = [
  ['who', 'Who may sit it?', '"Those who awakened together. Your year, whatever age you have reached when you go."'],
  ['ceremony', 'Is it like the ceremony?', '"No. The ceremony was the night you woke. This is something you go to on purpose, on another day."'],
  ['cost', 'What does it cost?', '"Nothing. The notice says so twice, which is how you know somebody asked."'],
  ['again', 'What if I do badly?', '"You may sit it again, every two years. One day is not the whole of you."'],
  ['results', 'What do they tell you?', '"A place among everyone who sat, across the world, and a letter from F up to S for each skill."'],
  ['when', 'When is it, and where?', '"Here, in the schoolroom, next season: a fortnight from the forty-fifth day, mornings. If you miss it they come again the summer after."'],
];

export default content('event', [
  scene('wa_news', 'A notice from far away', `The teacher finds you. ${NOTICE}`, FEEL),
  scene('wa_news_home', 'A notice from far away', `Your guardian reads it twice before reading it to you. ${NOTICE}`, FEEL),
  scene('wa_ask', 'The notice', '"I have read it until the ink is soft. Ask."', [
    ...QUESTIONS.map(([id, text]) => ({ text, reply: 'They smooth the page.', effects: [ask(id)] })),
    { text: 'That is all', reply: '"Come back with more."' },
  ]),
  ...QUESTIONS.map(([id, title, a]) => scene(`wa_q_${id}`, title, a, [
    { text: 'Another question', reply: '"Go on."', effects: [{ op: 'startEvent', event: 'wa_ask' }] }, { text: 'Thank you', reply: '"You are welcome."' },
  ])),
  ...([['eager', 'You tell your guardian you want to sit it. "Do you, now," they say, and look pleased to be told. "I will not spoil it. Eat first."'],
    ['unsure', 'You tell your guardian you are not sure. "Then you are not," they say. "I will tell that to anyone who asks you twice."'],
    ['young', 'You try the long word on your guardian. "A long one," they agree gravely. "We shall practise it at supper."']] as const).map(([v, t]) => scene(`wa_home_${v}`, 'At home', t, [
    { text: 'Thank you', reply: 'They pour you something warm.' },
  ])),
  scene('wa_mate', 'By the wall', '"Did you see the paper?" your classmate says, too quickly. "My cousin says the letters go up to S. I will probably get all the letters."', [
    { text: 'We could practise together', reply: '"Obviously. I was going to say it."', effects: [{ op: 'routineRel', amount: 1 }] },
    { text: 'Get an S, then', reply: '"I shall," they say, and look worried at once.' },
    { text: 'I had rather not talk about it', reply: '"All right." A pause. "Goose report, then?"' },
  ]),
]);
