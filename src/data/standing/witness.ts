/**
 * Morality is partly hidden (§11): your real Morality always changes, but a hidden deed only moves your public
 * standing if someone witnessed it. Content helper (not a content file):
 *   effects: [...hiddenDeed(-15, 0.3, { reputation: -10, infamy: 5 })]
 * expands to a plain `meter` change plus an `if {chance}` that applies the public consequences and sets flag `witnessed`.
 */
import type { Effect } from '../schemas';

export function hiddenDeed(morality: number, witnessChance: number, publicFx: { reputation?: number; infamy?: number; honor?: number; fame?: number } = {}): Effect[] {
  const then: Effect[] = [{ op: 'flag', id: 'witnessed', value: true }];
  if (publicFx.reputation) then.push({ op: 'meter', id: 'reputation', key: '$region', amount: publicFx.reputation });
  if (publicFx.infamy) then.push({ op: 'meter', id: 'infamy', amount: publicFx.infamy });
  if (publicFx.honor) then.push({ op: 'meter', id: 'honor', amount: publicFx.honor });
  if (publicFx.fame) then.push({ op: 'meter', id: 'fame', amount: publicFx.fame });
  return [{ op: 'meter', id: 'morality', amount: morality }, { op: 'if', cond: { chance: witnessChance }, then }];
}
