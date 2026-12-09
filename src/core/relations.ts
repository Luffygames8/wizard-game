import { RELATION_TIERS } from '../data/schemas';
import type { RunState, Relation } from './state';

export type RelTier = (typeof RELATION_TIERS)[number];
/** value -100..100 → tier. "stranger" is also the tier of anyone you've never met. */
const CUTS: [number, RelTier][] = [[-80, 'nemesis'], [-60, 'enemy'], [-40, 'rival'], [-20, 'disliked'], [-5, 'wary'], [5, 'stranger'], [20, 'acquaintance'], [40, 'friend'], [60, 'close_friend'], [80, 'confidant']];
export function relTierOf(value: number): RelTier {
  for (const [cut, tier] of CUTS) if (value <= cut) return tier;
  return 'sworn_ally';
}
export const tierIndex = (t: string) => RELATION_TIERS.indexOf(t as RelTier);
export function relation(s: RunState, npc: string): Relation {
  return (s.relations[npc] ??= { value: s.npcs[npc] ? 0 : 0, loyalty: 0, lastTurn: s.clock.turn, tags: [] });
}
export function addRel(s: RunState, npc: string, amount: number) {
  const r = relation(s, npc);
  r.value = Math.max(-100, Math.min(100, r.value + amount));
  r.lastTurn = s.clock.turn;
  return r.value;
}
