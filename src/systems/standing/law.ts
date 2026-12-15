/** Infamy's teeth (§11, §3): guards arrest you; the arrest → trial → prison/execution flow is content (data/standing/law.content.ts). */
import { find, modded, rand, registerSeasonHook, type RunState } from '../../core';
import { st, m, curLoc, rankOrder, templesHere } from './state';
import { getPiety } from './meters';

export const ARREST_EVENT = 'standing_arrest';

/** Chance per season that the watch comes for you here (0..0.9). */
export function arrestChance(s: RunState): number {
  const inf = m(s, 'infamy');
  const fugitive = !!s.flags.fugitive;
  if (inf < 20 && !fugitive) return 0;
  const loc = curLoc(s);
  if (!loc || (loc.kind !== 'city' && loc.kind !== 'town')) return 0;
  if (rankOrder(s) >= 6) return 0;
  // sanctuary: a Devout worshipper in their god's temple cannot be taken
  if (templesHere(s).some(d => getPiety(s, d) >= 60)) return 0;
  let p = Math.max(0, inf - 15) / 250 + (fugitive ? 0.15 : 0);
  const rep = m(s, 'reputation', '$region');
  if (rep >= 70) p *= 0.5; else if (rep <= -50) p *= 1.5;
  p = modded(s, 'standing:arrest', p);
  return Math.max(0, Math.min(0.9, p));
}

function seasonLaw(s: RunState) {
  const S = st(s);
  if (s.flags.imprisoned || !find('event', ARREST_EVENT)) return;
  if (s.clock.turn - S.lastArrest < 2) return;
  if (s.pending?.id.startsWith('standing_') || s.queue.some(q => q.startsWith('standing_'))) return;
  const p = arrestChance(s);
  if (p <= 0 || rand(s) >= p) return;
  S.lastArrest = s.clock.turn;
  s.queue.push(ARREST_EVENT);
}

export function installLaw() { registerSeasonHook('standing:law', 570, seasonLaw); }
