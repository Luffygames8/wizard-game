/**
 * Combat API. Agent L (src/systems/combat) owns the resolver and the `combat` effect.
 * Every other system contributes through these providers, so L never imports another system:
 *   stats    — passive bonuses (weapon power from E, martial level from C, armor, potions active…)
 *   options  — tactical pre-choices the player can pick before/during a fight (spells B, techniques C, potions D…)
 *   allies   — who fights beside you (beasts F, companions/apprentices H)
 *   hooks    — called after every fight (XP for B/C, bond for F, feats for G, wounds…)
 */
import type { Effect } from '../data/schemas';
import type { RunState } from './state';
import type { Ctx } from './registry';

export interface CombatStats { hp: number; atk: number; def: number; spd: number }
export interface CombatOption {
  id: string;            // unique, e.g. "spell:fireball", "tech:gale_step", "potion:fire_bomb"
  name: string; system: string; desc?: string;
  kind: 'attack' | 'defend' | 'heal' | 'buff' | 'debuff' | 'control' | 'summon' | 'flee' | 'utility';
  power: number; element?: string; tags?: string[];
  /** paid when used (mana, vigor, items, honor for dishonorable techniques…) */
  cost?: Effect[];
  /** uses per fight; default 1 */
  uses?: number;
}
export interface CombatAlly { id: string; name: string; kind: 'beast' | 'companion'; system: string; stats: CombatStats; element?: string; abilities: string[] }
export interface CombatContext {
  enemy: string; context?: string; deadly?: boolean;
  /** option ids the player picked */
  chosen: string[];
  /** list what is known even when it cannot be paid for right now (command fights show the reason) */
  all?: boolean;
}
export interface CombatResult {
  won: boolean; fled: boolean; rounds: number; context?: string; enemy: string;
  usedOptions: string[]; alliesDown: string[]; damageTaken: number; deadly?: boolean;
}
export interface CombatProvider {
  id: string;
  stats?: (s: RunState) => Partial<CombatStats>;
  options?: (s: RunState, c: CombatContext) => CombatOption[];
  allies?: (s: RunState, c: CombatContext) => CombatAlly[];
  /** called when one of this provider's options is used; apply XP/side effects (costs are paid by L) */
  onUse?: (s: RunState, optionId: string, ctx: Ctx, nth?: number) => void;   // nth: which use this fight; XP is for the first
  /** command fights: a catalogue ability of this craft was used; called once per craft per fight, so it teaches as the old options do */
  practise?: (s: RunState, craft: { discipline: string; school?: string }, ctx: Ctx) => void;
  /** called once after the fight */
  after?: (s: RunState, r: CombatResult, ctx: Ctx) => void;
}
export const COMBAT: CombatProvider[] = [];
export function registerCombatProvider(p: CombatProvider) {
  if (COMBAT.some(x => x.id === p.id)) throw new Error(`combat provider "${p.id}" already registered`);
  COMBAT.push(p);
}
export function _resetCombat() { COMBAT.length = 0; }
