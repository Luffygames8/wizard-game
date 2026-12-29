/**
 * The one thing to do next, in the player's own terms. Read from what the game already records and has already told the player: it
 * invents no objective, stores nothing, and says nothing when there is nothing to say.
 */
import type { RunState } from '../../core';
import { pursuitGroups } from '../rpg/journal/pursuits';
import type { Opportunity } from '../rpg/opportunities/source';
import { firstDaysGoal } from './firstDays';

export function currentGoal(s: RunState, opportunities: Opportunity[]): string | undefined {
  const first = firstDaysGoal(s);
  if (first) return first;
  const looking = pursuitGroups(s).find(g => g.id === 'investigations')?.active[0];
  if (looking) return looking.lines[1];
  const open = opportunities.find(o => o.state === 'active');
  return open ? `${open.title}: ${open.hint ?? open.where}` : undefined;
}
