/** A hero who has served the town is asked to teach one of its young, which is how a town life comes to have an heir (rule: systems/social/lineage.ts). */
import { ageYears, isOpeningLife, log, tracks, type RunState } from '../../core';
import type { OutingState } from './state';

export const ASKED_AT = 25, TURNS = 10;
const HOLLIS = 'hl_reeve_hollis';

/** someone living is already learning from the hero */
export const hasPupil = (s: RunState) => {
  const appr = (s.sys.social as { appr?: Record<string, { defected?: boolean }> } | undefined)?.appr ?? {};
  return Object.values(s.npcs).some(n => n.alive && n.mentor === 'hero' && !appr[n.id]?.defected);
};
/** an Expert needs no asking: they take apprentices the ordinary way */
const expert = (s: RunState) => Object.entries(tracks(s)).some(([k, t]) => t.rank >= (k === 'martial' ? 5 : 4) && (k.startsWith('school:') || ['martial', 'smith', 'smithing', 'alchemy', 'tamer'].includes(k)));
export const served = (o: OutingState) => o.round.n + o.basket.n + o.grown.work.n + o.town.seen.length >= TURNS || Object.values(o.train ?? {}).some(t => t.n >= 3);
export function askToTeach(s: RunState, o: OutingState) {
  if (s.flags['town:takes_pupil'] || s.status !== 'active' || s.location !== 'millbrook' || !isOpeningLife(s) || ageYears(s) < ASKED_AT || !served(o) || hasPupil(s) || expert(s)) return;
  s.flags['town:takes_pupil'] = true;
  log(s, 'A child in Millbrook has been asking whether you would teach them. The Reeve knows which one.', 'info');
}
