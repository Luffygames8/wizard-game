import type { Effect } from '../data/schemas';
import { REG, type Ctx } from './registry';
import type { RunState } from './state';

export function newCtx(partial: Partial<Ctx> = {}): Ctx { return { scale: 1, notes: [], ...partial }; }

export function applyEffect(s: RunState, eff: Effect, ctx: Ctx) {
  if (s.status === 'ended') return;
  const reg = REG.effects.get(eff.op);
  if (!reg) throw new Error(`unknown effect op "${eff.op}"`);
  reg.fn(s, eff, ctx);
}
export function applyEffects(s: RunState, effs: readonly Effect[] | undefined, ctx: Ctx = newCtx()) {
  for (const e of effs ?? []) { if (s.status === 'ended') break; applyEffect(s, e, ctx); }
  return ctx;
}
/** Whether a list of cost effects can be paid right now (gold, resources, items, meters marked spendable). */
export function canAfford(s: RunState, effs: readonly Effect[] | undefined, ctx: Ctx = newCtx()): boolean {
  for (const e of effs ?? []) {
    const reg = REG.effects.get(e.op);
    if (reg?.affordable && !reg.affordable(s, e, ctx)) return false;
  }
  return true;
}
