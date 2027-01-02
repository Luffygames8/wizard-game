/** The scenes for remarks.table.ts. */
import { content } from '../schemas';
import type { Effect } from '../schemas';
import { REMARKS } from './remarks.table';

export default content('event', REMARKS.map(r => ({
  id: `ou_say_${r.id}`, title: 'They have not forgotten', text: r.say, decks: ['outing:scene'], kind: 'npc' as const,
  choices: [{ text: 'Stop and talk about it', outcomes: [{ text: 'You stand talking longer than either of you had meant to.', effects: [{ op: 'outing', step: `say.${r.id}` } as unknown as Effect] }] },
    { text: 'Another time', outcomes: [{ text: 'They nod. It will come up again.', effects: [] }] }],
})));
