/** Scenes for folk.table.ts: talk by season and by how the matter ended, the one question each, and what they say after it. */
import { content } from '../schemas';
import type { Effect } from '../schemas';
import { FOLK, type Folk } from './folk.table';

const talk = (f: Folk, k: string, text: string) => ({ id: `ou_folk_${f.key}_${k}`, title: f.name, text, decks: ['outing:scene'], kind: 'social' as const,
  choices: [{ text: 'Stay a moment', outcomes: [{ text: 'You do. It is easy company.', effects: [] }] }] });

export default content('event', FOLK.flatMap(f => [
  ...Object.entries(f.seasons).map(([k, t]) => talk(f, k, t)),
  ...Object.entries(f.endingLine).map(([k, t]) => talk(f, `end_${k}`, t)),
  ...f.ask.choices.map(c => talk(f, `said_${c.id}`, c.after)),
  { id: `ou_folk_${f.key}_ask`, title: f.ask.title, text: f.ask.text, decks: ['outing:scene'], kind: 'social' as const,
    choices: [...f.ask.choices.map(c => ({ text: c.say, outcomes: [{ text: c.reply, effects: [{ op: 'outing', step: `folk.${f.key}.${c.id}` } as unknown as Effect] }] })),
      { text: 'Not today', outcomes: [{ text: 'It can wait.', effects: [] }] }] },
]));
