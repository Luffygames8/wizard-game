/**
 * P2B-1 "The Orchard Investigation" (opening-test lives only; docs/P2B1_SPEC.md). Saved state is plain `orchard:*` flags: what the hero was given, what they have seen and
 * what they last told the teacher. Nothing is drawn, rewarded or timed. Only the teacher hears it, unless the hero later lets it be mentioned in class (P2B-2,
 * docs/P2B2_SPEC.md): leave is for one conclusion (`orchard:class:for`), the classmates in the room when that lesson began know what was said aloud, and nobody else.
 */
import { actionInFlight, isOpeningLife, registerLookProvider, registerPostAction, startEvent, type RunState } from '../../core';
import { awakeningState, CEREMONY_SITE } from '../awakening';

const has = (s: RunState, k: string) => !!s.flags[`orchard:${k}`];
/** Leave has been given and nothing has been said yet. */
const waiting = (s: RunState) => (s.flags['orchard:class'] === 'named' || s.flags['orchard:class'] === 'unnamed') && !has(s, 'heard');

/** Leave holds only for the conclusion it was given for: a change of mind before the class hears it cancels it. What has been said stays said. */
function settleLeave(s: RunState) {
  // a question left open by an earlier build did not name the conclusion: the one held at the moment of answering is meant
  if (s.pending?.id === 'o_ask_class' && s.pending.result && waiting(s)) s.flags['orchard:class:for'] = s.flags['orchard:report'];
  if (waiting(s) && s.flags['orchard:class:for'] !== s.flags['orchard:report']) { delete s.flags['orchard:class']; delete s.flags['orchard:class:for']; }
}

/** What the teacher talks about once the hero has said yes. */
export function orchardScene(s: RunState): string {
  if (!has(s, 'materials')) return 'm_teach_accepted';
  const report = s.flags['orchard:report'] as string | undefined;
  if (report && waiting(s) && s.flags['orchard:class:for'] === report) return `o_leave_${report}`;
  if (report) return `o_again_${report}`;
  return has(s, 'seen:road') || has(s, 'seen:steps') || has(s, 'seen:rock') ? 'o_report' : 'o_nothing';
}

/** The scene for a point of interest. The rock is only matched with the painting while the hero holds the copy. */
function lookScene(s: RunState, spot: string): string | undefined {
  if (!isOpeningLife(s) || !awakeningState(s)) return undefined;   // a successor inherits the flags, never the experience
  if (spot === 'road_end') return 'o_look_road';
  if (spot === 'old_steps') return 'o_look_steps';
  if (spot === 'forked_rock') return has(s, 'materials') ? 'o_look_rock_copy' : 'o_look_rock';
  return undefined;
}

const heard = (s: RunState) => (s.flags['orchard:heard'] as string | undefined)?.split(',') ?? [];
/** A classmate who heard the mention brings it up in their next ordinary talk, once. */
export function mentionScene(s: RunState, npcId: string): string | undefined {
  return heard(s).includes(npcId) && !has(s, `chat:${npcId}`) ? `o_mate_${s.flags['orchard:class']}` : undefined;
}

/** A follow-up that only a lesson taken in person can open (S4: the week plan will not skip past it). */
export const lessonHasNews = (s: RunState, classmates: boolean) => !!s.flags['orchard:report'] && (!has(s, 'ack') || (s.flags['orchard:report'] !== 'more' && !s.flags['orchard:class']) || (waiting(s) && classmates));

/** What follows a lesson once a finding has been reported: the private word, then (another day) the question, then (another day) the mention. One at most. */
function afterLesson(s: RunState, classmates: string[]): string | undefined {
  const report = s.flags['orchard:report'] as string | undefined; if (!report) return undefined;
  if (!has(s, 'ack')) return 'o_lesson_ack';
  if (report === 'more') return undefined;   // there is nothing yet to mention
  const leave = s.flags['orchard:class'] as string | undefined;
  if (!leave) return `o_ask_class_${report}`;
  if (leave === 'no' || has(s, 'heard') || !classmates.length) return undefined;
  s.flags['orchard:heard'] = classmates.join(',');
  return `o_class_${leave}_${report}`;
}

export function installOrchard(teacherId: (s: RunState) => string | undefined, teacherHere: (s: RunState) => boolean, classmates: (s: RunState, hour: number) => string[]) {
  registerLookProvider('orchard', lookScene);
  registerPostAction('orchard', s => {
    settleLeave(s);
    // the mention counts as brought up once that conversation has opened
    if (actionInFlight()?.id === 'spatial_talk' && s.pending?.npc && s.pending.id.startsWith('o_mate_')) s.flags[`orchard:chat:${s.pending.npc}`] = true;
    if (actionInFlight()?.id === 'child_lessons' && isOpeningLife(s) && awakeningState(s)?.people.hero && !s.pending && s.location === CEREMONY_SITE.location && teacherHere(s)) {
      const scene = afterLesson(s, classmates(s, actionInFlight()!.began));
      if (scene) startEvent(s, scene, teacherId(s));
    }
  });
}
