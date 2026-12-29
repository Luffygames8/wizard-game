/**
 * Places the hero has already been, so a known route can be taken with two taps instead of walking it screen by screen. Only what was
 * actually visited is listed, so finding things stays a matter of exploring. The walk itself is the ordinary tap walk, one map at a time,
 * through the same doors: no time or rule is skipped. Which places are known is a device preference, never part of a save.
 */
import { ageYears, type RunState } from '../../../core';
import { mapById, npcsOnMap, type WorldView } from '../../../systems/spatial';

export type Place = { kind: 'npc'; id: string } | { kind: 'mark'; map: string; id: string };
export interface Listed { key: string; label: string; where: string; place: Place }
export interface Leg { x: number; y: number; /** true when this leg ends at the place itself, not at a door on the way */ last: boolean; intent?: { kind: 'npc' | 'mark'; id: string } }

type Store = Pick<Storage, 'getItem' | 'setItem'>;
const defaultStore = (): Store | null => { try { return globalThis.localStorage ?? null; } catch { return null; } };
export const placesKey = (runId: string) => `arcane.ui.places.${runId}`;
const keyOf = (p: Place) => (p.kind === 'npc' ? `n:${p.id}` : `m:${p.map}:${p.id}`);

export function knownPlaces(runId: string, store: Store | null = defaultStore()): Place[] {
  try {
    const v: unknown = JSON.parse(store?.getItem(placesKey(runId)) ?? '[]');
    return Array.isArray(v) ? (v as Place[]).filter(p => p && (p.kind === 'npc' || p.kind === 'mark') && typeof p.id === 'string') : [];
  } catch { return []; }
}
export function remember(runId: string, place: Place, store: Store | null = defaultStore()) {
  const list = knownPlaces(runId, store);
  if (list.some(p => keyOf(p) === keyOf(place))) return;
  try { store?.setItem(placesKey(runId), JSON.stringify([...list, place])); } catch { /* not remembered */ }
}

/** The door that leads to the schoolroom, wherever the village map puts it. */
const schoolDoor = (): Place | null => { const d = mapById('millbrook')?.marks.find(k => k.def.type === 'door' && k.def.to.map === 'millbrook_school'); return d ? { kind: 'mark', map: 'millbrook', id: d.id } : null; };

/** Before the first lesson a village child knows where the schoolroom is, so the way there is offered without having been walked. */
export function knownWithSchool(s: RunState, known: Place[]): Place[] {
  const door = schoolDoor();
  if (!door || !s.flags['morning:teacher'] || s.flags['morning:lesson'] || ageYears(s) >= 16 || known.some(p => keyOf(p) === keyOf(door))) return known;
  return [door, ...known];
}

/** What stands on the tile the hero faces, as a place to remember. */
export function placeAt(view: WorldView, x: number, y: number): Place | null {
  const n = view.npcs.find(q => q.x === x && q.y === y);
  if (n) return { kind: 'npc', id: n.id };
  const m = [...view.map.byId.values()].find(k => k.x === x && k.y === y && (k.type === 'facility' || k.type === 'sign' || k.type === 'look'));
  return m ? { kind: 'mark', map: view.map.id, id: m.id } : null;
}

/** The door tile on `from` that starts the shortest way to `to`, or null. */
function firstDoor(from: string, to: string): { x: number; y: number } | null {
  const queue: { map: string; first: { x: number; y: number } | null }[] = [{ map: from, first: null }]; const seen = new Set([from]);
  while (queue.length) {
    const cur = queue.shift()!;
    for (const k of mapById(cur.map)?.marks ?? []) {
      if (k.def.type !== 'door') continue;
      const next = k.def.to.map; const first = cur.first ?? { x: k.x, y: k.y };
      if (next === to) return first;
      if (!seen.has(next) && mapById(next)) { seen.add(next); queue.push({ map: next, first }); }
    }
  }
  return null;
}

/** Where a place is now: its map and tile. People are where their day has taken them; null when they are not about. */
function locate(s: RunState, place: Place, here: string): { map: string; x: number; y: number } | null {
  if (place.kind === 'mark') { const k = mapById(place.map)?.byId.get(place.id); return k ? { map: place.map, x: k.x, y: k.y } : null; }
  // look on this map first, then every map reachable through doors
  const queue = [here]; const seen = new Set(queue);
  while (queue.length) {
    const map = queue.shift()!;
    const n = npcsOnMap(s, map).find(q => q.id === place.id);
    if (n) return { map, x: n.x, y: n.y };
    for (const k of mapById(map)?.marks ?? []) if (k.def.type === 'door' && !seen.has(k.def.to.map) && mapById(k.def.to.map)) { seen.add(k.def.to.map); queue.push(k.def.to.map); }
  }
  return null;
}

/** The next tap walk toward a place from the map the hero is on. */
export function nextLeg(s: RunState, here: string, place: Place): Leg | null {
  const at = locate(s, place, here);
  if (!at) return null;
  if (at.map === here) return { x: at.x, y: at.y, last: true, intent: { kind: place.kind, id: place.id } };
  const door = firstDoor(here, at.map);
  return door ? { ...door, last: false } : null;
}

const doorName = (def: { type: string; to?: unknown }) => (def.type === 'door' ? mapById((def.to as { map: string }).map)?.name : undefined);
/** Whether a walk to this person would find them now: people keep hours, and a walk to an empty stall helps nobody. */
export function canReach(s: RunState, npc: string): boolean {
  const here = (s.sys.spatial as { map?: string } | undefined)?.map;
  return !!here && !!nextLeg(s, here, { kind: 'npc', id: npc });
}

const pretty = (id: string) => { const t = id.replace(/_/g, ' '); return t.charAt(0).toUpperCase() + t.slice(1); };

/** The known places that can be walked to from here right now, people first, in the order they were met. */
export function listPlaces(s: RunState, here: string, known: Place[]): Listed[] {
  const out: Listed[] = [];
  for (const place of known) {
    const at = locate(s, place, here);
    if (!at || (at.map !== here && !firstDoor(here, at.map))) continue;
    const label = place.kind === 'npc'
      ? npcsOnMap(s, at.map).find(q => q.id === place.id)?.name
      : mapById(at.map)!.byId.get(place.id)!.def.type === 'facility' ? (mapById(at.map)!.byId.get(place.id)!.def as { label?: string }).label ?? pretty(place.id) : doorName(mapById(at.map)!.byId.get(place.id)!.def) ?? pretty(place.id);
    if (label) out.push({ key: keyOf(place), label, where: mapById(at.map)!.name, place });
  }
  return out.sort((a, b) => (a.place.kind === b.place.kind ? 0 : a.place.kind === 'npc' ? -1 : 1));
}
