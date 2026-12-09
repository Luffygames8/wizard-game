/** Loot tables (§18): outside a dungeon loot is applied at once; inside a delve it is CARRIED until you extract. */
import type { Effect } from '../../data/schemas';
import { applyEffects, chance, find, get, newCtx, weighted, sys, evalCond, rint, fork, canClaimUnique, type Ctx, type RunState, type RngHolder } from '../../core';
import { delveOf, depthMult, ds, repeatLootMult, type Delve } from './state';

/** Resolve "$dungeon" to the current delve's loot table. */
export function resolveTable(s: RunState, table: string): string | undefined {
  if (table === '$dungeon') { const d = delveOf(s); return d ? find('dungeon', d.dungeon)?.loot : undefined; }
  return table;
}
type Entry = ReturnType<typeof get<'lootTable'>>['entries'][number];
interface LootState { pity: Record<string, number>; saved: Record<string, { bundles: Effect[][]; claimed: boolean }> }
export const lootState = (s: RunState) => sys<LootState>(s, 'loot', () => ({ pity: {}, saved: {} }));
/** Entries that can drop now: conditions hold, and a unique artifact that is already claimed never drops again. */
export function eligibleEntries(s: RunState, table: string): Entry[] {
  return get('lootTable', table).entries.filter(e => evalCond(s, e.cond) && (!e.unique || canClaimUnique(s, e.unique)));
}
/** Probability of each entry (weight / total of eligible weights), for the item detail and loot views. */
export function lootOdds(s: RunState, table: string) {
  const es = eligibleEntries(s, table); const total = es.reduce((a, e) => a + e.weight, 0) || 1;
  return es.map(e => ({ effects: e.effects as Effect[], p: e.weight / total, qty: e.qty, unique: e.unique }));
}
/** Apply a quantity range: the bundle's qty fields are set to a roll in [min, max]. */
function withQty(rng: RngHolder, e: Entry): Effect[] {
  if (!e.qty) return e.effects as Effect[];
  const n = rint(rng, e.qty[0], e.qty[1]);
  return (e.effects as Effect[]).map(x => ('qty' in x ? { ...x, qty: n } : 'amount' in x && x.op === 'gold' ? { ...x, amount: (x as { amount: number }).amount * n } : x) as Effect);
}
/**
 * Roll a loot table `rolls` times; returns one effect bundle per roll. Uses the run RNG (or `rng`).
 * Pity: an entry with `pity: n` that has missed n−1 rolls in a row drops on the next (never unique entries).
 */
export function rollTable(s: RunState, table: string, rolls = 1, rng: RngHolder = s): Effect[][] {
  const t = get('lootTable', table);
  const L = lootState(s);
  const out: Effect[][] = [];
  for (let i = 0; i < rolls; i++) {
    const es = eligibleEntries(s, table);
    const due = es.find(e => e.pity && !e.unique && (L.pity[`${t.id}:${t.entries.indexOf(e)}`] ?? 0) >= e.pity - 1);
    const e = due ?? weighted(rng, es, x => x.weight);
    if (!e) continue;
    for (const x of es) if (x.pity && !x.unique) { const k = `${t.id}:${t.entries.indexOf(x)}`; L.pity[k] = x === e ? 0 : (L.pity[k] ?? 0) + 1; }
    out.push(withQty(rng, e));
  }
  return out;
}
/**
 * Rolled once and saved (roadmap §6.15): the same source (a chest, a boss, a hidden cache) always holds the same
 * loot, rolled from a stream derived from its key, and can be emptied once. Reloads and repeat visits change nothing.
 */
export function rollSaved(s: RunState, table: string, source: string, rolls = 1): Effect[][] | undefined {
  const L = lootState(s);
  const key = `${table}@${source}`;
  const prev = L.saved[key];
  if (prev?.claimed) return undefined;
  const entry = prev ?? (L.saved[key] = { bundles: rollTable(s, table, rolls, fork({ rng: s.seed }, key)), claimed: false });
  entry.claimed = true;
  return entry.bundles;
}
/** Current loot multiplier inside a delve: deeper floors pay more; repeat clears and repeated delves pay less. */
export function delveLootMult(s: RunState, d: Delve) {
  return { depth: depthMult(d.floor), grind: repeatLootMult(ds(s).clears[d.dungeon] ?? 0) * d.scale };
}
/**
 * Put rolled bundles into the delve's carried loot. Gold is pooled (×depth ×anti-grind); other bundles are kept whole,
 * except that on repeat clears each bundle survives only with chance = anti-grind multiplier ("picked over").
 */
export function carry(s: RunState, d: Delve, bundles: Effect[][], ctx: Ctx, rng: RngHolder = s) {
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
    if (grind < 1 && !chance(rng, grind)) { ctx.notes.push('Someone has picked this place over before you.'); continue; }
    d.carried.push(rest);
    ctx.notes.push(`Carried: ${describe(rest)}`);
  }
}
/** The `loot` op. */
export function lootOp(s: RunState, e: { table: string; rolls?: number; source?: string }, ctx: Ctx) {
  const table = resolveTable(s, e.table);
  if (!table || !find('lootTable', table)) { ctx.notes.push('Nothing of value.'); return; }
  const d = delveOf(s);
  let rolls = e.rolls ?? 1;
  if (d && !e.source) {
    // roadmap §6.14: every roll inside a delve is keyed to its room and the dungeon's reset period, rolled from the
    // save seed and claimed once. Reloading, detours or other rolls cannot change it; a cleared chest stays empty.
    const def = find('dungeon', d.dungeon);
    const period = def?.reset === 'once' ? 'once' : def?.reset === 'seasonal' ? `y${Math.floor(s.clock.turn / 4)}` : `v${d.visit}`;
    const rk = `${d.floor}:${d.room}`; d.lootN ??= {};
    const n = d.lootN[rk] = (d.lootN[rk] ?? 0) + 1;
    const src = `delve:${d.dungeon}:${period}:${rk}:${n}`;
    if (chance(fork({ rng: s.seed }, `${src}:extra`), Math.min(0.6, d.floor * 0.08))) rolls++;
    const got = rollSaved(s, table, src, rolls);
    if (!got) { ctx.notes.push('Already emptied.'); return; }
    carry(s, d, got, ctx, fork({ rng: s.seed }, `${src}:grind`)); return;
  }
  const saved = e.source ?? (get('lootTable', table).saved ? s.location : undefined);
  if (saved) {
    const got = rollSaved(s, table, saved, rolls);
    if (!got) { ctx.notes.push('Already emptied.'); return; }
    if (!d) { for (const b of got) applyEffects(s, b, ctx); return; }
    carry(s, d, got, ctx); return;
  }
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
