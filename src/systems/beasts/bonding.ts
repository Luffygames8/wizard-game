/**
 * Bonding from shared experience (roadmap Phase 6, spec §32–34). No beast needs food (owner decision).
 *  - experience kinds: combat (won together), habitat (exploring its home regions), element (sharing its element),
 *    trust (quiet time together), ritual (a species rite at the right season and place), travel (the road together)
 *  - each species has a bond path in data (Beast.bonding) or one derived from its nature; from bond 2 up, every step
 *    needs that species' experiences, so bond 3 means different things for a hound and a hawk
 *  - individuals: a personality (adds a liked experience), elemental affinities shaped by species and by the region
 *    it came from (two of one species from different habitats differ), and rare or mythical variants
 *  - race compatibility: some peoples bond faster with beasts of certain elements
 *  - bond levels unlock interactions: combat, passive and travel, exploration, communication and combination attacks,
 *    then support
 */
import { find, capped, seedFromString, rint, type RunState } from '../../core';
import { beastDef, type BeastInst, type BeastDef } from './model';

export const EXPERIENCES = ['combat', 'habitat', 'element', 'trust', 'ritual', 'travel'] as const;
export type Experience = typeof EXPERIENCES[number];
/** experiences per beast per season (anti-grind) */
export const EXP_CAPS: Record<Experience, number> = { combat: 3, habitat: 2, element: 2, trust: 1, ritual: 1, travel: 2 };
/** bond XP an experience gives before likes, affinity and race */
export const EXP_BOND_XP: Record<Experience, number> = { combat: 8, habitat: 8, element: 8, trust: 6, ritual: 14, travel: 5 };

export const PERSONALITIES = ['playful', 'proud', 'timid', 'fierce', 'curious', 'loyal', 'aloof'] as const;
export const PERSONALITY_LIKES: Record<string, Experience> = { playful: 'trust', proud: 'element', timid: 'trust', fierce: 'combat', curious: 'habitat', loyal: 'travel', aloof: 'ritual' };
/** what each region is made of, for affinities and elemental experiences */
export const REGION_ELEMENTS: Record<string, string[]> = {
  heartlands: ['light', 'sound', 'mind'], ironpeaks: ['earth', 'fire', 'metal'], tidelands: ['water', 'lightning', 'air'],
  northmarch: ['ice', 'air', 'spirit'], sylvara: ['nature', 'spirit', 'light'], underworld: ['shadow', 'death', 'void'],
};
/** peoples who bond faster with beasts of these elements */
export const RACE_COMPAT: Record<string, string[]> = {
  elf: ['nature', 'air', 'light', 'spirit'], dwarf: ['earth', 'metal', 'fire'], orc: ['fire', 'earth', 'blood'], halfling: ['nature', 'water'],
  beastfolk: ['nature', 'earth', 'air', 'water', 'fire'], dragonkin: ['fire', 'lightning', 'metal'], revenant: ['death', 'shadow', 'void'],
};
/** a ritual's default season by element */
const RITUAL_SEASON: Record<string, string> = { fire: 'summer', light: 'summer', ice: 'winter', water: 'winter', nature: 'spring', air: 'spring', earth: 'autumn', shadow: 'autumn', death: 'autumn', spirit: 'autumn', void: 'winter' };
export const VARIANTS = [
  { id: 'albino', name: 'Albino', mult: 1.1 }, { id: 'storm_touched', name: 'Storm-touched', mult: 1.15 }, { id: 'elder', name: 'Elder', mult: 1.2 },
] as const;
export const BOND_UNLOCKS: Record<number, string> = {
  1: 'fights beside you', 2: 'passive gifts and carrying you on the road', 3: 'scouts and explores for you',
  4: 'understands you: communication and combination attacks', 5: 'shields and sustains you: support',
};

export interface BondPath { needs: Partial<Record<Experience, number>>; likes: Experience[]; ritual?: { season?: string; region?: string; text?: string } }

/** A species' bond path: from data, or derived from what it is. */
export function bondPath(def: BeastDef | undefined): BondPath {
  if (!def) return { needs: { trust: 2 }, likes: ['trust'] };
  if (def.bonding) return { needs: def.bonding.needs, likes: def.bonding.likes, ritual: def.bonding.ritual ?? { season: RITUAL_SEASON[def.element] } };
  const util = (u: string) => def.abilities.some(a => a.utility === u);
  const rarity = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic', 'primordial'].indexOf(def.rarity);
  let primary: Experience;
  if (def.keystone || rarity >= 4) primary = 'ritual';
  else if (util('scout') || util('fly') || util('swim')) primary = 'habitat';
  else if (['spirit', 'mind', 'light', 'void', 'arcane', 'time'].includes(def.element)) primary = 'element';
  else if (def.stats.atk >= Math.max(def.stats.def, def.stats.spd)) primary = 'combat';
  else primary = 'trust';
  const needs: Partial<Record<Experience, number>> = primary === 'ritual' ? { ritual: 1, trust: 1 } : { [primary]: 2 };
  return { needs, likes: [primary], ritual: { season: RITUAL_SEASON[def.element] } };
}

/** Experiences needed (cumulative) to reach `target` bond: none up to bond 2. */
export function needsFor(def: BeastDef | undefined, target: number): Partial<Record<Experience, number>> {
  if (target <= 2) return {};
  const out: Partial<Record<Experience, number>> = {};
  for (const [k, n] of Object.entries(bondPath(def).needs)) out[k as Experience] = (n ?? 0) * (target - 2);
  return out;
}
export function needsMet(inst: BeastInst, target: number) {
  const need = needsFor(beastDef(inst.def), target);
  return Object.entries(need).every(([k, n]) => (inst.exp?.[k] ?? 0) >= (n ?? 0));
}
export function missingFor(inst: BeastInst, target: number): string[] {
  const need = needsFor(beastDef(inst.def), target);
  return Object.entries(need).filter(([k, n]) => (inst.exp?.[k] ?? 0) < (n ?? 0)).map(([k, n]) => `${k} ${inst.exp?.[k] ?? 0}/${n}`);
}

/** Roll the individual: personality, affinities from species and origin, variant. Deterministic per beast. */
export function individualise(s: RunState, inst: BeastInst, origin?: string) {
  if (inst.personality) return inst;
  const h = { rng: seedFromString(`${s.seed}:beast:${inst.uid}`) };
  const def = beastDef(inst.def);
  inst.origin ??= origin ?? find('location', s.location)?.region;
  inst.personality = PERSONALITIES[rint(h, 0, PERSONALITIES.length - 1)];
  const aff: Record<string, number> = {};
  if (def) aff[def.element] = 20 + rint(h, 0, 10);
  for (const el of REGION_ELEMENTS[inst.origin ?? ''] ?? []) aff[el] = (aff[el] ?? 0) + 8 + rint(h, 0, 8);
  inst.affinities = aff;
  inst.exp ??= {};
  const roll = rint(h, 0, 999);
  if (roll < 30) { const v = VARIANTS[rint(h, 0, VARIANTS.length - 1)]; inst.variant = v.id; inst.name = `${v.name} ${inst.name}`; }
  return inst;
}
export const variantMult = (inst: Pick<BeastInst, 'variant'>) => VARIANTS.find(v => v.id === inst.variant)?.mult ?? 1;

/** Bond XP multiplier for an experience: species and personality likes, elemental affinity, the hero's race. */
export function experienceMult(s: RunState, inst: BeastInst, kind: Experience, element?: string) {
  const path = bondPath(beastDef(inst.def));
  let m = path.likes.includes(kind) ? 1.5 : 1;
  if (inst.personality && PERSONALITY_LIKES[inst.personality] === kind) m *= 1.25;
  if (kind === 'element' && element) m *= 1 + (inst.affinities?.[element] ?? 0) / 100;
  if ((RACE_COMPAT[s.hero.race] ?? []).includes(beastDef(inst.def)?.element ?? '')) m *= 1.2;
  return m;
}
/** Count an experience (capped per season) and return the bond XP it is worth (0 if over the cap). */
export function countExperience(s: RunState, inst: BeastInst, kind: Experience, element?: string): number {
  if (capped(s, `bondexp:${inst.uid}:${kind}`, 1, EXP_CAPS[kind]) <= 0) return 0;
  inst.exp ??= {};
  inst.exp[kind] = (inst.exp[kind] ?? 0) + 1;
  return Math.round(EXP_BOND_XP[kind] * experienceMult(s, inst, kind, element));
}
/** Is this beast's ritual open here and now? */
export function ritualOpen(s: RunState, inst: BeastInst, season: string): true | string {
  const r = bondPath(beastDef(inst.def)).ritual;
  if (!r) return 'No rite';
  if (r.season && r.season !== season) return `Its rite is held in ${r.season}`;
  if (r.region && find('location', s.location)?.region !== r.region) return `Its rite belongs to ${find('region', r.region)?.name ?? r.region}`;
  return true;
}
