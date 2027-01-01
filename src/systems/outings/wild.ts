/** Seasonal finds (src/data/outings/wild.table.ts): what lies at a spot now, and who is ready to show what was made of them. State `s.sys.outings.wild`. */
import { calendar, isOpeningLife, seasonName, type RunState } from '../../core';
import { SHELF, SHELF_AT, WILD, type Time, type Who, type Wild } from '../../data/outings/wild.table';
import type { OutingState } from './state';

const AT: Record<Time, (h: number) => boolean> = { dawn: h => h >= 5 && h < 9, dusk: h => h >= 17 && h < 21, night: h => h >= 20 || h < 4 };
export const WHEN: Record<Time, string> = { dawn: 'early, before nine', dusk: 'towards evening', night: 'after dark' };

export const lying = (s: RunState, o: OutingState, w: Wild) => isOpeningLife(s) && !o.wild?.got[w.id] && w.season === seasonName(s) && (!w.time || AT[w.time](calendar(s).hour));
export const wildAt = (s: RunState, o: OutingState, spot: string) => WILD.find(w => w.mark === spot && lying(s, o, w));
export const wildLook = (s: RunState, o: OutingState, spot: string) => { const w = wildAt(s, o, spot); return w ? `ou_wild_${w.id}` : undefined; };
export const givenTo = (o: OutingState, who: Who) => Object.values(o.wild?.got ?? {}).filter(x => x === who).length;
/** The person (by npc id) who has something to show, once. */
export const shelfDue = (o: OutingState, npc: string): Who | undefined =>
  (Object.keys(SHELF) as Who[]).find(who => SHELF[who].npc === npc && !o.wild?.shown?.includes(who) && givenTo(o, who) >= SHELF_AT);
/** where to look, in words: the diary says this much and no more */
export const WHERE: Record<string, string> = { bridge_shallows: 'under the bridge', mill_wall: 'at the back of the mill', hollow_log: 'at the hollow log', stone_west: 'at the west stone', old_steps: 'on the old steps in the orchard',
  heron_reeds: 'in the far-bank reeds', carved_tree: 'at the old beech', stream_ford: 'at the ford on the east road', broken_cart: 'by the cart on the east road', stone_north: 'at the north stone', sage_clearing: 'in the clearing behind the inn',
  tracks_green: 'on the green', road_lookout: 'at the lookout on the east road', orchard_wall: 'at the gap below the orchard', tracks_bank: 'on the near bank', willow_bank: 'under the willow', stone_east: 'at the far-bank stone',
  waystation: 'in the waystation', forked_rock: 'at the forked rock in the orchard', marked_stone: 'at the marked stone' };
