/** Path-following state machine for tap-to-move. Pure: the driver feeds it step results and asks what to do next. */
import type { Facing, StepResult, TapPlan } from '../../systems/spatial';

export interface Follow {
  path: Facing[]; index: number; then?: Facing;
  phase: 'walking' | 'arrived' | 'aborted';
  /** why it stopped early */
  reason?: StepResult['kind'] | 'cancelled' | 'blocked-input';
}
export type FollowAction = { type: 'step'; dir: Facing } | { type: 'interact'; face?: Facing } | { type: 'stop' };

export const startFollow = (plan: TapPlan): Follow => ({ path: plan.path, index: 0, then: plan.then, phase: plan.path.length ? 'walking' : 'arrived' });

export function nextAction(f: Follow): FollowAction {
  if (f.phase === 'aborted') return { type: 'stop' };
  if (f.index < f.path.length) return { type: 'step', dir: f.path[f.index] };
  return { type: 'interact', face: f.then };
}

/** Feed the result of the step just taken. Anything but 'moved' ends the walk (the caller handles warps and gates itself). */
export function afterStep(f: Follow, result: StepResult['kind']): Follow {
  if (f.phase === 'aborted') return f;
  if (result !== 'moved') return { ...f, phase: 'aborted', reason: result };
  const index = f.index + 1;
  return { ...f, index, phase: index >= f.path.length ? 'arrived' : 'walking' };
}

/** Abort for a reason outside the walk: a new tap, a lock, or a modal opening. */
export function abortFollow(f: Follow, reason: Follow['reason'] = 'cancelled'): Follow {
  return f.phase === 'aborted' ? f : { ...f, phase: 'aborted', reason };
}
