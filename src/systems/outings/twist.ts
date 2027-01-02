/**
 * The seasonal jobs do not play the same every time (words and results in data/outings/twist.table.ts). Which season brings a complication follows from the
 * seed and the turn alone, so a reload never changes it. Grown New Life heroes only. One solved does not come back; one muddled through may, two years on.
 */
import { ageYears, COMING_OF_AGE, isOpeningLife, tracks, type RunState } from '../../core';
import { TWISTS, type Way } from '../../data/outings/twist.table';

const twistFlag = (key: string) => `outing:heard:twist_${key}`;
const mix = (text: string) => { let h = 2166136261; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619); return h >>> 0; };
/** how long a muddle stays muddled before it can happen again */
const AGAIN = 8;

export function due(s: RunState, key: string): boolean {
  if (!isOpeningLife(s) || ageYears(s) < COMING_OF_AGE || !TWISTS.some(t => t.key === key)) return false;
  const seen = s.flags[twistFlag(key)];
  if (seen === true || (typeof seen === 'number' && s.clock.turn < seen + AGAIN)) return false;
  return mix(`${s.seed}:twist:${key}:${s.clock.turn}`) % 2 === 0;
}
/** the scene for this moment of a job: the plain one, or its complication */
export const twisted = (s: RunState, key: string, plain: string) => (due(s, key) ? `ou_twist_${key}` : plain);

/** does the hero have it in them? */
export function able(s: RunState, n: NonNullable<Way['needs']>): boolean {
  if (n.helped) return !!s.flags[`outing:helped:${n.helped}`];
  const mine = n.skill === 'bond' ? 'tamer' : n.skill;
  return Object.entries(tracks(s)).some(([key, t]) => (key === mine || t.system === mine) && t.rank >= 1);
}
export function settle(s: RunState, key: string, way: Way) { s.flags[twistFlag(key)] = way.solves ? true : s.clock.turn; }
