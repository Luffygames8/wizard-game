/**
 * People somebody has real history with (S16): a system that knows of some says so here, so that another may use the history without reaching into it.
 * Reading changes nothing and draws nothing.
 */
import type { RunState } from './state';

export interface Acquaintance { npc: string; how: string }
type Source = (s: RunState) => Acquaintance[];
const sources = new Map<string, Source>();
export function registerAcquaintance(id: string, fn: Source) { sources.set(id, fn); }
export function _resetAcquaintances() { sources.clear(); }
export const acquaintances = (s: RunState): Acquaintance[] => [...sources.keys()].sort().flatMap(k => sources.get(k)!(s));
