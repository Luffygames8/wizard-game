/** The scenes for inn.table.ts. */
import { content } from '../schemas';
import type { Cond, Effect } from '../schemas';
import { GUESTS } from './inn.table';

const out = (step: string) => [{ op: 'outing', step } as unknown as Effect];
const later = { text: 'Not tonight', outcomes: [{ text: 'They nod. There will be other evenings.', effects: [] }] };

export default content('event', [
  ...GUESTS.flatMap(g => [
    { id: `ou_inn_${g.key}`, title: g.title, text: g.text, decks: ['outing:scene'], kind: 'npc' as const,
      choices: [...g.ways.map(w => ({ text: w.say, ...(w.talent ? { show: { outingPath: w.talent } as unknown as Cond } : {}), outcomes: [{ text: w.reply, effects: out(`inn.${g.key}.${w.id}`) }] })), later] },
    ...g.ways.map(w => ({ id: `ou_inn_${g.key}_back_${w.id}`, title: `${g.name}, passing through again`, text: w.back, decks: ['outing:scene'], kind: 'npc' as const,
      choices: [{ text: 'Hear the rest of it', outcomes: [{ text: 'It is a good evening, and it goes on longer than either of you meant.', effects: out(`inn.${g.key}.back`) }] }, later] })),
  ]),
  { id: 'ou_inn_talk', title: 'By the fire', text: '“Evening,” they say, moving a boot so you can sit. Nothing is pressing tonight.', decks: ['outing:scene'], kind: 'npc' as const,
    choices: [{ text: 'Sit a while', outcomes: [{ text: 'The fire does most of the talking.', effects: [] }] }] },
]);
