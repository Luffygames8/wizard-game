/** Season clock: 4 time slots per season (dawn/day/dusk/night), 4 seasons per year. */
import { SEASONS, TIMES } from '../data/schemas';
import { REG } from './registry';
import type { RunState } from './state';

export const SLOTS_PER_SEASON = 4;
export const START_SEASON = 0; // runs begin in spring

export const seasonName = (s: RunState) => SEASONS[(START_SEASON + s.clock.turn) % 4];
export const timeOfDay = (s: RunState) => TIMES[Math.min(3, s.clock.slot)];
export const year = (s: RunState) => s.clock.startYear + Math.floor((START_SEASON + s.clock.turn) / 4);
export const ageYears = (s: RunState) => Math.floor(s.hero.ageSeasons / 4);
export const slotsLeft = (s: RunState) => SLOTS_PER_SEASON - s.clock.slot;

/** Spend time. Every time the slot counter rolls over a season passes and all season hooks run. */
export function spendTime(s: RunState, slots: number) {
  if (slots <= 0) return;
  s.clock.slot += slots;
  while (s.clock.slot >= SLOTS_PER_SEASON && s.status !== 'ended') {
    s.clock.slot -= SLOTS_PER_SEASON;
    seasonTick(s);
  }
  if (s.status === 'ended') s.clock.slot = Math.min(s.clock.slot, SLOTS_PER_SEASON - 1);
}
/** End the season now, forfeiting remaining slots. */
export function endSeason(s: RunState) { spendTime(s, slotsLeft(s)); }

export function seasonTick(s: RunState) {
  s.clock.turn++;
  s.hero.ageSeasons++;
  // variety of distinct activities this season (read by the stagnation hook), then reset per-season caps
  s.stats._lastVariety = Object.keys(s.caps).filter(k => k.startsWith('act:')).length;
  s.caps = {};
  for (const h of REG.seasonHooks) { if (s.status === 'ended') break; h.fn(s); }
}
