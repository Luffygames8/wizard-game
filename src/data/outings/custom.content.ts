/** Scenes for custom.table.ts: one per custom, year and opening. */
import { content } from '../schemas';
import type { Effect } from '../schemas';
import { HAND_ON } from './custom.handon';
import { AFTERWARDS } from './custom.after';
import { CUSTOMS, type Custom, type CustomChoice } from './custom.table';

/** a hint of whom to speak to: the person a choice pleased (the reply itself may already name them) */
const NOTICED: Record<string, string> = { hl_miller_odo: 'Odo saw that.', hl_reeve_hollis: 'Hollis noticed.', hl_herbalist_wren: 'Wren noticed.', hl_tamer_bramble: 'Bramble heard about it.' };
const noticed = (key: string, pick: string, reply: string) => { const who = AFTERWARDS[key]?.[pick]?.[0]; return who ? `${reply} ${NOTICED[who]}` : reply; };

const scene = (u: Custom, id: string, text: string, choices: readonly CustomChoice[]) => ({
  id, title: u.title, text, decks: ['outing:scene'], kind: 'social' as const,
  choices: [...choices.map(c => ({ text: c.say, outcomes: [{ text: noticed(u.key, c.id, c.reply), effects: [{ op: 'outing', step: `custom.${u.key}.${c.id}` } as unknown as Effect] }] })),
    { text: 'Not today', outcomes: [{ text: 'There is always next year.', effects: [] }] }],
});

/** what the person it pleased says about it afterwards, once */
const said = CUSTOMS.flatMap(u => Object.entries(AFTERWARDS[u.key] ?? {}).map(([pick, [, text]]) => ({
  id: `sp_custom_${u.key}_${pick}`, title: u.title, text, decks: ['outing:scene'], kind: 'social' as const,
  choices: [{ text: 'Stay a moment', outcomes: [{ text: 'You do. It is easy company.', effects: [{ op: 'outing', step: `heard.${u.key}` } as unknown as Effect] }] }],
})));

const handOn = CUSTOMS.map(u => { const [text, give, given, keep] = HAND_ON[u.key];
  const pick = (say: string, reply: string, step: string) => ({ text: say, outcomes: [{ text: reply, effects: [{ op: 'outing', step: `custom.${u.key}.${step}` } as unknown as Effect] }] });
  return { id: `ou_custom_${u.key}_handon`, title: u.title, text, decks: ['outing:scene'], kind: 'social' as const,
    choices: [pick(give, given, 'give'), pick(keep, 'Then it is yours a while longer.', 'keep'), { text: 'Not today', outcomes: [{ text: 'There is always next year.', effects: [] }] }] };
});

export default content('event', [...said, ...handOn, ...CUSTOMS.flatMap(u => [
  ...u.years.flatMap((y, n) => [...Object.entries(y.openings), ...Object.entries(y.before ?? {}).map(([k, t]) => [`before_${k}`, t] as const)]
    .map(([k, text]) => scene(u, `ou_custom_${u.key}_${n}_${k}`, text, y.choices))),
  // years on: its own words, the choices of whichever year it stands in (5th, 6th, 7th time = years two, three, four)
  ...(u.later ?? []).map((text, i) => scene(u, `ou_custom_${u.key}_later_${i}`, text, u.years[i + 1].choices)),
])]);
