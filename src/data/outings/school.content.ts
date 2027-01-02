/** The scenes for school.table.ts. */
import { content } from '../schemas';
import type { Cond, Effect } from '../schemas';
import { CHILDREN, GROWN, LESSON_SAY, LESSONS_IN } from './school.table';

const out = (step: string) => [{ op: 'outing', step } as unknown as Effect];
const later = { text: 'Not today', outcomes: [{ text: 'They shrug, and stay where they are.', effects: [] }] };
const known: Partial<Record<string, Cond>> = Object.fromEntries((['wonder', 'strength', 'creatures', 'hands'] as const).map(l => [l, { outingKnows: l } as unknown as Cond]));

export default content('event', [
  ...CHILDREN.flatMap(c => [
    ...c.asks.map((text, i) => ({ id: `ou_school_${c.key}_${i + 1}`, title: `${c.name} stays behind`, text, decks: ['outing:scene'], kind: 'npc' as const,
      choices: [...LESSONS_IN.map(l => ({ text: LESSON_SAY[l].say, ...(known[l] ? { show: known[l] } : {}), outcomes: [{ text: LESSON_SAY[l].reply, effects: out(`school.${c.key}.${l}`) }] })), later] })),
    ...LESSONS_IN.flatMap(l => [
      { id: `ou_school_${c.key}_grown_${l}`, title: `${c.name}, grown`, text: `Someone tall is sitting on a very small desk. It is ${c.name}, who ${GROWN[l].text}`, decks: ['outing:scene'], kind: 'npc' as const,
        choices: [{ text: 'Hear all about it', outcomes: [{ text: 'You stay until the lamps. At the door they say thank you quickly, so as to get it out.', effects: out(`school.${c.key}.grown`) }] }, later] },
    ]),
    { id: `ou_school_${c.key}_heir`, title: `${c.name}, grown`, text: `${c.name} is looking round the schoolroom. “Whoever had your place before you used to sit there with me,” they say. “I wanted somebody to know it.”`, decks: ['outing:scene'], kind: 'npc' as const,
      choices: [{ text: 'Tell them you are glad to know', outcomes: [{ text: 'They nod, and leave something small on the teacher’s desk as they go.', effects: out(`school.${c.key}.heir`) }] }, later] },
  ]),
  { id: 'ou_school_talk', title: 'Still here', text: '“I’m not doing anything,” says the child, who is doing something.', decks: ['outing:scene'], kind: 'npc' as const,
    choices: [{ text: 'Leave them to it', outcomes: [{ text: 'They bend closer over it.', effects: [] }] }] },
]);
