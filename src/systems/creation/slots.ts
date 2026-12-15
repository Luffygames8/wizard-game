/**
 * Beast-slot rules (§2.5). Base = class + race + lineage (computed by core into s.hero.beastSlots).
 * Every other change goes through the `slotsMod` effect (talent, keystone beasts, Beastmasters' Lodge ranks,
 * the Pack Leader feat, artifacts…) and is summed in s.sys.creation.slotMod.
 * The effective cap is exposed through the modifier target 'beastSlots':
 *     modded(s, 'beastSlots', s.hero.beastSlots)   // already clamped to 0..6 (hard cap)
 * Our mod provider measures every other 'beastSlots' modifier and adds exactly what is needed so the total lands
 * inside [0, BEAST_SLOT_HARD_CAP].
 */
import { modded, modTotals, type RunState } from '../../core';
import type { Modifier } from '../../data/schemas';
import { cs } from './state';

export const BEAST_SLOT_HARD_CAP = 6;

let measuring = false;
export function beastSlotMods(s: RunState): Modifier[] {
  if (measuring) return [];
  const mine = (s.sys.creation as { slotMod?: number } | undefined)?.slotMod ?? 0;
  let others: { add: number; mul: number };
  measuring = true;
  try { others = modTotals(s, 'beastSlots', true); } finally { measuring = false; }
  const base = s.hero.beastSlots;
  const raw = (base + others.add + mine) * others.mul;
  const target = Math.max(0, Math.min(BEAST_SLOT_HARD_CAP, Math.floor(raw)));
  const add = (others.mul > 0 ? target / others.mul : 0) - base - others.add;
  return Math.abs(add) < 1e-9 ? [] : [{ target: 'beastSlots', add }];
}

/** Effective party cap: base (class + race + lineage) + every slot modifier, hard-capped at 6. */
export function beastSlotCap(s: RunState): number {
  return Math.max(0, Math.min(BEAST_SLOT_HARD_CAP, Math.round(modded(s, 'beastSlots', s.hero.beastSlots))));
}
export function refreshSlotCap(s: RunState) { cs(s).beastSlotCap = beastSlotCap(s); }

export function applySlotsMod(s: RunState, amount: number, source: string) {
  const st = cs(s);
  st.slotMod += amount;
  st.slotLog.unshift({ amount, source, turn: s.clock.turn });
  if (st.slotLog.length > 20) st.slotLog.length = 20;
  refreshSlotCap(s);
}
