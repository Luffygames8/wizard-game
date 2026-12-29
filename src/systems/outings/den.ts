/**
 * The den under the willow: a place the hero and a classmate make their own. Six chapters that open with age (10, 11, 12, 13, 14, 16) and only by going there.
 * Nothing is lost by being late: an age only opens a chapter, it never closes one. Rules only; words in src/data/outings/den.content.ts.
 */
import { ageYears, COMING_OF_AGE, isOpeningLife, type RunState } from '../../core';
import type { DenKind, OutingState } from './state';
import type { Opportunity } from './types';

/** the age at which each next chapter opens, by chapters already done */
export const DEN_AGES = [10, 11, 12, 13, 14, COMING_OF_AGE] as const;
export const DEN_KEEPSAKE: Record<DenKind, string> = { watch: 'keepsake_den_glass', keep: 'keepsake_den_tin', make: 'keepsake_den_awl' };

/** the child of the hero's own age who is still in town, if there is one */
export const classmate = (s: RunState) => Object.keys(s.npcs).find(id => s.npcs[id].young && s.npcs[id].alive && s.npcs[id].location === 'millbrook');

export function denLook(s: RunState, o: OutingState, spot: string): string | undefined {
  const d = o.den, age = ageYears(s);
  if (spot === 'carved_tree') return d.step === 4 && age >= DEN_AGES[4] ? 'ou_den_names' : undefined;
  if (spot !== 'den' || !isOpeningLife(s)) return undefined;
  if (d.step === 6) return d.let && d.gift !== s.clock.turn ? 'ou_den_left' : undefined;
  if (d.step === 0 && age >= COMING_OF_AGE) return 'ou_den_found_grown';   // late is not lost
  if (age < DEN_AGES[d.step]) return undefined;
  return ['ou_den_found', d.sack ? 'ou_den_roof' : 'ou_den_leak', 'ou_den_small', `ou_den_flood`, undefined, `ou_den_last_${d.let ? 'in' : 'out'}`][d.step];
}

export const denAsk = (s: RunState, o: OutingState, npc: string) =>
  (npc === 'hl_miller_odo' && o.den.step === 1 && !o.den.sack && ageYears(s) >= DEN_AGES[1] ? { id: 'den_sack', label: 'Ask for old sacking', scene: 'ou_den_sack' } : undefined);

const NEXT = ['Look under the willow', 'The roof leaks: find something to cover it', 'Someone has been in', 'The river is coming up', 'Cut your names in the old beech', 'One last evening there'];

export function denRow(s: RunState, o: OutingState): Omit<Opportunity, 'place'> | undefined {
  const d = o.den, age = ageYears(s);
  // before it is found, a classmate's hints point to it, once the hero has started getting about
  if (!isOpeningLife(s) || (d.step === 0 && !s.sys.outings)) return undefined;
  const waiting = d.step < 6 && age < DEN_AGES[d.step];
  const gift = d.step === 6 && d.let && d.gift !== s.clock.turn;
  return { id: 'den', kind: 'mystery', title: d.step ? 'The den under the willow' : 'A hollow your classmate keeps hinting at',
    reward: d.step === 6 ? 'What the little ones leave' : 'A place of your own, and something to keep from it',
    where: d.step === 4 ? 'The old beech' : d.step === 1 && !d.sack && !waiting ? 'Odo’s stall' : 'Under the willow, over the bridge',
    state: d.step === 6 ? (gift ? 'open' : d.let ? 'waiting' : 'done') : waiting ? 'locked' : d.step ? 'active' : 'open',
    ...(waiting ? { requirement: 'Something will change there when you are older' } : {}),
    hint: d.step === 6 ? (d.let ? (gift ? 'There is something on the root' : 'It belongs to smaller people now') : 'You closed it up') : waiting ? 'Quiet for now' : d.step === 1 && d.sack ? 'Take the sacking to the den' : NEXT[d.step] };
}
