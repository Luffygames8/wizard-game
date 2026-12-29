/**
 * What planned time changed, and the one thing nearby worth walking to afterwards. Both are read from the game as it stands: nothing is
 * stored, nothing is promised that the Opportunities list does not already hold, and ignoring it costs nothing.
 */
import type { RunState } from '../../core';
import { interestsView } from '../../systems/childhood';
import { ordered, type Opportunity } from '../rpg/opportunities/source';

export interface PlanSnapshot { stages: Record<string, string>; near: Record<string, number> }

export function planSnapshot(s: RunState): PlanSnapshot {
  return {
    stages: Object.fromEntries(interestsView(s).map(i => [i.id, i.stage])),
    near: Object.fromEntries(Object.entries(s.relations).map(([id, r]) => [id, r.value])),
  };
}

export function planChanges(before: PlanSnapshot, s: RunState): string[] {
  const grown = interestsView(s).filter(i => before.stages[i.id] !== i.stage).map(i => `${i.name}: now ${i.stage.toLowerCase()}.`);
  const closer = Object.entries(s.relations)
    .map(([id, r]) => ({ name: s.npcs[id]?.name, rose: r.value - (before.near[id] ?? 0) }))
    .filter(x => x.name && x.rose > 0).sort((a, b) => b.rose - a.rose).slice(0, 3).map(x => x.name);
  return [...grown, ...(closer.length ? [`Closer to ${closer.join(', ')}.`] : [])];
}

/** The world's own line for why now, where it gives one. */
export const leadLine = (o: Opportunity): string | undefined => (o as Opportunity & { lead?: string }).lead;

/** A row the world marks with a lead of its own comes first; otherwise whatever can be started or carried on in this town. */
export function planLead(list: Opportunity[], here: string): Opportunity | undefined {
  const can = ordered(list, here).filter(o => o.place === here && (o.state === 'open' || o.state === 'active'));
  return can.find(leadLine) ?? can[0];
}
