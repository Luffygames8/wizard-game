/** The list for a place with no map: a child is not shown dozens of grown-up entries that all refuse for the same reason. */
import type { ActionMenuEntry } from '../../core';

/** The childhood system's refusal (systems/childhood). Only entries refused for exactly this are folded away. */
export const CHILD_REFUSAL = 'Children cannot do that yet.';
export function foldChildRefusals(list: ActionMenuEntry[]): { shown: ActionMenuEntry[]; folded: number } {
  const shown = list.filter(a => a.ok || a.why !== CHILD_REFUSAL);
  return { shown, folded: list.length - shown.length };
}
