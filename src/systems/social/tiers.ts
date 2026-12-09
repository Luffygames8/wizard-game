/** Relationship tier helpers (§13). */
import { RELATION_TIERS } from '../../data/schemas';
import { relTierOf, tierIndex, type RunState } from '../../core';

export type Tier = (typeof RELATION_TIERS)[number];
export const STRANGER = tierIndex('stranger');
export function tierOf(s: RunState, npc: string): Tier { return relTierOf(s.relations[npc]?.value ?? 0); }
/**
 * "At least" for positive tiers, "at least as hostile" for negative ones:
 *   atTier(s, id, 'friend') → friend, close friend, confidant or sworn ally
 *   atTier(s, id, 'rival')  → rival, enemy or nemesis
 */
export function meetsTier(t: Tier, min: string): boolean {
  const want = tierIndex(min);
  if (want < 0) return false;
  const have = tierIndex(t);
  return want < STRANGER ? have <= want : have >= want;
}
export const atTier = (s: RunState, npc: string, min: string) => !!s.npcs[npc]?.alive && meetsTier(tierOf(s, npc), min);
/** steps above Acquaintance (0 for acquaintance, 4 for sworn ally); negative below */
export const tierSteps = (s: RunState, npc: string) => tierIndex(tierOf(s, npc)) - tierIndex('acquaintance');
export const TIER_NAMES: Record<Tier, string> = {
  nemesis: 'Nemesis', enemy: 'Enemy', rival: 'Rival', disliked: 'Disliked', wary: 'Wary', stranger: 'Stranger',
  acquaintance: 'Acquaintance', friend: 'Friend', close_friend: 'Close Friend', confidant: 'Confidant', sworn_ally: 'Sworn Ally',
};
/** What each tier unlocks (UI copy). */
export const TIER_UNLOCKS: Partial<Record<Tier, string[]>> = {
  acquaintance: ['Trade', 'Ask for rumors'],
  friend: ['Spar / train together', 'Borrow a little gold', 'Bring them on contracts'],
  close_friend: ['Travel as a companion', 'Introductions to their faction', 'Vouch for licenses'],
  confidant: ['Teach you their craft (mentor)', 'Shelter you when hunted', 'Share secrets'],
  sworn_ally: ['Fight to the death for you', 'Custody of your apprentices and beasts', 'Lend you Influence'],
  rival: ['Challenges you to duels', 'Competes for contracts and brackets'],
  enemy: ['Sabotage', 'Spreads rumors', 'Reports your crimes'],
  nemesis: ['Sends assassins', 'May side with the Calamity'],
};
