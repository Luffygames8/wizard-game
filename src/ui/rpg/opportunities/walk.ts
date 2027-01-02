/**
 * Where one tap takes the hero for a row: the spot the world names, else the place the row's own words send them to, else the person it
 * means. Offered only when going would do something: people keep hours, and some spots only show anything at certain times.
 */
import { advanceMinutes, calendar, isOpeningLife, minutesUntilHour, type RunState } from '../../../core';
import { lookScene } from '../../../systems/outings/rules';
import { nextLeg, type Place } from '../places/goTo';
import { currentOpportunities, rowPerson, type Opportunity } from './source';

/** The look marks behind each place the list names. Where several could be meant, the one with something to see is taken. */
const SPOTS: [starts: string, marks: string[]][] = [
  ['Behind the mill', ['mill_wall']], ['The mill wall', ['mill_wall']], ['Over the bridge', ['willow_bank']], ['Under the willow', ['den']],
  ['Under the bridge', ['bridge_shallows']], ['The bridge', ['bridge_shallows']], ['The south meadow', ['yarrow_meadow', 'hollow_log']], ['The far bank', ['heron_reeds', 'stone_east']],
  ['Below the orchard', ['orchard_wall']], ['The north road', ['stone_north']], ['The west road', ['stone_west']], ['The old beech', ['carved_tree']],
  ['The green', ['tracks_green']], ['The edge of the green', ['tracks_green']], ['The near bank', ['tracks_bank']], ['The trees behind the inn', ['sage_clearing']], ['Behind the inn', ['sage_clearing']],
  ['The old ward ring', ['marked_stone']], ['The stone beside the east road', ['stone_east']], ['The stone by the north road', ['stone_north']],
  ['The old tree', ['carved_tree']], ['The soft bank', ['tracks_bank']], ['The soft edge', ['tracks_green']], ['The hollow log', ['hollow_log']],
  ['The orchard wall', ['orchard_wall']], ['The clearing behind the inn', ['sage_clearing']], ['The back of the mill', ['mill_wall']],
  ['Try early morning, on the far bank', ['heron_reeds']], ['Try evening, under the bridge', ['bridge_shallows']], ['Try night, below the orchard', ['orchard_wall']],
  ['Sage:', ['sage_clearing']], ['Yarrow:', ['yarrow_meadow']], ['Willow bark:', ['willow_bank']],
  ['The waystation', ['waystation']], ['The ford', ['stream_ford']], ['The cart', ['broken_cart']], ['Along the east road', ['mile_one', 'mile_two', 'mile_three']],
];
const ROAD = new Set(['waystation', 'stream_ford', 'broken_cart', 'mile_one', 'mile_two', 'mile_three']);
export const spotsFor = (where: string) => SPOTS.find(([start]) => where.startsWith(start))?.[1];
export const mapOfSpot = (mark: string) => (ROAD.has(mark) ? 'millbrook_road' : 'millbrook');

export type Walk = { place: Place; label: string; /** wait first, until `until` o'clock */ wait?: true; until?: number } | { why: string } | undefined;
type At = { npc: string } | { map: string; mark: string };

/** A season ends at midnight. Walking off into a dark, empty town helps nobody, so before this hour a walk waits for morning first. */
export const DAWN = 6, ARRIVE = 7;
/** the last hour worth waiting for */
const LATEST = 22;
/** The same life a few hours on, for asking only. This never crosses a day, so nothing else can be touched. */
function laterToday(s: RunState, hour: number): RunState {
  const later = { ...s, clock: { ...s.clock } };
  advanceMinutes(later, minutesUntilHour(later, hour));
  return later;
}

/**
 * `knows` says whether the hero knows where this person is to be found. Before dawn the row is read as it will be in the morning; only what
 * cannot be done then (the few things of the night) is walked to straight away.
 */
export function walkFor(s: RunState, row: Opportunity, knows: (npc: string) => boolean): Walk {
  if (calendar(s).hour < DAWN) {
    const morning = laterToday(s, ARRIVE);
    const then = currentOpportunities(morning).find(o => o.id === row.id);
    const walk = then && walkNow(morning, then, knows);
    if (walk && 'place' in walk) return { ...walk, label: `${walk.label} in the morning`, wait: true, until: ARRIVE };
  }
  const now = walkNow(s, row, knows);
  if (!now || 'place' in now) return now;
  // not yet: if it will be there later today, one tap waits for it
  for (let hour = Math.max(calendar(s).hour + 1, ARRIVE); hour <= LATEST; hour++) {
    const then = laterToday(s, hour), same = currentOpportunities(then).find(o => o.id === row.id);
    const walk = same && walkNow(then, same, knows);
    if (walk && 'place' in walk) return { ...walk, label: `Wait until ${String(hour).padStart(2, '0')}:00 and walk there`, wait: true, until: hour };
  }
  return now;
}

function walkNow(s: RunState, row: Opportunity, knows: (npc: string) => boolean): Walk {
  const here = (s.sys.spatial as { map?: string } | undefined)?.map;
  if (!here || row.place !== s.location || (row.state !== 'open' && row.state !== 'active')) return undefined;
  const go = (place: Place, label: string, why: string): Walk => (nextLeg(s, here, place) ? { place, label } : { why });
  const at = (row as Opportunity & { at?: At }).at;
  if (at && 'mark' in at) return go({ kind: 'mark', map: at.map, id: at.mark }, 'Walk there', 'There is no way there from here.');
  const spots = at ? undefined : spotsFor(row.where);
  if (spots) {
    const spot = spots.find(m => lookScene(s, m));
    return spot ? go({ kind: 'mark', map: mapOfSpot(spot), id: spot }, 'Walk there', 'There is no way there from here.') : { why: 'Nothing to see there at this hour.' };
  }
  const who = at ? s.npcs[at.npc] : rowPerson(s, row);
  // someone who stayed after their own matter is known from it, however this life began
  if (!who || !(knows(who.id) || isOpeningLife(s) || row.id.startsWith('folk_'))) return undefined;
  return go({ kind: 'npc', id: who.id }, `Walk to ${who.name}`, `${who.name} is not about at this hour.`);
}
