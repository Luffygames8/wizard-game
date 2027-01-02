/** The scenes for eye.table.ts. */
import { content } from '../schemas';
import type { Effect } from '../schemas';
import { TRAILS } from './eye.table';

export default content('event', TRAILS.flatMap(t => t.finds.map((f, i) => ({
  id: `ou_eye_${t.key}_${i + 1}`, title: f.title, text: f.text, decks: ['outing:scene'], kind: 'social' as const,
  choices: [{ text: f.take, outcomes: [{ text: f.reply, effects: [{ op: 'outing', step: `eye.${t.key}.${i + 1}` } as unknown as Effect] }] },
    { text: 'Not today', outcomes: [{ text: 'It has waited this long.', effects: [] }] }],
}))));
