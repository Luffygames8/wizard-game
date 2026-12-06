/**
 * Helpers for race content. Not a content file (no `.content.ts`), so boot ignores it.
 *
 * Birthplace: core picks background region > race realm > any surface settlement. Races have no home field, so each
 * race's startEffects call `homeland(...)`. If the hero was born outside the race's home regions and the background
 * did not fix a region, they move to one of the homeland settlements.
 */
import type { Cond, Effect, Modifier } from '../schemas';

/** Background ids that set `region` (see backgrounds.content.ts). Keep in sync. */
export const REGIONAL_BGS = [
  'orphan_of_the_docks', 'smiths_apprentice', 'disgraced_noble', 'temple_foundling', 'nomad_beastherd', 'sylvan_ward',
  'ash_cult_runaway', 'pit_fighter', 'clan_shieldbearer', 'risen_sentinel', 'ossuary_scribe',
  'farmhand', 'hunters_child', 'caravan_child', 'mine_and_forge', 'herbalists_apprentice', 'gravewatch',
];

const REGION_OF: Record<string, string> = {
  aldermere: 'heartlands', millbrook: 'heartlands', skaldhold: 'northmarch', frostford: 'northmarch',
  lumenhal: 'sylvara', thornvale: 'sylvara', hammerdeep: 'ironpeaks', cinderpass: 'ironpeaks',
  saltmere: 'tidelands', coralreach: 'tidelands', duskhallow: 'underworld',
};

/** Move to one of `locs` unless already in one of their regions or the background fixed a birthplace. */
export function homeland(...locs: string[]): Effect {
  const regions = [...new Set(locs.map(l => REGION_OF[l]))];
  const cond: Cond = { not: { any: [{ region: regions }, { background: REGIONAL_BGS }] } };
  const go: Effect = locs.length === 1
    ? { op: 'travel', location: locs[0] }
    : { op: 'random', options: locs.map(l => ({ weight: 1, effects: [{ op: 'travel', location: l } as Effect] })) };
  return { op: 'if', cond, then: [go] };
}

/** Shared body rules of the Undead (§2.4 GDD "Undead and the Underworld"). */
export const UNDEAD_MODS: Modifier[] = [
  { target: 'toxicity:tolerance', mul: 5 },                                         // poison and disease barely touch them
  { target: 'combat:taken:light', mul: 1.5 },
  { target: 'combat:taken:death', mul: 0.5 },
  { target: 'combat:atk', mul: 1.15, cond: { time: ['dusk', 'night'] } },          // night bonus
  { target: 'combat:def', add: 1, cond: { time: 'night' } },
  { target: 'check:*', add: -1, cond: { realm: 'surface' } },                       // the living world presses on them
  { target: 'price:buy', mul: 1.25, cond: { realm: 'surface' } },
  { target: 'res:health:max', add: -5, cond: { realm: 'surface' } },
];

/** Undead start: always in the Underworld, with grave salts in place of ordinary healing. */
export const UNDEAD_START: Effect[] = [
  { op: 'flag', id: 'undead' },
  { op: 'flag', id: 'no_mortal_healing' },
  { op: 'if', cond: { not: { realm: 'underworld' } }, then: [{ op: 'travel', location: 'duskhallow' }] },
  { op: 'item', id: 'grave_salts', qty: 2 },
  { op: 'meter', id: 'reputation', key: 'underworld', amount: 15 },
  { op: 'meter', id: 'reputation', key: 'faction:pale_court', amount: 10 },
  { op: 'meter', id: 'reputation', key: 'faction:order_of_dawn_faction', amount: -40 },
  { op: 'meter', id: 'reputation', key: 'heartlands', amount: -10 },
];
