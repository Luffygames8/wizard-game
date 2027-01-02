/** The scenes for trust.table.ts. */
import { content } from '../schemas';
import type { Effect } from '../schemas';
import { TIES } from './trust.table';

export default content('event', TIES.flatMap(t => (['warm', 'cool'] as const).map(side => ({
  id: `ou_trust_${t.key}_${side}`, title: t[side].title, text: t[side].text, decks: ['outing:scene'], kind: 'npc' as const,
  choices: [...t[side].ways.map(w => ({ text: w.say, outcomes: [{ text: w.reply, effects: [{ op: 'outing', step: `trust.${t.key}.${w.id}` } as unknown as Effect] }] })),
    { text: 'Not today', outcomes: [{ text: 'It will keep.', effects: [] }] }],
}))));
