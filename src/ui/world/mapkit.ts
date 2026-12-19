/**
 * Map construction kit (World Engine Foundation, section 4): reusable, deterministic building blocks for maps, and a reachability validator, so the next settlement is
 * assembled from checked parts instead of hand-typed rows. Pure functions over a character grid: no rendering, no DOM, no randomness.
 *
 * Legend (matches the art ground map): g grass, p path/road, s stone (plaza paving), w water, t tree/boundary, b bridge, f fence, h building footprint (solid),
 * d door (walkable, the entrance tile in front of a building), r roof-edge never used here. Solid characters are `SOLID`.
 */
import type { GroundShape } from './art/ground';

export const SOLID = new Set(['w', 't', 'f', 'h']);
export type Grid = string[][];
export interface Point { x: number; y: number }
export interface Footprint { x: number; y: number; w: number; h: number; door: Point; id: string }
export interface Fixture { id: string; width: number; height: number; rows: string[]; solid: Uint8Array; spawn: Point; doors: Record<string, Point>; footprints: Footprint[]; ring: Point[] }

export const blankGrid = (w: number, h: number, c = 'g'): Grid => Array.from({ length: h }, () => Array<string>(w).fill(c));
export const inside = (g: Grid, x: number, y: number) => y >= 0 && y < g.length && x >= 0 && x < g[0].length;
export const toRows = (g: Grid) => g.map(r => r.join(''));

/** Filled disc of tiles: a tile is in when its CENTRE is within r (so the disc is symmetric and its edge is stable). */
export function disc(g: Grid, cx: number, cy: number, r: number, c: string) {
  for (let y = Math.floor(cy - r) - 1; y <= Math.ceil(cy + r) + 1; y++) for (let x = Math.floor(cx - r) - 1; x <= Math.ceil(cx + r) + 1; x++) if (inside(g, x, y) && Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= r) g[y][x] = c;
}
/**
 * A continuous ring road. Tiles whose centre is within [rIn, rOut]; a ring narrower than about 1.5 tiles can break on the diagonals (4-connected walking), so the
 * generator widens thin rings and returns the tiles it painted in walking order (sorted by angle) for the validator and for NPC routes.
 */
export function ringRoad(g: Grid, cx: number, cy: number, rIn: number, rOut: number, c = 'p'): Point[] {
  const pts: Point[] = [];
  const width = Math.max(rOut - rIn, 1.6); const mid = (rIn + rOut) / 2; const a = mid - width / 2, b = mid + width / 2;
  for (let y = Math.floor(cy - b) - 1; y <= Math.ceil(cy + b) + 1; y++) for (let x = Math.floor(cx - b) - 1; x <= Math.ceil(cx + b) + 1; x++) {
    const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy); if (inside(g, x, y) && d >= a && d <= b) { g[y][x] = c; pts.push({ x, y }); }
  }
  return pts.sort((p, q) => Math.atan2(p.y + 0.5 - cy, p.x + 0.5 - cx) - Math.atan2(q.y + 0.5 - cy, q.x + 0.5 - cx));
}
/** A straight road of `width` tiles between two points along one axis (an L is two calls). */
export function road(g: Grid, from: Point, to: Point, width = 2, c = 'p') {
  const x0 = Math.min(from.x, to.x), x1 = Math.max(from.x, to.x), y0 = Math.min(from.y, to.y), y1 = Math.max(from.y, to.y);
  const horizontal = x1 - x0 >= y1 - y0;
  for (let y = y0; y <= y1 + (horizontal ? width - 1 : 0); y++) for (let x = x0; x <= x1 + (horizontal ? 0 : width - 1); x++) if (inside(g, x, y) && !SOLID.has(g[y][x])) g[y][x] = c;
}
/** A modular building footprint: a solid w x h block with a door tile in front of the middle of its bottom edge. Returns null when it would overlap something solid or a road. */
export function building(g: Grid, id: string, x: number, y: number, w: number, h: number, keep = new Set(['g'])): Footprint | null {
  if (!inside(g, x, y) || !inside(g, x + w - 1, y + h)) return null;
  for (let j = y; j <= y + h; j++) for (let i = x; i < x + w; i++) if (!keep.has(g[j][i])) return null;
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) g[j][i] = 'h';
  const door = { x: x + (w >> 1), y: y + h }; g[door.y][door.x] = 'p';
  return { id, x, y, w, h, door };
}

/** 4-connected flood fill over walkable tiles. */
export function reachable(g: Grid, from: Point): Set<number> {
  const W = g[0].length, seen = new Set<number>(); if (!inside(g, from.x, from.y) || SOLID.has(g[from.y][from.x])) return seen;
  const q: Point[] = [from]; seen.add(from.y * W + from.x);
  for (let i = 0; i < q.length; i++) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const x = q[i].x + dx, y = q[i].y + dy, k = y * W + x; if (!inside(g, x, y) || seen.has(k) || SOLID.has(g[y][x])) continue; seen.add(k); q.push({ x, y });
  }
  return seen;
}
export interface Problem { kind: 'spawn-blocked' | 'door-blocked' | 'door-unreachable' | 'ring-broken' | 'island' | 'footprint-overlap'; detail: string }
/**
 * Reachability validation. Reports: spawn on a solid tile; a door on a solid tile or not reachable from the spawn; a ring road that is not one connected loop (a gap, or
 * a tile of the ring cut off from its neighbours); walkable islands the player can never reach and that are not boundary decoration; overlapping footprints.
 */
export function validate(f: Pick<Fixture, 'rows' | 'spawn' | 'doors' | 'footprints' | 'ring'>): Problem[] {
  const g: Grid = f.rows.map(r => r.split('')), W = g[0].length, out: Problem[] = [];
  if (SOLID.has(g[f.spawn.y]?.[f.spawn.x] ?? 'w')) out.push({ kind: 'spawn-blocked', detail: `spawn ${f.spawn.x},${f.spawn.y} is solid` });
  const seen = reachable(g, f.spawn);
  for (const [id, d] of Object.entries(f.doors)) {
    if (SOLID.has(g[d.y]?.[d.x] ?? 'w')) out.push({ kind: 'door-blocked', detail: `${id} door ${d.x},${d.y} is solid` }); else if (!seen.has(d.y * W + d.x)) out.push({ kind: 'door-unreachable', detail: `${id} door ${d.x},${d.y} cannot be reached from the spawn` });
  }
  if (f.ring.length) {
    const ringSet = new Set(f.ring.map(p => p.y * W + p.x)); const walk = f.ring.filter(p => !SOLID.has(g[p.y][p.x]));
    if (walk.length < f.ring.length) out.push({ kind: 'ring-broken', detail: `${f.ring.length - walk.length} ring tile(s) are blocked` });
    // the ring must be one connected piece when walked only on ring tiles, and every ring tile must be reachable from the spawn
    const first = walk[0]; if (first) { const q = [first], s = new Set([first.y * W + first.x]); for (let i = 0; i < q.length; i++) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = q[i].x + dx, y = q[i].y + dy, k = y * W + x; if (ringSet.has(k) && !s.has(k) && !SOLID.has(g[y][x])) { s.add(k); q.push({ x, y }); } } if (s.size !== walk.length) out.push({ kind: 'ring-broken', detail: `the ring splits into pieces (${s.size} of ${walk.length} tiles connected)` }); }
    const cut = walk.filter(p => !seen.has(p.y * W + p.x)).length; if (cut) out.push({ kind: 'ring-broken', detail: `${cut} ring tile(s) cannot be reached from the spawn` });
  }
  let islands = 0; for (let y = 1; y < g.length - 1; y++) for (let x = 1; x < W - 1; x++) if (!SOLID.has(g[y][x]) && !seen.has(y * W + x)) islands++;
  if (islands) out.push({ kind: 'island', detail: `${islands} walkable tile(s) are unreachable from the spawn` });
  const fp = f.footprints; for (let i = 0; i < fp.length; i++) for (let j = i + 1; j < fp.length; j++) { const a = fp[i], b = fp[j]; if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) out.push({ kind: 'footprint-overlap', detail: `${a.id} overlaps ${b.id}` }); }
  return out;
}

export interface PlazaOptions { width?: number; height?: number; plazaRadius?: number; ringWidth?: number; houses?: number; boundary?: boolean }
/**
 * A circular plaza (paved disc) inside a continuous ring road, four spokes to the map edge, and buildings facing the ring from outside. Deterministic: same options, same map.
 * It is the construction fixture for the "circular plaza" primitive the owner approved; it is not a Millbrook replacement.
 */
export function plazaTown(opts: PlazaOptions = {}): Fixture {
  const W = opts.width ?? 48, H = opts.height ?? 40, r = opts.plazaRadius ?? 5, rw = opts.ringWidth ?? 2, cx = W / 2, cy = H / 2;
  const g = blankGrid(W, H, 'g');
  if (opts.boundary !== false) for (let i = 0; i < W; i++) for (let j = 0; j < H; j++) if (i < 2 || j < 2 || i >= W - 2 || j >= H - 2) g[j][i] = 't';
  disc(g, cx, cy, r, 's');
  const ring = ringRoad(g, cx, cy, r + 0.5, r + 0.5 + rw, 'p');
  const mid = { x: Math.floor(cx), y: Math.floor(cy) };
  road(g, { x: 2, y: mid.y }, { x: Math.floor(cx - r - rw - 1), y: mid.y }, 2); road(g, { x: Math.ceil(cx + r + rw + 1), y: mid.y }, { x: W - 3, y: mid.y }, 2);
  road(g, { x: mid.x, y: 2 }, { x: mid.x, y: Math.floor(cy - r - rw - 1) }, 2); road(g, { x: mid.x, y: Math.ceil(cy + r + rw + 1) }, { x: mid.x, y: H - 3 }, 2);
  const footprints: Footprint[] = []; const doors: Record<string, Point> = {}; const n = opts.houses ?? 8;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.PI / n, dist = r + rw + 5; const w = 4 + (i % 2), h = 3;
    const x = Math.round(cx + Math.cos(a) * dist * 1.25 - w / 2), y = Math.round(cy + Math.sin(a) * dist - h);
    const b = building(g, `house_${i}`, x, y, w, h); if (b) { footprints.push(b); doors[b.id] = b.door; }
  }
  // connect each door to the ring with a short straight path so it is always reachable (the validator proves it)
  for (const b of footprints) { let { x, y } = b.door; for (let k = 0; k < 40; k++) { const dx = Math.sign(cx - x), dy = Math.sign(cy - y); if (g[y][x] === 'p' && Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= r + 0.5 + rw + 1) break; if (Math.abs(cx - x) > Math.abs(cy - y)) x += dx; else y += dy; if (!inside(g, x, y)) break; if (!SOLID.has(g[y][x]) && g[y][x] === 'g') g[y][x] = 'p'; } }
  const spawn = { x: mid.x, y: mid.y + r + rw + 1 };
  const rows = toRows(g), solid = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (SOLID.has(g[y][x])) solid[y * W + x] = 1;
  return { id: 'plaza_town', width: W, height: H, rows, solid, spawn, doors, footprints, ring };
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Analytic circular plaza (owner-approved approach, P0B): the plaza disk and ring are exact circles (GroundShape, painted by the baker), the spoke roads stay tile
// roads and run INTO the ring so the join is continuous, the fountain is centred on the plaza, and the walkable grid stays the tile grid (collision authority).
// ---------------------------------------------------------------------------------------------------------------------------------------------
export interface AnalyticPlazaOptions {
  width?: number; height?: number;
  /** radius of the cobblestone disk in tiles (>= 2) */
  plazaRadius?: number;
  /** width of the dirt ring around the disk in tiles (>= 1) */
  ringWidth?: number;
  /** width of the four spoke roads in tiles (even keeps them centred on the plaza; default 2) */
  spokeWidth?: number;
  /** fountain footprint in tiles; default 4 x 2, or 2 x 1 when the disk is too small for it */
  fountain?: { w: number; h: number };
  boundary?: boolean;
  tilePx?: number;
}
export interface AnalyticPlaza extends Fixture {
  /** the analytic ground shapes, in map pixels (disk then ring) */
  shapes: GroundShape[];
  /** the plaza centre in map pixels and the fountain placement (prop anchor tile, pixel offset, footprint) */
  centre: { x: number; y: number };
  fountain: { tx: number; ty: number; ox: number; w: number; h: number; x0: number; y0: number };
  radiusTiles: number; ringWidthTiles: number;
}
export function analyticPlaza(o: AnalyticPlazaOptions = {}): AnalyticPlaza {
  const T = o.tilePx ?? 32, W = o.width ?? 44, H = o.height ?? 36, RS = o.plazaRadius ?? 5, RW = o.ringWidth ?? 2, SW = o.spokeWidth ?? 2;
  if (RS < 2 || RW < 1 || SW < 1) throw new Error('plaza radius must be >= 2, ring and spoke width >= 1');
  const cx = Math.floor(W / 2), cy = Math.floor(H / 2);   // the plaza centre snaps to a tile corner so a symmetric footprint is centred exactly
  if (cx - RS - RW - SW < 3 || cy - RS - RW - SW < 3) throw new Error('map too small for this plaza');
  const g = blankGrid(W, H, 'g');
  if (o.boundary !== false) for (let i = 0; i < W; i++) for (let j = 0; j < H; j++) if (i < 2 || j < 2 || i >= W - 2 || j >= H - 2) g[j][i] = 't';
  // spoke roads: tile roads from the map edge to the disk's edge (tiles whose centre is outside the disk; the disk paints over the rest), centred on the axes
  const half = SW / 2;
  for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
    const px = x + 0.5 - cx, py = y + 0.5 - cy;
    const onV = Math.abs(px) <= half && Math.abs(py) >= RS - 0.5, onH = Math.abs(py) <= half && Math.abs(px) >= RS - 0.5;
    if (onV || onH) g[y][x] = 'p';
  }
  // fountain, centred: footprint tiles are solid
  const fw = o.fountain?.w ?? (RS >= 3 ? 4 : 2), fh = o.fountain?.h ?? (RS >= 3 ? 2 : 1);
  const x0 = cx - Math.floor(fw / 2), y0 = cy - Math.floor(fh / 2);
  for (let y = y0; y < y0 + fh; y++) for (let x = x0; x < x0 + fw; x++) g[y][x] = 'h';
  const rows = toRows(g); const solid = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (SOLID.has(rows[y][x])) solid[y * W + x] = 1;
  // the ring's tile list for the validator, from the same geometry (tiles whose centre lies in the ring band, widened like ringRoad so no diagonal gap can occur)
  const scratch = blankGrid(W, H, 'g'); const ring = ringRoad(scratch, cx, cy, RS, RS + RW, 'p');
  const spawn = { x: cx - 1 - Math.floor(half), y: cy + RS + RW + 1 };   // on the south spoke, outside the ring
  const px = cx * T, py = cy * T;
  return {
    id: 'analytic_plaza', width: W, height: H, rows, solid, spawn, doors: {}, footprints: [], ring,
    shapes: [{ kind: 'disc', cx: px, cy: py, r: RS * T, ground: 'stone' }, { kind: 'ring', cx: px, cy: py, r: RS * T, r1: (RS + RW) * T, ground: 'path' }],
    centre: { x: px, y: py },
    fountain: { tx: x0 + Math.floor((fw - 1) / 2), ty: y0 + fh - 1, ox: fw % 2 === 0 ? T / 2 : 0, w: fw, h: fh, x0, y0 },
    radiusTiles: RS, ringWidthTiles: RW,
  };
}
