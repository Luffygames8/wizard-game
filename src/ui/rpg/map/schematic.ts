/**
 * The world map as a SCHEMATIC route diagram, built from the discovered places and their roads. It is not geography: there are no coordinates in
 * the game's world data, so none are invented. A place's row is how many known roads it is from where the hero stands; the order inside a row is
 * only a stable arrangement (by region, then name). Undiscovered places, and roads to them, never appear. Pure functions: reading changes nothing.
 */
import { find, travelMinutes, formatDuration, type RunState } from '../../../core';

export interface MapNode { id: string; name: string; region: string; kind: string; here: boolean; hops: number; x: number; y: number }
export interface MapEdge { a: string; b: string; /** road distance units, as in the world data */ distance: number; /** walking time */ minutes: number; label: string }
export interface Schematic { nodes: MapNode[]; edges: MapEdge[]; width: number; height: number; rows: { hops: number; caption: string; y: number }[] }

export const NODE_W = 76, NODE_H = 44, PER_LINE = 4, ROW_GAP = 22, SIDE = 12, TOP = 28;
export const WIDTH = 360;

const caption = (h: number, unlinked: boolean) => (unlinked ? 'No known road from here' : h === 0 ? 'Here' : h === 1 ? '1 road away' : `${h} roads away`);

/** The known road between two discovered places (the world data lists it on one or both ends). */
function roadBetween(a: string, b: string): number | undefined {
  const x = find('location', a)?.connections[b], y = find('location', b)?.connections[a];
  return x ?? y;
}

export function buildSchematic(s: RunState): Schematic {
  const known = [...new Set(s.discovered)].filter(id => find('location', id));
  const set = new Set(known);
  const edges: MapEdge[] = [];
  const adj = new Map<string, string[]>(known.map(id => [id, []]));
  for (let i = 0; i < known.length; i++) for (let j = i + 1; j < known.length; j++) {
    const d = roadBetween(known[i], known[j]); if (d === undefined) continue;
    const minutes = travelMinutes(d);
    edges.push({ a: known[i], b: known[j], distance: d, minutes, label: formatDuration(minutes) });
    adj.get(known[i])!.push(known[j]); adj.get(known[j])!.push(known[i]);
  }
  // distance in known roads from where the hero stands
  const hops = new Map<string, number>();
  const start = set.has(s.location) ? s.location : known[0];
  if (start) { hops.set(start, 0); const q = [start]; while (q.length) { const c = q.shift()!; for (const n of adj.get(c)!) if (!hops.has(n)) { hops.set(n, hops.get(c)! + 1); q.push(n); } } }
  const maxHop = Math.max(-1, ...hops.values());
  const regionOrder: string[] = [];
  const meta = (id: string) => { const l = find('location', id)!; const r = find('region', l.region)?.name ?? l.region; if (!regionOrder.includes(r)) regionOrder.push(r); return { l, r }; };
  const items = known.map(id => { const { l, r } = meta(id); return { id, name: l.name, region: r, kind: l.kind, hops: hops.get(id) ?? maxHop + 1, unlinked: !hops.has(id) }; });
  items.sort((p, q) => p.hops - q.hops || regionOrder.indexOf(p.region) - regionOrder.indexOf(q.region) || p.name.localeCompare(q.name));

  const nodes: MapNode[] = []; const rows: Schematic['rows'] = [];
  let y = TOP;
  const levels = [...new Set(items.map(i => i.hops))];
  for (const h of levels) {
    const group = items.filter(i => i.hops === h);
    rows.push({ hops: h, caption: caption(h, group[0].unlinked), y: y - 14 });
    for (let k = 0; k < group.length; k += PER_LINE) {
      const line = group.slice(k, k + PER_LINE);
      const slot = (WIDTH - SIDE * 2) / PER_LINE;
      line.forEach((n, idx) => nodes.push({ id: n.id, name: n.name, region: n.region, kind: n.kind, here: n.id === s.location, hops: n.hops, x: SIDE + slot * idx + slot / 2 - NODE_W / 2 + (PER_LINE - line.length) * slot / 2, y }));
      y += NODE_H + ROW_GAP;
    }
    y += 16;
  }
  return { nodes, edges, width: WIDTH, height: Math.max(y, TOP + NODE_H), rows };
}

/** Roads of one place within the diagram, with the walking time of each. */
export function roadsOf(sc: Schematic, id: string): { other: string; name: string; label: string }[] {
  return sc.edges.filter(e => e.a === id || e.b === id).map(e => { const other = e.a === id ? e.b : e.a; return { other, name: sc.nodes.find(n => n.id === other)?.name ?? other, label: e.label }; });
}
