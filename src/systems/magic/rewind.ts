/**
 * Rewind (Time school utility tag "rewind"): undo the last action or event choice, once per in-game year.
 * Snapshots are kept in memory (not in the save, to keep saves small): after every action/choice, while the hero
 * has a usable rewind spell, the post-action hook stores the state; the previous snapshot is "the moment before".
 * Restoring also restores the RNG, so the same choice resolves the same way: the point is to choose differently.
 */
import type { RunState } from '../../core/state';
import { year } from '../../core/clock';
import { registerCarrier } from '../../core/commands';
import { ms, spellsWithTag } from './lib';

interface Snap { prev?: string; cur?: string }
const SNAPS = new WeakMap<RunState, Snap>();
/** A fight played from a command tape runs on a copy of the life: its undo point goes there and back. */
const carrySnap = (from: RunState, to: RunState) => { const m = SNAPS.get(from); if (m) SNAPS.set(to, { ...m }); };
export const carryRewind = () => registerCarrier(carrySnap);
const snap = (s: RunState) => { let m = SNAPS.get(s); if (!m) SNAPS.set(s, (m = {})); return m; };

export function rewindSnapshot(s: RunState) {
  if (!spellsWithTag(s, 'rewind').length) return;
  const m = snap(s);
  m.prev = m.cur;
  m.cur = JSON.stringify(s);
}
export function canRewind(s: RunState): true | string {
  if (ms(s).rewindYear === year(s)) return 'Time resists you; you have already rewound this year.';
  if (!snap(s).prev) return 'There is nothing to undo yet.';
  return true;
}
/** Restore the state from before the last action or choice. Returns false if impossible. */
export function rewind(s: RunState): boolean {
  if (canRewind(s) !== true) return false;
  const m = snap(s);
  const old = JSON.parse(m.prev!) as RunState;
  for (const k of Object.keys(s)) delete (s as unknown as Record<string, unknown>)[k];
  Object.assign(s, old);
  ms(s).rewindYear = year(s);
  m.prev = undefined; m.cur = undefined;
  return true;
}
