/** Scenes for wild.table.ts: one per find, and one when a person has been given enough of them. */
import { content } from '../schemas';
import type { Effect } from '../schemas';
import { SHELF, WILD, type Who } from './wild.table';

const NAME: Record<Who, string> = { odo: 'Odo', wren: 'Wren', bramble: 'Bramble', hollis: 'the Reeve' };
const step = (id: string) => [{ op: 'outing', step: id } as unknown as Effect];
const finds = WILD.map(w => ({ id: `ou_wild_${w.id}`, title: w.title, text: w.text, decks: ['outing:scene'], kind: 'mystery' as const, choices: [
  ...w.give.map(([who, reply]) => ({ text: `Take it to ${NAME[who]}`, outcomes: [{ text: reply, effects: step(`wild.${w.id}.${who}`) }] })),
  { text: 'Keep it', outcomes: [{ text: w.keep, effects: step(`wild.${w.id}.keep`) }] },
  { text: 'Leave it for now', outcomes: [{ text: 'It is not going anywhere today.', effects: [] }] },
] }));
const shelves = Object.entries(SHELF).map(([who, v]) => ({ id: `ou_shelf_${who}`, title: v.title, text: v.text, decks: ['outing:scene'], kind: 'npc' as const, choices: [
  { text: 'Look at it properly', outcomes: [{ text: v.reply, effects: step(`shelf.${who}`) }] },
  { text: 'Another time', outcomes: [{ text: 'It will be there.', effects: [] }] },
] }));

export default content('event', [...finds, ...shelves]);
