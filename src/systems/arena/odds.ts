/**
 * Arena odds (§19.1). Pure math, no RunState.
 *
 *   TRUE probability   p    — from both sides' stats plus a hidden per-bout "form" roll.
 *   HOUSE estimate     p̂    — p blurred by uniform noise in log-odds space (the bookmaker is good, not perfect).
 *   POSTED odds             — decimal odds 1 / (p̂ · (1 + margin(p̂))), rounded DOWN to the cent.
 *
 * margin grows for longshots (favourite–longshot bias), so a blind bettor loses on every kind of pick.
 * A bettor who knows p exactly can find the few lines where p̂ underrates a side; the noise is small enough
 * that this edge averages only a few percent (proved by simulation in arena.test.ts).
 */
import { rand, type RngHolder } from '../../core/rng';
import { clamp, type Bout, type BoutType, type Method, type Side } from './state';

export const HOUSE = {
  /** base overround and extra margin per unit of (1 − p̂) */
  base: 0.05, longshot: 0.08,
  /** half-width of the house's log-odds error */
  noise: 0.22,
  /** method and upset-special markets carry heavier margins */
  methodMargin: 0.15, upsetMargin: 0.2,
  /** hidden per-side form: ± this fraction of rating */
  form: 0.08,
};

export const rating = (st: Side['stats']) => st.atk + st.def * 0.7 + st.spd * 0.5 + st.hp * 0.15;
const logit = (p: number) => Math.log(p / (1 - p));
const sigmoid = (x: number) => 1 / (1 + Math.exp(-x));

/** Probability that a side with rating rA beats one with rating rB. */
export function winProb(rA: number, rB: number) {
  const k = Math.max(1, 0.15 * (rA + rB) / 2);
  return clamp(sigmoid((rA - rB) / k), 0.04, 0.96);
}
export const margin = (pHat: number) => HOUSE.base + HOUSE.longshot * (1 - pHat);
/** Decimal odds for an outcome the house believes has probability q, with margin m. Rounded down (house rounding). */
export const decimalOdds = (q: number, m: number) => Math.max(1.01, Math.floor(100 / (q * (1 + m))) / 100);

/** How each bout type tends to end (posted = house base; true = base with a small hidden wobble). */
export const METHOD_BASE: Record<BoutType, Record<Method, number>> = {
  duel: { ko: 0.35, yield: 0.65, death: 0 },
  team: { ko: 0.5, yield: 0.5, death: 0 },
  pit: { ko: 0.6, yield: 0.25, death: 0.15 },
  champion: { ko: 0.45, yield: 0.5, death: 0.05 },
  death: { ko: 0.2, yield: 0, death: 0.8 },
  exhibition: { ko: 0.3, yield: 0.7, death: 0 },
  special: { ko: 0.4, yield: 0.5, death: 0.1 },
};

/** Price a bout: true p (with form), house estimate, posted lines, method markets, upset special. */
export function priceBout(h: RngHolder, i: number, type: BoutType, bracket: Bout['bracket'], a: Side, b: Side, name: string, event?: string): Bout {
  const fa = 1 + (rand(h) * 2 - 1) * HOUSE.form, fb = 1 + (rand(h) * 2 - 1) * HOUSE.form;
  const p = winProb(rating(a.stats) * fa, rating(b.stats) * fb);
  const pHat = clamp(sigmoid(logit(p) + (rand(h) * 2 - 1) * HOUSE.noise), 0.03, 0.97);
  const base = METHOD_BASE[type];
  const wob: Record<Method, number> = { ko: 0, yield: 0, death: 0 };
  let tot = 0;
  for (const m of ['ko', 'yield', 'death'] as Method[]) { wob[m] = base[m] * (1 + (rand(h) - 0.5) * 0.08); tot += wob[m]; }
  for (const m of ['ko', 'yield', 'death'] as Method[]) wob[m] /= tot;
  const methodOdds: Record<Method, number> = { ko: 0, yield: 0, death: 0 };
  for (const m of ['ko', 'yield', 'death'] as Method[]) if (base[m] > 0) methodOdds[m] = decimalOdds(base[m], HOUSE.methodMargin);
  const dog: 'a' | 'b' = pHat < 0.5 ? 'a' : 'b';
  const pDog = dog === 'a' ? pHat : 1 - pHat;
  return {
    i, type, bracket, event, name, a, b, p, pHat,
    odds: { a: decimalOdds(pHat, margin(pHat)), b: decimalOdds(1 - pHat, margin(1 - pHat)) },
    methodTrue: wob, methodOdds,
    upset: { side: dog, odds: base.ko > 0 ? decimalOdds(pDog * base.ko, HOUSE.upsetMargin) : 0 },
    seed: (rand(h) * 4294967296) | 0,
  };
}

/** Win probability of side A after any fixing. */
export function effectiveP(b: Bout) {
  if (!b.fix) return b.p;
  const f = b.fix.kind === 'bribe' ? 0.2 : 0.35;
  return b.fix.side === 'a' ? b.p * f : 1 - (1 - b.p) * f;
}
/** Deterministic resolution from the bout's own seed (fixing shifts p, not the dice). */
export function resolveBout(b: Bout): { winner: 'a' | 'b'; method: Method } {
  const h = { rng: b.seed };
  const u1 = rand(h), u2 = rand(h);
  const winner = u1 < effectiveP(b) ? 'a' : 'b';
  let acc = 0, method: Method = 'yield';
  for (const m of ['ko', 'yield', 'death'] as Method[]) { acc += b.methodTrue[m]; if (u2 < acc && b.methodTrue[m] > 0) { method = m; break; } }
  if (b.methodTrue[method] === 0) method = b.methodTrue.ko > 0 ? 'ko' : 'yield';
  return { winner, method };
}
/** Return multiple (0 = lost) for a bet on a resolved bout. */
export function payoutMult(b: Bout, kind: 'winner' | 'method' | 'upset', pick: string, r: { winner: 'a' | 'b'; method: Method }, odds: number) {
  if (kind === 'winner') return pick === r.winner ? odds : 0;
  if (kind === 'method') return pick === r.method ? odds : 0;
  return r.winner === b.upset.side && r.method === 'ko' ? odds : 0;
}
/** Exact expected return per unit staked (for tests / an all-seeing bettor). */
export function trueEv(b: Bout, kind: 'winner' | 'method' | 'upset', pick: string): number {
  if (kind === 'winner') return (pick === 'a' ? b.p : 1 - b.p) * (pick === 'a' ? b.odds.a : b.odds.b) - 1;
  if (kind === 'method') return b.methodTrue[pick as Method] * b.methodOdds[pick as Method] - 1;
  const pd = b.upset.side === 'a' ? b.p : 1 - b.p;
  return pd * b.methodTrue.ko * b.upset.odds - 1;
}
