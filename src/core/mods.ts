/**
 * Passive modifiers. Target naming convention (systems may add more):
 *   attr:<attr>            res:<id>:max          res:<id>:regen
 *   xp:*  xp:<system>  xp:school:<id>             check:*  check:<label>
 *   meter:<id>             gold:income           price:buy  price:sell
 *   beastSlots             doom:rate             upkeep
 */
import type { Attr, Modifier } from '../data/schemas';
import { find } from './db';
import { REG, type Ctx } from './registry';
import type { RunState } from './state';
import { evalCond } from './conditions';

export function collectMods(s: RunState): Modifier[] {
  const out: Modifier[] = [];
  const push = (m?: Modifier[]) => { if (m) out.push(...m); };
  const race = find('race', s.hero.race);
  push(race?.mods);
  if (s.hero.lineage) push(race?.lineages?.find(l => l.id === s.hero.lineage)?.mods);
  push(find('background', s.hero.background)?.mods);
  push(find('talent', s.hero.talent)?.mods);
  push(find('flaw', s.hero.flaw)?.mods);
  for (const inj of s.injuries) push(find('injury', inj)?.mods);
  for (const st of s.inventory) push(find('item', st.id)?.mods);
  for (const p of REG.modProviders) push(p.fn(s));
  return out;
}

/** Sum of additive and product of multiplicative modifiers for a target (and its wildcard parent). */
export function modTotals(s: RunState, target: string, exact = false): { add: number; mul: number } {
  const wild = !exact && target.includes(':') ? target.slice(0, target.indexOf(':')) + ':*' : undefined;
  let add = 0, mul = 1;
  const ctx: Ctx = { scale: 1, notes: [] };
  for (const m of collectMods(s)) {
    if (m.target !== target && m.target !== wild) continue;
    if (m.cond && !evalCond(s, m.cond, ctx)) continue;
    add += m.add ?? 0; mul *= m.mul ?? 1;
  }
  return { add, mul };
}
export function modded(s: RunState, target: string, base: number): number {
  const { add, mul } = modTotals(s, target);
  return (base + add) * mul;
}
/** Apply only modifiers whose target matches exactly (no wildcard parent). */
export function moddedExact(s: RunState, target: string, base: number): number {
  const { add, mul } = modTotals(s, target, true);
  return (base + add) * mul;
}
export function attr(s: RunState, id: Attr): number { return Math.max(1, Math.round(modded(s, `attr:${id}`, s.hero.attrs[id]))); }
export function resMax(s: RunState, id: string): number { const r = s.res[id]; return r ? Math.max(1, Math.round(modded(s, `res:${id}:max`, r.max))) : 0; }
