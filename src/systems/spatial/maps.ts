/** Map compilation: expand a template, place the marks, build the collision grid. Pure functions over content. */
import { BUILT } from '../../data/spatial/built';
import { all, find } from '../../core';
import type { MapDef, MapMarkDef } from '../../data/schemas';
import type { CompiledMap, CompiledMark, Facing, Placement, Pos } from './types';
import { DIRS } from './types';

const cache = new WeakMap<object, CompiledMap>();
const key = (w: number, x: number, y: number) => y * w + x;

/** The rows, marks, tileset and kind of a map definition, with its template (if any) filled in. */
function resolve(def: MapDef): { rows: string[]; marks: Record<string, MapMarkDef>; tileset: string; kind: string } {
  if (!def.template) {
    if (!def.rows?.length) throw new Error(`map ${def.id}: needs rows or a template`);
    return { rows: def.rows!, marks: { ...(def.marks ?? {}) }, tileset: def.tileset ?? '', kind: def.kind ?? 'settlement' };
  }
  const tpl = find('mapTemplate', def.template);
  if (!tpl) throw new Error(`map ${def.id}: unknown template ${def.template}`);
  const marks: Record<string, MapMarkDef> = {};
  for (const [ch, m] of Object.entries(tpl.marks)) marks[ch] = JSON.parse(JSON.stringify(m));
  const facs = def.params?.facilities ?? [];
  tpl.slots.facilities.forEach((ch, i) => {
    const f = facs[i];
    if (!f) throw new Error(`map ${def.id}: template ${tpl.id} needs facility ${i}`);
    const m = marks[ch];
    if (!m || m.type !== 'facility') throw new Error(`template ${tpl.id}: slot letter "${ch}" is not a facility mark`);
    marks[ch] = { ...m, facility: f.facility, label: f.label ?? m.label };
  });
  if (tpl.slots.exit) {
    const m = marks[tpl.slots.exit];
    if (!m || m.type !== 'door') throw new Error(`template ${tpl.id}: exit letter "${tpl.slots.exit}" is not a door mark`);
    if (!def.params?.exitTo) throw new Error(`map ${def.id}: template ${tpl.id} needs params.exitTo`);
    marks[tpl.slots.exit] = { ...m, to: def.params.exitTo };
  }
  return { rows: tpl.rows, marks, tileset: tpl.tileset, kind: tpl.kind };
}

export function compileMap(def: MapDef): CompiledMap {
  const hit = cache.get(def); if (hit) return hit;
  const r = resolve(def);
  const tileset = find('tileset', r.tileset);
  if (!tileset) throw new Error(`map ${def.id}: unknown tileset "${r.tileset}"`);
  const height = r.rows.length, width = r.rows[0]?.length ?? 0;
  if (!width) throw new Error(`map ${def.id}: empty`);
  const solid = new Uint8Array(width * height);
  const marks: CompiledMark[] = []; const byPos = new Map<number, CompiledMark>(); const byId = new Map<string, CompiledMark>();
  const used = new Set<string>();
  for (let y = 0; y < height; y++) {
    const row = r.rows[y];
    if (row.length !== width) throw new Error(`map ${def.id}: row ${y} has ${row.length} characters, expected ${width}`);
    for (let x = 0; x < width; x++) {
      const ch = row[x]; const mark = r.marks[ch];
      if (mark) {
        if (tileset.tiles[ch]) throw new Error(`map ${def.id}: "${ch}" is both a tile and a mark`);
        if (byId.has(mark.id)) throw new Error(`map ${def.id}: mark id ${mark.id} is used twice`);
        used.add(ch);
        const cm: CompiledMark = { id: mark.id, letter: ch, type: mark.type, x, y, def: mark };
        marks.push(cm); byPos.set(key(width, x, y), cm); byId.set(mark.id, cm);
        solid[key(width, x, y)] = mark.type === 'facility' || mark.type === 'sign' || mark.type === 'look' || tileset.tiles[tileset.base]?.solid ? 1 : 0; // objects block; doors, exits, spawns and anchors sit on the base tile
      } else {
        const t = tileset.tiles[ch];
        if (!t) throw new Error(`map ${def.id}: unknown character "${ch}" at ${x},${y}`);
        solid[key(width, x, y)] = t.solid ? 1 : 0;
      }
    }
  }
  for (const ch of Object.keys(r.marks)) if (!used.has(ch)) throw new Error(`map ${def.id}: mark letter "${ch}" is never placed`);
  const out: CompiledMap = {
    id: def.id, name: def.name, kind: r.kind, location: def.location, entry: def.entry, width, height, tileset, rows: r.rows, solid, marks, byPos, byId, def,
  };
  cache.set(def, out);
  return out;
}

export function mapDef(id: string): MapDef | undefined { return find('map', id); }
export function mapById(id: string): CompiledMap | undefined { const d = mapDef(id); return d ? compileMap(d) : undefined; }
/** The map a hero arrives in when their location becomes `location`, if that place has been mapped. */
export function entryMapFor(location: string): CompiledMap | undefined {
  const d = all('map').find(m => m.location === location && m.entry);
  return d ? compileMap(d) : undefined;
}
export const mapsOf = (location: string): CompiledMap[] => all('map').filter(m => m.location === location).map(m => compileMap(m));
export function hasMap(location: string): boolean { return all('map').some(m => m.location === location && m.entry); }

export const inBounds = (m: CompiledMap, x: number, y: number) => x >= 0 && y >= 0 && x < m.width && y < m.height;
export const isSolid = (m: CompiledMap, x: number, y: number) => !inBounds(m, x, y) || m.solid[key(m.width, x, y)] === 1;
export const markAt = (m: CompiledMap, x: number, y: number) => m.byPos.get(key(m.width, x, y));
export const tileAt = (m: CompiledMap, x: number, y: number) => m.rows[y]?.[x];

/** Where a hero standing "out of" a door or gate appears: one tile in its `arrive` direction, facing that way. */
export function arrivalAt(m: CompiledMap, mark: CompiledMark): Placement {
  const a = (mark.def as { arrive: Facing }).arrive; const d = DIRS[a];
  return { x: mark.x + d.dx, y: mark.y + d.dy, facing: a };
}
export function spawnOf(m: CompiledMap): Placement {
  const sp = m.marks.find(k => k.type === 'spawn');
  return sp ? { x: sp.x, y: sp.y, facing: 's' } : { x: 1, y: 1, facing: 's' };
}
/** The map as it stands in this life: what the town has since built is solid too. The drawn map (rows, marks) is unchanged. */
export function asBuilt(m: CompiledMap, flags: Record<string, unknown>): CompiledMap {
  const tiles = Object.entries(BUILT).flatMap(([flag, b]) => (b.map === m.id && flags[flag] ? b.tiles : []));
  if (!tiles.length) return m;
  const solid = m.solid.slice(); for (const [x, y] of tiles) if (inBounds(m, x, y)) solid[key(m.width, x, y)] = 1;
  return { ...m, solid };
}
/** The nearest walkable tile to `p` (breadth-first), used when an arrival tile is blocked. */
export function nearestWalkable(m: CompiledMap, p: Pos): Pos {
  if (!isSolid(m, p.x, p.y)) return p;
  const seen = new Set<number>([key(m.width, p.x, p.y)]); const q: Pos[] = [p];
  while (q.length) {
    const c = q.shift()!;
    for (const d of Object.values(DIRS)) {
      const n = { x: c.x + d.dx, y: c.y + d.dy };
      if (!inBounds(m, n.x, n.y) || seen.has(key(m.width, n.x, n.y))) continue;
      seen.add(key(m.width, n.x, n.y));
      const mk = markAt(m, n.x, n.y);
      if (!isSolid(m, n.x, n.y) && mk?.def.type !== 'door' && mk?.def.type !== 'exit') return n;
      q.push(n);
    }
  }
  return p;
}
