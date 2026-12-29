/** Scenes for after.table.ts. */
import { content } from '../schemas';
import type { Cond, Effect } from '../schemas';
import { AFTERS, type After } from './after.table';

export default content('event', Object.entries<After>(AFTERS).map(([key, a]) => ({
  id: `ou_after_${key}`, title: a.title, text: a.text, decks: ['outing:scene'], kind: 'mystery' as const,
  choices: [...a.choices.map((c, i) => ({ text: c.say, ...(c.path ? { show: { outingPath: c.path } as unknown as Cond } : {}), outcomes: [{ text: c.reply, effects: [{ op: 'outing', step: `after.${key}.${i}` } as unknown as Effect] }] })),
    { text: 'Not today', outcomes: [{ text: 'It will keep.', effects: [] }] }],
})));
