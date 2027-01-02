/** The scenes for late.table.ts. */
import { content } from '../schemas';
import type { Effect } from '../schemas';
import { LATE } from './late.table';

export default content('event', LATE.map(m => ({
  id: `ou_late_${m.id}`, title: m.title, text: m.text, decks: ['outing:scene'], kind: 'social' as const,
  choices: [...m.ways.map(w => ({ text: w.say, outcomes: [{ text: w.reply, effects: [{ op: 'outing', step: `late.${m.id}.${w.id}` } as unknown as Effect] }] })),
    { text: 'Not today', outcomes: [{ text: 'It will keep. There is no hurry on it.', effects: [] }] }],
})));
