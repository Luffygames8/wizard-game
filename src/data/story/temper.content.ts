/** What comes of leaning one way often enough (temper.ts): once each, a thing to keep for good, or a closer tie at home. */
import { content } from '../schemas';
import type { Effect } from '../schemas';
import type { Temper } from './temper';

export const GIFT: Record<Temper, { id: string; title: string; text: string; keep: [string, string]; close: [string, string] }> = {
  kind: { id: 'keepsake_child_ribbon', title: 'The one people come to', text: 'Twice this week somebody smaller has come looking for you and nobody else. Your guardian has noticed. “You are the sort,” they say, “and it will cost you sometimes.” They are holding out a faded ribbon that was their mother’s.',
    keep: ['Tie it round your wrist', 'They tie it for you, badly, and do not let you redo it.'], close: ['Ask who they went to', 'They sit down. It is a long answer, and you are the first to hear it.'] },
  bold: { id: 'keepsake_child_cord', title: 'First over the wall', text: 'There is a story going round about you, mostly untrue and entirely believed. Your guardian sighs, goes to the chest and comes back with a plaited leather cord, cracked with use. “I was worse,” they say.',
    keep: ['Take the cord', 'It goes twice round and still hangs loose. You will grow into it.'], close: ['Ask how much worse', '“Sit down,” they say. It is considerably worse.'] },
  careful: { id: 'keepsake_child_thimble', title: 'Trusted with it', text: 'Your guardian has started leaving you things to watch: the pot, the gate, the neighbour’s baby once. Today they put a horn thimble in your palm. “People who look first,” they say, “get given the sharp tools.”',
    keep: ['Put it on your thumb', 'It fits your thumb and no other finger. You check twice.'], close: ['Ask to be taught the sharp things', 'They take the whole afternoon, and are patient, which is not like them.'] },
  curious: { id: 'keepsake_child_glass', title: 'Too many questions', text: 'You have asked your guardian something they could not answer for the third day running. This morning they hand you a small round glass in a wooden rim. “Go and look at it yourself,” they say, not unkindly.',
    keep: ['Take the glass', 'Your first discovery is that a woodlouse is enormous.'], close: ['Ask them to look with you', 'They complain about their knees, and stay out until dusk.'] },
};
const step = (op: string, way: Temper): Effect[] => [{ op, way } as unknown as Effect];

export default content('event', (Object.entries(GIFT) as [Temper, typeof GIFT[Temper]][]).map(([way, g]) => ({
  id: `temper_${way}`, title: g.title, text: g.text, decks: ['opening:story'], kind: 'npc' as const,
  choices: [
    { text: g.keep[0], outcomes: [{ text: g.keep[1], effects: [{ op: 'weapon', id: g.id } as unknown as Effect] }] },
    { text: g.close[0], outcomes: [{ text: g.close[1], effects: step('temperClose', way) }] },
  ],
})));
