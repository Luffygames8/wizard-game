/**
 * Martial (§6) — private state, constants and pure-ish helpers.
 * Progress tracks: 'martial' (Martial Level, power system 'martial') and 'style:<styleId>' (power system 'style').
 */
import { all, find } from '../../core/db';
import { getMeter } from '../../core/meters';
import { rankOf, track } from '../../core/progress';
import { sys, type RunState } from '../../core/state';
import type { ContentOf } from '../../data/schemas';

export const SYS = 'martial';
export const TRACK = 'martial';
export const STYLE_SYSTEM = 'style';
export const styleKey = (id: string) => `style:${id}`;

/** Per-Martial-Level gains (§6: each level raises Health, Stamina, Vigor cap and lifespan slightly). */
export const PER_LEVEL = { health: 3, stamina: 3, vigor: 4, lifespanYears: 1 } as const;
/** Base Vigor pool created for characters who reach Level 1 without a class Vigor resource (cross-trainers). */
export const BASE_VIGOR = 10;
/**
 * Fallback per-season caps, used only when the 'martial'/'style' power system content does not declare the source
 * (Agent A's content should declare all of them; then its caps win).
 */
export const FALLBACK_CAPS: Record<string, number> = {
  drill: 25, spar: 45, combat: 90, arena: 90, master: 70, meditate: 10, training: 70, event: 60, technique: 20,
};
/** Honor lost per use of a dishonorable technique (paid through the `meter` effect). */
export const DISHONOR_COST = 5;
/** Meditation focus (added to breakthrough trial rolls). */
export const FOCUS_MAX = 4;

export const REALMS: { min: number; name: string }[] = [
  { min: 0, name: 'Untrained' }, { min: 1, name: 'Trainee' }, { min: 3, name: 'Blade' }, { min: 5, name: 'Veteran' },
  { min: 7, name: 'Master' }, { min: 9, name: 'Grandmaster' }, { min: 10, name: 'Sword Saint' },
];

export interface MartialState {
  /** learned styles, in learning order (each has a progress track 'style:<id>') */
  styles: string[];
  /** manual item ids already studied (one-time source) */
  manuals: string[];
  /** times a dishonorable technique was used */
  dishonorUses: number;
  /** meditation focus 0..FOCUS_MAX, added to the next trial; fades 1 per season */
  focus: number;
  /** last Martial Level the system has processed (for per-level heals / logs) */
  seenLevel: number;
  /** turn of the last breakthrough trial (one per season) */
  lastTrial?: number;
  trials: { attempts: number; passed: number; failed: number };
  /** Vigor sickness after a failed trial: max Vigor reduced by `amount` until turn `until` */
  vigorSick?: { until: number; amount: number };
  /** crippling severity from failed high-level trials (0 = whole) */
  crippled: number;
}
export const ms = (s: RunState) => sys<MartialState>(s, SYS, () => ({
  styles: [], manuals: [], dishonorUses: 0, focus: 0, seenLevel: 0, trials: { attempts: 0, passed: 0, failed: 0 }, crippled: 0,
}));

export type StyleDef = ContentOf<'martialStyle'>;
export type TechniqueDef = ContentOf<'technique'>;

export const level = (s: RunState) => rankOf(s, TRACK);
export const hasTrack = (s: RunState) => !!track(s, TRACK);
export const isReady = (s: RunState) => !!track(s, TRACK)?.ready;
export const styleRank = (s: RunState, id: string) => (ms(s).styles.includes(id) ? rankOf(s, styleKey(id)) : 0);
export const knowsStyle = (s: RunState, id: string) => ms(s).styles.includes(id);
/** Highest-rank learned style (ties: the earliest learned). */
export function bestStyle(s: RunState): string | undefined {
  let best: string | undefined, r = -1;
  for (const id of ms(s).styles) { const k = rankOf(s, styleKey(id)); if (k > r) { r = k; best = id; } }
  return best;
}
export const bestStyleRank = (s: RunState) => { const b = bestStyle(s); return b ? styleRank(s, b) : 0; };
/** Style mastery is bounded by Martial Level: Novice at L0, Apprentice L1–2, Adept L3–4, Expert L5–6, Master L7+. */
export const styleCap = (lv: number) => Math.min(5, 1 + Math.ceil(lv / 2));

export function realmName(s: RunState, lv = level(s)): string {
  let name = 'Untrained';
  for (const r of REALMS) if (lv >= r.min) name = r.name;
  if (lv >= 10) {
    const w = find('martialStyle', bestStyle(s))?.weapon;
    if (w && w !== 'sword' && w !== 'greatsword') name = 'Weapon Saint';
  }
  return name;
}

export const honor = (s: RunState) => (find('meter', 'honor') ? getMeter(s, 'honor') : 0);
export const dishonored = (s: RunState) => !!s.flags.martial_dishonored;

/** Why an honor-gated style/teacher refuses you, or undefined if accepted. */
export function honorRefusal(s: RunState, honorMin: number | undefined): string | undefined {
  if (honorMin === undefined) return undefined;
  if (dishonored(s)) return 'Word of your dishonorable techniques has spread; honorable teachers refuse you.';
  if (honor(s) < honorMin) return `Requires Honor ${honorMin}.`;
  return undefined;
}

export function knownTechniques(s: RunState): TechniqueDef[] {
  return all('technique').filter(t => knowsStyle(s, t.style) && styleRank(s, t.style) >= t.rank);
}
export function techniquePower(s: RunState, t: TechniqueDef): number {
  const over = Math.max(0, styleRank(s, t.style) - t.rank);
  return Math.round(t.power * (1 + 0.15 * over) * (1 + 0.05 * level(s)) * (ms(s).crippled ? 0.8 : 1));
}
export function techniqueTags(s: RunState): string[] {
  return [...new Set(knownTechniques(s).flatMap(t => (t.utility ? [t.utility.tag] : [])))];
}

/** Check bonus from Martial Level (≈ level × 1.2; crippling costs 2). */
export const martialBonus = (s: RunState) => Math.max(0, Math.round(level(s) * 1.2) - (ms(s).crippled ? 2 : 0));

/** A "martial character" gets full weapon-ability benefit (§6 weapon affinity). */
export function isMartialCharacter(s: RunState): boolean {
  const cls = find('class', s.hero.class);
  return cls?.powerSystem === 'martial' || !!cls?.secondary.includes('martial') || level(s) >= 5;
}
