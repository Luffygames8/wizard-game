/**
 * Where named NPCs are: a PURE function of (the NPC, the calendar, content). No RNG, nothing saved. An NPC with no matching
 * routine entry is "indoors": not drawn, still reachable from the menu's people list.
 */
import { all, calendar, find, hash, REG, type RunState } from '../../core';
import type { PresenceDef } from '../../data/schemas';
import { mapById } from './maps';
import type { Placement, ViewNpc } from './types';

export interface NpcPlace extends Placement { map: string }

export const hourOf = (s: RunState) => { const c = calendar(s); return c.hour + c.minute / 60; };
const inRange = (h: number, [from, to]: [number, number]) => (from <= to ? h >= from && h < to : h >= from || h < to);

export function npcPlace(s: RunState, id: string): NpcPlace | null {
  const n = s.npcs[id]; const pres = find('presence', id) as PresenceDef | undefined;
  if (!n || !n.alive || !pres || n.location !== s.location) return null;
  const h = hourOf(s);
  for (const r of pres.routine) {
    if (!inRange(h, r.hours)) continue;
    const m = mapById(r.map); const a = m?.byId.get(r.anchor);
    if (!m || !a || m.location !== s.location) continue;
    return { map: m.id, x: a.x, y: a.y, facing: 's' };
  }
  return null;
}

/** The named NPCs standing on a map right now. */
export function npcsOnMap(s: RunState, mapId: string): ViewNpc[] {
  const out: ViewNpc[] = [];
  for (const p of all('presence').map(x => x.id).sort()) {
    const at = npcPlace(s, p);
    if (at && at.map === mapId) { const n = s.npcs[p]; out.push({ id: n.id, name: n.name, role: n.role, young: n.young, x: at.x, y: at.y, facing: at.facing }); }
  }
  for (const p of REG.presenceProviders) for (const n of p.fn(s, mapId)) if (!out.some(o => o.id === n.id)) out.push(n);   // people drawn by other systems (the awakening ceremony)
  return out;
}

/** A flavour line, deterministic by (npc, day): presentation only, never gameplay. */
export function bark(s: RunState, id: string): string | undefined {
  const pres = find('presence', id) as PresenceDef | undefined;
  if (!pres?.barks.length) return undefined;
  const day = Math.floor((s.clock.turn * 90 + calendar(s).dayOfSeason));
  return pres.barks[hash(`${id}:${day}`) % pres.barks.length];
}
