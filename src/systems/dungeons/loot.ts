/** Loot tables (§18): outside a dungeon loot is applied at once; inside a delve it is CARRIED until you extract. */
import type { Effect } from '../../data/schemas';
import { applyEffects, chance, find, get, newCtx, weighted, type Ctx, type RunState } from '../../core';
import { delveOf, depthMult, ds, repeatLootMult, type Delve } from './state';

/** Resolve "$dungeon" to the current delve's loot table. */
export function resolveTable(s: RunState, table: string): string | undefined {
  if (table === '$dungeon') { const d = delveOf(s); return d ? find('dungeon', d.dungeon)?.loot : undefined; }
  return table;
}
/** Roll a loot table `rolls` times; returns one effect bundle per roll. Uses the run RNG. */
export function rollTable(s: RunState, table: string, rolls = 1): Effect[][] {
  const t = get('lootTable', table);
  const out: Effect[][] = [];
  for (let i = 0; i < rolls; i++) { const e = weighted(s, t.entries, x => x.weight); if (e) out.push(e.effects as Effect[]); }
  return out;
}
/** Current loot multiplier inside a delve: deeper floors pay more; repeat clears and repeated delves pay less. */
export function delveLootMult(s: RunState, d: Delve) {
  return { depth: depthMult(d.floor), grind: repeatLootMult(ds(s).clears[d.dungeon] ?? 0) * d.scale };
}
/**
 * Put rolled bundles into the delve's carried loot. Gold is pooled (×depth ×anti-grind); other bundles are kept whole,
 * except that on repeat clears each bundle survives only with chance = anti-grind multiplier ("picked over").
 */
export function carry(s: RunState, d: Delve, bundles: Effect[][], ctx: Ctx) {
  const { depth, grind } = delveLootMult(s, d);
  for (const b of bundles) {
    const rest: Effect[] = [];
    for (const e of b) {
      if (e.op === 'gold' && e.amount > 0) {
        const g = Math.max(1, Math.round(e.amount * depth * grind));
        d.carriedGold += g; ctx.notes.push(`Carried: +${g} gold`);
      } else rest.push(e);
    }
    if (!rest.length) continue;
    if (grind < 1 && !chance(s, grind)) { ctx.notes.push('Someone has picked this place over before you.'); continue; }
    d.carried.push(rest);
    ctx.notes.push(`Carried: ${describe(rest)}`);
  }
}
/** The `loot` op. */
export function lootOp(s: RunState, e: { table: string; rolls?: number }, ctx: Ctx) {
  const table = resolveTable(s, e.table);
  if (!table || !find('lootTable', table)) { ctx.notes.push('Nothing of value.'); return; }
  const d = delveOf(s);
  let rolls = e.rolls ?? 1;
  if (d && chance(s, Math.min(0.6, d.floor * 0.08))) rolls++; // deeper floors: a chance of one extra roll
  const bundles = rollTable(s, table, rolls);
  if (!d) { for (const b of bundles) applyEffects(s, b, ctx); return; }
  carry(s, d, bundles, ctx);
}
/** Bank part of the carried loot: lose fraction `lose` (gold exactly, bundles each with that chance), apply the rest. */
export function bank(s: RunState, d: Delve, lose: number, ctx: Ctx = newCtx({ source: 'dungeon' })) {
  const lostGold = Math.round(d.carriedGold * lose);
  const gold = d.carriedGold - lostGold;
  let lostB = 0; const keep: Effect[][] = [];
  for (const b of d.carried) { if (lose > 0 && (lose >= 1 || chance(s, lose))) lostB++; else keep.push(b); }
  if (gold > 0) applyEffects(s, [{ op: 'gold', amount: gold }], ctx);
  for (const b of keep) applyEffects(s, b, ctx);
  d.carriedGold = 0; d.carried = [];
  return { banked: { gold, bundles: keep.length }, lost: { gold: lostGold, bundles: lostB } };
}
/** Short human label for an effect bundle (UI). */
export function describe(effs: Effect[]): string {
  return effs.map(e => {
    const a = e as Record<string, unknown>;
    const id = (a.id ?? a.weapon ?? a.table ?? '') as string;
    const qty = typeof a.qty === 'number' && a.qty !== 1 ? ` ×${a.qty}` : '';
    if (e.op === 'item') return `${find('item', id)?.name ?? id}${qty}`;
    if (e.op === 'gold') return `${e.amount} gold`;
    return id ? `${e.op}: ${id}${qty}` : e.op;
  }).join(', ');
}
