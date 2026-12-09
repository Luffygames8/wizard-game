/** Apothecary property (§7): set-up cost, per-season upkeep and income, shelf stock, inspection risk. */
import { applyEffects, chance, find, getMeter, log, modded, newCtx, type RunState } from '../../core';
import { alc, addPotion, curLoc, curRegion, meterAdd, potionQty, rank, wealthMult, XP } from './state';
import { xp } from './craft';

export const APOTHECARY_MIN_RANK = 1;
export const setupCost = (s: RunState) => Math.round(120 * wealthMult(curRegion(s)?.wealth));

export function canOpen(s: RunState): true | string {
  if (alc(s).apothecary) return 'You already run an apothecary';
  if (rank(s) < APOTHECARY_MIN_RANK) return 'Requires Novice alchemy';
  const loc = curLoc(s);
  if (!loc || !(loc.kind === 'city' || loc.kind === 'town') || !loc.services.includes('market')) return 'Needs a town or city with a market';
  if (s.gold < setupCost(s)) return `Costs ${setupCost(s)} gold`;
  return true;
}
export function open(s: RunState) {
  const cost = setupCost(s);
  applyEffects(s, [{ op: 'gold', amount: -cost }]);
  const loc = curLoc(s)!;
  alc(s).apothecary = { location: loc.id, region: loc.region, openedTurn: s.clock.turn, stock: {}, inspections: 0 };
  return { ok: true, msg: `You open an apothecary in ${loc.name} for ${cost} gold.` };
}
export function canStock(s: RunState, p: { potion: string; qty?: number } | undefined): true | string {
  const ap = alc(s).apothecary;
  if (!ap) return 'hidden';
  if (s.location !== ap.location) return 'You must be at your shop';
  if (!p?.potion || potionQty(s, p.potion) < Math.max(1, p.qty ?? 1)) return 'You do not have that many';
  return true;
}
export function stock(s: RunState, p: { potion: string; qty?: number }) {
  const qty = Math.max(1, Math.floor(p.qty ?? 1));
  const ap = alc(s).apothecary!;
  addPotion(s, p.potion, -qty);
  ap.stock[p.potion] = (ap.stock[p.potion] ?? 0) + qty;
  return { ok: true, msg: `Stocked ${qty}× ${find('potion', p.potion)?.name ?? p.potion}.` };
}
export function close(s: RunState) {
  const a = alc(s);
  const ap = a.apothecary!;
  for (const [id, n] of Object.entries(ap.stock)) addPotion(s, id, n);
  a.apothecary = undefined;
  return { ok: true, msg: 'You close the shop and take back your stock.' };
}

/**
 * Season hook. Upkeep 10 + 6×wealth (debt if unpaid). Income: walk-in trade (4 + 4×rank)×wealth mult (halved if you
 * are not in the region), plus up to 2 + rank/2 shelf potions sold at 70% value (saturating the regional market;
 * illegal ones ×1.6 and +1 Infamy each). Inspection chance 10% (+15% if illegal stock, + Infamy/500):
 * illegal stock is confiscated, 80 gold fine, Infamy +6, Reputation −10, and 30% chance the licence is revoked.
 */
export function apothecarySeason(s: RunState) {
  const a = alc(s);
  const ap = a.apothecary;
  if (!ap) return;
  const region = find('region', ap.region);
  const wm = wealthMult(region?.wealth);
  const ctx = newCtx({ source: 'alchemy:apothecary' });
  const upkeep = Math.round(10 + 6 * (region?.wealth ?? 1));
  applyEffects(s, [{ op: 'pay', amount: upkeep, allowDebt: true }], ctx);
  const here = find('location', s.location)?.region === ap.region;
  // walk-in trade follows how well the shop is run as a business (roadmap §6.18; 1 with no business record)
  let income = Math.round((4 + 4 * rank(s)) * wm * (here ? 1 : 0.5) * modded(s, 'business:apothecary', 1));
  let sold = 0;
  const slots = 2 + Math.floor(rank(s) / 2);
  const ids = Object.keys(ap.stock).sort((x, y) => (find('potion', y)?.value ?? 0) - (find('potion', x)?.value ?? 0) || x.localeCompare(y));
  for (const id of ids) {
    const p = find('potion', id);
    while (sold < slots && (ap.stock[id] ?? 0) > 0) {
      const key = `${ap.region}:${id}`;
      const sat = a.saturation[key] ?? 0;
      income += Math.round((p?.value ?? 0) * 0.7 * wm * (p?.illegal ? 1.6 : 1) * 0.85 ** sat);
      a.saturation[key] = sat + 1;
      if (p?.illegal) meterAdd(s, 'infamy', 1);
      ap.stock[id]--; sold++;
    }
    if (!ap.stock[id]) delete ap.stock[id];
  }
  if (income > 0) applyEffects(s, [{ op: 'gold', amount: income }], ctx);
  xp(s, XP.apothecary, 'apothecary', 1);
  const illegalStock = Object.keys(ap.stock).filter(id => find('potion', id)?.illegal);
  const infamy = find('meter', 'infamy') ? getMeter(s, 'infamy') : 0;
  const inspected = chance(s, 0.1 + (illegalStock.length ? 0.15 : 0) + infamy / 500);
  if (inspected) {
    ap.inspections++;
    if (illegalStock.length) {
      for (const id of illegalStock) delete ap.stock[id];
      applyEffects(s, [{ op: 'pay', amount: 80, allowDebt: true }], ctx);
      meterAdd(s, 'infamy', 6);
      meterAdd(s, 'reputation', -10, ap.region);
      log(s, 'Inspectors find contraband on your shelves. It is seized and you are fined.', 'bad');
      if (chance(s, 0.3)) { a.apothecary = undefined; log(s, 'Your apothecary licence is revoked.', 'bad'); }
    } else {
      meterAdd(s, 'reputation', 2, ap.region);
      meterAdd(s, 'prestige', 1);
      log(s, 'An inspector finds your apothecary in good order.', 'info');
    }
  }
  if (a.apothecary) a.apothecary.last = { income, upkeep, sold, inspected };
}
