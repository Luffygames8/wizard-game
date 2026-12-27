/**
 * One item system (roadmap §5.4). Every item the hero holds, whichever system stores it (core stacks, smithing gear
 * and materials, alchemy potions and ingredients), is exposed as an ItemView with the same shape: definition,
 * quantity, quality, condition, value, uniqueness, uses and provenance. Systems register an ItemHolder; core lists,
 * prices and sells through it, so "sell anything" and provenance work the same everywhere.
 */
import { z } from 'zod';
import { find } from './db';
import { registerAction, registerActionOptions } from './registry';
import { log, type RunState } from './state';
import { modded } from './mods';
import { applyEffects } from './effects';
import { isUnique, releaseUnique, uniques } from './uniques';

export type ItemUse = 'sell' | 'equip' | 'consume' | 'craft' | 'research' | 'donate' | 'study';
export interface Provenance { origin: string; turn: number; by?: string; place?: string }
/** How a made thing was made, where the holder knows it (S15: delivering work somebody asked for). A view, never saved. */
export interface Made { tpl: string; material?: string; by?: string; reforgedBy?: string; /** already offered to judges */ judged?: boolean }
export interface ItemView {
  made?: Made;
  /** "<holder>:<key>", stable while the item exists */
  ref: string; holder: string; id: string; name: string; category: string;
  qty: number; quality: string; condition: number; value: number; rarity?: string;
  unique: boolean; equipped?: boolean; illegal?: boolean; uses: ItemUse[];
  provenance: Provenance[];
}
export interface ItemHolder {
  id: string;
  list: (s: RunState) => ItemView[];
  /** take `qty` away (sold, given, lost); return false if impossible */
  remove: (s: RunState, v: ItemView, qty: number) => boolean;
  /** sale price for `qty` units here and now (defaults to half value) */
  price?: (s: RunState, v: ItemView, qty: number) => number;
  /** called after a sale (market gluts, saturation) */
  sold?: (s: RunState, v: ItemView, qty: number) => void;
}
const HOLDERS = new Map<string, ItemHolder>();
export function registerItemHolder(h: ItemHolder) { HOLDERS.set(h.id, h); }

export function allItems(s: RunState): ItemView[] { return [...HOLDERS.values()].flatMap(h => h.list(s)); }
export function itemByRef(s: RunState, ref: string) { return allItems(s).find(v => v.ref === ref); }
export const SELL_FRACTION = 0.5;
export function salePrice(s: RunState, v: ItemView, qty = 1) {
  const h = HOLDERS.get(v.holder);
  const base = h?.price ? h.price(s, v, qty) : v.value * SELL_FRACTION * qty;
  return Math.max(0, Math.round(h?.price ? base : modded(s, 'price:sell', base)));
}
/** What the merchants here will pay (roadmap §6.15): specialty, demand, reputation and the like, from offer mods. */
export type OfferMod = (s: RunState, v: ItemView) => number;
const OFFER_MODS: OfferMod[] = [];
export function registerOfferMod(fn: OfferMod) { OFFER_MODS.push(fn); }
const SALE_HOOKS: ((s: RunState, v: ItemView, qty: number) => void)[] = [];
export function registerSaleHook(fn: (s: RunState, v: ItemView, qty: number) => void) { SALE_HOOKS.push(fn); }
export function merchantOffer(s: RunState, v: ItemView, qty = 1) {
  return Math.max(0, Math.round(salePrice(s, v, qty) * OFFER_MODS.reduce((m, f) => m * f(s, v), 1)));
}
export function provenanceNow(s: RunState, origin: string, by?: string): Provenance {
  return { origin, turn: s.clock.turn, by, place: s.location };
}

const hasMarket = (s: RunState) => {
  const l = find('location', s.location);
  return !!l && (l.services.includes('market') || l.kind === 'city' || l.kind === 'town');
};
export function canSellItem(s: RunState, ref: string, qty = 1): true | string {
  const v = itemByRef(s, ref);
  if (!v) return 'You do not have that';
  if (!v.uses.includes('sell')) return 'No one will buy that';
  if (v.equipped) return 'Unequip it first';
  if (v.illegal) return 'Only a fence will touch that';
  if (qty < 1 || qty > v.qty) return 'You do not have that many';
  return hasMarket(s) ? true : 'No buyers out here';
}
export function sellItem(s: RunState, ref: string, qty = 1, scale = 1, mult = 1): { ok: boolean; msg: string; gold: number } {
  const ok = canSellItem(s, ref, qty);
  if (ok !== true) return { ok: false, msg: ok, gold: 0 };
  const v = itemByRef(s, ref)!;
  const h = HOLDERS.get(v.holder)!;
  const price = Math.round(merchantOffer(s, v, qty) * scale * mult);
  if (v.unique) releaseUnique(s, v.id, 'sold', s.location);
  if (!h.remove(s, v, qty)) return { ok: false, msg: 'Could not part with it', gold: 0 };
  h.sold?.(s, v, qty);
  for (const f of SALE_HOOKS) f(s, v, qty);
  if (price > 0) applyEffects(s, [{ op: 'gold', amount: price }]);
  if (v.unique) log(s, `You sell ${v.name}. It passes out of your hands, and will not come back as another copy.`, 'info');
  return { ok: true, msg: `Sold ${qty > 1 ? `${qty}× ` : ''}${v.name} for ${price} gold.`, gold: price };
}

/** Part with an item without selling it (donated, given): uniques keep their identity and history. */
export function takeItem(s: RunState, ref: string, qty: number, release?: { state: 'transferred' | 'lost' | 'destroyed'; to?: string }): ItemView | undefined {
  const v = itemByRef(s, ref); if (!v || v.qty < qty) return undefined;
  const h = HOLDERS.get(v.holder)!;
  if (v.unique) releaseUnique(s, v.id, release?.state ?? 'transferred', release?.to ?? s.location);
  return h.remove(s, v, qty) ? v : undefined;
}
/** The core inventory (s.inventory) as a holder. Artifacts in it are the world's unique items. */
const coreHolder: ItemHolder = {
  id: 'core',
  list: s => s.inventory.filter(st => st.qty > 0).map(st => {
    const d = find('item', st.id);
    const kind = d?.kind ?? 'misc';
    const uses: ItemUse[] = [];
    if (kind !== 'key') uses.push('sell', 'donate');
    if (d?.effects.length) uses.push('consume');
    if (kind === 'tome' || kind === 'manual') uses.push('study', 'research');
    if (kind === 'catalyst' || kind === 'gem' || kind === 'trade') uses.push('craft');
    const unique = isUnique(st.id);
    const prov = unique ? (uniques(s)[st.id]?.history ?? []).map(h => ({ origin: h.event, turn: h.turn, by: h.by })) : (st.prov ?? []);
    return {
      ref: `core:${st.id}`, holder: 'core', id: st.id, name: d?.name ?? st.id, category: unique ? 'artifact' : kind, qty: st.qty,
      quality: st.quality ?? 'normal', condition: st.condition ?? 100, value: d?.value ?? 0, rarity: d?.rarity, unique,
      illegal: d?.illegal, uses, provenance: prov,
    };
  }),
  remove: (s, v, qty) => {
    const st = s.inventory.find(i => i.id === v.id);
    if (!st || st.qty < qty) return false;
    st.qty -= qty;
    if (st.qty <= 0) s.inventory.splice(s.inventory.indexOf(st), 1);
    return true;
  },
};

export function installItems(owner: string) {
  registerItemHolder(coreHolder);
  registerAction<{ ref: string; qty?: number }>({
    id: 'sell_item', name: 'Sell an item', category: 'trade', slots: 0, minutes: 30, fatigueKey: (_s, p) => (p?.ref ? `sell:${p.ref}` : undefined),
    desc: 'Sell anything you carry: goods, gear, potions, materials or treasures.',
    available: (s, p) => {
      if (!p?.ref) return allItems(s).some(v => canSellItem(s, v.ref) === true) ? 'Choose an item' : 'hidden';
      return canSellItem(s, p.ref, Math.max(1, Math.floor(p.qty ?? 1)));
    },
    run: (s, p, ctx) => sellItem(s, p!.ref, Math.max(1, Math.floor(p!.qty ?? 1)), ctx.scale),
  });
  registerActionOptions<{ ref: string; qty?: number }>('sell_item', s => allItems(s).filter(v => canSellItem(s, v.ref) === true)
    .map(v => ({ label: `${v.name}${v.qty > 1 ? ` (x${v.qty})` : ''}`, params: { ref: v.ref, qty: 1 }, group: v.category,
      hint: `${v.quality !== 'normal' ? `${v.quality} · ` : ''}offered ${merchantOffer(s, v, 1)} gold${v.unique ? ' · unique' : ''}` })));
  void z; void owner;
}
