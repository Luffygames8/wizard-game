/**
 * Scoring the World Awakening Assessment (docs/S10_SPEC.md). Innate talent is never read: it has already shaped how fast practice grew, and nothing else of it may show.
 * The player is only ever shown letters and a place, never a score or a tally.
 */
import { sourceBonus, withDerivedRng, rint, type RunState } from '../../core';

export const SKILLS = ['research', 'magic', 'alchemy', 'martial', 'smithing', 'bond', 'faith', 'exploration'] as const;
export type Skill = (typeof SKILLS)[number];
export const APPROACHES = { steady: [4, 8], careful: [2, 10], ambitious: [0, 12] } as const;
export type Approach = keyof typeof APPROACHES;
export const LETTERS = ['F', 'E', 'D', 'C', 'B', 'A', 'S'] as const;
export type Letter = (typeof LETTERS)[number];
const FLOORS: [number, Letter][] = [[78, 'S'], [64, 'A'], [50, 'B'], [36, 'C'], [22, 'D'], [10, 'E'], [0, 'F']];
export const letterFor = (score: number): Letter => FLOORS.find(([n]) => score >= n)![1];

const ATTR: Record<Skill, string> = { research: 'intellect', magic: 'intellect', alchemy: 'intellect', martial: 'might', smithing: 'might', bond: 'charisma', faith: 'willpower', exploration: 'agility' };
/** trained ranks count for those who have them (grown candidates); practice counts for everyone */
const TRAINED: Partial<Record<Skill, object>> = { magic: { school: '*' }, martial: { martial: true }, alchemy: { alchemy: true }, smithing: { smithing: true }, bond: { tamer: true } };
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

export function skillScore(s: RunState, d: Skill, sitting: number, approach: Approach): number {
  const practice = (s.sys.childhood as { practice?: Record<string, number> } | undefined)?.practice?.[d] ?? 0;
  const bonus = TRAINED[d] ? sourceBonus(s, TRAINED[d] as never) ?? 0 : 0;
  const evidence = Math.max(50 * (1 - Math.exp(-practice / 160)), clamp(3 * bonus, 0, 50));
  const attr = clamp(2 * (((s.hero.attrs as Record<string, number>)[ATTR[d]] ?? 0) - 3), 0, 30);
  const form = withDerivedRng(s, `assess:${sitting}:${d}:${approach}`, () => rint(s, ...(APPROACHES[approach] as unknown as [number, number])));
  return clamp(Math.round(evidence + attr + form), 0, 100);
}
/** Best counts most; breadth counts too. */
export function composite(scores: number[]): number {
  const [a = 0, b = 0, c = 0] = [...scores].sort((x, y) => y - x);
  return Math.round((0.5 * a + 0.3 * b + 0.2 * c) * 10) / 10;
}

const erf = (x: number) => {
  const t = 1 / (1 + 0.3275911 * Math.abs(x));
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return x >= 0 ? y : -y;
};
/**
 * The rest of the world's cohort, as a distribution rather than a list: its size is fixed for the world and year, and it improves as the cohort grows older.
 * Equal composites share a place.
 */
export function standing(s: RunState, cohortYear: number, yearsSince: number, score: number): { place: number; of: number } {
  const of = withDerivedRng(s, `assess:field:${cohortYear}`, () => rint(s, 40000, 60000));
  const mean = Math.min(24, 12 + 4 * yearsSince), sd = 11;
  const below = 0.5 * (1 + erf((score - mean) / (sd * Math.SQRT2)));
  return { place: clamp(1 + Math.floor(of * (1 - below)), 1, of), of };
}
