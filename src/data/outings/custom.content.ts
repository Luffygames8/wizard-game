/** Scenes for custom.table.ts: one per custom, year and opening. */
import { content } from '../schemas';
import type { Effect } from '../schemas';
import { CUSTOMS, type Custom, type CustomChoice } from './custom.table';

const scene = (u: Custom, id: string, text: string, choices: readonly CustomChoice[]) => ({
  id, title: u.title, text, decks: ['outing:scene'], kind: 'social' as const,
  choices: [...choices.map(c => ({ text: c.say, outcomes: [{ text: c.reply, effects: [{ op: 'outing', step: `custom.${u.key}.${c.id}` } as unknown as Effect] }] })),
    { text: 'Not today', outcomes: [{ text: 'There is always next year.', effects: [] }] }],
});

export default content('event', CUSTOMS.flatMap(u => [
  ...u.years.flatMap((y, n) => [...Object.entries(y.openings), ...Object.entries(y.before ?? {}).map(([k, t]) => [`before_${k}`, t] as const)]
    .map(([k, text]) => scene(u, `ou_custom_${u.key}_${n}_${k}`, text, y.choices))),
  // years on: its own words, the choices of whichever year it stands in (5th, 6th, 7th time = years two, three, four)
  ...(u.later ?? []).map((text, i) => scene(u, `ou_custom_${u.key}_later_${i}`, text, u.years[i + 1].choices)),
]));
