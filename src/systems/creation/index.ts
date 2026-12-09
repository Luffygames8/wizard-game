/**
 * Agent A — creation (§2) and the power-system framework glue (§4).
 * Owns: effect `slotsMod`, effect `crossTrain` (schema request), the beast-slot cap formula (modifier target
 * 'beastSlots'), cross-training caps/limits, the run-start hook that opens the class's primary track, and creation
 * helpers for the UI. See NOTES.md.
 */
import { z } from 'zod';
import { registerEffect, registerModProvider, registerPostAction, registerRunStart, registerSeasonHook } from '../../core';
import { applySlotsMod, beastSlotMods, refreshSlotCap } from './slots';
import { openClassTracks } from './tracks';
import { initCrossLimits, raiseCrossTrain, syncCrossBonus } from './crosstrain';
import { cs, SYS } from './state';

declare module '../../data/schemas' {
  interface EffectOps {
    /** Agent A (schema request): raise the cross-training cap of a power system by `amount` ranks (rare event/feat). */
    crossTrain: { system: string; amount?: number };
  }
}

export * from './slots';
export * from './tracks';
export * from './crosstrain';
export * from './creation';
export * from './pace';
export { cs as creationState, type CreationSys } from './state';

export function install() {
  registerEffect('slotsMod', (s, e: { amount: number }, ctx) => {
    applySlotsMod(s, e.amount, ctx.source ?? 'effect');
    ctx.notes.push(`Beast slots ${e.amount > 0 ? '+' : ''}${e.amount}`);
  }, { owner: SYS, schema: z.object({ op: z.literal('slotsMod'), amount: z.number().int() }).strict() });

  registerEffect('crossTrain', (s, e: { system: string; amount?: number }, ctx) => {
    raiseCrossTrain(s, e.system, e.amount ?? 1);
    ctx.notes.push(`Cross-training limit raised: ${e.system}`);
  }, { owner: SYS, schema: z.object({ op: z.literal('crossTrain'), system: z.string(), amount: z.number().int().min(1).optional() }).strict() });

  registerModProvider('creation:beastSlots', beastSlotMods);

  // order 50: before other systems' run-start hooks, so their code sees the primary track already open
  registerRunStart('creation:start', 50, s => {
    cs(s);
    openClassTracks(s);
    initCrossLimits(s);
    syncCrossBonus(s);
    refreshSlotCap(s);
  });
  registerPostAction('creation:sync', s => { syncCrossBonus(s); refreshSlotCap(s); });
  registerSeasonHook('creation:sync', 510, s => { syncCrossBonus(s); refreshSlotCap(s); });
}
