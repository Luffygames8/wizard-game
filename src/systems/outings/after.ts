/**
 * What comes of things: one situation at a time, at most a new one each season, each arising only from what the hero did before, so two lives see different
 * ones. Nothing is timed out. Words and gains in src/data/outings/after.table.ts.
 */
import type { RunState } from '../../core';
import { AFTERS, type AfterKey } from '../../data/outings/after.table';
import type { OutingState } from './state';
import type { Opportunity } from './types';

/** how many different seasonal jobs make the town think of the hero as someone to ask */
const TRUSTED = 3;
const river = (o: OutingState) => Object.keys(o.after?.done ?? {}).some(k => k.startsWith('river_'));
/** the return visit comes first; one that is never made does not hold the rest up for ever */
const raced = (o: OutingState, turn: number) => o.otter?.step === 3 || (o.otter?.step === 2 && turn > (o.otter.at ?? turn) + 2);
const NEEDS: Record<AfterKey, (o: OutingState, turn: number) => boolean> = {
  river_holt: (o, t) => raced(o, t) && o.otter?.pick === 'holt',
  river_move: (o, t) => raced(o, t) && o.otter?.pick === 'move',
  river_flush: (o, t) => raced(o, t) && o.otter?.pick === 'flush',
  flood: river,
  buyer: o => !!o.carter?.done && o.carter.pick !== 'fee' && !!o.otter?.pick && o.otter.pick !== 'flush',
  apprentice: o => !!o.den.little && !!o.carter?.done && o.carter.pick !== 'fee',
  letter: o => o.after?.done.apprentice === '0',
  quarrel: o => o.town.seen.length >= TRUSTED,
};

/** The one in front of the hero now. The order is the order they arise when several are ready. */
export function current(s: RunState, o: OutingState): AfterKey | undefined {
  if (o.after?.last !== undefined && s.clock.turn <= o.after.last) return undefined;
  return (Object.keys(NEEDS) as AfterKey[]).find(k => !o.after?.done[k] && NEEDS[k](o, s.clock.turn));
}
export function afterLook(s: RunState, o: OutingState, spot: string): string | undefined {
  const k = current(s, o);
  return k && AFTERS[k].mark === spot ? `ou_after_${k}` : undefined;
}
export function afterRow(s: RunState, o: OutingState): Omit<Opportunity, 'place'> | undefined {
  const k = current(s, o); if (!k) return undefined;
  const a = AFTERS[k];
  const where = { mill_wall: 'Behind the mill', willow_bank: 'Over the bridge', waystation: 'The waystation on the east road', den: 'Under the willow', stone_west: 'The west road' }[a.mark] ?? 'Around town';
  return { id: 'after', kind: 'mystery', title: a.title, reward: 'It follows from what you did', where, state: 'open', hint: a.lead,
    ...(s.location === 'millbrook' ? { lead: a.lead, at: { map: a.map ?? 'millbrook', mark: a.mark } } : {}) };
}
