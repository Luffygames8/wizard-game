/** Alchemy (§7): private run state, shared helpers and tuning constants. */
import { find, sys, rankOf, openTrack, track, addMeter, modded, isPrimary, type RunState } from '../../core';
import type { ContentOf } from '../../data/schemas';

export const SYS = 'alchemy';
/** progress track key (and power system id) */
export const TRACK = 'alchemy';
/** brewing either of these products wins the run (Alchemist class win paths) */
export const WIN_PRODUCTS = ['philosophers_stone', 'elixir_of_life'] as const;

export type IngredientDef = ContentOf<'ingredient'>;
export type PotionDef = ContentOf<'potion'>;
export type RecipeDef = ContentOf<'recipe'>;

export interface Apothecary {
  location: string; region: string; openedTurn: number;
  /** potions placed on the shop's shelves (sold by the season hook) */
  stock: Record<string, number>;
  inspections: number;
  /** last season's books, for the UI */
  last?: { income: number; upkeep: number; sold: number; inspected: boolean };
}
export interface ExperimentResult {
  outcome: 'discovered' | 'hint' | 'explosion' | 'poison' | 'unexpected' | 'inert';
  recipe?: string; product?: string; ingredients: string[];
}
export interface AlchemyState {
  ingredients: Record<string, number>;
  potions: Record<string, number>;
  /** known recipe ids */
  recipes: string[];
  /** recipes found by experimenting (subset of recipes) */
  discovered: string[];
  /** recipes an experiment came close to (partial check) — UI hint */
  hints: string[];
  /** market saturation, key `${region}:${itemId}`; halves each season */
  saturation: Record<string, number>;
  /** transmutations performed this season (yield shrinks with each) */
  transmuted: number;
  apothecary?: Apothecary;
  sickness: number;
  traits: string[];
  experiments: number;
  brewed: number;
  last?: ExperimentResult;
}
export const alc = (s: RunState) => sys<AlchemyState>(s, SYS, () => ({
  ingredients: {}, potions: {}, recipes: [], discovered: [], hints: [], saturation: {}, transmuted: 0,
  sickness: 0, traits: [], experiments: 0, brewed: 0,
}));

export function ensureTrack(s: RunState) { return track(s, TRACK) ?? openTrack(s, TRACK, TRACK); }
export const rank = (s: RunState) => rankOf(s, TRACK);
export const hasTrack = (s: RunState) => !!track(s, TRACK);
/** Alchemist = a class whose primary/secondary power system is alchemy (and the class exists). */
/** An alchemist by profession, or by earned mastery (rank 3+). */
export const isAlchemist = (s: RunState) => (!!find('class', s.hero.class) && isPrimary(s, TRACK)) || (track(s, TRACK)?.rank ?? 0) >= 3;

function addTo(bag: Record<string, number>, id: string, qty: number): number {
  const have = bag[id] ?? 0;
  const next = Math.max(0, have + qty);
  if (next > 0) bag[id] = next; else delete bag[id];
  return next - have;
}
export const addIngredient = (s: RunState, id: string, qty: number) => addTo(alc(s).ingredients, id, qty);
export const addPotion = (s: RunState, id: string, qty: number) => addTo(alc(s).potions, id, qty);
export const ingredientQty = (s: RunState, id: string) => alc(s).ingredients[id] ?? 0;
export const potionQty = (s: RunState, id: string) => alc(s).potions[id] ?? 0;

/** Count an id list into a qty map. */
export function counts(ids: readonly string[]): Record<string, number> {
  const m: Record<string, number> = {};
  for (const id of ids) m[id] = (m[id] ?? 0) + 1;
  return m;
}
export function holdsAll(s: RunState, ids: readonly string[]): boolean {
  return Object.entries(counts(ids)).every(([id, n]) => ingredientQty(s, id) >= n);
}
export function consumeAll(s: RunState, ids: readonly string[]) { for (const id of ids) addIngredient(s, id, -1); }

export const curLoc = (s: RunState) => find('location', s.location);
export const curRegion = (s: RunState) => find('region', curLoc(s)?.region ?? '');
/** Price multiplier from regional wealth: wealth 1 → 0.8 … 5 → 1.2. */
export const wealthMult = (wealth?: number) => (wealth ? 0.7 + 0.1 * wealth : 1);

/** Change a meter if it exists in content (meters are Agent G / core content). */
export function meterAdd(s: RunState, id: string, amount: number, key?: string) {
  if (find('meter', id)) addMeter(s, id, amount, key);
}

export const RARITY_ORDER = ['common', 'uncommon', 'rare', 'epic', 'legendary'] as const;
export const rarityIdx = (r: string) => RARITY_ORDER.indexOf(r as (typeof RARITY_ORDER)[number]);

/** Focus (the alchemy power resource) is spent only by heroes that have it. */
export function hasFocus(s: RunState, amount: number) { const f = s.res.focus; return !f || f.cur >= amount; }
export function spendFocus(s: RunState, amount: number) { const f = s.res.focus; if (f) f.cur = Math.max(0, f.cur - amount); }

/** Toxicity tolerance: divisor applied to toxicity gained. Alchemists 1.5, others 1; modifier target `toxicity:tolerance`. */
export function tolerance(s: RunState) { return Math.max(0.25, modded(s, 'toxicity:tolerance', isAlchemist(s) ? 1.5 : 1)); }

export const FOCUS = { brewPerSlot: 4, experiment: 8, transmute: 10, breakthrough: 20 } as const;
export const XP = { gather: 4, brewBase: 8, brewPerRank: 4, experiment: 6, discoverBase: 20, discoverPerRank: 10, transmute: 10, apothecary: 5 } as const;
export const SELL_RATE = { potion: 0.6, ingredient: 0.4 } as const;
export const BUY_RATE = 1.25;
export const ILLEGAL_MARKUP = 1.8;
/** each unit of the same item sold in a region this season multiplies the next unit's price by this */
export const SATURATION_STEP = 0.85;
export const TRANSMUTE_MIN_RANK = 2;
export const SICKNESS_AT = 60;
export const ALCHEMY_LABEL = 'alchemy';
