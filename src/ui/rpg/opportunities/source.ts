/** The page's order, wording and source. The list itself is world's (systems/outings): only what the hero has come across. */
import { find, type RunState } from '../../../core';
import { opportunities, type Opportunity, type OpportunityState } from '../../../systems/outings';

export type { Opportunity, OpportunityState };

export function currentOpportunities(s: RunState): Opportunity[] { return opportunities(s); }

const ORDER: OpportunityState[] = ['active', 'open', 'locked', 'waiting', 'done'];
export const STATE_WORD: Record<OpportunityState, string> = { active: 'Under way', open: 'Open now', locked: 'Not yet', waiting: 'Later', done: 'Done' };
/** What can be acted on first; things here before things elsewhere. */
export function ordered(list: Opportunity[], here: string): Opportunity[] {
  return [...list].sort((a, b) => ORDER.indexOf(a.state) - ORDER.indexOf(b.state) || Number(b.place === here) - Number(a.place === here) || a.title.localeCompare(b.title));
}
export const placeName = (id: string) => find('location', id)?.name ?? id;

/** Who a row means: someone its own words send you to (a parcel to deliver), otherwise whoever gave it. */
export function rowPerson(s: RunState, o: Opportunity): { id: string; name: string } | undefined {
  const named = Object.values(s.npcs).find(n => n.id !== o.person?.id && o.where.includes(n.name));
  return named ? { id: named.id, name: named.name } : o.person;
}
