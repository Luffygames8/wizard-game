/**
 * P2B-1 "The Orchard Investigation" (opening-test lives only; docs/P2B1_SPEC.md). Saved state is plain `orchard:*` flags: what the hero was given, what they have seen and
 * what they last told the teacher. Nothing is drawn, rewarded or timed, and nobody but the teacher hears any of it.
 */
import { actionInFlight, isOpeningLife, registerLookProvider, registerPostAction, startEvent, type RunState } from '../../core';
import { awakeningState, CEREMONY_SITE } from '../awakening';

const has = (s: RunState, k: string) => !!s.flags[`orchard:${k}`];

/** What the teacher talks about once the hero has said yes. */
export function orchardScene(s: RunState): string {
  if (!has(s, 'materials')) return 'm_teach_accepted';
  const report = s.flags['orchard:report'] as string | undefined;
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

export function installOrchard(teacherId: (s: RunState) => string | undefined, teacherHere: (s: RunState) => boolean) {
  registerLookProvider('orchard', lookScene);
  // after a later lesson, one private word about the report, once
  registerPostAction('orchard', s => {
    if (actionInFlight()?.id === 'child_lessons' && isOpeningLife(s) && s.flags['orchard:report'] && !has(s, 'ack') && !s.pending && s.location === CEREMONY_SITE.location && teacherHere(s)) startEvent(s, 'o_lesson_ack', teacherId(s));
  });
}
