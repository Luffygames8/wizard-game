/**
 * The headless spatial layer: view, movement, collision, doors, interaction and tap planning. No DOM, no renderer, no RNG.
 * It changes only the hero's tile (`s.sys.spatial`). Everything with a gameplay consequence goes through doAction / choose.
 */
import { REG, actionMenu, actionView, calendar, find, isOpeningLife, type ActionMenuEntry, type RunState, ageYears, COMING_OF_AGE } from '../../core';
import { arrivalAt, asBuilt, compileMap, inBounds, isSolid, mapById, mapDef, markAt, nearestWalkable } from './maps';
import { bark, hourOf, npcsOnMap } from './presence';
import { ensureSpatial, spatial } from './state';
import type { CompiledMap, Facing, Interaction, Placement, StepResult, TapPlan, ViewNpc, WorldView } from './types';
import { DIRS } from './types';

const isLocked = (s: RunState) => !!s.pending || !!s.victoryChoice || s.status !== 'active' || !!s.sys.fight;

/** What to draw now, or null when this place has no map (the menu is the fallback). Creates the spatial state if needed. */
export function worldView(s: RunState): WorldView | null {
  const st = ensureSpatial(s);
  const def = mapDef(st.map);
  if (!def || def.location !== s.location) return null;
  const map = compileMap(def);
  const c = calendar(s);
  const marks = map.marks.filter(k => k.type !== 'spawn' && k.type !== 'anchor')
    .map(k => ({ id: k.id, type: k.type, x: k.x, y: k.y, label: (k.def as { label?: string }).label }));
  return {
    map, player: { x: st.x, y: st.y, facing: st.facing }, npcs: npcsOnMap(s, map.id), marks,
    ...(ageYears(s) < COMING_OF_AGE ? { young: true } : {}),
    scenery: Object.keys(s.flags).filter(k => k.startsWith('scenery:') && s.flags[k]).map(k => k.slice(8)),
    hour: hourOf(s), clock: `${String(c.hour).padStart(2, '0')}:${String(c.minute).padStart(2, '0')}`,
    locked: isLocked(s), placeName: find('location', s.location)?.name ?? s.location,
  };
}

const npcAt = (npcs: ViewNpc[], x: number, y: number) => npcs.find(n => n.x === x && n.y === y);

export function face(s: RunState, dir: Facing) { ensureSpatial(s).facing = dir; }

/** Move one tile. Costs no game time. Facing always changes; position changes only if the tile is free. */
export function step(s: RunState, dir: Facing): StepResult {
  const st = ensureSpatial(s);
  if (isLocked(s)) return { kind: 'locked' };
  const drawn = mapById(st.map);
  if (!drawn || drawn.location !== s.location) return { kind: 'locked' };
  const m = asBuilt(drawn, s.flags);
  st.facing = dir;
  const d = DIRS[dir]; const nx = st.x + d.dx, ny = st.y + d.dy;
  if (!inBounds(m, nx, ny)) return { kind: 'blocked', by: 'edge' };
  const mk = markAt(m, nx, ny);
  if (isSolid(m, nx, ny)) return { kind: 'blocked', by: mk ? 'object' : 'wall' };
  if (npcAt(npcsOnMap(s, m.id), nx, ny)) return { kind: 'blocked', by: 'npc' };
  st.x = nx; st.y = ny;
  if (mk?.def.type === 'door') {
    const dest = mapById(mk.def.to.map); const door = dest?.byId.get(mk.def.to.door);
    if (dest && door) {
      const a = arrivalAt(dest, door); const w = nearestWalkable(asBuilt(dest, s.flags), a);
      st.map = dest.id; st.x = w.x; st.y = w.y; st.facing = a.facing;
      for (const h of REG.mapArrivals) h.fn(s, dest.id);
      return { kind: 'warped', map: dest.id };
    }
  }
  if (mk?.def.type === 'exit') return { kind: 'gate', to: mk.def.travel };
  return { kind: 'moved' };
}

const menuMatches = (patterns: string[], categories: string[], e: ActionMenuEntry) =>
  patterns.some(p => (p.endsWith('*') ? e.id.startsWith(p.slice(0, -1)) : e.id === p)) || categories.includes(e.category);

/** The longest action the talk panel will offer inline. Longer ones stay in the Actions tab, where their cost is the headline. */
export const TALK_PANEL_MAX_MINUTES = 15;

/** What is in front of the hero. Read-only: the UI then calls doAction with an entry the engine already offers. */
export function interact(s: RunState): Interaction {
  const st = ensureSpatial(s); const m = mapById(st.map);
  if (!m || m.location !== s.location) return { kind: 'none' };
  const here = markAt(m, st.x, st.y);
  if (here?.def.type === 'exit') return { kind: 'gate', to: here.def.travel, view: actionView(s, 'travel', { to: here.def.travel }) };
  const d = DIRS[st.facing]; const tx = st.x + d.dx, ty = st.y + d.dy;
  const n = npcAt(npcsOnMap(s, m.id), tx, ty);
  if (n) {
    const entries = actionMenu(s).filter(e => !e.id.startsWith('spatial_'))
      // only brief things belong in a conversation: a long engagement (a season's visit, an apprenticeship) is never one stray tap
      .map(e => ({ ...e, options: (e.options ?? []).filter(o => (o.params as { npc?: string } | undefined)?.npc === n.id && actionView(s, e.id, o.params).minutes <= TALK_PANEL_MAX_MINUTES) }))
      .filter(e => e.options.length > 0);
    return { kind: 'talk', npc: { id: n.id, name: n.name, role: n.role }, bark: bark(s, n.id), entries };
  }
  const mk = markAt(m, tx, ty);
  if (mk?.def.type === 'facility') {
    const f = find('facility', mk.def.facility);
    const entries = f ? actionMenu(s).filter(e => e.id !== 'spatial_talk' && menuMatches(ageYears(s) >= COMING_OF_AGE ? [...f.actions, ...f.grownActions] : f.actions, f.categories, e)) : [];
    if (f?.plain && !entries.length) return { kind: 'sign', text: f.plain };
    // the schoolroom seat means something only to an opening child: anyone else gets no prompt at all rather than an unusable one
    if (mk.def.facility === 'school_seat' && (!isOpeningLife(s) || !entries.length)) return { kind: 'none' };
    return { kind: 'facility', facility: { id: mk.def.facility, name: f?.name ?? mk.def.facility, label: mk.def.label, note: f?.plain }, entries };
  }
  if (mk?.def.type === 'sign') return { kind: 'sign', text: mk.def.text };
  if (mk?.def.type === 'look') return REG.lookProviders.some(p => p.fn(s, mk.id)) ? { kind: 'look', spot: mk.id } : { kind: 'sign', text: mk.def.text };
  return { kind: 'none' };
}

/**
 * Plan a tap on tile (x, y): a path of steps to it, or, if the tile holds an NPC or an object, to a free tile next to it
 * followed by facing it. Breadth-first over walkable tiles; doors and gates are never crossed on the way (only as the target).
 */
export function planTap(s: RunState, x: number, y: number): TapPlan | null { const r = explainTap(s, x, y); return 'plan' in r ? r.plan : null; }
/** Why a tap cannot be planned: `invalid` (off the map or this place has no map), `inert` (a solid tile that is not a person or a thing: a wall, water, decoration), `boxed` (a person or thing with no free tile beside it), `unreachable` (no walkable way there). */
export type TapFailure = 'invalid' | 'inert' | 'boxed' | 'unreachable';
export function explainTap(s: RunState, x: number, y: number): { plan: TapPlan } | { fail: TapFailure } {
  const st = ensureSpatial(s); const drawn = mapById(st.map);
  if (!drawn || drawn.location !== s.location || !inBounds(drawn, x, y)) return { fail: 'invalid' };
  const m = asBuilt(drawn, s.flags);
  const npcs = npcsOnMap(s, m.id);
  const occupied = (cx: number, cy: number) => isSolid(m, cx, cy) || !!npcAt(npcs, cx, cy);
  const mk = markAt(m, x, y);
  const targetIsThing = !!npcAt(npcs, x, y) || (isSolid(m, x, y) && !!mk);
  const isWarp = (cx: number, cy: number) => { const k = markAt(m, cx, cy); return k?.def.type === 'door' || k?.def.type === 'exit'; };
  if (x === st.x && y === st.y) return { plan: { path: [] } };
  // goal tiles: the target itself, or (for a thing) each free neighbour with the direction to face from there
  const goals = new Map<string, Facing | undefined>();
  if (targetIsThing) {
    for (const [f, d] of Object.entries(DIRS) as [Facing, { dx: number; dy: number }][]) {
      const gx = x - d.dx, gy = y - d.dy;
      if (inBounds(m, gx, gy) && !occupied(gx, gy) && !isWarp(gx, gy)) goals.set(`${gx},${gy}`, f);
    }
  } else if (!occupied(x, y)) goals.set(`${x},${y}`, undefined);
  if (!goals.size) return { fail: targetIsThing ? 'boxed' : 'inert' };
  const prev = new Map<string, { from: string; dir: Facing } | null>([[`${st.x},${st.y}`, null]]);
  const q: [number, number][] = [[st.x, st.y]];
  while (q.length) {
    const [cx, cy] = q.shift()!; const ck = `${cx},${cy}`;
    if (goals.has(ck)) {
      const path: Facing[] = []; let k: string = ck;
      while (prev.get(k)) { const p = prev.get(k)!; path.unshift(p.dir); k = p.from; }
      return { plan: { path, then: goals.get(ck) } };
    }
    for (const [f, d] of Object.entries(DIRS) as [Facing, { dx: number; dy: number }][]) {
      const nx = cx + d.dx, ny = cy + d.dy; const nk = `${nx},${ny}`;
      if (!inBounds(m, nx, ny) || prev.has(nk) || occupied(nx, ny)) continue;
      if (isWarp(nx, ny) && !goals.has(nk)) continue;
      prev.set(nk, { from: ck, dir: f }); q.push([nx, ny]);
    }
  }
  return { fail: 'unreachable' };
}

export type { CompiledMap, Placement };
export { spatial };
