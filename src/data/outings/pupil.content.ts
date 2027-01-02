/** What the settled people do for someone who saw their lessons through (which way decides what), and how Millbrook takes Hollis's retirement. */
import { content } from '../schemas';
import type { Effect } from '../schemas';

type Way = [say: string, reply: string, step: string];
const scene = (id: string, title: string, text: string, ways: Way[]) => ({
  id, title, text, decks: ['outing:scene'], kind: 'npc' as const,
  choices: [...ways.map(([say, reply, s]) => ({ text: say, outcomes: [{ text: reply, effects: [{ op: 'outing', step: s } as unknown as Effect] }] })),
    { text: 'Not today', outcomes: [{ text: 'It will keep.', effects: [] }] }],
});
const pupil = (key: string, way: string, title: string, text: string, take: [string, string], more: [string, string], line: string) => [
  scene(`ou_pupil_${key}_${way}`, title, text, [[take[0], take[1], `pupil.${key}.take`], [more[0], more[1], `pupil.${key}.more`]]),
  { id: `ou_pupil_${key}_${way}_after`, title, text: line, decks: ['outing:scene'], kind: 'npc' as const, choices: [{ text: 'Stay a moment', outcomes: [{ text: 'You do.', effects: [] }] }] },
];

export default content('event', [
  ...pupil('nan', 'colour', 'A colour with your name', 'Nan holds up a skein, a blue that leans to green. “That is yours. You overboiled it, the second week, and I have spent a year working out what you did.”',
    ['Take a length of it', 'She ties it round your wrist herself and says it will not run. It runs a little.'], ['Work out the last of it with her', 'Three pots, one success, and both of you blue to the elbow.'],
    '“Your blue sells,” says Nan. “I call it by your name when you are out of earshot.”'),
  ...pupil('nan', 'trade', 'A half of the stall', '“I priced it your way and did not go hungry,” says Nan, and sounds put out. She slides a purse across the board. “There is a half in this that is not mine.”',
    ['Take your half', 'She counts it twice, once for each of you.'], ['Put it back into cloth', '“Fool,” she says warmly, and is already measuring.'],
    '“I say your rule to customers,” says Nan. “Never the second price first. They hate it.”'),
  ...pupil('joss', 'wheel', 'The spare pinion', 'Joss has cut a pinion without help, for the first time. It sits on the bench between you. “You stood where I could not get it wrong,” he says. “Twice.”',
    ['Let him pay you for the teaching', 'Coins, floury, counted into your palm with some ceremony.'], ['Cut the next one together', 'It is better than his and worse than yours. He keeps it.'],
    '“Wheel has not stuck since,” says Joss, and touches wood, which in a mill is not difficult.'),
  ...pupil('joss', 'slate', 'A clean slate', 'The slate is clean. “Harvest paid it,” says Joss, as though it might hear. “All of it. There is a sum over, and it was your way of writing it down that got it.”',
    ['Take the sum over', 'He wraps it in a flour bill with nothing owing on it.'], ['Start the town sack with it', 'He chalks a sack in the corner and no name beside it.'],
    '“People pay who never paid,” says Joss. “I blame your columns.”'),
  ...pupil('aldous', 'remedy', 'Thirty jars', 'Thirty washed jars in a row. “Every one is what the label says,” Aldous announces, and then, lower: “I did not think I could. Have one. Have what you like.”',
    ['Accept a good one', 'He chooses it for you and holds it a moment before letting go.'], ['Brew one more with him', 'Slow, exact, and no talking until the end. He enjoys it enormously.'],
    '“I say may less,” says Aldous. “Where I know, I say I know. Your fault.”'),
  ...pupil('aldous', 'bedside', 'The night he sat', '“Old Mother Senn,” says Aldous. “I sat low, as you said I said. She slept.” He has brought you something the family made him take, and wants it off his conscience.',
    ['Relieve him of it', 'It is money, and he looks lighter for losing it.'], ['Make him keep it and hear the night', 'He tells it twice. The second time is the true one.'],
    '“They send for me now,” says Aldous, frightened and pleased. “Me.”'),
  ...pupil('hazel', 'rolls', 'A margin of your own', 'Hazel turns the great roll to the last leaf. There is an entry there in her smallest hand, about who helped her read it. “It is accurate,” she says. “I checked.”',
    ['Ask for the fee she set aside', 'She has it ready, in a twist of old paper, dated.'], ['Read the first leaf together again', 'It goes quickly this time. Neither of you mentions how quickly.'],
    '“Someone asked who the second name was,” says Hazel. “I told them at length.”'),
  ...pupil('hazel', 'roads', 'The line on the map', 'Hazel unrolls a survey with one line freshly inked. “Your line. It was right and the old one was not, and a man from the county has had to concede it in writing.”',
    ['Take the county’s fee', 'The county pays slowly and in small coin. It is all there.'], ['Walk the next line with her', 'She still has bad boots. You still say nothing.'],
    '“Carters use your line,” says Hazel. “They call it the road. That is as high as praise goes.”'),
  scene('ou_retire_trusted', 'The second chair', 'Hollis has handed in notice and nobody will take the seal. “So I sit on with it,” she says, “retired. I can still have who I like beside me.” She pulls out the other chair, and also sets down a ring of old keys.', [
    ['Take the chair', '“Then they will start bringing things to you. I am sorry in advance.”', 'retire.hollis.chair'], ['Take the keys to the town stores', 'Behind the third door there is a tin nobody has opened since her mother. She splits it with you.', 'retire.hollis.keys']]),
  scene('ou_retire_plain', 'Retired, apparently', 'Hollis has handed in notice and nobody will take the seal, so she is at the same table, retired, doing the same work more slowly. “Say something kind or say nothing,” she says.', [
    ['Take a day of it off her', 'You do the rents. She watches you do them wrong and is visibly restored.', 'retire.hollis.help'], ['Wish her an idle old age', '“Impertinent,” says Hollis, and writes something down.', 'retire.hollis.wish']]),
  scene('ou_retire_cool', 'What she will not carry on', '“I am retiring the book with the marks in it,” says Hollis, who is otherwise going nowhere. “Yours is still there. I can burn it or hand it to whoever comes next.”', [
    ['Ask her to hear your side first', 'She hears all of it. It takes until the lamp is low, and then the page goes in the stove.', 'retire.hollis.side'], ['“Hand it on”', '“As you like.” She ties the book with string, very tight.', 'retire.hollis.on']]),
]);
