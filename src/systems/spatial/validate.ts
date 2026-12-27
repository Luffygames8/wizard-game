/** Pure validators for spatial content. Run by tests (and usable from a dev script). Returns human-readable problems; empty = fine. */
import { all, find, REG } from '../../core';
import { arrivalAt, compileMap, inBounds, isSolid, mapById } from './maps';
import type { CompiledMap, CompiledMark } from './types';
import { DIRS } from './types';

export function validateSpatial(): string[] {
  const out: string[] = [];
  const maps: CompiledMap[] = [];
  for (const d of all('map')) {
    try { maps.push(compileMap(d)); } catch (e) { out.push(`map ${d.id}: ${(e as Error).message}`); }
  }
  const byId = new Map(maps.map(m => [m.id, m]));

  for (const m of maps) {
    if (!find('location', m.location)) out.push(`map ${m.id}: unknown location ${m.location}`);
    for (const k of m.marks) {
      const d = k.def;
      if (d.type === 'door') {
        const dest = byId.get(d.to.map); const back = dest?.byId.get(d.to.door);
        if (!dest || !back) { out.push(`map ${m.id}: door ${k.id} leads to missing ${d.to.map}/${d.to.door}`); continue; }
        if (back.def.type !== 'door') out.push(`map ${m.id}: door ${k.id} leads to ${d.to.door}, which is not a door`);
        else if (back.def.to.map !== m.id || back.def.to.door !== k.id) out.push(`map ${m.id}: door ${k.id} does not round-trip (${d.to.map}/${d.to.door} points elsewhere)`);
        if (dest.location !== m.location) out.push(`map ${m.id}: door ${k.id} crosses locations (use an exit for that)`);
        const a = arrivalAt(dest, back);
        if (!inBounds(dest, a.x, a.y) || isSolid(dest, a.x, a.y)) out.push(`map ${m.id}: door ${k.id} arrives on a blocked tile in ${dest.id} (${a.x},${a.y})`);
      }
      if (d.type === 'exit') {
        const loc = find('location', m.location);
        if (loc && loc.connections[d.travel] === undefined) out.push(`map ${m.id}: exit ${k.id} travels to ${d.travel}, which is not a neighbour of ${m.location}`);
        const a = arrivalAt(m, k);
        if (!inBounds(m, a.x, a.y) || isSolid(m, a.x, a.y)) out.push(`map ${m.id}: exit ${k.id} arrives on a blocked tile (${a.x},${a.y})`);
      }
      if (d.type === 'facility' && !find('facility', d.facility)) out.push(`map ${m.id}: facility ${k.id} uses unknown facility ${d.facility}`);
    }
    // every mapped location has exactly one entry map, with exactly one spawn
  }
  const locs = [...new Set(maps.map(m => m.location))];
  for (const loc of locs) {
    const entries = maps.filter(m => m.location === loc && m.entry);
    if (entries.length !== 1) { out.push(`location ${loc}: needs exactly one entry map (has ${entries.length})`); continue; }
    const spawns = entries[0].marks.filter(k => k.type === 'spawn');
    if (spawns.length !== 1) out.push(`map ${entries[0].id}: an entry map needs exactly one spawn (has ${spawns.length})`);
    else if (isSolid(entries[0], spawns[0].x, spawns[0].y)) out.push(`map ${entries[0].id}: the spawn is on a blocked tile`);

    // services of the location must be covered by a facility on one of its maps (or declared menuOnly)
    const here = maps.filter(m => m.location === loc);
    const facilities = new Set(here.flatMap(m => m.marks.filter(k => k.def.type === 'facility').map(k => (k.def as { facility: string }).facility)));
    const menuOnly = new Set(here.flatMap(m => m.def.menuOnly));
    for (const svc of find('location', loc)?.services ?? []) {
      if (menuOnly.has(svc)) continue;
      if (!facilities.has(svc) && !facilities.has(svc.split(':')[0])) out.push(`location ${loc}: service "${svc}" has no facility on any map (add one or list it in menuOnly)`);
    }
    // breadth-first reachability of every interactable and anchor, through doors, from the entry spawn
    const reach = reachable(entries[0], here);
    // standalone maps (art or development test areas) are checked from their own spawn instead
    const reachSolo = new Map<string, Set<string>>();
    for (const root of here.filter(m => m.def.standalone && m.marks.some(k => k.type === 'spawn')))
      for (const [id, set] of reachable(root, here)) reachSolo.set(id, new Set([...(reachSolo.get(id) ?? []), ...set]));
    for (const m of here) for (const k of m.marks) {
      if (k.type === 'spawn') continue;
      const set = (m.def.standalone ? reachSolo : reach).get(m.id);
      const ok = k.type === 'door' || k.type === 'exit' || k.type === 'anchor'
        ? set?.has(`${k.x},${k.y}`)
        : Object.values(DIRS).some(d => set?.has(`${k.x + d.dx},${k.y + d.dy}`));
      if (!ok) out.push(`map ${m.id}: ${k.type} ${k.id} at ${k.x},${k.y} cannot be reached from the entry spawn`);
    }
  }

  // facilities must match something the engine can do
  const actionIds = [...REG.actions.keys()];
  for (const f of all('facility')) {
    const hit = [...f.actions, ...f.grownActions].some(p => (p.endsWith('*') ? actionIds.some(a => a.startsWith(p.slice(0, -1))) : actionIds.includes(p)));
    if (!hit && !f.categories.length) out.push(`facility ${f.id}: matches no registered action`);
  }
  // presence must point at real NPCs, maps and anchors, on the NPC's own location
  for (const p of all('presence')) {
    const npc = find('npc', p.id);
    if (!npc) { out.push(`presence ${p.id}: unknown npc`); continue; }
    for (const r of p.routine) {
      if (r.hours[0] === r.hours[1]) out.push(`presence ${p.id}: routine hours ${r.hours[0]}-${r.hours[1]} are empty`);
      const m = byId.get(r.map); const a = m?.byId.get(r.anchor);
      if (!m || !a) { out.push(`presence ${p.id}: routine uses missing ${r.map}/${r.anchor}`); continue; }
      if (a.type !== 'anchor') out.push(`presence ${p.id}: ${r.map}/${r.anchor} is not an anchor`);
      if (m.location !== npc.location) out.push(`presence ${p.id}: ${r.map} is not at the NPC's location ${npc.location}`);
      if (isSolid(m, a.x, a.y)) out.push(`presence ${p.id}: anchor ${r.anchor} is on a blocked tile`);
    }
  }
  return out;
}

/** Walkable tiles reachable from the entry spawn, following doors between the maps of one location (exits are not crossed). */
export function reachable(entry: CompiledMap, maps: CompiledMap[]): Map<string, Set<string>> {
  const byId = new Map(maps.map(m => [m.id, m]));
  const seen = new Map<string, Set<string>>(maps.map(m => [m.id, new Set<string>()]));
  const sp = entry.marks.find(k => k.type === 'spawn');
  const q: { m: CompiledMap; x: number; y: number }[] = sp ? [{ m: entry, x: sp.x, y: sp.y }] : [];
  while (q.length) {
    const { m, x, y } = q.shift()!; const key = `${x},${y}`; const s = seen.get(m.id)!;
    if (s.has(key) || !inBounds(m, x, y) || isSolid(m, x, y)) continue;
    s.add(key);
    const mk: CompiledMark | undefined = m.byPos.get(y * m.width + x);
    if (mk?.def.type === 'door') {
      const dest = byId.get(mk.def.to.map); const back = dest?.byId.get(mk.def.to.door);
      if (dest && back) { const a = arrivalAt(dest, back); q.push({ m: dest, x: a.x, y: a.y }); }
      continue; // stepping onto a door leaves the map
    }
    if (mk?.def.type === 'exit') continue;
    for (const d of Object.values(DIRS)) q.push({ m, x: x + d.dx, y: y + d.dy });
  }
  void mapById;
  return seen;
}
