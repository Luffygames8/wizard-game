/** What changing a piece of gear would do, as a few short "up or down" items. Numbers come from the engine's own preview; nothing is computed here. */
import type { Preview } from '../../../systems/smithing';

export interface Chip { text: string; up: boolean }
const NAMES: Record<string, string> = { might: 'Might', agility: 'Agility', intellect: 'Intellect', willpower: 'Willpower', charisma: 'Charisma', luck: 'Luck', health: 'Health', stamina: 'Stamina', sanity: 'Sanity', mana: 'Mana' };
const nice = (id: string) => NAMES[id] ?? id.replace(/_/g, ' ').replace(/^./, c => c.toUpperCase());

/** Net changes only, combat figures first. Empty when the preview is refused or nothing measurable changes. */
export function netChanges(p: Preview): Chip[] {
  if (!p.ok) return [];
  const num = (label: string, d: number): Chip[] => (d ? [{ text: `${label} ${d > 0 ? '+' : '\u2212'}${Math.abs(Math.round(d * 100) / 100)}`, up: d > 0 }] : []);
  const names = (list: string[], up: boolean): Chip[] => list.map(x => ({ text: `${up ? '+' : '\u2212'} ${x}`, up }));
  return [
    ...num('Attack', p.attack.delta), ...num('Defence', p.defence.delta),
    ...p.attrs.flatMap(a => num(nice(a.id), a.delta)), ...p.maxes.flatMap(a => num(`Max ${nice(a.id)}`, a.delta)),
    ...names(p.abilities.added, true), ...names(p.abilities.removed, false),
    ...names(p.sets.added, true), ...names(p.sets.removed, false),
  ];
}
