/** The World Awakening Assessment (docs/S10_SPEC.md): word that it has come, the paper itself, and the results. Choosing what to show is the candidate's; no scene gives anything. */
import { content } from '../schemas';
import type { Effect } from '../schemas';

type C = { text: string; reply: string; effects?: Effect[]; show?: object };
const scene = (id: string, title: string, text: string, choices: C[]) => ({
  id, title, text, decks: ['opening:story'], kind: 'npc' as const,
  choices: choices.map(c => ({ text: c.text, ...(c.show ? { show: c.show as never } : {}), outcomes: [{ text: c.reply, effects: c.effects ?? [] }] })),
});
const SHOWS: [string, string][] = [
  ['magic', 'Quiet attention'], ['alchemy', 'Herbs'], ['martial', 'Staff and footwork'], ['smithing', 'Ironwork'], ['bond', 'Animals'], ['faith', 'The lamp observance'], ['exploration', 'Walking the bounds'],
];
const flag = (id: string, value: string): Effect => ({ op: 'flag', id, value });
const next = (event: string): Effect => ({ op: 'startEvent', event });

export default content('event', [
  scene('as_window', 'The examiners have come', 'Two strangers in plain coats have set out desks in the schoolroom. The Assessment is open for a fortnight, mornings until two. Nothing is charged, and nobody is made to sit it. If you miss it, they come again next summer.', [
    { text: 'I will be there', reply: '"Take your own seat when you are ready. Sleep first."' },
    { text: 'I will see', reply: '"A fortnight is long enough to see."' }]),
  scene('as_begin', 'The paper', 'The common paper comes first: a page to read and argue with. Then you may show them one or two things you can do. What will you show?', [
    ...SHOWS.map(([d, name]) => ({ text: name, reply: 'The examiner writes it down.', effects: [flag('assess:first', d), next('as_second')] })),
    { text: 'Only the common paper', reply: '"That is allowed."', effects: [next('as_approach')] }]),
  scene('as_second', 'A second thing', 'Is there anything else you want them to see?', [
    ...SHOWS.map(([d, name]) => ({ text: name, show: { not: { flagIs: { id: 'assess:first', value: d } } }, reply: 'They nod and turn a page.', effects: [flag('assess:second', d), next('as_approach')] })),
    { text: 'No, that is all', reply: '"Very well."', effects: [next('as_approach')] }]),
  scene('as_approach', 'How you go at it', 'The sand glass is turned. How will you go about it?', [
    { text: 'Steadily, as practised', reply: 'You do what you know, in the order you know it.', effects: [{ op: 'assessSit', approach: 'steady' }] },
    { text: 'Carefully, checking everything', reply: 'You go over each line. Some things you catch.', effects: [{ op: 'assessSit', approach: 'careful' }] },
    { text: 'Ambitiously, past what is asked', reply: 'You reach for more than the question. Whether it holds, you will hear.', effects: [{ op: 'assessSit', approach: 'ambitious' }] }]),
  scene('as_results', 'A letter with your name', 'The paper is heavier than the notice was. Your place among all who sat is on it, and a letter for each thing you showed. It is in your Character pages to read again. Nobody can take it from you, and in two years you may try for better.', [
    { text: 'Read it through', reply: 'You read it twice. It says one day\'s work, and no more than that.' },
    { text: 'Fold it away for later', reply: 'It will keep.' }]),
]);
