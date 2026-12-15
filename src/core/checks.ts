/**
 * Checks (§3): d20 + best source bonus + modifiers vs DC.
 *   crit    natural 20, or total ≥ DC + 10
 *   success total ≥ DC
 *   partial total ≥ DC − 4
 *   fail    otherwise; a natural 1 drops the result one tier
 */
import type { CheckDef, CheckSource } from '../data/schemas';
import { REG } from './registry';
import { d20, type RngHolder } from './rng';
import type { RunState, CheckTier } from './state';
import { modded } from './mods';

export const DC = { trivial: 8, easy: 14, hard: 18, heroic: 24, legendary: 30 } as const;

export function sourceBonus(s: RunState, src: CheckSource): number | null {
  const kind = Object.keys(src)[0];
  const p = REG.checkProviders.get(kind);
  return p ? p(s, src) : null;
}
/** Best bonus among the listed sources, plus check modifiers. Returns which source won (for the UI badge). */
export function checkBonus(s: RunState, check: CheckDef): { bonus: number; via: string } {
  let best = -Infinity, via = 'none';
  for (const src of check.using) {
    const b = sourceBonus(s, src);
    if (b !== null && b > best) { best = b; via = Object.entries(src).map(([k, v]) => (v === true ? k : `${k}:${v}`)).slice(0, 1)[0]; }
  }
  if (best === -Infinity) best = 0;
  const label = check.label ? `check:${check.label}` : 'check:*';
  return { bonus: Math.round(modded(s, label, best)), via };
}
export function tierFor(die: number, total: number, dc: number): CheckTier {
  const order: CheckTier[] = ['fail', 'partial', 'success', 'crit'];
  let i = die === 20 || total >= dc + 10 ? 3 : total >= dc ? 2 : total >= dc - 4 ? 1 : 0;
  if (die === 1) i = Math.max(0, i - 1);
  return order[i];
}
export function rollCheck(s: RunState & RngHolder, check: CheckDef) {
  const { bonus, via } = checkBonus(s, check);
  const die = d20(s);
  const tier = tierFor(die, die + bonus, check.dc);
  return { die, bonus, dc: check.dc, tier, via };
}
/** Exact probability of each tier (enumerates the 20 die faces). */
export function tierOdds(bonus: number, dc: number): Record<CheckTier, number> {
  const o: Record<CheckTier, number> = { crit: 0, success: 0, partial: 0, fail: 0 };
  for (let die = 1; die <= 20; die++) o[tierFor(die, die + bonus, dc)] += 0.05;
  return o;
}
export type OddsBand = 'certain' | 'likely' | 'even' | 'risky' | 'long shot';
export function band(p: number): OddsBand { return p >= 0.95 ? 'certain' : p >= 0.7 ? 'likely' : p >= 0.45 ? 'even' : p >= 0.2 ? 'risky' : 'long shot'; }
/** What the player sees. Default is a band; any odds revealer (Intellect, scouting, spells…) can grant exact odds. */
export function oddsView(s: RunState, check: CheckDef) {
  const { bonus, via } = checkBonus(s, check);
  const o = tierOdds(bonus, check.dc);
  const pSuccess = o.crit + o.success;
  let mode: 'exact' | 'band' = 'band';
  for (const r of REG.oddsRevealers) if (r(s, check) === 'exact') mode = 'exact';
  return { mode, pSuccess, odds: o, band: band(pSuccess), bonus, via, dc: check.dc, text: mode === 'exact' ? `${Math.round(pSuccess * 100)}%` : band(pSuccess) };
}
