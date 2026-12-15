/** Private state and shared helpers for the standing system (§11, §12, §15). */
import { find, getMeter, setMeter, meterDef, sys, type RunState } from '../../core';

export const SYS = 'standing';
export type ObligationKind = 'levy' | 'court' | 'petitions';
export interface Obligation { kind: ObligationKind; due: number; created: number }
export interface StandingState {
  /** feat id -> turn granted */
  feats: Record<string, number>;
  /** title id -> turn earned (every title ever earned) */
  titles: Record<string, number>;
  /** track -> active (highest) title id */
  held: Record<string, string>;
  obligation?: Obligation;
  nextObligation: number;
  /** obligations missed in a row (3 → stripped of one rank) */
  missed: number;
  /** turn of last gala (covers Prestige upkeep for that season) */
  galaTurn: number;
  /** highest social class allowed to auto-rise to (set by living modestly); undefined = no cap */
  lifestyleCap?: number;
  lastArrest: number;
  lastWar: number;
  lastMobilize: number;
  /** last season-tick summary for the UI */
  ledger: Record<string, number>;
}
export const st = (s: RunState) => sys<StandingState>(s, SYS, () => ({
  feats: {}, titles: {}, held: {}, nextObligation: 0, missed: 0, galaTurn: -99, lastArrest: -99, lastWar: -99, lastMobilize: -99, ledger: {},
}));

export const TIERS = ['minor', 'notable', 'great', 'legendary'] as const;
export type FeatTier = (typeof TIERS)[number];
export const FEAT_FAME: Record<FeatTier, number> = { minor: 5, notable: 15, great: 40, legendary: 100 };

/** Noble rank order (0 Commoner … 6 Monarch). */
export const rankOrder = (s: RunState) => (find('meter', 'noble_rank') ? Math.round(getMeter(s, 'noble_rank')) : 0);
/** Resolve a noble rank id (content id, or ladder label) to its order; -1 if unknown. */
export function orderOfRank(id: string): number {
  const r = find('nobleRank', id);
  if (r) return r.order;
  const ladder = find('meter', 'noble_rank')?.ladder ?? [];
  return ladder.findIndex(l => l.toLowerCase() === id.toLowerCase());
}
export const rankByOrder = (order: number) => {
  for (const id of ['commoner', 'knight', 'baron', 'count', 'duke', 'royal', 'monarch']) { const r = find('nobleRank', id); if (r?.order === order) return r; }
  return undefined;
};
export const socialClass = (s: RunState) => (find('meter', 'social_class') ? Math.round(getMeter(s, 'social_class')) : 2);
export const m = (s: RunState, id: string, key?: string) => (find('meter', id) ? getMeter(s, id, key) : 0);
/** Lower a meter but never below its minimum (safe for spendable meters). */
export function drain(s: RunState, id: string, amount: number, key?: string) {
  if (!find('meter', id)) return 0;
  const before = getMeter(s, id, key);
  setMeter(s, id, Math.max(meterDef(id).min, before - amount), key);
  return before - getMeter(s, id, key);
}
export const curLoc = (s: RunState) => find('location', s.location);
export const hasService = (s: RunState, svc: string) => !!curLoc(s)?.services.some(x => x === svc || x.startsWith(`${svc}:`));
/** Deities whose temple is here (services "temple:<deity>"). */
export const templesHere = (s: RunState) => (curLoc(s)?.services ?? []).filter(x => x.startsWith('temple:')).map(x => x.slice(7));
export const regionKey = (s: RunState) => curLoc(s)?.region ?? 'none';
