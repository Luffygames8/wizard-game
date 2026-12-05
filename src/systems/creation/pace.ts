/**
 * Pacing estimates for power systems (Phase 4 balance + tests). Not used at runtime by the engine.
 * "Focused" pace = each regular source used once per season at its nominal xp (capped);
 * "maxed" pace = every regular source at its season cap every season (impossible in 4 slots: a lower bound).
 * One-time sources (tome, manual) are excluded.
 */
import type { PowerSystemDef } from '../../data/schemas';

export const ONE_TIME_SOURCES = ['tome', 'manual'];
const regular = (ps: PowerSystemDef) => ps.sources.filter(x => !ONE_TIME_SOURCES.includes(x.id));
export const focusedPerSeason = (ps: PowerSystemDef) => regular(ps).reduce((a, x) => a + Math.min(x.xp, x.seasonCap), 0);
export const maxedPerSeason = (ps: PowerSystemDef) => regular(ps).reduce((a, x) => a + x.seasonCap, 0);

/** XP needed to go from rank `from` to rank `to` (same rounding as core xpToNext). */
export function xpBetween(ps: PowerSystemDef, from: number, to: number, mult = 1): number {
  let total = 0;
  for (let r = from; r < to; r++) total += Math.round(ps.xpBase * (ps.rankCurve[Math.min(r, ps.rankCurve.length - 1)] ?? 1) * mult);
  return total;
}
export function seasonsFor(ps: PowerSystemDef, xp: number) {
  return { focused: xp / focusedPerSeason(ps), maxed: xp / maxedPerSeason(ps) };
}
/** Magic tier multipliers from §5 (T1 ×1 … T5 ×7). Magic (B) owns them at runtime; mirrored here for pacing. */
export const TIER_MULT = [0, 1, 1.6, 2.5, 4, 7];
