/** The first meeting with whoever has taken a place in town (systems/outings/heirs.ts): how the hero speaks of the one before shapes what follows. Once per generation. */
import { content } from '../schemas';
import type { Effect } from '../schemas';

const scene = (key: string, title: string, text: string, old: [string, string], own: [string, string]) => ({
  id: `ou_heir_${key}`, title, text, decks: ['outing:scene'], kind: 'npc' as const,
  choices: [...([['old', old], ['own', own]] as const).map(([step, [say, reply]]) => ({ text: say, outcomes: [{ text: reply, effects: [{ op: 'outing', step: `heir.${key}.${step}` } as unknown as Effect] }] })),
    { text: 'Not today', outcomes: [{ text: 'It will keep.', effects: [] }] }],
});
export default content('event', [
  scene('odo', 'A new hand at the scales', '“You dealt with the old one,” says the new Odo, too quickly, as if it has been practised. “Everyone tells me how it was done. How was it done?”',
    ['Tell them exactly how it was done', 'They write it inside the ledger cover. Then they offer you the old price, which was in the telling.'], ['Tell them to weigh it their own way', 'A long silence, and then the counterweights come down off their hooks to be checked.']),
  scene('hollis', 'The seal, and a new chair', 'The new Reeve has the seal in front of them and has not touched it. “You were here before I was tall enough to see the table. What did she do that I should?”',
    ['“She wrote everything down”', 'By evening there is a new book with your name on the first line, and a fee for the advice.'], ['“She decided, and slept after”', '“Slept,” says the new Reeve, as though it were a foreign word, and then laughs for the first time that week.']),
  scene('wren', 'The garden changes hands', 'The beds are weeded too neatly. The new Wren follows your eye. “I am doing it as she did,” they say, “as far as anyone remembers.”',
    ['Show where she cut, and how high', 'They copy you twice. On the third go it is right, and they press a bottle on you.'], ['“It is your garden now”', 'By the next season there is something growing there that has never been in Millbrook before.']),
  scene('bramble', 'The goats’ opinion', 'The goats have not accepted the change. The young keeper is sitting on an upturned pail among them. “They liked the other one,” they say. “Did you?”',
    ['Sit down and tell stories about the old keeper', 'The eldest goat comes to hear. It is the first time she has stood near the pail.'], ['Help with the evening round instead', 'Not a word between you. At the gate: “Same time tomorrow?”']),
]);
