/** Scenes and later talk for sit.table.ts. */
import { content } from '../schemas';
import type { Cond, Effect } from '../schemas';
import { THREADS } from './sit.table';

const scenes = THREADS.flatMap(t => t.beats.flatMap(b => {
  const choices = [...b.choices.map(c => ({ text: c.say, ...(c.if ? { show: { outingSit: c.if } as unknown as Cond } : {}), outcomes: [{ text: c.reply, effects: [{ op: 'outing', step: `sit.${b.id}.${c.id}` } as unknown as Effect] }] })),
    { text: 'Not today', outcomes: [{ text: 'It will keep.', effects: [] }] }];
  return [...(b.alt ?? []).map(([, text], i) => [String(i), text] as const), ['x', b.text] as const].map(([k, text]) => ({ id: `ou_sit_${b.id}_${k}`, title: b.title, text, decks: ['outing:scene'], kind: 'mystery' as const, choices }));
}));

/** what a townsperson says once a matter is over, by how it ended: to the one who did it, or to an apprentice who came after (D21) */
const traces = THREADS.flatMap(t => t.beats[2].choices.filter(c => c.trace).flatMap(c => {
  const flag: Cond = { flagIs: { id: `outing:sit:${t.key}`, value: c.id } }, own = { outingSit: { did: { [t.beats[2].id]: [c.id] } } } as unknown as Cond;
  return ([['', c.trace!, own], ['before_', c.before!, { not: own } as unknown as Cond]] as const).map(([k, text, who]) => ({
    id: `sp_sit_${k}${t.key}_${c.id}`, title: t.beats[2].title, text, decks: [t.teller.startsWith('folk:') ? 'outing:scene' : `talk:${t.teller === 'town' ? 'hl_reeve_hollis' : t.teller}`], kind: 'npc' as const, cooldown: 1, cond: { all: [flag, who] } as unknown as Cond,
    choices: [{ text: 'Stay a moment', outcomes: [{ text: 'You do. It is easy company.', effects: [] }] }],
  }));
}));

export default content('event', [...scenes, ...traces]);
