/** Scenes for roles.table.ts: one per case, and three per work (the plan, the building, the opening). */
import { content } from '../schemas';
import type { Effect } from '../schemas';
import { CASES, HOW, WORKS } from './roles.table';

const step = (id: string) => [{ op: 'outing', step: id } as unknown as Effect];
const later = { text: 'Not today', outcomes: [{ text: 'It will keep.', effects: [] }] };
const scene = (id: string, title: string, text: string, ways: [string, string, string][]) => ({
  id, title, text, decks: ['outing:scene'], kind: 'social' as const,
  choices: [...ways.map(([say, reply, s]) => ({ text: say, outcomes: [{ text: reply, effects: step(s) }] })), later],
});
export default content('event', [
  ...CASES.map(c => scene(`ou_case_${c.id}`, c.title, c.text, c.choices.map(x => [x.say, x.reply, `case.${c.id}.${x.id}`]))),
  ...WORKS.flatMap(w => [
    scene(`ou_work_${w.id}_plan`, w.title, w.ask, w.plan.map(([id, say, reply]) => [say, reply, `work.${w.id}.${id}`])),
    scene(`ou_work_${w.id}_build`, w.title, `${w.build} How is it to be done?`, HOW.map(([id, say, reply]) => [say, reply, `work.${w.id}.${id}`])),
    scene(`ou_work_${w.id}_open`, w.title, w.open, [['Say a few words', 'You say fewer than you planned, and they are better.', `work.${w.id}.words`], ['Let someone else go first', `The smallest child there goes first, very solemnly, and then everyone.`, `work.${w.id}.child`]]),
  ]),
]);
