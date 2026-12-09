/** Alchemy economy (§7): buying and selling ingredients and potions, market saturation, illegal trade. */
import { all, applyEffects, chance, find, log, modded, getMeter, type Ctx, type RunState } from '../../core';
import {
  alc, addIngredient, addPotion, curLoc, curRegion, ingredientQty, meterAdd, potionQty, rarityIdx, wealthMult,
  BUY_RATE, ILLEGAL_MARKUP, SATURATION_STEP, SELL_RATE,
} from './state';

export type GoodsKind = 'ingredient' | 'potion';
export interface TradeParams { kind: GoodsKind; id: string; qty?: number }

const def = (kind: GoodsKind, id: string) => (kind === 'potion' ? find('potion', id) : find('ingredient', id));
const isIllegal = (kind: GoodsKind, id: string) => kind === 'potion' && !!find('potion', id)?.illegal;
const satKey = (s: RunState, id: string) => `${curLoc(s)?.region ?? 'none'}:${id}`;

export const saturationOf = (s: RunState, id: string) => alc(s).saturation[satKey(s, id)] ?? 0;
/** Price of the next unit sold here (before the repeat multiplier). */
export function sellPrice(s: RunState, kind: GoodsKind, id: string, extraSat = 0): number {
  const d = def(kind, id);
  if (!d) return 0;
  let p = d.value * SELL_RATE[kind] * wealthMult(curRegion(s)?.wealth);
  if (isIllegal(kind, id)) p *= ILLEGAL_MARKUP;
  p *= SATURATION_STEP ** (saturationOf(s, id) + extraSat);
  return Math.max(0, modded(s, 'price:sell', p));
}
export function buyPrice(s: RunState, kind: GoodsKind, id: string): number {
  const d = def(kind, id);
  if (!d) return Infinity;
  return Math.max(1, Math.round(modded(s, 'price:buy', d.value * BUY_RATE * wealthMult(curRegion(s)?.wealth))));
}

/** What the local market sells: local and common ingredients, ordinary legal potions (rare goods only in wealthy regions). */
export function marketStock(s: RunState): { ingredients: string[]; potions: string[] } {
  const loc = curLoc(s);
  if (!loc?.services.includes('market')) return { ingredients: [], potions: [] };
  const region = curRegion(s);
  const maxRarity = (region?.wealth ?? 1) >= 4 ? 2 : 1;
  const ingredients = all('ingredient').filter(i => rarityIdx(i.rarity) <= maxRarity
    && (rarityIdx(i.rarity) === 0 || region?.ingredientPool.includes(i.id) || i.regions.includes(loc.region))).map(i => i.id);
  const potions = all('potion').filter(p => !p.illegal && rarityIdx(p.rarity) <= maxRarity - 1 + (p.kind === 'healing' ? 1 : 0)
    && p.kind !== 'transmutation').map(p => p.id);
  return { ingredients, potions };
}

export function canBuy(s: RunState, p: TradeParams | undefined): true | string {
  if (!p?.id || !p.kind) return 'Choose what to buy';
  if (!curLoc(s)?.services.includes('market')) return 'No market here';
  const stock = marketStock(s);
  if (!(p.kind === 'potion' ? stock.potions : stock.ingredients).includes(p.id)) return 'Not sold here';
  const qty = Math.max(1, Math.floor(p.qty ?? 1));
  if (s.gold < buyPrice(s, p.kind, p.id) * qty) return 'Not enough gold';
  return true;
}
export function buy(s: RunState, p: TradeParams, ctx: Ctx) {
  const qty = Math.max(1, Math.floor(p.qty ?? 1));
  const cost = buyPrice(s, p.kind, p.id) * qty;
  applyEffects(s, [{ op: 'gold', amount: -cost }], ctx);
  if (p.kind === 'potion') addPotion(s, p.id, qty); else addIngredient(s, p.id, qty);
  return { ok: true, msg: `Bought ${qty}× ${def(p.kind, p.id)?.name ?? p.id} for ${cost} gold.` };
}

export function canSell(s: RunState, p: TradeParams | undefined): true | string {
  if (!p?.id || !p.kind) return 'Choose what to sell';
  const qty = Math.max(1, Math.floor(p.qty ?? 1));
  const have = p.kind === 'potion' ? potionQty(s, p.id) : ingredientQty(s, p.id);
  if (have < qty) return 'You do not have that many';
  const loc = curLoc(s);
  if (isIllegal(p.kind, p.id)) return loc && (loc.kind === 'city' || loc.kind === 'town') ? true : 'No fence out here';
  return loc?.services.includes('market') ? true : 'No market here';
}

/** Chance a black-market sale is caught. Bigger lots and a known face (Infamy) are riskier. */
export function illegalRisk(s: RunState, qty: number) {
  const infamy = find('meter', 'infamy') ? getMeter(s, 'infamy') : 0;
  return Math.min(0.6, Math.max(0.05, modded(s, 'alchemy:illegal_risk', 0.1 + 0.03 * qty + infamy / 400)));
}

/**
 * Sell a lot. Each unit saturates the regional market (×0.85 per unit already sold this season; saturation halves each
 * season), and the whole sale is scaled by the action's repeat multiplier. Illegal potions pay ×1.8, raise Infamy,
 * and risk being caught (lot confiscated, fine, Infamy and regional Reputation hits).
 */
export function sell(s: RunState, p: TradeParams, ctx: Ctx) {
  const qty = Math.max(1, Math.floor(p.qty ?? 1));
  const illegal = isIllegal(p.kind, p.id);
  const name = def(p.kind, p.id)?.name ?? p.id;
  let total = 0;
  for (let i = 0; i < qty; i++) total += sellPrice(s, p.kind, p.id, i);
  total = Math.round(total * ctx.scale);
  if (p.kind === 'potion') addPotion(s, p.id, -qty); else addIngredient(s, p.id, -qty);
  const a = alc(s);
  a.saturation[satKey(s, p.id)] = saturationOf(s, p.id) + qty;
  if (illegal) {
    meterAdd(s, 'infamy', Math.max(2, qty));
    if (chance(s, illegalRisk(s, qty))) {
      const fine = Math.round((def(p.kind, p.id)?.value ?? 10) * qty);
      applyEffects(s, [{ op: 'pay', amount: fine, allowDebt: true }], ctx);
      meterAdd(s, 'infamy', 5);
      meterAdd(s, 'reputation', -10, '$region');
      a.saturation[satKey(s, p.id)] -= qty;
      log(s, `The watch catches you selling ${name}. The lot is seized and you are fined ${fine} gold.`, 'bad');
      return { ok: true, msg: `Caught! ${qty}× ${name} confiscated.`, caught: true, gold: 0 };
    }
  }
  if (total > 0) applyEffects(s, [{ op: 'gold', amount: total }], ctx);
  return { ok: true, msg: `Sold ${qty}× ${name} for ${total} gold.`, caught: false, gold: total };
}

/** Season: saturation halves (markets recover). */
export function decaySaturation(s: RunState) {
  const sat = alc(s).saturation;
  for (const k of Object.keys(sat)) { sat[k] *= 0.5; if (sat[k] < 0.2) delete sat[k]; }
}
export { potionQty };
