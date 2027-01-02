/** The hero's tile: the only thing this system saves. It lives in `s.sys.spatial`, created lazily (no save bump: see CLAUDE.md). */
import type { RunState } from '../../core';
import { arrivalAt, asBuilt, compileMap, entryMapFor, inBounds, isSolid, mapDef, mapsOf, nearestWalkable, spawnOf } from './maps';
import type { CompiledMap, Placement, SpatialState } from './types';

export const SYS = 'spatial';
export const spatial = (s: RunState): SpatialState | undefined => s.sys[SYS] as SpatialState | undefined;

const FACINGS = ['n', 's', 'e', 'w'];
/** Is this block usable? A hand-edited or damaged save must never crash the view or strand the hero. */
function sane(st: unknown): st is SpatialState {
  const b = st as Partial<SpatialState> | null;
  return !!b && typeof b === 'object' && typeof b.map === 'string' && typeof b.loc === 'string'
    && Number.isInteger(b.x) && Number.isInteger(b.y) && FACINGS.includes(b.facing as string);
}
const fresh = (s: RunState): SpatialState => { const st: SpatialState = { v: 1, map: '', x: 0, y: 0, facing: 's', loc: '' }; s.sys[SYS] = st; return st; };

function place(st: SpatialState, m: CompiledMap, p: Placement, flags: Record<string, unknown>) {
  const w = nearestWalkable(asBuilt(m, flags), p);
  st.map = m.id; st.x = w.x; st.y = w.y; st.facing = p.facing;
}

/**
 * Keep the hero's tile consistent with `s.location` (which stays authoritative: decks, services and about twenty gates read it).
 * Runs after every action and event choice, so travel by any route (the menu, an event effect, academy enrolment, succession...)
 * lands the hero at the matching arrival point. A no-op until the spatial state exists, so the simulator never creates it.
 */
export function reconcile(s: RunState) {
  let st = spatial(s); if (st === undefined) return;
  if (!sane(st)) st = fresh(s);                                   // damaged block: start again from the arrival point
  const here = mapDef(st.map);
  if (st.loc === s.location && here && here.location === s.location) {
    // the block is consistent; make sure the tile still is (a reshaped map must not leave an old position in a wall or off the map)
    const m = asBuilt(compileMap(here), s.flags);
    if (!inBounds(m, st.x, st.y)) { const p = spawnOf(m); st.x = p.x; st.y = p.y; }
    else if (isSolid(m, st.x, st.y)) { const p = nearestWalkable(m, { x: st.x, y: st.y }); st.x = p.x; st.y = p.y; }
    return;
  }
  const prev = st.loc; st.loc = s.location;
  const entry = entryMapFor(s.location);
  if (!entry) return; // this place has no map yet: the menu is the fallback and worldView() reports no view
  // the road back may end on any map of this place (the east road is its own), so look through them all, the entry map first
  const maps = [entry, ...mapsOf(s.location).filter(m => m.id !== entry.id)];
  for (const m of prev ? maps : []) {
    const gate = m.marks.find(k => k.def.type === 'exit' && (k.def as { travel: string }).travel === prev);
    if (gate) { place(st, m, arrivalAt(m, gate), s.flags); return; }
  }
  place(st, entry, spawnOf(entry), s.flags);
}

/**
 * Put the hero at the spawn of a named map of the current location (a dedicated test or demo entry). Refuses a map of another place.
 * The ordinary arrival rules are untouched: the next ordinary travel reconciles as usual.
 */
export function enterMap(s: RunState, mapId: string): boolean {
  const def = mapDef(mapId); if (!def || def.location !== s.location) return false;
  const st = ensureSpatial(s); place(st, compileMap(def), spawnOf(compileMap(def)), s.flags); st.loc = s.location; return true;
}

/** Create the spatial state from `s.location` if it is missing (older saves, a first visit), then reconcile. */
export function ensureSpatial(s: RunState): SpatialState {
  if (!sane(spatial(s))) fresh(s);
  reconcile(s);
  return spatial(s)!;
}
