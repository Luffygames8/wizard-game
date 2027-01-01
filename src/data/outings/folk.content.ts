/** Scenes for folk.table.ts: talk by season and by how the matter ended, the one question each, and what they say after it. */
import { content } from '../schemas';
import type { Effect } from '../schemas';
import { FOLK, type Folk } from './folk.table';
import { LESSONS } from './lessons.table';

const talk = (f: Folk, k: string, text: string) => ({ id: `ou_folk_${f.key}_${k}`, title: f.name, text, decks: ['outing:scene'], kind: 'social' as const,
  choices: [{ text: 'Stay a moment', outcomes: [{ text: 'You do. It is easy company.', effects: [] }] }] });

const lesson = (id: string, title: string, text: string, key: string, choices: readonly (readonly [string, string, string])[]) => ({ id, title, text, decks: ['outing:scene'], kind: 'social' as const,
  choices: [...choices.map(([c, say, reply]) => ({ text: say, outcomes: [{ text: reply, effects: [{ op: 'outing', step: `lesson.${key}.${c}` } as unknown as Effect] }] })),
    { text: 'Not today', outcomes: [{ text: 'It can wait.', effects: [] }] }] });
const lessons = LESSONS.flatMap(t => {
  const f = FOLK.find(x => x.key === t.key)!;
  return [lesson(`ou_lesson_${t.key}_offer`, t.offer.title, t.offer.text, t.key, t.ways.map(w => [w.id, w.say, w.reply] as const)),
    ...t.ways.flatMap(w => [lesson(`ou_lesson_${t.key}_${w.id}_2`, w.second.title, w.second.text, t.key, w.second.choices),
      lesson(`ou_lesson_${t.key}_${w.id}_3`, w.third.title, w.third.text, t.key, w.third.choices), talk(f, `way_${w.id}`, w.after)])];
});

export default content('event', [...lessons, ...FOLK.flatMap(f => [
  ...Object.entries(f.seasons).map(([k, t]) => talk(f, k, t)),
  ...Object.entries(f.endingLine).map(([k, t]) => talk(f, `end_${k}`, t)),
  ...f.ask.choices.map(c => talk(f, `said_${c.id}`, c.after)),
  { id: `ou_folk_${f.key}_ask`, title: f.ask.title, text: f.ask.text, decks: ['outing:scene'], kind: 'social' as const,
    choices: [...f.ask.choices.map(c => ({ text: c.say, outcomes: [{ text: c.reply, effects: [{ op: 'outing', step: `folk.${f.key}.${c.id}` } as unknown as Effect] }] })),
      { text: 'Not today', outcomes: [{ text: 'It can wait.', effects: [] }] }] },
])]);
