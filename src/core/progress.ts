/**
 * Shared power-system progression framework (§4). Every track (a magic school, Martial Level, a style,
 * alchemy rank, smith rank, Tamer rank, a beast's bond, Faith per deity…) is a `Track` stored in s.sys.progress.
 * Rules enforced here:
 *  - XP needed for rank r→r+1 = powerSystem.xpBase × rankCurve[r] × track multiplier (e.g. school tier)
 *  - every XP gain names a source; each source has a per-season cap (powerSystem.sources[].seasonCap)
 *  - `xp:*`, `xp:<system>`, `xp:<system>:<track>` modifiers apply
 *  - entering a rank listed in breakthroughAt requires a breakthrough: XP stops at the threshold until `breakthrough()`
 *  - a track whose system is not the class's primary/secondary stops at crossTrainCap unless `capBonus` raises it
 */
import { find } from './db';
import { capped } from './actions';
import { moddedExact } from './mods';
import { sys, log, type RunState } from './state';
import { gainCharXp, TALENT_MULT } from './character';
import { isOpeningLife } from './opening';
import { aptitudeOf, dedication, practised, proOdds, proTier, softGain, trialResult, type Pro } from './mastery';
import { rollCheck } from './checks';
import type { CheckDef } from '../data/schemas';
import type { RngHolder } from './rng';

export interface Track {
  system: string; rank: number; xp: number; mult: number; capBonus: number; ready: boolean; maxRank?: number;
  /** what the pending gate needs: a system breakthrough trial, or a demonstrated accomplishment (roadmap §6.7) */
  gate?: 'trial' | 'proof';
  /** accomplishments banked towards the next rank (at most one) */
  proofs?: number;
}
/**
 * Accomplishment sources (roadmap §6.7): XP from these is a demonstration (a victory, a finished contract or
 * commission, a tamed beast, a mentor's or trainer's examination, a discovery), so it also counts as proof for the
 * next rank. Study, practice, drills, routine brewing and books never prove anything on their own.
 */
export const PROOF_SOURCES = new Set(['combat', 'arena', 'contract', 'mentor', 'trainer', 'master', 'unique', 'commission', 'masterpiece',
  'miracle', 'pilgrimage', 'discovery', 'tame', 'hatch', 'evolve', 'exam', 'delve', 'expedition', 'thesis', 'lodge', 'transmute']);
/** Multiplier on XP needed when the discipline is outside the profession (a cost in time, not a ceiling). */
export const CROSS_TRAIN_COST = 1.5;
/** Ranks above the old cross-training cap cost this much more again. */
export const BEYOND_CAP_COST = 2;
/** Which character discipline (talent) a power system belongs to. */
export const DISCIPLINE_OF: Record<string, string> = { magic: 'magic', martial: 'martial', style: 'martial', alchemy: 'alchemy', smithing: 'smithing', bond: 'bond', faith: 'faith', exploration: 'exploration', research: 'research' };
export const tracks = (s: RunState) => sys<Record<string, Track>>(s, 'progress', () => ({}));

export function track(s: RunState, key: string): Track | undefined { return tracks(s)[key]; }
/** Create (or return) a track. `mult` scales XP needed (e.g. school tier multiplier). */
export function openTrack(s: RunState, key: string, system: string, opts: { rank?: number; mult?: number; maxRank?: number } = {}): Track {
  const all = tracks(s);
  return (all[key] ??= { system, rank: opts.rank ?? 0, xp: 0, mult: opts.mult ?? 1, capBonus: 0, ready: false, maxRank: opts.maxRank });
}
export function rankOf(s: RunState, key: string) { return tracks(s)[key]?.rank ?? 0; }

export function isPrimary(s: RunState, system: string) {
  const cls = find('class', s.hero.class);
  return !cls || cls.powerSystem === system || cls.secondary.includes(system);
}
/** Highest rank this track can reach right now. */
export function rankCap(s: RunState, t: Track): number {
  const ps = find('powerSystem', t.system);
  const top = (ps?.ranks.length ?? 2) - 1;
  // any character can master any discipline (roadmap §6.7): outside the profession it costs more time, it is not capped
  return Math.min(top, t.maxRank ?? top);
}
export function xpToNext(s: RunState, t: Track): number {
  const ps = find('powerSystem', t.system);
  if (!ps) return Infinity;
  const curve = ps.rankCurve[Math.min(t.rank, ps.rankCurve.length - 1)] ?? 1;
  let cost = 1;
  if (!isPrimary(s, t.system)) {
    cost = CROSS_TRAIN_COST;
    const cls = find('class', s.hero.class);
    const oldCap = (cls?.crossTrainCaps[t.system] ?? ps.crossTrainCap) + t.capBonus;
    if (t.rank >= oldCap) cost *= BEYOND_CAP_COST;
  }
  return Math.round(ps.xpBase * curve * t.mult * cost);
}

export interface GainResult { gained: number; rankUps: number; blocked?: 'cap' | 'breakthrough' | 'season_cap' }
/**
 * Add XP from a named source. `scale` is the action's diminishing-returns multiplier (ctx.scale).
 * Unknown sources are uncapped (use only for one-time sources like tomes).
 */
let teachingOnly = 0;
/** Run `f` as tuition that teaches but proves nothing: the source and its season limit stay, no accomplishment is recorded. */
export function withoutProof<T>(f: () => T): T { teachingOnly++; try { return f(); } finally { teachingOnly--; } }
export function gainXp(s: RunState, key: string, amount: number, source: string, scale = 1, opts: { cap?: number } = {}): GainResult {
  const t = tracks(s)[key];
  if (!t) throw new Error(`no progress track "${key}"`);
  const ps = find('powerSystem', t.system);
  // S17 (opening-test lives): practice is counted as it was done; the limit on a season bends instead of stopping
  const grown = isOpeningLife(s);
  if (grown) practised(s, key, DISCIPLINE_OF[t.system], amount * scale);
  let amt = amount * scale * learningMult(s, t, key);
  amt = moddedExact(s, `xp:${t.system}:${key}`, moddedExact(s, `xp:${t.system}`, moddedExact(s, 'xp:*', amt)));
  const src = ps?.sources.find(x => x.id === source);
  // real work is real even when the season has nothing left to teach
  if (grown && amt > 0 && !teachingOnly && PROOF_SOURCES.has(source)) recordAccomplishment(s, key, source);
  if (grown) {
    // a caller's own limit is stated in practice as done, so it is read in the learner's terms
    const limits = [src?.seasonCap, opts.cap === undefined ? undefined : opts.cap * learningMult(s, t, key)].filter((x): x is number => x !== undefined);
    if (limits.length) amt = softGain(s, `${key}:${source}`, amt, Math.min(...limits), TALENT_MULT[talentLevel(s, t)]);
  } else if (src) amt = capped(s, `${key}:${source}`, amt, src.seasonCap);
  amt = Math.round(amt);
  if (amt <= 0) return { gained: 0, rankUps: 0, blocked: src ? 'season_cap' : undefined };
  if (!grown && !teachingOnly && PROOF_SOURCES.has(source)) recordAccomplishment(s, key, source);
  let rankUps = 0; let gained = 0; let blocked: GainResult['blocked'];
  const cap = rankCap(s, t);
  while (amt > 0) {
    if (t.rank >= cap) { blocked = 'cap'; break; }
    if (t.ready) { blocked = 'breakthrough'; break; }
    const need = xpToNext(s, t) - t.xp;
    const take = Math.min(need, amt);
    t.xp += take; amt -= take; gained += take;
    if (t.xp >= xpToNext(s, t)) {
      if (ps?.breakthroughAt.includes(t.rank + 1)) { t.ready = true; t.gate = 'trial'; log(s, `${ps.name}: a breakthrough to ${ps.ranks[t.rank + 1]} awaits (${key}).`, 'info'); blocked = 'breakthrough'; break; }
      // no rank above the first by XP alone: the next rank needs a demonstrated accomplishment
      if (t.rank + 1 >= 2) {
        if ((t.proofs ?? 0) > 0) t.proofs = 0;
        else { t.ready = true; t.gate = 'proof'; log(s, `${ps?.name ?? t.system}: ready for ${ps?.ranks[t.rank + 1] ?? `rank ${t.rank + 1}`}. Prove it: win, finish real work, or pass a teacher's examination (${key}).`, 'info'); blocked = 'breakthrough'; break; }
      }
      t.xp = 0; t.rank++; rankUps++;
      log(s, `${ps?.name ?? t.system}: reached ${ps?.ranks[t.rank] ?? `rank ${t.rank}`} (${key}).`, 'good');
    }
  }
  // discipline growth also counts towards broad personal growth (character level), at half weight
  if (gained > 0) gainCharXp(s, gained, 'discipline');
  return { gained, rankUps, blocked };
}
/** Talent (seven levels) and affinity speed learning (roadmap §6.7); mastery itself is in the XP curve. */
export function learningMult(s: RunState, t: Track, key: string) {
  const c = s.hero.char;
  if (!c) return 1;
  const talent = TALENT_MULT[talentLevel(s, t)] + (isOpeningLife(s) ? dedication(s, key) : 0);
  const affKey = key.includes(':') ? key.split(':')[1] : key;
  const aff = c.affinities[affKey] ?? 0;
  return talent * (1 + Math.min(100, aff) / 200);
}
/** The talent tier that applies to a track (a late bloom included, for the lives that have them). */
const talentLevel = (s: RunState, t: Track) => { const d = DISCIPLINE_OF[t.system]; return d ? aptitudeOf(s, d) : 0; };
/**
 * Record a demonstrated accomplishment for a track: it opens a rank waiting on proof at once, else it is banked
 * (one at most) for the next threshold.
 */
export function recordAccomplishment(s: RunState, key: string, what: string): boolean {
  const t = tracks(s)[key];
  if (!t) return false;
  if (t.ready && t.gate === 'proof') {
    t.ready = false; t.gate = undefined; t.xp = 0; t.rank++;
    const ps = find('powerSystem', t.system);
    log(s, `${ps?.name ?? t.system}: proven by ${what}, you reach ${ps?.ranks[t.rank] ?? `rank ${t.rank}`} (${key}).`, 'good');
    return true;
  }
  t.proofs = 1;
  return false;
}
/** Complete (or fail) a breakthrough trial. Systems run the trial event; this only applies the result. */
export function breakthrough(s: RunState, key: string, success: boolean): boolean {
  const t = tracks(s)[key];
  if (!t || !t.ready) return false;
  trialResult(s, key, t.rank, success);
  if (success) { t.ready = false; t.xp = 0; t.rank++; s.stats.breakthroughs = (s.stats.breakthroughs ?? 0) + 1; }
  else t.xp = Math.floor(xpToNext(s, t) * 0.6); // setback: lose 40% progress, must earn it back
  if (!success) t.ready = false;
  return success;
}
/** The hero's own craft behind a professional roll. */
export function proFor(s: RunState, discipline: string, key: string, trial = false): Pro {
  const t = tracks(s)[key];
  const top = (find('powerSystem', t?.system ?? (key.includes(':') ? 'magic' : key))?.ranks.length ?? 8) - 1;
  return { discipline, key, rank: t?.rank ?? 0, top, trial };
}
/** A professional roll (S17): an ordinary check, on which a talent for the craft may save the work. Opt in here, never in content. */
export function rollPro(s: RunState & RngHolder, check: CheckDef, discipline: string, key: string, trial = false) {
  const r = rollCheck(s, check);
  return { ...r, tier: proTier(s, r.die, r.bonus, r.dc, proFor(s, discipline, key, trial)) };
}
export { proOdds, proTier };
export function rankName(s: RunState, key: string): string {
  const t = tracks(s)[key];
  const ps = t && find('powerSystem', t.system);
  return ps ? ps.ranks[t!.rank] : '—';
}
