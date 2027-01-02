/** The scenes for thread.table.ts. */
import { content } from '../schemas';
import type { Cond, Effect } from '../schemas';
import { BEFORE_TEXT, CHILD_CHALK, CLUE_TEXT, CLUES, ENDING_TEXT, ENDINGS, FAR_TEXT, LATER_TEXT, TALK_TEXT, TURNED_GONE, WAY_TEXT, WAYS } from './thread.table';

const out = (step: string) => [{ op: 'outing', step } as unknown as Effect];
const flag = (id: string) => ({ flag: id } as unknown as Cond);
const LATER_FREE = { text: 'Not today', outcomes: [{ text: 'It will keep.', effects: [] }] };
const scene = (id: string, title: string, text: string, choices: { text: string; show?: Cond; outcomes: { text: string; effects: Effect[] }[] }[]) =>
  ({ id, title, text, decks: ['outing:scene'], kind: 'social' as const, choices: [...choices, LATER_FREE] });
const pick = (text: string, reply: string, step: string, show?: Cond) => ({ text, ...(show ? { show } : {}), outcomes: [{ text: reply, effects: out(step) }] });

export default content('event', [
  ...CLUES.map(c => scene(`ou_thread_${c}`, CLUE_TEXT[c].title, CLUE_TEXT[c].text, [pick(...CLUE_TEXT[c].take, `thread.clue.${c}`)])),
  scene('ou_thread_chalk_child', CLUE_TEXT.chalk.title, CHILD_CHALK, [pick(...CLUE_TEXT.chalk.take, 'thread.clue.chalk')]),
  ...WAYS.map(w => scene(`ou_thread_way_${w}`, WAY_TEXT[w].title, WAY_TEXT[w].text, [pick(...WAY_TEXT[w].do, `thread.way.${w}`)])),
  scene('ou_thread_settle', 'Settle it with him', 'He sets down his pen and folds his hands. “You have been looking into me. Fair. I look into people. What would you have me do?”', [
    ...ENDINGS.map(e => pick(ENDING_TEXT[e].say, ENDING_TEXT[e].reply, `thread.end.${e}`,
      e === 'turned' ? flag('outing:heard:thread_way_ask') : e === 'blind' ? ({ any: ['read', 'offer', 'feel'].map(w => flag(`outing:heard:thread_way_${w}`)) } as unknown as Cond) : undefined)),
  ]),
  ...(Object.keys(TALK_TEXT) as (keyof typeof TALK_TEXT)[]).map(k => scene(`ou_thread_talk_${k}`, 'The clerk’s table', TALK_TEXT[k], [])),
  scene('ou_thread_later_turned_gone', LATER_TEXT.turned.title, TURNED_GONE.text, [pick(...TURNED_GONE.a, 'thread.later.turned.a'), pick(...TURNED_GONE.b, 'thread.later.turned.b')]),
  ...ENDINGS.map(e => scene(`ou_thread_later_${e}`, LATER_TEXT[e].title, LATER_TEXT[e].text,
    [pick(...LATER_TEXT[e].a, `thread.later.${e}.a`), pick(...LATER_TEXT[e].b, `thread.later.${e}.b`)])),
  ...ENDINGS.map(e => scene(`ou_thread_before_${e}`, 'Before your time', BEFORE_TEXT[e], [pick('Hear them out', 'You look down at the chimneys for a while.', 'thread.before')])),
  { id: 'hl_al_thread', title: 'To be called for', text: FAR_TEXT, decks: ['aldermere'], kind: 'mystery' as const, cooldown: 4,
    cond: { all: [flag('outing:heard:thread_known'), { notFlag: 'outing:heard:thread_far' }] } as unknown as Cond,
    choices: [
      { text: 'Read the labels', outcomes: [{ text: 'You say them over until they stick. Whatever reads these, reads a great many towns.', effects: out('thread.far.read') }] },
      { text: 'Leave a note in your own hand', outcomes: [{ text: '“Ask first.” You sign nothing. It goes under the top thread.', effects: out('thread.far.wrote') }] },
      { text: 'Walk away', outcomes: [{ text: 'The clerk at the counter never looks up. The public post is very public, and very busy.', effects: out('thread.far.left') }] },
    ] },
]);
