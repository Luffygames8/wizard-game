/**
 * Named merchants (roadmap §6.17): finite, local stock that refills slowly; travelling merchants walk a route;
 * what a merchant pays depends on what kind of merchant they are.
 */
import {
  applyEffects, evalCond, find, itemByRef, merchantOffer, modded, registerAction, registerActionOptions, sellItem, sys, canSellItem,
  allItems, type ItemView, type RunState,
} from '../../core';
import type { ContentOf } from '../../data/schemas';
import { all } from '../../core/db';

type MerchantDef = ContentOf<'merchant'>;
type Line = MerchantDef['stock'][number];
interface MerchantsState { left: Record<string, number[]>; refilled: Record<string, number> }
const ms = (s: RunState) => sys<MerchantsState>(s, 'merchants', () => ({ left: {}, refilled: {} }));

/** Where a merchant is this season: their shop, or the stop their route has reached. */
export function merchantLocation(s: RunState, m: MerchantDef): string | undefined {
  if (m.location) return m.location;
  if (!m.route?.length) return undefined;
  const off = [...m.id].reduce((a, c) => a + c.charCodeAt(0), 0);
  return m.route[(s.clock.turn + off) % m.route.length];
}
export const merchantsAt = (s: RunState, loc = s.location) => all('merchant').filter(m => merchantLocation(s, m) === loc && (!m.requires || evalCond(s, m.requires)));
/** What is left on a merchant's shelves (refilled every `restock` seasons). */
export function stockLeft(s: RunState, m: MerchantDef): number[] {
  const st = ms(s);
  const last = st.refilled[m.id];
  if (!st.left[m.id] || last === undefined || s.clock.turn - last >= m.restock) { st.left[m.id] = m.stock.map(l => l.qty); st.refilled[m.id] = s.clock.turn; }
  return st.left[m.id];
}
export function lineValue(l: Line): number {
  const d = l.kind === 'weapon' ? find('weapon', l.id) ?? find('armor', l.id) : find(l.kind, l.id);
  return (d as { value?: number } | undefined)?.value ?? 0;
}
export const lineName = (l: Line) => (l.kind === 'weapon' ? find('weapon', l.id) ?? find('armor', l.id) : find(l.kind, l.id))?.name ?? l.id;
/** Asking price: base value, the merchant's markup by level, travelling merchants' premium, and buy-price modifiers. */
export function buyPriceOf(s: RunState, m: MerchantDef, l: Line) {
  const base = l.price ?? lineValue(l);
  return Math.max(1, Math.round(modded(s, 'price:buy', base * (1 + 0.05 * (m.level - 1)) * (m.route ? 1.2 : 1))));
}
/** How much each kind of merchant cares about each kind of goods (they pay more for what they sell). */
const WANTS: Record<MerchantDef['type'], Record<string, number>> = {
  general_store: { trade: 1, food: 1, supply: 1, tool: 0.9 },
  bookshop: { tome: 1.3, manual: 1.25 },
  magical_merchant: { catalyst: 1.3, gem: 1.1, tome: 1, potion: 1 },
  weapon_merchant: { weapon: 1.3, armor: 1.1 },
  blacksmith: { weapon: 1.15, armor: 1.3, material: 1.3 },
  alchemy_shop: { potion: 1.3, ingredient: 1.3, consumable: 1.1 },
  rare_materials: { artifact: 1.2, gem: 1.3, catalyst: 1.2, material: 1.1 },
  beast_specialist: { egg: 1.4, food: 1.1 },
  specialty_equipment: { tool: 1.3, supply: 1.1, armor: 1 },
};
/** What this merchant offers for an item: the general market offer, scaled by how much this kind of merchant wants it. */
export function offerFrom(s: RunState, m: MerchantDef, v: ItemView) {
  const want = WANTS[m.type][v.category] ?? 0.6;
  return Math.max(0, Math.round(merchantOffer(s, v) * want * (1 + 0.03 * (m.level - 1))));
}
const typeLabel = (t: string) => t.replace(/_/g, ' ');
export const MERCHANT_LABEL = typeLabel;

export function installMerchants() {
  registerAction<{ merchant: string; line: number }>({
    id: 'merchant_buy', name: 'Buy from a merchant', category: 'trade', slots: 0, minutes: 30,
    desc: 'Every merchant has a few of each thing, and when they are gone they are gone until the next delivery.',
    available: (s, p) => {
      if (!merchantsAt(s).length) return 'hidden';
      if (!p?.merchant) return 'Choose what to buy';
      const m = merchantsAt(s).find(x => x.id === p.merchant);
      if (!m) return 'That merchant is not here';
      const l = m.stock[p.line]; if (!l) return 'Not sold here';
      if ((stockLeft(s, m)[p.line] ?? 0) <= 0) return 'Sold out until the next delivery';
      return s.gold >= buyPriceOf(s, m, l) ? true : `Costs ${buyPriceOf(s, m, l)} gold`;
    },
    run: (s, p, ctx) => {
      const m = find('merchant', p!.merchant)!; const l = m.stock[p!.line]; const price = buyPriceOf(s, m, l);
      applyEffects(s, [{ op: 'gold', amount: -price }, l.kind === 'weapon' ? { op: 'weapon', id: l.id } : l.kind === 'egg' ? { op: 'egg', id: l.id } : { op: l.kind, id: l.id, qty: 1 } as never], ctx);
      stockLeft(s, m)[p!.line]--;
      return { ok: true, msg: `You buy ${lineName(l)} from ${m.name} for ${price} gold.` };
    },
  });
  registerActionOptions<{ merchant: string; line: number }>('merchant_buy', s => merchantsAt(s).flatMap(m => m.stock.map((l, line) => ({ m, l, line })))
    .filter(x => (stockLeft(s, x.m)[x.line] ?? 0) > 0)
    .map(x => ({ params: { merchant: x.m.id, line: x.line }, label: `${lineName(x.l)} (${x.m.name}, ${buyPriceOf(s, x.m, x.l)} gold, ${stockLeft(s, x.m)[x.line]} left)` })));

  registerAction<{ merchant: string; ref: string }>({
    id: 'sell_to_merchant', name: 'Sell to a particular merchant', category: 'trade', slots: 0, minutes: 30,
    desc: 'A bookseller pays well for books and badly for swords. Pick your buyer.',
    available: (s, p) => {
      if (!merchantsAt(s).length) return 'hidden';
      if (!p?.merchant || !p.ref) return 'Choose a buyer and an item';
      if (!merchantsAt(s).some(m => m.id === p.merchant)) return 'That merchant is not here';
      return canSellItem(s, p.ref);
    },
    run: (s, p) => {
      const m = find('merchant', p!.merchant)!; const v = itemByRef(s, p!.ref)!;
      const base = merchantOffer(s, v);
      return sellItem(s, p!.ref, 1, 1, base > 0 ? offerFrom(s, m, v) / base : 1);
    },
  });
  registerActionOptions<{ merchant: string; ref: string }>('sell_to_merchant', s => merchantsAt(s).flatMap(m => allItems(s).filter(v => canSellItem(s, v.ref) === true)
    .map(v => ({ params: { merchant: m.id, ref: v.ref }, label: `${v.name} to ${m.name} (${offerFrom(s, m, v)} gold)` }))));
}
