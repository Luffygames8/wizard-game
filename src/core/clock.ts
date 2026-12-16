/**
 * World calendar (roadmap §5.1). Time is one continuous clock with minute precision:
 *   clock.turn  = seasons elapsed since the run started
 *   clock.slot  = planning blocks used this season (4 per season: dawn/day/dusk/night)
 *   clock.minute = minutes elapsed inside the current block
 * The four blocks are a planning layer only: every action advances the calendar by a real duration in minutes,
 * and a block rolls over only when its minutes are used up. Absolute time is `totalMinutes(s)`.
 */
import { withActivity } from './activity';
import { SEASONS, TIMES } from '../data/schemas';
import { REG } from './registry';
import type { RunState } from './state';
import { syncMode } from './modes';

export const SLOTS_PER_SEASON = 4;
export const START_SEASON = 0; // runs begin in spring
export const MINUTE = 1, HOUR = 60, DAY = 24 * HOUR, WEEK = 7 * DAY;
export const DAYS_PER_SEASON = 90;
export const SEASON_MINUTES = DAYS_PER_SEASON * DAY;
/** One planning block = a quarter season (22.5 days). */
export const SLOT_MINUTES = SEASON_MINUTES / SLOTS_PER_SEASON;
export const YEAR_MINUTES = 4 * SEASON_MINUTES;

export const seasonName = (s: RunState) => SEASONS[(START_SEASON + s.clock.turn) % 4];
export const timeOfDay = (s: RunState) => TIMES[Math.min(3, s.clock.slot)];
export const year = (s: RunState) => s.clock.startYear + Math.floor((START_SEASON + s.clock.turn) / 4);
export const ageYears = (s: RunState) => Math.floor(s.hero.ageSeasons / 4);
export const slotsLeft = (s: RunState) => SLOTS_PER_SEASON - s.clock.slot;

/** Absolute minutes since the run started. Monotonic: never skips or repeats. */
export function totalMinutes(s: RunState) {
  return s.clock.turn * SEASON_MINUTES + s.clock.slot * SLOT_MINUTES + (s.clock.minute ?? 0);
}
/** Minutes elapsed in the current season. */
export const minuteOfSeason = (s: RunState) => s.clock.slot * SLOT_MINUTES + (s.clock.minute ?? 0);
/** Calendar breakdown of the current moment. */
export function calendar(s: RunState) {
  const m = minuteOfSeason(s);
  const dayOfSeason = Math.floor(m / DAY);
  const ofDay = m % DAY;
  return {
    year: year(s), season: seasonName(s), dayOfSeason: dayOfSeason + 1, week: Math.floor(dayOfSeason / 7) + 1,
    month: Math.floor(dayOfSeason / 30) + 1 + ((START_SEASON + s.clock.turn) % 4) * 3,
    hour: Math.floor(ofDay / HOUR), minute: ofDay % HOUR, block: timeOfDay(s),
  };
}
/** "Spring 1203, day 14, 09:30" */
export function formatTime(s: RunState) {
  const c = calendar(s);
  return `${c.season[0].toUpperCase()}${c.season.slice(1)} ${c.year}, day ${c.dayOfSeason}, ${String(c.hour).padStart(2, '0')}:${String(c.minute).padStart(2, '0')}`;
}
/** Days on foot per unit of road distance between connected places. */
export const TRAVEL_DAYS_PER_STEP = 6;
/** Journey time for a road distance; `speed` 1 = on foot, 4 = flying mount. */
export const travelMinutes = (distance: number, speed = 1) => Math.max(HOUR, Math.round((Math.max(0, distance) * TRAVEL_DAYS_PER_STEP * DAY) / speed));
/** Human duration: "45 min", "3 h", "4 days", "2 seasons". */
export function formatDuration(min: number) {
  min = Math.round(min);
  if (min < HOUR) return `${Math.round(min)} min`;
  if (min < DAY) { const h = Math.floor(min / HOUR), r = Math.round(min - h * HOUR); return r ? `${h} h ${r} min` : `${h} h`; }
  if (min < SEASON_MINUTES) return `${Math.round(min / DAY)} day${Math.round(min / DAY) === 1 ? '' : 's'}`;
  return `${+(min / SEASON_MINUTES).toFixed(1)} season(s)`;
}

/**
 * One vocabulary for how long something takes. Anything new declares its length with this (or plain `minutes`), never in "slots":
 * the 22.5-day planning block is being retired (docs/CALENDAR_EVALUATION.md). Only whole fields are summed.
 */
export interface Duration { minutes?: number; hours?: number; days?: number; weeks?: number; seasons?: number }
export const durationMinutes = (d: Duration) =>
  Math.max(0, Math.round((d.minutes ?? 0) + (d.hours ?? 0) * HOUR + (d.days ?? 0) * DAY + (d.weeks ?? 0) * WEEK + (d.seasons ?? 0) * SEASON_MINUTES));
/** Minutes until the clock next reads `hour`:00 (a full day if it already does). Pure: reads the clock only. */
export function minutesUntilHour(s: RunState, hour: number): number {
  const c = calendar(s);
  let m = hour * HOUR - (c.hour * HOUR + c.minute);
  if (m <= 0) m += DAY;
  return m;
}

/**
 * Advance the calendar by `minutes`. Every block boundary crossed is counted once; every season boundary crossed
 * runs all season hooks once.
 */
export function advanceMinutes(s: RunState, minutes: number) {
  if (!(minutes > 0)) return;
  minutes = Math.round(minutes);
  s.clock.minute ??= 0;
  while (minutes > 0 && s.status !== 'ended') {
    const room = SLOT_MINUTES - s.clock.minute;
    const step = Math.min(room, minutes);
    s.clock.minute += step; minutes -= step;
    if (s.clock.minute >= SLOT_MINUTES) {
      s.clock.minute = 0; s.clock.slot++;
      if (s.clock.slot >= SLOTS_PER_SEASON) { s.clock.slot = 0; seasonTick(s); }
    }
  }
  if (s.status === 'ended') s.clock.slot = Math.min(s.clock.slot, SLOTS_PER_SEASON - 1);
}
/** Spend whole planning blocks (legacy unit: 1 slot = SLOT_MINUTES). */
export function spendTime(s: RunState, slots: number) { if (slots > 0) advanceMinutes(s, slots * SLOT_MINUTES); }
/** End the season now, forfeiting the rest of it. */
export function endSeason(s: RunState) { advanceMinutes(s, SEASON_MINUTES - minuteOfSeason(s)); }

export function seasonTick(s: RunState) {
  s.clock.turn++;
  s.hero.ageSeasons++;
  s.caps = {};
  // ageing, upkeep and income are not entries; milestones that fall out of the season (a rank, a title) still are
  withActivity(s, { kind: 'season', id: 'season' }, () => { for (const h of REG.seasonHooks) { if (s.status === 'ended') break; h.fn(s); } });
  syncMode(s); // breaks, leave and coming of age change the mode with the calendar
}
