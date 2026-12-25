/**
 * S1 reward accounting (opening-test lives in childhood only; docs/S1_SPEC.md). Every childhood session that pays (a lesson, a classmate activity) goes through here and nowhere else,
 * so no session is paid twice. State is `s.sys.childhood.ledger`: optional and created on first use, so older saves simply start counting (no save bump). Pure bookkeeping: no RNG.
 * A limit only stops the reward; nothing here refuses an action.
 */
import { addRel, calendar, gainCharXp, type RunState } from '../../core';

export const XP_PER_SESSION = 3;
export const XP_SESSIONS_PER_WEEK = 3;
export const XP_SEASON_CAP = 120;
/** Weekly factor for repeated practice of the same discipline: the fifth and later sessions of a week add nothing. */
export const PRACTICE_CURVE = [1, 0.75, 0.5, 0.25];
export const PRACTICE_SEASON_CAP = 10;
export const PRACTICE_SEASON_TOTAL = 16;
export const ATTR_PER_SEASON = 1;
/** The lesson of a season that gives intellect: (5 - schooling quality) x this. */
export const LESSONS_PER_ATTR = 8;
export const LESSON_BASE: Record<number, number> = { 1: 0.35, 2: 0.4, 3: 0.45 };
/** S3: a practice session is worth what a village lesson is. */
export const PRACTICE_BASE = 0.4;
/** S3: the sessions with one person at which they say what they have seen. */
export const RECOGNISED_AT = [3, 10];
export const REL_FIRST = 5;
export const REL_AGAIN = 1;
export const REL_SEASON_CAP = 25;
/** S2: routine time may raise a relationship to this and never past it (the resulting value). Authored scenes and events are not routine. */
export const REL_ROUTINE_MAX = 60;
/** S2: the old ordinary question of a townsperson pays at most once in this many seasons (the cooldown of the event it replaces). */
export const TALK_SEASONS = 6;

export interface Ledger {
  season: number; week: number;
  xp: number; weekXp: number;
  /** base credit (before talent and mentorship) this season, per discipline */
  base: Record<string, number>;
  weekPractice: Record<string, number>;
  lessons: number; attr: number;
  rel: Record<string, number>;
  /** never reset: activities already shared, the day each was last done, and the week (season:week) that last paid the repeat relationship */
  ever: string[]; done: Record<string, number>; relWeek: Record<string, string>;
}
type Holder = { ledger?: Ledger };

/** Seven-day periods counted from the first day of the season; the last, short one is a full week. */
export const weekOfSeason = (s: RunState) => Math.floor((calendar(s).dayOfSeason - 1) / 7);
const fresh = (): Ledger => ({ season: -1, week: -1, xp: 0, weekXp: 0, base: {}, weekPractice: {}, lessons: 0, attr: 0, rel: {}, ever: [], done: {}, relWeek: {} });

/** The ledger, rolled over to the current season and week. */
export function ledgerOf(s: RunState, childState: object): Ledger {
  const L = ((childState as Holder).ledger ??= fresh());
  if (L.season !== s.clock.turn) Object.assign(L, { season: s.clock.turn, week: -1, xp: 0, base: {}, lessons: 0, attr: 0, rel: {} });
  if (L.week !== weekOfSeason(s)) Object.assign(L, { week: weekOfSeason(s), weekXp: 0, weekPractice: {} });
  return L;
}

/** Character XP for one session: the only XP a counted session ever pays. Returns what was paid. */
export function sessionXp(s: RunState, L: Ledger): number {
  if (L.weekXp >= XP_SESSIONS_PER_WEEK || L.xp + XP_PER_SESSION > XP_SEASON_CAP) return 0;
  L.weekXp++; L.xp += XP_PER_SESSION;
  gainCharXp(s, XP_PER_SESSION, 'life');   // 'life' has weight 1: the amount lands as written
  return XP_PER_SESSION;
}
const tidy = (n: number) => Math.round(n * 10000) / 10000;
/** Base practice credit this session adds after the weekly factor and the season limits. Talent and mentorship are applied to this by the caller, once. */
export function practiceCredit(L: Ledger, discipline: string, base: number): number {
  const n = L.weekPractice[discipline] ?? 0; L.weekPractice[discipline] = n + 1;
  const used = L.base[discipline] ?? 0; const total = Object.values(L.base).reduce((a, b) => a + b, 0);
  const credit = Math.max(0, tidy(Math.min(base * (PRACTICE_CURVE[n] ?? 0), PRACTICE_SEASON_CAP - used, PRACTICE_SEASON_TOTAL - total)));
  if (credit > 0) L.base[discipline] = tidy(used + credit);
  return credit;
}
/** Routine relationship gain for a shared activity, within the season limit per person. Returns what was added. */
export function sharedTime(s: RunState, L: Ledger, npc: string, activity: string): number {
  const k = `${npc}:${activity}`; const week = `${L.season}:${L.week}`;
  const first = !L.ever.includes(k);
  const want = first ? REL_FIRST : L.relWeek[k] !== week ? REL_AGAIN : 0;
  if (first) L.ever.push(k);
  L.relWeek[k] = week;
  return routineGain(s, L, npc, want);
}
/** The one place a routine gain is added: the season limit per person, then the ceiling on the resulting value. It never lowers anything. */
export function routineGain(s: RunState, L: Ledger, npc: string, want: number): number {
  const gain = Math.max(0, Math.min(want, REL_SEASON_CAP - (L.rel[npc] ?? 0), REL_ROUTINE_MAX - (s.relations[npc]?.value ?? 0)));
  if (gain) { L.rel[npc] = (L.rel[npc] ?? 0) + gain; addRel(s, npc, gain); }
  // time together with nothing left to gain is still time together: without this a bond at the ceiling would count as neglected and drift down
  else if (s.relations[npc]) s.relations[npc].lastTurn = s.clock.turn;
  return gain;
}
