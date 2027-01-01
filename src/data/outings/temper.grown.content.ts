/** The grown sequel to data/story/temper.later.ts: offered in person to a hero who said yes at fourteen. Two real ways to take it, once. */
import { content } from '../schemas';
import type { Effect } from '../schemas';

export const GROWN_PATH = {
  kind: { npc: 'hl_herbalist_wren', label: 'About the mornings you carried broth', title: 'Her rounds', craft: 'alchemy', text: '“Tamsin died in the spring,” says Wren. “In her own bed, fed. I have been thinking about who does that when I cannot.”', learn: ['Learn the sick rounds from her', 'She teaches the way she does everything, sharply and completely.'], else: ['Say you will go when sent for', '“That is most of it,” she says, and for once does not argue.'] },
  bold: { npc: 'hl_miller_odo', label: 'About the day on the weir', title: 'His end of the rope', craft: 'martial', text: '“I have not slept right on a flood night since,” says Odo. “If you are going to be the one who goes in, you will learn to stand in water properly.”', learn: ['Learn footing in moving water', 'A week of falling over, and then you do not.'], else: ['Tell him to hold the rope', 'He considers this. “Somebody has to,” he says, pleased out of all proportion.'] },
  careful: { npc: 'hl_reeve_hollis', label: 'About the town seal', title: 'The second key', craft: 'research', text: '“I was away longer than I said and nothing was stamped,” says the Reeve. “Do you know how rare that is? I had a second key cut.”', learn: ['Learn the town’s books', 'Boundaries, debts and who is not speaking to whom. It is a great deal of the last.'], else: ['Keep the key, not the books', '“Wise,” she says, hangs it round your neck, and will not take it back.'] },
  curious: { npc: 'teacher', label: 'About the old register', title: 'The names in the box', craft: 'research', text: '“I wrote to four of the names in that register,” says the teacher. “One answered. They would like to know who opened it.”', learn: ['Write back, with their help', 'The letters go on for a year. You learn how to ask a stranger a question.'], else: ['Send your name and no more', 'A parcel comes in autumn with a pen in it and no letter at all.'] },
} as const;
export type PathWay = keyof typeof GROWN_PATH;
const step = (id: string) => [{ op: 'outing', step: id } as unknown as Effect];

export default content('event', (Object.keys(GROWN_PATH) as PathWay[]).map(way => { const g = GROWN_PATH[way]; return {
  id: `ou_path_${way}`, title: g.title, text: g.text, decks: ['outing:scene'], kind: 'npc' as const,
  choices: [
    { text: g.learn[0], outcomes: [{ text: g.learn[1], effects: step(`path.${way}.learn`) }] },
    { text: g.else[0], outcomes: [{ text: g.else[1], effects: step(`path.${way}.tie`) }] },
    { text: 'Not today', outcomes: [{ text: 'It will keep.', effects: [] }] },
  ],
}; }));
