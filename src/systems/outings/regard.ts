/**
 * Millbrook remembers: what the hero has done for the town (read from the outings' own state, nothing new to track) earns a word from someone,
 * and the word changes something that lasts: a price, a bed, a draught, work with the goats, and at last a place among the town's own.
 * A perk is held once it has been said (a flag `town:<who>`); words in src/data/outings/regard.content.ts.
 */
import type { RunState } from '../../core';
import type { OutingState } from './state';
import { coolWith } from './trust';

export const PERKS = ['odo', 'henna', 'hollis', 'wren', 'bramble'] as const;
export type Perk = (typeof PERKS)[number];
export const PERK_FROM: Record<Perk, string> = { odo: 'hl_miller_odo', henna: 'hl_miller_odo', hollis: 'hl_reeve_hollis', wren: 'hl_herbalist_wren', bramble: 'hl_tamer_bramble' };
export const PERK_GIVES: Record<Perk, string> = {
  odo: 'Odo’s friend price', henna: 'Henna’s carriage: better selling', hollis: 'a room at the inn on the town', wren: 'a draught from Wren each season', bramble: 'Bramble’s goats' };
/** how many perks it takes to be counted one of the town's own */
export const OWN_NEEDS = 4;
export const TOWN_KEEPSAKE = 'keepsake_town_token';

export const EARNED: Record<Perk, (o: OutingState) => boolean> = {
  odo: o => o.round.n >= 3 || o.story.odo === 3 || o.grown.ch.odo === 3,
  henna: o => o.road.cart === 3,
  hollis: o => o.grown.work.n >= 2 || o.story.hollis === 3 || o.box === 'hollis',
  wren: o => o.basket.n >= 3 || o.story.wren === 3,
  bramble: o => o.wander.stage === 3 && (o.story.bramble === 3 || !!o.told),
};
export const holds = (s: RunState, who: Perk | 'own') => !!s.flags[`town:${who}`];
/** Silver quietly kept from the millers costs Odo's price until it is owned up to. */
export const odoWary = (o: OutingState) => o.box === 'kept' && !o.owned;

export function regardAsks(s: RunState, o: OutingState, npc: string): { id: string; label: string; scene: string }[] {
  const out: { id: string; label: string; scene: string }[] = [];
  for (const k of PERKS) if (PERK_FROM[k] === npc && !holds(s, k) && EARNED[k](o) && !(k === 'odo' && odoWary(o))) out.push({ id: `regard_${k}`, label: k === 'henna' ? 'Ask about the carter' : 'Hear them out', scene: `ou_regard_${k}` });
  if (npc === 'hl_reeve_hollis' && !holds(s, 'own') && PERKS.filter(k => holds(s, k)).length >= OWN_NEEDS) out.push({ id: 'regard_own', label: 'Answer the Reeve’s summons', scene: `ou_own_${s.hero.class || 'none'}` });
  if (npc === 'hl_herbalist_wren' && holds(s, 'wren') && o.regard.draught !== s.clock.turn && !coolWith(s, o, 'wren')) out.push({ id: 'draught', label: 'Take this season’s draught', scene: 'ou_draught' });
  if (npc === 'hl_tamer_bramble' && holds(s, 'bramble') && o.regard.goats !== s.clock.turn && !coolWith(s, o, 'bramble')) out.push({ id: 'goats', label: 'Help with the goats', scene: 'ou_goats' });
  return out;
}
