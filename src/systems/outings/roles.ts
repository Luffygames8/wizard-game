/** The settled years (src/data/outings/roles.table.ts): which case waits and who brings it, and where each work stands. State `s.sys.outings.roles`. */
import { ageYears, isOpeningLife, type RunState } from '../../core';
import { CASES, ROLE_AGE, WORKS, type Case, type Who, type Work } from '../../data/outings/roles.table';
import type { OutingState } from './state';

export const HOW_COIN = 60;
/** seasons between cases, and between one work opening and the next being put forward */
export const CASE_GAP = 2, WORK_GAP = 3;
export { ROLE_AGE };
export const settled = (s: RunState) => isOpeningLife(s) && ageYears(s) >= ROLE_AGE && Object.keys(s.flags).some(k => k.startsWith('outing:helped:'));
const here = (s: RunState, id: string) => !!s.npcs[id]?.alive && s.npcs[id].location === 'millbrook';
const ALL: readonly Who[] = ['hl_reeve_hollis', 'hl_miller_odo', 'hl_herbalist_wren', 'hl_tamer_bramble'];
/** whoever was to bring it, or failing them any of the others still about: nothing is lost with a person */
export const bringer = (s: RunState, who: Who) => (here(s, who) ? who : ALL.find(x => here(s, x)));

/** A case every other season, so they last: the first in order not yet heard whose earlier ruling (if it follows one) went that way. */
export function caseDue(s: RunState, o: OutingState): Case | undefined {
  if (!settled(s) || (o.roles?.at !== undefined && s.clock.turn < o.roles.at + CASE_GAP)) return undefined;
  const heard = o.roles?.cases ?? {};
  return CASES.find(c => !heard[c.id] && (!c.after || heard[c.after[0]] === c.after[1]));
}
export type Stage = 'plan' | 'build' | 'open';
/** The work in hand (or the next not yet built by anyone); a stage is ready the season after the last. */
export function workDue(s: RunState, o: OutingState): { work: Work; stage: Stage; ready: boolean } | undefined {
  if (!settled(s)) return undefined;
  const mine = o.roles?.work;
  const w = WORKS.find(x => x.id === mine?.id) ?? WORKS.find(x => !s.flags[`outing:work:${x.id}`]);
  if (!w) return undefined;
  const st = mine?.id === w.id ? mine : undefined;
  // a new work is not put forward until a few seasons after the last one opened
  return { work: w, stage: !st ? 'plan' : !st.how ? 'build' : 'open', ready: st ? st.at < s.clock.turn : o.roles?.built === undefined || s.clock.turn >= o.roles.built + WORK_GAP };
}
