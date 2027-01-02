/** The scenes for twist.table.ts. */
import { content } from '../schemas';
import type { Cond, Effect } from '../schemas';
import { TWISTS } from './twist.table';

export default content('event', TWISTS.map(t => ({
  id: `ou_twist_${t.key}`, title: t.title, text: t.text, decks: ['outing:scene'], kind: 'mystery' as const,
  choices: t.ways.map((w, i) => ({ text: w.say, ...(w.needs ? { show: { outingAble: w.needs } as unknown as Cond } : {}),
    outcomes: [{ text: w.reply, effects: [{ op: 'outing', step: `twist.${t.key}.${i}` } as unknown as Effect] }] })),
})));
