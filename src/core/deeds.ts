/**
 * Work brought off (S15). A system that resolves a piece of work says so here; whoever keeps a record of what somebody has shown they can do listens.
 * A deed changes nothing by itself and draws no randomness: with no listener, a life is byte for byte the same.
 */
import type { RunState } from './state';

/** `diff` is how hard the thing was, 0 (routine) to 6 (the work of a lifetime). */
export interface Deed { craft: string; kind: string; diff: number; npc?: string }
type Listener = (s: RunState, d: Deed) => void;
const listeners = new Map<string, Listener>();
export function registerDeed(id: string, fn: Listener) { listeners.set(id, fn); }
export function _resetDeeds() { listeners.clear(); }
export function deed(s: RunState, d: Deed) {
  const diff = Math.max(0, Math.min(6, Math.round(d.diff)));
  for (const fn of listeners.values()) fn(s, { ...d, diff });
}
