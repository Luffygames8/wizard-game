/**
 * Where the Opportunities page gets its list. The shape is the world lane's `Opportunity` (systems/outings/types.ts on its branch);
 * it is copied here only until that lands on the integration branch, then this file imports `opportunities` from systems/outings.
 * Until then a real build lists nothing (and shows no menu entry); `?sample=opportunities` shows made-up examples for layout checks.
 */
import { find, type RunState } from '../../../core';

export type OpportunityState = 'open' | 'active' | 'locked' | 'waiting' | 'done';
export interface Opportunity {
  id: string; kind: 'job' | 'errand' | 'gathering' | 'mystery' | 'sighting'; title: string; place: string; where: string;
  person?: { id: string; name: string }; requirement?: string; reward?: string; state: OpportunityState; hint?: string;
}

export const SAMPLE: Opportunity[] = [
  { id: 'sample_errand', kind: 'errand', title: 'Sample: carry a parcel', place: 'millbrook', where: 'By the market stall', person: { id: 'sample', name: 'A trader' }, reward: 'A few coins', state: 'open', hint: 'Take it to the inn.' },
  { id: 'sample_mystery', kind: 'mystery', title: 'Sample: lights by the mill', place: 'millbrook', where: 'Near the watermill', state: 'active', hint: 'Look again after dusk.' },
  { id: 'sample_job', kind: 'job', title: 'Sample: help at the forge', place: 'millbrook', where: 'The forge', requirement: 'Needs Might 8', reward: 'Smithing practice', state: 'locked' },
  { id: 'sample_done', kind: 'gathering', title: 'Sample: riverbank herbs', place: 'millbrook', where: 'Along the river', reward: 'Herbs', state: 'waiting', hint: 'They grow back in a few days.' },
];

export function currentOpportunities(_s: RunState, search: string = typeof location === 'undefined' ? '' : location.search): Opportunity[] {
  return new URLSearchParams(search).get('sample') === 'opportunities' ? SAMPLE : [];
}

const ORDER: OpportunityState[] = ['active', 'open', 'locked', 'waiting', 'done'];
export const STATE_WORD: Record<OpportunityState, string> = { active: 'Under way', open: 'Open now', locked: 'Not yet', waiting: 'Later', done: 'Done' };
/** What can be acted on first; things here before things elsewhere. */
export function ordered(list: Opportunity[], here: string): Opportunity[] {
  return [...list].sort((a, b) => ORDER.indexOf(a.state) - ORDER.indexOf(b.state) || Number(b.place === here) - Number(a.place === here) || a.title.localeCompare(b.title));
}
export const placeName = (id: string) => find('location', id)?.name ?? id;
