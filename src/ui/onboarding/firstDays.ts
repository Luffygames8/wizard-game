/** The first days of a childhood: what to do next before anything is written in the Journal. */
import { actionView, ageYears, isOpeningLife, type RunState } from '../../core';
import { awakeningState } from '../../systems/awakening';

const offered = (s: RunState, id: string) => { try { return actionView(s, id).ok; } catch { return false; } };

/** Nothing once these steps are done, or once childhood is over. */
export function firstDaysGoal(s: RunState): string | undefined {
  if (!isOpeningLife(s) || s.status !== 'active' || ageYears(s) >= 16) return undefined;
  if (!awakeningState(s)?.people.hero) return awakeningState(s) ? 'You awaken at midnight. The ceremony is in the paved square.' : undefined;
  if (offered(s, 'opening_go_home')) return 'Go home and sleep until morning (in the Start menu).';
  if (!s.flags['morning:met']) return 'Meet your teacher at the schoolroom ("Go to" walks you there).';
  if (!s.flags['morning:lesson']) return 'Take a lesson: sit at your seat in the schoolroom in the morning.';
  return undefined;
}

