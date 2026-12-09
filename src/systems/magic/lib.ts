/** Magic (§5) shared helpers: school tracks, access rules, rank caps, spells, XP. Owner: Agent B. */
import type { SchoolDef, SpellDef, Effect, Outcome } from '../../data/schemas';
import { all, find } from '../../core/db';
import { evalCond } from '../../core/conditions';
import { moddedExact, modTotals } from '../../core/mods';
import { addMeter } from '../../core/meters';
import { gainXp, openTrack, rankCap, tracks, type GainResult, type Track } from '../../core/progress';
import { sys, log, bump, type RunState } from '../../core/state';
import { applyEffects, newCtx } from '../../core/effects';
import { weighted } from '../../core/rng';
import type { Ctx } from '../../core/registry';

export const SYSTEM = 'magic';
export const RESOURCE = 'mana';
export const ADEPT = 3;
/** XP multiplier per tier (§5). Index = tier. */
export const TIER_MULT = [1, 1, 1.6, 2.5, 4, 7];
/** Default max reachable rank per tier (before talents/affinities/flags). Index = tier. */
export const BASE_MAX_RANK = [7, 7, 7, 7, 7, 6];
/** Schools that can ONLY be started when their grantedBy condition holds (adjacency never opens them). */
export const EXCLUSIVE = new Set(['dragon']);
/** Schools whose forbidden texts cost corruption. */
export const DARK = new Set(['shadow', 'blood', 'necromancy', 'curse', 'void']);

export const keyOf = (school: string) => `school:${school}`;

export interface Trial { step: 'guide' | 'reagents' | 'trial'; prep: number }
export interface MagicState {
  /** breakthrough trials in progress, by school id */
  trials: Record<string, Trial>;
  /** spells granted early by learnSpell (usable one rank before their unlock rank) */
  granted: string[];
  /** tome item ids already read (one-time source) */
  readTomes: string[];
  /** flags set by utility spells that expire at the end of the season */
  seasonFlags: string[];
  /** year in which Rewind was last used */
  rewindYear?: number;
  /** schools whose spells were used in the current fight */
  fightUsed: string[];
}
export const ms = (s: RunState) => sys<MagicState>(s, SYSTEM, () => ({ trials: {}, granted: [], readTomes: [], seasonFlags: [], fightUsed: [] }));

export const schoolDef = (id: string) => find('school', id);
export const tierOf = (id: string) => schoolDef(id)?.tier ?? 1;
export function schoolTrack(s: RunState, id: string): Track | undefined {
  const t = tracks(s)[keyOf(id)];
  return t && t.system === SYSTEM ? t : undefined;
}
/** Current rank in a school, or -1 if never started. */
export const schoolRank = (s: RunState, id: string) => schoolTrack(s, id)?.rank ?? -1;

export interface KnownSchool { id: string; def?: SchoolDef; tier: number; rank: number; track: Track }
/** Every school the hero has a track for (in learning order). */
export function knownSchools(s: RunState): KnownSchool[] {
  return Object.entries(tracks(s))
    .filter(([k, t]) => k.startsWith('school:') && t.system === SYSTEM)
    .map(([k, t]) => { const id = k.slice(7); const def = schoolDef(id); return { id, def, tier: def?.tier ?? 1, rank: t.rank, track: t }; });
}
export const schoolName = (id: string) => schoolDef(id)?.name ?? id;
export function rankLabel(rank: number): string {
  const ps = find('powerSystem', SYSTEM);
  return ps?.ranks[rank] ?? `rank ${rank}`;
}

// ---------------------------------------------------------------- affinity, access, caps
/** Race + lineage affinity for a school (race.affinities / lineage.affinities, keyed by school id). */
export function affinity(s: RunState, id: string): number {
  const race = find('race', s.hero.race);
  const lin = race?.lineages?.find(l => l.id === s.hero.lineage);
  return (race?.affinities[id] ?? 0) + (lin?.affinities[id] ?? 0);
}
function safeCond(s: RunState, cond: object | undefined): boolean {
  if (!cond) return false;
  try { return evalCond(s, cond); } catch { return false; }
}
/** Something other than adjacency lets the hero start this school. */
export function isGranted(s: RunState, id: string): boolean {
  const def = schoolDef(id);
  if (safeCond(s, def?.grantedBy)) return true;
  if (EXCLUSIVE.has(id) || find('school', id)?.exclusive) return false;
  if (affinity(s, id) >= 1) return true;
  if (s.flags[`magic:access:${id}`]) return true;
  return modTotals(s, `magic:access:${id}`, true).add > 0;
}
/** Can the hero start (open) this school right now? true or a reason. */
export function canStartSchool(s: RunState, id: string): true | string {
  const def = schoolDef(id);
  if (!def) return 'Unknown school';
  if (schoolTrack(s, id)) return 'Already studied';
  if (EXCLUSIVE.has(id) || def.exclusive) return isGranted(s, id) ? true : `Only those the ${def.name} school accepts may learn it`;
  if (isGranted(s, id)) return true;
  const linked = knownSchools(s).some(k => k.rank >= ADEPT && (def.adjacent.includes(k.id) || (k.def?.adjacent.includes(id) ?? false)));
  if (linked) return true;
  return `Needs ${def.adjacent.map(schoolName).join(', ')} at Adept or higher`;
}
/**
 * Max reachable rank in a school: BASE_MAX_RANK[tier]
 *  + modifiers `magic:maxRank:t<tier>` and `magic:maxRank:<school>` (talents, backgrounds, items, artifacts)
 *  + 1 for affinity ≥ 2, −1 for affinity ≤ −2
 *  + numeric flag `magic:cap:<school>` (events/tomes can raise it)
 * clamped to 1..7.
 */
export function maxRankFor(s: RunState, id: string): number {
  const tier = tierOf(id);
  const aff = affinity(s, id);
  const v = BASE_MAX_RANK[tier] + moddedExact(s, `magic:maxRank:t${tier}`, 0) + moddedExact(s, `magic:maxRank:${id}`, 0)
    + (aff >= 2 ? 1 : aff <= -2 ? -1 : 0) + (Number(s.flags[`magic:cap:${id}`]) || 0);
  return Math.max(1, Math.min(7, Math.round(v)));
}
/** Open (or refresh) a school track with its tier multiplier and current max rank. */
export function ensureTrack(s: RunState, id: string): Track {
  const t = openTrack(s, keyOf(id), SYSTEM, { mult: TIER_MULT[tierOf(id)], rank: 0 });
  t.mult = TIER_MULT[tierOf(id)];
  t.maxRank = maxRankFor(s, id);
  return t;
}
export function syncAll(s: RunState) { for (const k of knownSchools(s)) ensureTrack(s, k.id); }
/** Rank cap that applies right now (max rank per tier ∩ cross-training cap). */
export function capOf(s: RunState, id: string): number { const t = schoolTrack(s, id); return t ? rankCap(s, ensureTrack(s, id)) : 0; }
/** Can this school still gain XP? */
export const canGain = (s: RunState, id: string) => { const t = schoolTrack(s, id); return !!t && !t.ready && t.rank < capOf(s, id); };

/** Best school for "*" XP: highest rank that can still gain, ties to higher tier. */
export function bestUsable(s: RunState): string | undefined {
  return knownSchools(s).filter(k => canGain(s, k.id)).sort((a, b) => b.rank - a.rank || b.tier - a.tier)[0]?.id;
}
/** Best school overall (for "*" checks/capabilities). */
export function bestSchool(s: RunState): KnownSchool | undefined {
  return knownSchools(s).sort((a, b) => b.rank - a.rank || b.tier - a.tier)[0];
}

// ---------------------------------------------------------------- spells
export function spellUsable(s: RunState, sp: SpellDef | undefined): boolean {
  if (!sp) return false;
  const r = schoolRank(s, sp.school);
  if (r < 1) return false;
  // lost spells are never learned by rank: only granted (a rare tome, a mentor, a ruin)
  if (sp.lost) return ms(s).granted.includes(sp.id) && r >= sp.rank - 1;
  return r >= sp.rank || (ms(s).granted.includes(sp.id) && r >= sp.rank - 1);
}
export const usableSpells = (s: RunState) => all('spell').filter(sp => spellUsable(s, sp));
export const spellsWithTag = (s: RunState, tag: string) => usableSpells(s).filter(sp => sp.utility?.tag === tag);
/** Spell power scales +15% per rank above the spell's own rank. */
export const spellPower = (s: RunState, sp: SpellDef) => Math.round(sp.power * (1 + 0.15 * Math.max(0, schoolRank(s, sp.school) - sp.rank)));

// ---------------------------------------------------------------- XP and rank changes
export function sourceXp(id: string, fallback: number): number {
  return find('powerSystem', SYSTEM)?.sources.find(x => x.id === id)?.xp ?? fallback;
}
export function onRankUp(s: RunState, id: string, from: number, to: number) {
  if (to <= from) return;
  const fresh = all('spell').filter(sp => sp.school === id && sp.rank > from && sp.rank <= to);
  if (fresh.length) log(s, `New ${schoolName(id)} spells: ${fresh.map(x => x.name).join(', ')}.`, 'good');
  s.stats.magic_best_rank = Math.max(s.stats.magic_best_rank ?? 0, to);
  bump(s, 'magic_rankups', to - from);
}
/** Add XP to a school through a named source (season caps, modifiers and breakthrough gates apply). */
export function addSchoolXp(s: RunState, id: string, amount: number, source: string, scale = 1): GainResult {
  const t = schoolTrack(s, id);
  if (!t) return { gained: 0, rankUps: 0 };
  ensureTrack(s, id);
  const before = t.rank;
  const r = gainXp(s, keyOf(id), amount, source, scale);
  onRankUp(s, id, before, t.rank);
  return r;
}
/** Grant prestige if the meter exists (Agent G ships it in standing content; core always has it). */
export function prestige(s: RunState, amount: number) { if (find('meter', 'prestige')) addMeter(s, 'prestige', amount); }

// ---------------------------------------------------------------- check bonus
/** Check bonus for a school rank: Novice 3 · Apprentice 4 · Adept 6 · Expert 7 · Master 9 · Grandmaster 10 · Archmage 12. */
export const rankBonus = (rank: number) => (rank <= 0 ? 0 : 1 + Math.round(rank * 1.5));

// ---------------------------------------------------------------- backlash
/** Mild backlash (backlash[0]); used for practice backfires and partial breakthroughs. */
export function mildBacklash(s: RunState, id: string, ctx: Ctx = newCtx()): string {
  const b = schoolDef(id)?.backlash ?? [];
  const o = b[0] ?? { text: 'The spell bites back.', effects: [{ op: 'res', id: 'health', amount: -3 * tierOf(id) }] as Effect[] } as Outcome;
  applyEffects(s, o.effects, ctx);
  return o.text;
}
/** Full backlash roll over every outcome (by weight, cond-filtered); used when a breakthrough fails. */
export function fullBacklash(s: RunState, id: string, ctx: Ctx = newCtx()): string {
  const b = (schoolDef(id)?.backlash ?? []).filter(o => !o.cond || safeCond(s, o.cond));
  const o = weighted(s, b, x => x.weight ?? 1);
  if (!o) return mildBacklash(s, id, ctx);
  applyEffects(s, o.effects, ctx);
  return o.text;
}
