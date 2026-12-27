/** Gathering, brewing, experimentation, transmutation and breakthroughs (§7). */
import {
  all, applyEffects, breakthrough, chance, find, gainXp, log, rint, rollCheck, track, weighted, bump,
  type Ctx, type RunState, rollPro,
} from '../../core';
import type { CheckDef } from '../../data/schemas';
import {
  alc, addIngredient, addPotion, consumeAll, curLoc, curRegion, ensureTrack, holdsAll, ingredientQty, meterAdd, potionQty, rank,
  rarityIdx, spendFocus, ALCHEMY_LABEL, FOCUS, TRACK, TRANSMUTE_MIN_RANK, WIN_PRODUCTS, XP, type ExperimentResult, type RecipeDef,
} from './state';
import { discoveryCandidates, gatherPool, gatherWeight, prop, selectIngredients, sumProps, type PropVec } from './props';
import { addToxicity } from './toxicity';

export const alchemyCheck = (dc: number, withIntellect = false): CheckDef => ({
  dc, label: ALCHEMY_LABEL, using: withIntellect ? [{ alchemy: true }, { attr: 'intellect' }] : [{ alchemy: true }],
});
export function xp(s: RunState, amount: number, source: string, scale: number) {
  ensureTrack(s);
  return gainXp(s, TRACK, amount, source, scale);
}

// ------------------------------------------------------------------ gather
/** Roll `n` ingredients from the local pool. Returns ids found. */
export function rollIngredients(s: RunState, n: number): string[] {
  const pool = gatherPool(s);
  const r = rank(s);
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    const ing = weighted(s, pool, x => gatherWeight(x.rarity, r));
    if (!ing) break;
    addIngredient(s, ing.id, 1);
    out.push(ing.id);
  }
  return out;
}
export function gather(s: RunState, p: { season?: boolean } | undefined, ctx: Ctx) {
  const loc = curLoc(s)!;
  const wild = loc.kind === 'wild' || loc.kind === 'special';
  const rolls = p?.season ? 3 : 1;
  let n = 0;
  for (let i = 0; i < rolls; i++) n += wild ? rint(s, 2, 3) : rint(s, 1, 2);
  n = Math.round(n * ctx.scale);
  const found = rollIngredients(s, n);
  // the wilds bite back
  const danger = loc.danger ?? 0;
  for (let i = 0; i < rolls; i++) if (danger > 0 && chance(s, danger * 0.07)) {
    applyEffects(s, [{ op: 'res', id: 'health', amount: -rint(s, 2, 2 + danger * 2) }], ctx);
    ctx.notes.push('Thorns, stings and a bad fall.');
  }
  xp(s, XP.gather * rolls, 'gather', ctx.scale);
  const names = found.map(id => find('ingredient', id)?.name ?? id);
  return { ok: true, msg: found.length ? `Gathered: ${names.join(', ')}.` : 'You find nothing worth keeping.' };
}

// ------------------------------------------------------------------ brew
export function canBrew(s: RunState, r: RecipeDef | undefined, given?: string[]): true | string {
  if (!r) return 'Unknown recipe';
  if (!alc(s).recipes.includes(r.id)) return 'You do not know this recipe';
  if (rank(s) < r.minRank) return 'Your alchemy rank is too low';
  if (!selectIngredients(s, r, given)) return 'Missing ingredients';
  return true;
}
export interface BrewResult { made: number; batches: number; tiers: string[]; won?: string }
/**
 * Brew a known recipe `batches` times. Each batch consumes its ingredients and rolls d20 + alchemy vs recipe.dc:
 * crit = qty+1, success/partial = qty (partial −1 when qty>1), fail = nothing and a whiff of fumes (+3 toxicity).
 */
export function brew(s: RunState, r: RecipeDef, batches: number, given: string[] | undefined, ctx: Ctx): BrewResult {
  const res: BrewResult = { made: 0, batches: 0, tiers: [] };
  for (let b = 0; b < batches; b++) {
    const ids = selectIngredients(s, r, b === 0 ? given : undefined);
    if (!ids) break;
    consumeAll(s, ids);
    res.batches++;
    const roll = rollPro(s, alchemyCheck(r.dc), 'alchemy', TRACK);
    res.tiers.push(roll.tier);
    let made = roll.tier === 'crit' ? r.qty + 1 : roll.tier === 'success' ? r.qty : roll.tier === 'partial' ? Math.max(1, r.qty - 1) : 0;
    if (made > 0) addPotion(s, r.product, made);
    else addToxicity(s, 3, ctx, { sickness: false });
    res.made += made;
    xp(s, XP.brewBase + XP.brewPerRank * r.minRank, 'brew', ctx.scale);
  }
  const a = alc(s);
  a.brewed += res.made;
  bump(s, 'potionsBrewed', res.made);
  if (res.made > 0 && (WIN_PRODUCTS as readonly string[]).includes(r.product)) {
    res.won = r.product;
    applyEffects(s, [{ op: 'win', path: r.product, text: `${s.hero.name} completes the ${find('potion', r.product)?.name ?? r.product}. Alchemy's oldest dream is real.` }], ctx);
  }
  return res;
}

// ------------------------------------------------------------------ experiment & mishaps
export type Mishap = 'explosion' | 'poison' | 'unexpected';
export function mishapWeights(v: PropVec): Record<Mishap, number> {
  return {
    explosion: 1 + 1.5 * prop(v, 'volatile') + 0.5 * prop(v, 'heat'),
    poison: 1 + 1.5 * prop(v, 'toxic'),
    unexpected: 1.5 + prop(v, 'arcane') + 0.5 * prop(v, 'spirit') + 0.5 * prop(v, 'lunar'),
  };
}
/** Injury id applied by bad explosions (content should define it; the op works either way). */
export const BURN_INJURY = 'alchemy_burns';
/** A failed experiment. `forced` picks the branch (tests); otherwise weighted by the mixture's properties. */
export function mishap(s: RunState, v: PropVec, ctx: Ctx, forced?: Mishap): { kind: Mishap; product?: string } {
  const w = mishapWeights(v);
  const kind = forced ?? weighted(s, ['explosion', 'poison', 'unexpected'] as Mishap[], k => w[k])!;
  if (kind === 'explosion') {
    const vol = Math.max(0, prop(v, 'volatile'));
    applyEffects(s, [{ op: 'res', id: 'health', amount: -Math.min(25, 4 + 2 * vol + rint(s, 0, 3)) }], ctx);
    if (chance(s, Math.min(0.8, 0.35 + 0.05 * vol))) applyEffects(s, [{ op: 'injury', id: BURN_INJURY }], ctx);
    bump(s, 'alchemyExplosions');
    log(s, 'The flask bursts in a gout of flame.', 'bad');
    return { kind };
  }
  if (kind === 'poison') {
    addToxicity(s, 8 + 3 * Math.max(0, prop(v, 'toxic')), ctx);
    log(s, 'The fumes are poison. You stagger out coughing.', 'bad');
    return { kind };
  }
  const pool = all('potion').filter(p => !(WIN_PRODUCTS as readonly string[]).includes(p.id) && rarityIdx(p.rarity) <= 2);
  const product = weighted(s, pool, p => [6, 3, 1][rarityIdx(p.rarity)] ?? 0)?.id;
  if (product) { addPotion(s, product, 1); log(s, `Something unexpected settles in the flask: ${find('potion', product)?.name ?? product}.`, 'info'); }
  return { kind, product };
}

export function canExperiment(s: RunState, ids: string[] | undefined): true | string {
  if (!ids || ids.length < 2 || ids.length > 4) return 'Choose 2 to 4 ingredients';
  if (ids.some(id => !find('ingredient', id))) return 'Unknown ingredient';
  if (!holdsAll(s, ids)) return 'Missing ingredients';
  return true;
}
/**
 * Experiment: consume 2–4 ingredients, sum their property vectors. If the mixture satisfies an undiscovered
 * discoverable recipe (≤ one rank above yours), roll d20 + max(alchemy, Intellect/2) vs recipe.dc + 2:
 * success/crit = discover it (and make one), partial = a hint, fail = mishap.
 * A mixture that matches nothing is inert half the time, a mishap otherwise.
 */
export function experiment(s: RunState, ids: string[], ctx: Ctx): ExperimentResult {
  const a = alc(s);
  const vec = sumProps(ids);
  const cand = discoveryCandidates(s, ids);
  consumeAll(s, ids);
  a.experiments++;
  bump(s, 'experiments');
  let res: ExperimentResult;
  if (cand.length) {
    const r = cand[0];
    const roll = rollPro(s, alchemyCheck(r.dc + 2, true), 'alchemy', TRACK);
    if (roll.tier === 'crit' || roll.tier === 'success') {
      a.recipes.push(r.id); a.discovered.push(r.id);
      a.hints = a.hints.filter(h => h !== r.id);
      addPotion(s, r.product, roll.tier === 'crit' ? r.qty + 1 : 1);
      xp(s, XP.discoverBase + XP.discoverPerRank * r.minRank, 'experiment', ctx.scale);
      bump(s, 'recipesDiscovered');
      meterAdd(s, 'prestige', 1 + r.minRank);
      log(s, `Discovery! You work out the recipe for ${r.name}.`, 'gold');
      res = { outcome: 'discovered', recipe: r.id, product: r.product, ingredients: ids };
      if ((WIN_PRODUCTS as readonly string[]).includes(r.product)) applyEffects(s, [{ op: 'win', path: r.product }], ctx);
    } else if (roll.tier === 'partial') {
      if (!a.hints.includes(r.id)) a.hints.push(r.id);
      xp(s, XP.experiment, 'experiment', ctx.scale);
      res = { outcome: 'hint', recipe: r.id, ingredients: ids };
      log(s, 'So close. The mixture almost holds; you are on the right track.', 'info');
    } else {
      const m = mishap(s, vec, ctx);
      xp(s, XP.experiment, 'experiment', ctx.scale);
      res = { outcome: m.kind, product: m.product, ingredients: ids };
    }
  } else if (chance(s, 0.5)) {
    xp(s, XP.experiment / 2, 'experiment', ctx.scale);
    res = { outcome: 'inert', ingredients: ids };
    log(s, 'The mixture turns to grey sludge. Nothing learned.', 'info');
  } else {
    const m = mishap(s, vec, ctx);
    xp(s, XP.experiment / 2, 'experiment', ctx.scale);
    res = { outcome: m.kind, product: m.product, ingredients: ids };
  }
  a.last = res;
  return res;
}

// ------------------------------------------------------------------ transmutation
/** Transmutation is banned where Region.laws.transmutation === false (schema request) or flag `alchemy:transmute_banned:<region>`. */
export function transmuteBanned(s: RunState): boolean {
  const reg = curRegion(s);
  if (!reg) return false;
  const laws = reg.laws as { transmutation?: boolean };
  return laws.transmutation === false || !!s.flags[`alchemy:transmute_banned:${reg.id}`];
}
export const transmuteReagents = (s: RunState) => Object.keys(alc(s).potions).filter(id => find('potion', id)?.kind === 'transmutation').sort();
export function canTransmute(s: RunState, p: { potion?: string } | undefined): true | string {
  if (rank(s) < TRANSMUTE_MIN_RANK) return 'Requires Journeyman alchemy';
  const reagent = p?.potion ?? transmuteReagents(s)[0];
  if (!reagent || potionQty(s, reagent) < 1 || find('potion', reagent)?.kind !== 'transmutation') return 'You need a transmutation reagent';
  if (s.gold < 10) return 'You need 10 gold of base metal';
  return true;
}
/**
 * Base metal (10 gold) + a reagent → precious metal. Yield 30 + 15×rank, ×0.6 per earlier transmutation this season
 * (flooding the market with gold draws attention and depresses it), × repeat multiplier.
 * Legal: the mint takes 25%. Illegal: full yield, +2 Infamy, risk of being caught (yield lost, fine, Infamy, Reputation).
 */
export function transmute(s: RunState, p: { potion?: string } | undefined, ctx: Ctx) {
  const a = alc(s);
  const reagent = p?.potion ?? transmuteReagents(s)[0];
  addPotion(s, reagent, -1);
  applyEffects(s, [{ op: 'gold', amount: -10 }], ctx);
  const roll = rollCheck(s, alchemyCheck(16));
  const mult = roll.tier === 'crit' ? 1.5 : roll.tier === 'success' ? 1 : roll.tier === 'partial' ? 0.4 : 0;
  let yieldGold = Math.round((30 + 15 * rank(s)) * mult * 0.6 ** a.transmuted * ctx.scale);
  a.transmuted++;
  xp(s, XP.transmute, 'transmute', ctx.scale);
  if (mult === 0) { mishap(s, { volatile: 2 }, ctx, 'explosion'); return { ok: true, msg: 'The crucible cracks and spits molten lead.', gold: 0 }; }
  const illegal = transmuteBanned(s);
  if (!illegal) yieldGold = Math.round(yieldGold * 0.75);
  else {
    meterAdd(s, 'infamy', 2);
    if (chance(s, Math.min(0.7, 0.2 + 0.1 * (a.transmuted - 1)))) {
      applyEffects(s, [{ op: 'pay', amount: 50 + yieldGold, allowDebt: true }], ctx);
      meterAdd(s, 'infamy', 8);
      meterAdd(s, 'reputation', -15, '$region');
      log(s, 'Assayers trace the false gold to you. It is seized and you are heavily fined.', 'bad');
      return { ok: true, msg: 'Caught transmuting illegally!', gold: 0, caught: true };
    }
  }
  if (yieldGold > 0) applyEffects(s, [{ op: 'gold', amount: yieldGold }], ctx);
  return { ok: true, msg: `Lead becomes gold: ${yieldGold} gold${illegal ? ' (unlicensed)' : ' after the mint\'s cut'}.`, gold: yieldGold };
}

// ------------------------------------------------------------------ breakthroughs
/**
 * Breakthrough into rank r (=current+1) needs:
 *   - ceil(r/2) rare ingredients (rarity ≥ rare; ≥ epic for r ≥ 6), and
 *   - a great work: a held potion tagged `great_work` of rarity ≥ uncommon (r≤3) / rare (r≤5) / epic (r≥6),
 *     OR the flag `alchemy:great_work` (set by events/contracts, e.g. curing a plague), which is consumed.
 * Then d20 + max(alchemy, Intellect/2) vs 12 + 2r. Materials are consumed either way.
 */
export function breakthroughNeeds(s: RunState) {
  const t = track(s, TRACK);
  const r = (t?.rank ?? 0) + 1;
  // Phase 4: DC 12+2r → 10+2r (about even odds at the rank you are trying to leave; materials are lost either way)
  return { rank: r, rareCount: Math.ceil(r / 2), minIngredientRarity: r >= 6 ? 'epic' : 'rare', minWorkRarity: r <= 3 ? 'uncommon' : r <= 5 ? 'rare' : 'epic', dc: 10 + 2 * r };
}
function pickRare(s: RunState, min: string, n: number, given?: string[]): string[] | null {
  const ok = (id: string) => rarityIdx(find('ingredient', id)?.rarity ?? 'common') >= rarityIdx(min);
  if (given) return given.length >= n && given.every(ok) && holdsAll(s, given) ? given.slice(0, n) : null;
  const out: string[] = [];
  const ids = Object.keys(alc(s).ingredients).filter(ok).sort((a, b) => rarityIdx(find('ingredient', a)!.rarity) - rarityIdx(find('ingredient', b)!.rarity) || a.localeCompare(b));
  for (const id of ids) for (let i = 0; i < ingredientQty(s, id) && out.length < n; i++) out.push(id);
  return out.length >= n ? out : null;
}
function pickWork(s: RunState, min: string, given?: string): string | null {
  const ok = (id: string) => { const p = find('potion', id); return !!p && p.tags.includes('great_work') && rarityIdx(p.rarity) >= rarityIdx(min) && potionQty(s, id) > 0; };
  if (given) return ok(given) ? given : null;
  return Object.keys(alc(s).potions).filter(ok).sort()[0] ?? null;
}
export function canBreakthrough(s: RunState, p: { ingredients?: string[]; potion?: string } | undefined): true | string {
  const t = track(s, TRACK);
  if (!t?.ready) return 'hidden';
  const n = breakthroughNeeds(s);
  if (!pickRare(s, n.minIngredientRarity, n.rareCount, p?.ingredients)) return `Needs ${n.rareCount} ${n.minIngredientRarity} ingredients`;
  if (!s.flags['alchemy:great_work'] && !pickWork(s, n.minWorkRarity, p?.potion)) return `Needs a great work (a ${n.minWorkRarity} masterpiece potion)`;
  return true;
}
export function attemptBreakthrough(s: RunState, p: { ingredients?: string[]; potion?: string } | undefined, ctx: Ctx) {
  const n = breakthroughNeeds(s);
  consumeAll(s, pickRare(s, n.minIngredientRarity, n.rareCount, p?.ingredients)!);
  if (s.flags['alchemy:great_work']) delete s.flags['alchemy:great_work'];
  else addPotion(s, pickWork(s, n.minWorkRarity, p?.potion)!, -1);
  const roll = rollPro(s, alchemyCheck(n.dc, true), 'alchemy', TRACK, true);
  const ok = roll.tier === 'crit' || roll.tier === 'success';
  breakthrough(s, TRACK, ok);
  if (ok) { meterAdd(s, 'prestige', 5 * n.rank); log(s, 'Your great work is recognised. You have crossed a threshold in the Art.', 'gold'); }
  else { addToxicity(s, 10, ctx); log(s, 'The great work fails at the last moment. You will have to earn your way back.', 'bad'); }
  return { ok: true, msg: ok ? 'Breakthrough!' : 'The breakthrough fails.', success: ok };
}
