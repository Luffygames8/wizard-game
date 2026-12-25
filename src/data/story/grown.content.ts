/** S7 "Sixteen" (opening-test lives only; docs/S7_SPEC.md): the one scene that marks the end of childhood. It gives and takes nothing. */
import { content } from '../schemas';

const ways = (reply: [string, string, string]) => [
  { text: 'Think about what I want to be', outcomes: [{ text: reply[0], effects: [] }] },
  { text: 'Keep on as I am for now', outcomes: [{ text: reply[1], effects: [] }] },
  { text: 'Look back before going on', outcomes: [{ text: reply[2], effects: [] }] },
];

export default content('event', [
  { id: 'gr_guardian', title: 'Sixteen', decks: ['opening:story'], kind: 'npc' as const,
    text: 'Your guardian sets down two cups instead of one cup and one mug. "Sixteen," they say. "What was put by is yours. You will be paying your own way now, and choosing it."',
    choices: ways([
      '"Then think. A calling keeps. You can take one up the day you are sure, or never."',
      '"Good. Nobody who matters needs you named by supper."',
      'They let you sit with it a long while. Outside, somebody smaller than you is chasing the goose.',
    ]) },
  { id: 'gr_alone', title: 'Sixteen', decks: ['opening:story'], kind: 'npc' as const,
    text: 'You wake and count it out: sixteen. What was put by is yours. From here you pay your own way, and choose it.',
    choices: ways([
      'A calling keeps. You can take one up the day you are sure, or never.',
      'The day does not ask you to be anything yet.',
      'You sit a while with the years here. Outside, somebody smaller than you is chasing the goose.',
    ]) },
]);
