/** Scenes for custom.table.ts: one per custom, year and opening. */
import { content } from '../schemas';
import type { Effect } from '../schemas';
import { CUSTOMS } from './custom.table';

export default content('event', CUSTOMS.flatMap(u => u.years.flatMap((y, n) => [...Object.entries(y.openings), ...Object.entries(y.before ?? {}).map(([k, t]) => [`before_${k}`, t] as const)].map(([k, text]) => ({
  id: `ou_custom_${u.key}_${n}_${k}`, title: u.title, text, decks: ['outing:scene'], kind: 'social' as const,
  choices: [...y.choices.map(c => ({ text: c.say, outcomes: [{ text: c.reply, effects: [{ op: 'outing', step: `custom.${u.key}.${c.id}` } as unknown as Effect] }] })),
    { text: 'Not today', outcomes: [{ text: 'There is always next year.', effects: [] }] }],
})))));
