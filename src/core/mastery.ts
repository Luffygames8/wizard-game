/**
 * S17 (docs/S17_SPEC.md): talent, dedication and exceptional mastery, for opening-test lives only. Ordinary lives never come here: every function
 * either says so itself or is called behind `isOpeningLife`.
 * Private run state (`s.sys.mastery`), made only when first needed. A successor starts with none.
 */
import { character, DISCIPLINES, TALENT_MULT } from './character';
import { ageYears } from './clock';
import { isOpeningLife } from './opening';
import { registerDeed, type Deed } from './deeds';
import { tierFor, tierOdds } from './checks';
import { chance, fork, pick, rand, rint, withDerivedRng } from './rng';
import { log, sys, type CheckTier, type RunState } from './state';

export interface MasteryState {
  v: 1;
  /** track -> seasons with real practice; `last` marks the season already counted */
  seasons: Record<string, number>;
  last: Record<string, number>;
  /** track -> failed trials at the threshold being attempted */
  tries: Record<string, { rank: number; n: number }>;
  /** discipline -> difficulties of extraordinary work already learned from */
  feats: Record<string, number[]>;
  /** S17.1: difficulties of work finished for others and not yet offered as proof of a breakthrough, by discipline */
  shown?: Record<string, Record<string, number>>; bonded?: string[];
  /** seasons of real practice in a late-blooming discipline after it opened, and whether it has been found */
  after?: number;
  afterTurn?: number;
  told?: true;
}
const fresh = (): MasteryState => ({ v: 1, seasons: {}, last: {}, tries: {}, feats: {} });
export const masteryOf = (s: RunState) => s.sys.mastery as MasteryState | undefined;
const st = (s: RunState) => sys<MasteryState>(s, 'mastery', fresh);

/** Check points by talent tier at full maturity: at even odds about 2, 5, 9, 15, 23 and 35 per cent more success. */
export const APTITUDE_POINTS = [0, 0.2, 0.5, 0.9, 1.5, 2.3, 3.5];
export const DEDICATION = 0.25;
export const DEDICATION_SEASONS = 80;
/** raw XP in a season that makes it a season of real practice */
export const PRACTICE = 20;
const BLOOM_CHANCE = 0.08, BLOOM_FOUND_AFTER = 8;
const quantise = (x: number) => Math.round(x * 1e6) / 1e6;

/**
 * The one late-blooming discipline of a life, if it has one: drawn from the life's seed alone, so it is the same on every reload and costs the run
 * no randomness. Never stored and never shown.
 */
export function bloomOf(s: RunState): { discipline: string; age: number } | undefined {
  const born = s.hero.char?.talent;
  if (!born) return undefined;
  const r = { seed: s.seed, rng: 0 };
  return withDerivedRng(r, 'mastery:bloom', () => {
    if (!chance(r, BLOOM_CHANCE)) return undefined;
    const open = DISCIPLINES.filter(d => (born[d] ?? 0) < TALENT_MULT.length - 1);
    return open.length ? { discipline: pick(r, open), age: rint(r, 25, 45) } : undefined;
  });
}
const ageOf = (s: RunState) => Math.floor(s.hero.ageSeasons / 4);
/** The talent that now applies: the one born with, or one tier more once a late bloom has come. */
export function aptitudeOf(s: RunState, discipline: string): number {
  const born = s.hero.char?.talent[discipline] ?? 0;
  if (!isOpeningLife(s)) return born;
  const b = bloomOf(s);
  return b && b.discipline === discipline && ageOf(s) >= b.age ? Math.min(TALENT_MULT.length - 1, born + 1) : born;
}

/** Extra learning from long practice, on completed seasons only, so that it never changes in the middle of one. */
export function dedication(s: RunState, key: string): number {
  const M = masteryOf(s); if (!M) return 0;
  const done = (M.seasons[key] ?? 0) - (M.last[key] === s.clock.turn ? 1 : 0);
  return DEDICATION * Math.min(1, done / DEDICATION_SEASONS);
}
/** Count practice as it was done, before talent or any limit: a season spent at the work counts even when nothing more could be learned from it. */
export function practised(s: RunState, key: string, discipline: string | undefined, raw: number) {
  if (raw <= 0) return;
  const k = `practice:${key}`, before = s.caps[k] ?? 0;
  s.caps[k] = quantise(before + raw);
  if (before >= PRACTICE || s.caps[k] < PRACTICE) return;
  const M = st(s);
  M.seasons[key] = (M.seasons[key] ?? 0) + 1; M.last[key] = s.clock.turn;
  const b = bloomOf(s);
  if (M.told || !b || b.discipline !== discipline || ageOf(s) < b.age || M.afterTurn === s.clock.turn) return;
  // several tracks of one craft practised in a season are still one season
  M.after = (M.after ?? 0) + 1; M.afterTurn = s.clock.turn;
  if (M.after < BLOOM_FOUND_AFTER) return;
  M.told = true;
  log(s, `Something in your ${discipline} has opened that was not there before. There is more in you than you thought.`, 'gold');
}

/**
 * The season limit: everything counts up to `cap`, and beyond it each further piece counts for less, never passing cap + 0.3 × talent × cap.
 * Worked from the season's running total, so doing the same practice in smaller pieces earns exactly the same.
 */
export function seasonCurve(total: number, cap: number, talent: number): number {
  if (total <= cap) return total;
  const h = 0.3 * talent * cap;
  return h > 0 ? cap + h * (1 - Math.exp(-(total - cap) / h)) : cap;
}
/** For measurement only (the career simulator): practice offered to the season limit, and what it let through. */
let observer: ((capKey: string, offered: number, earned: number) => void) | undefined;
export const observeSeasonLimit = (fn: typeof observer) => { observer = fn; };
export function softGain(s: RunState, capKey: string, amount: number, cap: number, talent: number): number {
  const k = `xp:${capKey}`, before = s.caps[k] ?? 0, after = quantise(before + Math.max(0, amount));
  s.caps[k] = after;
  observer?.(capKey, after - before, seasonCurve(after, cap, talent) - seasonCurve(before, cap, talent));
  return Math.round(seasonCurve(after, cap, talent)) - Math.round(seasonCurve(before, cap, talent));
}

/** A professional roll: whose talent, on which track, at what rank of what top rank. */
export interface Pro { discipline: string; key: string; rank: number; top: number; trial?: boolean }
const maturity = (rank: number, top: number) => Math.min(1, Math.max(0, rank) / Math.max(1, 0.6 * top));
const insight = (s: RunState, discipline: string) => Math.min(1, 0.5 * (masteryOf(s)?.feats[discipline]?.length ?? 0));
const knowledge = (s: RunState, p: Pro) => { const t = p.trial ? masteryOf(s)?.tries[p.key] : undefined; return t && t.rank === p.rank ? t.n : 0; };
const extra = (s: RunState, p: Pro, tier: number) => APTITUDE_POINTS[tier] * maturity(p.rank, p.top) + insight(s, p.discipline) + knowledge(s, p);
/** What aided hands make of a roll. A critical result is judged on the unaided total: aptitude saves work, it does not multiply masterpieces. */
const aided = (die: number, total: number, dc: number, points: number): CheckTier => {
  const plain = tierFor(die, total, dc);
  if (plain === 'crit' || !points) return plain;
  const helped = tierFor(die, total + points, dc);
  return helped === 'crit' ? 'success' : helped;
};
export function proTier(s: RunState, die: number, bonus: number, dc: number, p: Pro): CheckTier {
  if (!isOpeningLife(s)) return tierFor(die, die + bonus, dc);
  const x = extra(s, p, aptitudeOf(s, p.discipline)), whole = Math.floor(x);
  // the fraction is drawn from a fork of the saved random position: the same after a reload, and nothing else moves
  const points = whole + (x > whole && rand(fork(s, 'mastery:aptitude')) < x - whole ? 1 : 0);
  return aided(die, die + bonus, dc, points);
}
/** The odds a person could know: their talent as born, and only once they know it. */
export function proOdds(s: RunState, bonus: number, dc: number, p: Pro): Record<CheckTier, number> {
  if (!isOpeningLife(s)) return tierOdds(bonus, dc);
  const c = character(s), x = extra(s, p, c.talentKnown.includes(p.discipline) ? c.talent[p.discipline] ?? 0 : 0), whole = Math.floor(x), frac = x - whole;
  const out: Record<CheckTier, number> = { crit: 0, success: 0, partial: 0, fail: 0 };
  for (const [points, w] of [[whole, 1 - frac], [whole + 1, frac]]) if (w > 0) for (let die = 1; die <= 20; die++) out[aided(die, die + bonus, dc, points)] += 0.05 * w;
  return out;
}

/** A trial failed teaches; a trial passed closes the lesson. */
export function trialResult(s: RunState, key: string, rank: number, success: boolean) {
  if (!isOpeningLife(s)) return;
  if (success) { if (masteryOf(s)?.tries[key]) delete st(s).tries[key]; return; }
  const M = st(s), had = M.tries[key];
  M.tries[key] = { rank, n: Math.min(3, (had && had.rank === rank ? had.n : 0) + 1) };
}

const CRAFT_DISCIPLINE: Record<string, string> = { smithing: 'smithing', beasts: 'bond', research: 'research', martial: 'martial', magic: 'magic', alchemy: 'alchemy', faith: 'faith' };
// ---------------------------------------------------------------- S17.1: work already done for others, offered as proof
/**
 * Proof for a rank is two DIFFERENT demanding jobs (the same client work done again proves nothing new), each used once. Ranks 6 and above
 * need one of the two to be of the hardest kind.
 */
export const PROOF_PIECES = 2;
export const proofDiff = (rank: number) => Math.min(4, Math.max(3, rank - 1));
export function workShown(s: RunState, craft: string, job: string, diff: number) {
  const d = CRAFT_DISCIPLINE[craft];
  if (!isOpeningLife(s) || !d || diff < 3) return;
  const mine = ((st(s).shown ??= {})[d] ??= {});
  mine[job] = Math.min(6, Math.max(mine[job] ?? 0, diff));
}
/** The two jobs that would be offered for this rank (the least that will do, so the best are kept), or nothing. */
function proofFor(s: RunState, discipline: string, rank: number): string[] | undefined {
  const fit = Object.entries(masteryOf(s)?.shown?.[discipline] ?? {}).filter(([, v]) => v >= proofDiff(rank)).sort((a, b) => a[1] - b[1] || (a[0] < b[0] ? -1 : 1));
  if (fit.length < PROOF_PIECES) return undefined;
  if (rank < 6) return fit.slice(0, PROOF_PIECES).map(x => x[0]);
  const hard = fit.find(x => x[1] >= 5);
  return hard ? [hard[0], fit.find(x => x[0] !== hard[0])![0]] : undefined;
}
export const hasWork = (s: RunState, discipline: string, rank: number) => !!proofFor(s, discipline, rank);
export function useWork(s: RunState, discipline: string, rank: number) {
  for (const job of proofFor(s, discipline, rank) ?? []) delete st(s).shown![discipline][job];
}
/** A companion brought to the deepest trust is something shown: once for each animal and each kind, by a grown keeper, and it is theirs alone. */
export function firstBond(s: RunState, uid: string, species: string): boolean {
  if (!isOpeningLife(s) || ageYears(s) < 16) return false;
  const seen = masteryOf(s)?.bonded ?? [];
  if (seen.includes(uid) || seen.includes(species)) return false;
  (st(s).bonded ??= []).push(uid, species);
  return true;
}

/** Extraordinary work teaches what no curriculum does: once for each of the two highest difficulties. */
export function insightFrom(s: RunState, craft: string, diff: number) {
  const d = CRAFT_DISCIPLINE[craft];
  if (!isOpeningLife(s) || !d || diff < 5) return;
  const key = Math.min(6, diff);
  if (masteryOf(s)?.feats[d]?.includes(key)) return;
  (st(s).feats[d] ??= []).push(key);
  log(s, 'Work like that teaches what nobody could have taught you.', 'good');
}
export function installMastery() {
  // an examination or a written exercise is not the work itself
  registerDeed('core:mastery', (s: RunState, x: Deed) => { if (x.kind !== 'exam' && x.kind !== 'treatise') insightFrom(s, x.craft, x.diff); });
}
