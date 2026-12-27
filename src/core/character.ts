/**
 * Character model (roadmap §5.5): age stages, character level and XP with allocatable stat points, seven-level
 * discipline talent (partly hidden), discipline affinities, innate traits, achievements and an education record.
 * Character level measures broad personal growth; discipline rank (core/progress) measures mastery; the combat
 * level stays separate and is only used for combat matching.
 */
import { z } from 'zod';
import { ATTRS, type Attr } from '../data/schemas';
import { registerAction, registerActionOptions, registerCondition, registerEffect } from './registry';
import { log, type RunState } from './state';
import { tracks } from './progress';

export const AGE_STAGES = [
  { id: 'infant', name: 'Infant', from: 0 }, { id: 'early_child', name: 'Early childhood', from: 4 },
  { id: 'child', name: 'Childhood', from: 7 }, { id: 'youth', name: 'Youth', from: 10 },
  { id: 'adolescent', name: 'Adolescence', from: 14 }, { id: 'adult', name: 'Adult', from: 17 },
] as const;
export type AgeStage = (typeof AGE_STAGES)[number]['id'];
export function ageStageOf(years: number): AgeStage {
  let st: AgeStage = 'infant';
  for (const a of AGE_STAGES) if (years >= a.from) st = a.id;
  return st;
}
export const ageStage = (s: RunState) => ageStageOf(Math.floor(s.hero.ageSeasons / 4));

/** The crafts a person can have a talent for. */
export const DISCIPLINES = ['magic', 'martial', 'alchemy', 'smithing', 'bond', 'faith', 'exploration', 'research'] as const;

/** Seven-level discipline talent (spec §6). Index = level. */
export const TALENT_LEVELS = ['Ordinary', 'Promising', 'Gifted', 'Exceptional', 'Prodigy', 'Genius', 'Once in an Age'] as const;
/** Progress multiplier per talent level, fed into the study model; Ordinary still progresses, only slower. */
export const TALENT_MULT = [1, 1.15, 1.3, 1.5, 1.75, 2.05, 2.4];

/** an innate trait; `believed` is what the character (and the world) takes its class to be, which may be wrong */
export interface Trait { id: string; tier: number; awakened: boolean; hidden?: boolean; believed?: 'none' | 'divine' | 'profane'; revealed?: boolean }
export interface EducationEntry { kind: 'home' | 'tutor' | 'school' | 'academy' | 'apprenticeship' | 'exam'; place: string; fromTurn: number; toTurn?: number; result?: string }
export interface CharacterModel {
  level: number; xp: number; statPoints: number;
  /** discipline -> talent level 0..6 */
  talent: Record<string, number>;
  /** disciplines whose talent the character has discovered (the rest are hidden) */
  talentKnown: string[];
  /** affinity id -> strength 0..100 */
  affinities: Record<string, number>;
  traits: Trait[];
  achievements: string[];
  education: EducationEntry[];
}
export const newCharacter = (): CharacterModel => ({ level: 1, xp: 0, statPoints: 0, talent: {}, talentKnown: [], affinities: {}, traits: [], achievements: [], education: [] });
export function character(s: RunState): CharacterModel {
  return (s.hero.char ??= newCharacter());
}

export const MAX_LEVEL = 60;
/** XP to go from `level` to `level + 1`. */
export const xpForLevel = (level: number) => Math.round(60 * Math.pow(level, 1.35));
export const STAT_POINTS_PER_LEVEL = 1;
/** Every 5th level also grants a bonus point. */
export const bonusPointsAt = (level: number) => (level % 5 === 0 ? 1 : 0);

/** Character XP by source. Combat is deliberately not the richest source (roadmap §6.6). */
export const CHAR_XP_WEIGHT: Record<string, number> = {
  study: 1, training: 1, research: 1.2, work: 0.8, exploration: 1, discovery: 1.4, life: 1, combat: 0.5, discipline: 0.5,
};
export function gainCharXp(s: RunState, amount: number, source: keyof typeof CHAR_XP_WEIGHT | string = 'life') {
  const c = character(s);
  let amt = Math.round(amount * (CHAR_XP_WEIGHT[source] ?? 1));
  if (amt <= 0 || c.level >= MAX_LEVEL) return 0;
  s.stats[`charxp:${source}`] = (s.stats[`charxp:${source}`] ?? 0) + amt;
  let ups = 0;
  c.xp += amt;
  while (c.level < MAX_LEVEL && c.xp >= xpForLevel(c.level)) {
    c.xp -= xpForLevel(c.level); c.level++; ups++;
    c.statPoints += STAT_POINTS_PER_LEVEL + bonusPointsAt(c.level);
  }
  if (ups) log(s, `You reach character level ${c.level}. ${c.statPoints} stat point${c.statPoints === 1 ? '' : 's'} to allocate.`, 'gold');
  return ups;
}
export function spendStatPoint(s: RunState, attr: Attr): true | string {
  const c = character(s);
  if (c.statPoints <= 0) return 'No stat points to spend';
  if (!ATTRS.includes(attr)) return 'Unknown attribute';
  c.statPoints--; s.hero.attrs[attr] = (s.hero.attrs[attr] ?? 0) + 1;
  return true;
}
/** Talent level for a discipline (0 = Ordinary when unknown). */
export const talentOf = (s: RunState, discipline: string) => character(s).talent[discipline] ?? 0;
export function revealTalent(s: RunState, discipline: string) {
  const c = character(s);
  if (c.talentKnown.includes(discipline)) return;
  c.talentKnown.push(discipline);
  log(s, `You discover your talent for ${discipline}: ${TALENT_LEVELS[talentOf(s, discipline)]}.`, 'info');
}
export function grantAchievement(s: RunState, id: string) {
  const c = character(s);
  if (c.achievements.includes(id)) return false;
  c.achievements.push(id); return true;
}

/** Derived starting level for an adult carried over from an older save: from the discipline ranks reached. */
export function levelFromRanks(s: RunState) {
  const ranks = Object.values(tracks(s)).reduce((a, t) => a + (t.rank ?? 0), 0);
  return Math.max(1, Math.min(MAX_LEVEL, 1 + ranks * 2));
}

export function installCharacter(owner: string) {
  registerEffect('charXp', (s, e: { amount: number; source?: string }) => { gainCharXp(s, e.amount, e.source); },
    { owner, schema: z.object({ op: z.literal('charXp'), amount: z.number(), source: z.string().optional() }).strict() });
  registerEffect('achievement', (s, e: { id: string }, c) => { if (grantAchievement(s, e.id)) c.notes.push('Achievement!'); },
    { owner, schema: z.object({ op: z.literal('achievement'), id: z.string() }).strict() });
  registerEffect('revealTalent', (s, e: { discipline: string }) => revealTalent(s, e.discipline),
    { owner, schema: z.object({ op: z.literal('revealTalent'), discipline: z.string() }).strict() });
  registerCondition('ageStage', (s, a: string | string[]) => (Array.isArray(a) ? a : [a]).includes(ageStage(s)), { owner, schema: z.union([z.string(), z.array(z.string())]) });
  registerCondition('charLevel', (s, a: { min?: number; max?: number }) => { const l = character(s).level; return l >= (a.min ?? -Infinity) && l <= (a.max ?? Infinity); },
    { owner, schema: z.object({ min: z.number().optional(), max: z.number().optional() }) });
  registerAction<{ attr: Attr }>({
    id: 'allocate_stat', name: 'Allocate a stat point', category: 'self', slots: 0, minutes: 0, modes: ['dungeon'],
    desc: 'Spend a point earned by levelling up.',
    available: (s, p) => (character(s).statPoints <= 0 ? 'hidden' : !p?.attr ? 'Choose an attribute' : true),
    run: (s, p) => { const r = spendStatPoint(s, p!.attr); return r === true ? { ok: true, msg: `+1 ${p!.attr}.` } : { ok: false, msg: r }; },
  });
  registerActionOptions<{ attr: Attr }>('allocate_stat', s => (character(s).statPoints > 0 ? ATTRS.map(a => ({ label: `+1 ${a} (now ${s.hero.attrs[a]})`, params: { attr: a } })) : []));
}
