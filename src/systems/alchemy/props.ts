/** Property-vector math: ingredients carry properties (heat, vital, toxic…); recipes ask for ingredients and/or property minimums. */
import { all, find, seasonName, type RunState } from '../../core';
import { ALCHEMY_PROPS } from '../../data/schemas';
import { alc, counts, curLoc, ingredientQty, rank, type RecipeDef } from './state';

export type AlchemyProp = (typeof ALCHEMY_PROPS)[number];
export type PropVec = Partial<Record<AlchemyProp, number>>;

/** Sum the property vectors of a list of ingredient ids (duplicates count again). Unknown ids contribute nothing. */
export function sumProps(ids: readonly string[]): PropVec {
  const v: PropVec = {};
  for (const id of ids) {
    const ing = find('ingredient', id);
    if (!ing) continue;
    for (const [p, n] of Object.entries(ing.props) as [AlchemyProp, number][]) v[p] = (v[p] ?? 0) + n;
  }
  return v;
}
export const prop = (v: PropVec, p: AlchemyProp) => v[p] ?? 0;

/** Whether a set of ingredients satisfies every input of a recipe. */
export function satisfies(r: RecipeDef, ids: readonly string[], vec: PropVec = sumProps(ids)): boolean {
  const c = counts(ids);
  return r.inputs.every(inp => ('ingredient' in inp ? (c[inp.ingredient] ?? 0) >= inp.qty : prop(vec, inp.prop) >= inp.min));
}
/** Specificity: how demanding a recipe is (used to pick the best of several matches, deterministically). */
const specificity = (r: RecipeDef) => r.minRank * 100 + r.inputs.length * 10 + r.inputs.reduce((a, i) => a + ('min' in i ? i.min : i.qty), 0);

/**
 * Undiscovered, discoverable recipes an experiment with these ingredients could reveal.
 * Recipes up to one rank above yours can be stumbled upon. Best (most specific) first, ties by id.
 */
export function discoveryCandidates(s: RunState, ids: readonly string[]): RecipeDef[] {
  const known = new Set(alc(s).recipes);
  const vec = sumProps(ids);
  return all('recipe')
    .filter(r => r.discoverable && !known.has(r.id) && r.minRank <= rank(s) + 1 && satisfies(r, ids, vec))
    .sort((a, b) => specificity(b) - specificity(a) || a.id.localeCompare(b.id));
}

/**
 * Choose ingredients from the hero's stock to brew one batch of a recipe.
 * Explicit ingredient inputs are taken as-is; property inputs are met by `given` (if supplied) or greedily
 * (best deficit coverage per gold of value, ties by id). Returns null if the stock cannot satisfy the recipe.
 */
export function selectIngredients(s: RunState, r: RecipeDef, given?: readonly string[]): string[] | null {
  const picked: string[] = [];
  for (const inp of r.inputs) if ('ingredient' in inp) for (let i = 0; i < inp.qty; i++) picked.push(inp.ingredient);
  const left = (id: string) => ingredientQty(s, id) - picked.filter(x => x === id).length;
  if (given) {
    const list = [...picked, ...given];
    const c = counts(list);
    if (Object.entries(c).some(([id, n]) => ingredientQty(s, id) < n)) return null;
    return satisfies(r, list) ? list : null;
  }
  for (let guard = 0; guard < 12; guard++) {
    const vec = sumProps(picked);
    const unmet = r.inputs.filter((i): i is { prop: AlchemyProp; min: number } => 'prop' in i && prop(vec, i.prop) < i.min);
    if (!unmet.length) break;
    let best: string | undefined; let bestScore = 0;
    for (const id of Object.keys(alc(s).ingredients).sort()) {
      if (left(id) <= 0) continue;
      const ing = find('ingredient', id);
      if (!ing) continue;
      const cover = unmet.reduce((a, u) => a + Math.min(Math.max(0, ing.props[u.prop] ?? 0), u.min - prop(vec, u.prop)), 0);
      const score = cover / Math.max(1, ing.value);
      if (cover > 0 && score > bestScore) { best = id; bestScore = score; }
    }
    if (!best) return null;
    picked.push(best);
  }
  if (Object.entries(counts(picked)).some(([id, n]) => ingredientQty(s, id) < n)) return null;
  return satisfies(r, picked) ? picked : null;
}

/** Ingredients that can be gathered here this season: Region.ingredientPool, or Ingredient.regions naming the region/location. */
export function gatherPool(s: RunState) {
  const loc = curLoc(s);
  if (!loc) return [];
  const region = find('region', loc.region);
  const season = seasonName(s);
  return all('ingredient').filter(i =>
    (region?.ingredientPool.includes(i.id) || i.regions.includes(loc.region) || i.regions.includes(loc.id))
    && (!i.seasons.length || i.seasons.includes(season)));
}
/** Rarity weight for gathering; higher alchemy rank finds rare things a little more often. */
export function gatherWeight(rarity: string, r: number) {
  switch (rarity) {
    case 'common': return 10;
    case 'uncommon': return 5;
    case 'rare': return 1.5 + 0.3 * r;
    case 'epic': return 0.4 + 0.1 * r;
    default: return 0.08 + 0.03 * r;
  }
}
