/** Private run state of the creation system: s.sys.creation (plain JSON). */
import { sys, type RunState } from '../../core';

export interface CreationSys {
  /** sum of every slotsMod effect applied this run (talent, keystones, lodge ranks, feats, artifacts…) */
  slotMod: number;
  /** last slotsMod changes, newest first (for the UI tooltip) */
  slotLog: { amount: number; source: string; turn: number }[];
  /** cached effective beast-slot cap (hard-capped at 6); refreshed after actions, seasons and slotsMod */
  beastSlotCap: number;
  /** extra rank cap granted by crossTrain effects, per power system */
  crossBonus: Record<string, number>;
  /** how much of crossBonus has been added to each track's capBonus already (track key -> amount) */
  crossApplied: Record<string, number>;
  /** limits on cross-trained magic (read by magic/B): max schools and max school tier for non-magic classes */
  crossLimits: { magic: { maxSchools: number; maxTier: number } | null };
  /** creation parts that were rolled by "Random" in custom mode */
  randomParts: string[];
}
export const SYS = 'creation';
export const cs = (s: RunState) => sys<CreationSys>(s, SYS, () => ({
  slotMod: 0, slotLog: [], beastSlotCap: s.hero.beastSlots, crossBonus: {}, crossApplied: {}, crossLimits: { magic: null }, randomParts: [],
}));
