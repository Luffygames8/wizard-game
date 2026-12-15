/** The hero's tile: the only thing this system saves. It lives in `s.sys.spatial`, created lazily (no save bump: see CLAUDE.md). */
import type { RunState } from '../../core';
import { entryMapFor, mapDef, nearestWalkable, arrivalAt, spawnOf } from './maps';
import type { CompiledMap, Placement, SpatialState } from './types';

export const SYS = 'spatial';
export const spatial = (s: RunState): SpatialState | undefined => s.sys[SYS] as SpatialState | undefined;

function place(st: SpatialState, m: CompiledMap, p: Placement) {
  const w = nearestWalkable(m, p);
  st.map = m.id; st.x = w.x; st.y = w.y; st.facing = p.facing;
}

/**
 * Keep the hero's tile consistent with `s.location` (which stays authoritative: decks, services and about twenty gates read it).
 * Runs after every action and event choice, so travel by any route (the menu, an event effect, academy enrolment, succession...)
 * lands the hero at the matching arrival point. A no-op until the spatial state exists, so the simulator never creates it.
 */
export function reconcile(s: RunState) {
  const st = spatial(s); if (!st) return;
  const here = mapDef(st.map);
  if (st.loc === s.location && here && here.location === s.location) return;
  const prev = st.loc; st.loc = s.location;
  const entry = entryMapFor(s.location);
  if (!entry) return; // this place has no map yet: the menu is the fallback and worldView() reports no view
  const gate = prev ? entry.marks.find(k => k.def.type === 'exit' && (k.def as { travel: string }).travel === prev) : undefined;
  place(st, entry, gate ? arrivalAt(entry, gate) : spawnOf(entry));
}

/** Create the spatial state from `s.location` if it is missing (older saves, a first visit), then reconcile. */
export function ensureSpatial(s: RunState): SpatialState {
  let st = spatial(s);
  if (!st) { st = { v: 1, map: '', x: 0, y: 0, facing: 's', loc: '' }; s.sys[SYS] = st; }
  reconcile(s);
  return st;
}
