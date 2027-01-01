/**
 * Dresses an outdoor map from its own tile characters and marks, so a changed layout is dressed without hand-placed coordinates. PRESENTATION ONLY.
 * A building is a connected block of roof and wall tiles (R r W, plus any door in it); the artwork is chosen by the block's width and its door.
 * Every blocked tile that is not water ends up under a sprite; nothing tall is ever placed on a walkable tile.
 */
import type { CompiledMap } from '../../../systems/spatial';
import { mapById } from '../../../systems/spatial/maps';
import { BUSHES, EDGE_TREES, FLOWERS, INNER_TREES, cluster, type ArtMap, type ArtProp } from './artMaps';
import { ENV_DOC, TILE_PX as T } from './atlas';
import { hash } from './hash';
import type { ArtTarget } from './targets';
import type { GroundShape } from './ground';

export interface Block { x0: number; y0: number; x1: number; y1: number; door?: { x: number; y: number; id: string } }
const BUILT = 'RrWy';
/** The sprite's doorway, in its own pixels (used to line a sprite's door up with the map's door, and as the tap target). */
const DOORS: Record<string, { x0: number; y0: number; x1: number; y1: number }> = {
  inn: { x0: 74, y0: 126, x1: 114, y1: 188 }, cottage: { x0: 40, y0: 94, x1: 84, y1: 149 },
};
/** Sprites for solid marks, by mark id, then by type. Stand-ins (no artwork of their own yet) are listed in docs/ART_BACKLOG.md. */
const MARK_ART: Record<string, string> = {
  stall: 'stall', bench: 'bench', practice_post: 'scarecrow', herb_table: 'drying_rack', telling_log: 'log', millwright_bench: 'tool_rack', wren_stores: 'crates', ward_stones: 'tablet', beast_pen: 'trough', marked_stone: 'tablet', road_end: 'log', old_steps: 'stone_wall_a', forked_rock: 'rocks_big',
  stone_north: 'tablet', stone_east: 'tablet', stone_west: 'tablet', sage_clearing: 'bush_small', carved_tree: 'tree_ancient', hollow_log: 'log',
  mill_wall: 'rocks_mossy', heron_reeds: 'bush_medium', bridge_shallows: 'rock_small', tracks_green: 'rock_small', tracks_bank: 'rock_small',
  willow_bank: 'tree_yellow', yarrow_meadow: 'bush_flowering_white', orchard_wall: 'stone_wall_a',
};
/** Marks that need more than one sprite to read as what their text says, built from the approved sheets. The first piece is the solid thing itself; the rest dress it. */
const MARK_PARTS: Record<string, ArtProp[]> = ((part: (frame: string, ox?: number, oy?: number, atlas?: 'terrain') => ArtProp) => ({
  // a pen: the trough in it, straw at one side, rails behind and posts at the corners
  beast_pen: [part('trough'), part('hay_pile', 9, -11), part('fence_a', -1, -22), part('fence_post', -17, -5), part('fence_post', 18, -5)],
  // three small stones set together, the tall one in the middle
  ward_stones: [part('tablet'), part('rock_small', -15, 1), part('rock_small', 15, -2)],
  // the places the town sends you: each reads as what its text says
  mill_wall: [part('rocks_mossy'), part('log_a', -14, 2, 'terrain'), part('reed_m', 15, 3, 'terrain')],
  heron_reeds: [part('reed_l', 0, 0, 'terrain'), part('reed_m', -11, 3, 'terrain'), part('cattail_l', 11, 1, 'terrain'), part('reed_s', 2, 5, 'terrain')],
  bridge_shallows: [part('rock_small'), part('branch', -8, 4, 'terrain'), part('reed_s', 12, 0, 'terrain')],
  tracks_green: [part('rock_small'), part('earth_a', -10, 4, 'terrain')],
  tracks_bank: [part('rock_small'), part('earth_b', 9, 5, 'terrain')],
  sage_clearing: [part('bush_small'), part('plant_broad', -13, 2, 'terrain'), part('plant_broad', 13, -2, 'terrain')],
  yarrow_meadow: [part('bush_flowering_white'), part('flowers_white', -15, 2), part('flowers_white', 15, -1)],
  hollow_log: [part('log'), part('mushrooms_tan', 14, 3)],
  mile_one: [part('tablet')], mile_two: [part('tablet')], mile_three: [part('tablet')],
  broken_cart: [part('cart'), part('sack_grain', -17, 4), part('crate', 19, -3), part('branch', 14, 6, 'terrain'), part('grass_tuft', -12, 8, 'terrain')],
  waystation: [part('rocks_cluster', 0, -4, 'terrain'), part('log_a', 0, -8, 'terrain')],
  road_lookout: [part('rocks_big'), part('rock_small', 0, -17), part('rock_tiny', 1, -29, 'terrain')],
  stream_ford: [part('rock_pair', 0, -6, 'terrain'), part('reed_m', -14, 0, 'terrain'), part('cattail_l', 14, -2, 'terrain')],
  den: [part('tree_yellow'), part('roots_b', -10, 2, 'terrain'), part('roots_b', 12, 0, 'terrain')],
}))((frame, ox = 0, oy = 0, atlas) => ({ frame, tx: 0, ty: 0, ox, oy, layer: atlas ? 'decal' : 'object', ...(atlas ? { atlas } : {}) }));
const TYPE_ART: Record<string, string> = { facility: 'notice_board', sign: 'signpost', look: 'rocks' };
const STALLS = ['stall_green', 'stall_blue', 'stall_cream'];
const GOODS = ['goods_apples', 'goods_bread', 'goods_carrots', 'goods_herbs', 'goods_pots', 'goods_cloth', 'goods_potions', 'goods_lemons'];
/** things standing on a single blocked 'n' tile, chosen by what it stands beside */
const PAVED_PROPS = ['lamp_post', 'planter_yellow', 'lamp_post', 'planter_white', 'barrel_violet'];
const HOUSE_PROPS = ['barrel', 'trough', 'crate', 'flowerbox', 'woodshed', 'barrel_water'];
const STALL_PROPS = ['sack_grain', 'grain_crate', 'sack_flour', 'grain_barrel', 'crates'];
const FIELD_PROPS = ['tool_rack', 'soil_box', 'wheelbarrow', 'hay_pile'];
const YARD_PROPS = ['well', 'cart', 'drying_rack', 'wheelbarrow', 'haystack', 'tool_rack', 'hay_bale', 'trough'];
/** the waterwheel on a mill that has the river on its right, offsets from the sprite's anchor */
const WHEEL = { dx: 44, dy: -37, splashDx: 70, splashDy: -5 };
/** the wooden bridge's deck is its rows 22-38; the sprite is lifted so the feet of someone crossing stand on it */
const BRIDGE_OY = -13;

const builtAt = (m: CompiledMap, x: number, y: number) => { const c = m.rows[y]?.[x]; if (c === undefined) return false; if (BUILT.includes(c)) return true; const mk = m.byPos.get(y * m.width + x); return mk?.def.type === 'door' && BUILT.includes(m.rows[y][x - 1] ?? ' ') && BUILT.includes(m.rows[y][x + 1] ?? ' '); };

export function buildings(m: CompiledMap): Block[] {
  const seen = new Set<number>(); const out: Block[] = [];
  for (let y = 0; y < m.height; y++) for (let x = 0; x < m.width; x++) {
    if (seen.has(y * m.width + x) || !builtAt(m, x, y)) continue;
    const b: Block = { x0: x, y0: y, x1: x, y1: y }; const q = [[x, y]];
    while (q.length) {
      const [cx, cy] = q.pop()!; const k = cy * m.width + cx; if (seen.has(k) || !builtAt(m, cx, cy)) continue; seen.add(k);
      b.x0 = Math.min(b.x0, cx); b.x1 = Math.max(b.x1, cx); b.y0 = Math.min(b.y0, cy); b.y1 = Math.max(b.y1, cy);
      const mk = m.byPos.get(k); if (mk?.def.type === 'door') b.door = { x: cx, y: cy, id: mk.id };
      q.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
    }
    out.push(b);
  }
  return out;
}

/** Which artwork a block gets. Only the inn carries the inn's sign; a block with the river at its right hand is the watermill. */
function pick(m: CompiledMap, b: Block): { frame: string; wheel?: typeof WHEEL } {
  const w = b.x1 - b.x0 + 1;
  if (b.door?.id.startsWith('inn')) return { frame: 'inn' };
  if (!b.door && m.rows[b.y1][b.x1 + 1] === 'w') return { frame: 'mill_body', wheel: WHEEL };
  if (w <= 3) return { frame: 'shrine' };
  return { frame: w >= 6 ? 'mill_body' : 'cottage' };
}

function buildingProps(m: CompiledMap, b: Block): ArtProp[] {
  const w = b.x1 - b.x0 + 1, h = b.y1 - b.y0 + 1;
  // a one-tile-deep block is an open store, not a house
  if (h === 1) return Array.from({ length: w }, (_, i) => ({ frame: ['woodshed', 'hay_pile', 'crates'][i % 3], tx: b.x0 + i, ty: b.y1, layer: 'object' as const, solid: { w: 1, h: 1 } }));
  if (isRuin(m, b)) return ruinProps(m, b);
  const { frame, wheel } = pick(m, b); const f = ENV_DOC.frames[frame];
  const tx = b.x0 + Math.floor((w - 1) / 2); const d = DOORS[frame];
  const left = b.door && d ? b.door.x * T + T / 2 - (d.x0 + d.x1) / 2 : ((b.x0 + b.x1 + 1) * T) / 2 - f.w / 2;
  const out: ArtProp[] = [{ frame, tx, ty: b.y1, ox: Math.round(left + f.ax - (tx * T + T / 2)), layer: 'object', solid: { w, h }, wheel }];
  // ground-floor columns the sprite leaves mostly bare get something solid to stand there, so no wall is invisible
  for (let x = b.x0; x <= b.x1; x++) {
    if (Math.min((x + 1) * T, left + f.w) - Math.max(x * T, left) >= T / 2 || x === b.door?.x) continue;
    out.push({ frame: ['barrel', 'crate', 'bush_medium', 'woodshed'][Math.floor(hash(x, b.y1, 31) * 4)], tx: x, ty: b.y1, layer: 'object' });
  }
  return out;
}

/** Walls with no door that do not make up a whole rectangle are what is left of a building (the roofless waystation), so no house is drawn over them. */
function isRuin(m: CompiledMap, b: Block): boolean {
  if (b.door) return false;
  for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) if (!builtAt(m, x, y)) return true;
  return false;
}
function ruinProps(m: CompiledMap, b: Block): ArtProp[] {
  const out: ArtProp[] = [];
  for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) {
    if (!builtAt(m, x, y)) continue;
    out.push({ frame: 'stone_wall_a', tx: x, ty: y, layer: 'object', solid: { w: 1, h: 1 } });
    // a second course between two tiles of a side wall, so it has no gaps
    if (y > b.y0 && builtAt(m, x, y - 1)) out.push({ frame: 'stone_wall_a', tx: x, ty: y, oy: -16, layer: 'object' });
    if (hash(x, y, 61) < 0.3) out.push({ frame: 'rocks_cluster', tx: x, ty: y, oy: 6, layer: 'decal', atlas: 'terrain' });
  }
  return out;
}

/** Connected blocks of one character (the fountain's basin). */
function extent(m: CompiledMap, ch: string): { x0: number; y0: number; x1: number; y1: number } | null {
  let e: { x0: number; y0: number; x1: number; y1: number } | null = null;
  for (let y = 0; y < m.height; y++) for (let x = 0; x < m.width; x++) if (m.rows[y][x] === ch) e = e ? { x0: Math.min(e.x0, x), y0: e.y0, x1: Math.max(e.x1, x), y1: y } : { x0: x, y0: y, x1: x, y1: y };
  return e;
}

/** Stalls are two tiles wide: the market's facility mark, or a 'j', with a 'j' to its right. */
function stallProps(m: CompiledMap): ArtProp[] {
  const out: ArtProp[] = []; const used = new Set<string>(); let n = 0;
  for (let y = 0; y < m.height; y++) for (let x = 0; x < m.width; x++) {
    const main = m.byPos.get(y * m.width + x)?.id === 'stall'; if ((!main && m.rows[y][x] !== 'j') || used.has(`${x},${y}`)) continue;
    const wide = m.rows[y][x + 1] === 'j'; if (wide) used.add(`${x + 1},${y}`);
    const frame = main ? 'stall' : STALLS[n++ % STALLS.length]; const ox = wide ? T / 2 : 0;
    out.push({ frame, tx: x, ty: y, ox, layer: 'object', solid: { w: wide ? 2 : 1, h: 1 } });
    const g = Math.floor(hash(x, y, 33) * GOODS.length);
    out.push({ frame: GOODS[g], tx: x, ty: y, ox: ox - 14, oy: -9, layer: 'object' }, { frame: GOODS[(g + 1) % GOODS.length], tx: x, ty: y, ox: ox + 14, oy: -9, layer: 'object' });
  }
  return out;
}

export function villageProps(m: CompiledMap, opts: { orchard?: boolean } = {}): ArtProp[] {
  const P: ArtProp[] = [];
  for (const b of buildings(m)) P.push(...buildingProps(m, b));
  for (const mk of m.marks) {
    if (mk.id === 'stall' || !['facility', 'sign', 'look'].includes(mk.def.type)) continue;
    const parts = MARK_PARTS[mk.id];
    if (parts) P.push(...parts.map((p, i) => ({ ...p, tx: mk.x, ty: mk.y, ...(i ? {} : { solid: { w: 1, h: 1 } }) })));
    else P.push({ frame: MARK_ART[mk.id] ?? TYPE_ART[mk.def.type], tx: mk.x, ty: mk.y, layer: 'object', solid: { w: 1, h: 1 } });
  }
  P.push(...stallProps(m));
  const basin = extent(m, 'F');
  if (basin) P.push({ frame: 'fountain', tx: basin.x0 + Math.floor((basin.x1 - basin.x0) / 2), ty: basin.y1, ox: T / 2, layer: 'object', solid: { w: basin.x1 - basin.x0 + 1, h: basin.y1 - basin.y0 + 1 } });
  const at = (x: number, y: number) => m.rows[y]?.[x] ?? ' ';
  const turn: Record<string, number> = {};
  const beds = new Set(flowerBeds(m).map(([x, y]) => `${x},${y}`));
  const near = (x: number, y: number, chars: string) => chars.includes(at(x + 1, y)) || chars.includes(at(x - 1, y)) || chars.includes(at(x, y + 1)) || chars.includes(at(x, y - 1));
  for (let y = 0; y < m.height; y++) for (let x = 0; x < m.width; x++) {
    const c = at(x, y), r = hash(x, y, 2), r2 = hash(x, y, 3), ox = Math.round((hash(x, y, 7) - 0.5) * 14), oy = Math.round((hash(x, y, 8) - 0.5) * 8);
    const edge = x === 0 || y === 0 || x === m.width - 1 || y === m.height - 1;
    if (c === 't') {
      let f = edge ? EDGE_TREES[Math.floor(r * EDGE_TREES.length)] : opts.orchard ? 'tree_apple' : INNER_TREES[Math.floor(r * INNER_TREES.length)];
      if (edge && r2 > 0.93) f = 'tree_ancient';
      P.push({ frame: f, tx: x, ty: y, ox: Math.round((hash(x, y, 4) - 0.5) * 10), layer: 'object', solid: { w: 1, h: 1 } });
      // picking under way: fruit and crates set against some trunks (on the tree's own blocked tile)
      if (opts.orchard && !edge && hash(x, y, 41) < 0.22) P.push({ frame: ['goods_apples', 'goods_apples', 'crate', 'sack_grain'][Math.floor(hash(x, y, 42) * 4)], tx: x, ty: y, ox: hash(x, y, 43) < 0.5 ? -13 : 13, oy: 2, layer: 'object' });
    } else if (c === 'h') P.push({ frame: BUSHES[Math.floor(r * BUSHES.length)], tx: x, ty: y, layer: 'object', solid: { w: 1, h: 1 } });
    else if (c === 'f') {
      const horiz = at(x - 1, y) === 'f' || at(x + 1, y) === 'f', vert = at(x, y - 1) === 'f' || at(x, y + 1) === 'f';
      P.push({ frame: horiz && !vert ? 'fence_a' : 'fence_post', tx: x, ty: y, layer: 'object', solid: { w: 1, h: 1 } });
    } else if (c === 'c') {
      const crop = ['crop_wheat', 'crop_carrot', 'crop_cabbage', 'crop_tomato', 'crop_pumpkin'][y % 5];
      P.push({ frame: crop, tx: x, ty: y, ox: -8, oy: -3, layer: 'object' }, { frame: crop, tx: x, ty: y, ox: 8, oy: -3, layer: 'object' });
    } else if (c === 'n') {
      const set = near(x, y, 's') ? PAVED_PROPS : near(x, y, 'j') ? STALL_PROPS : near(x, y, 'RrWy') ? HOUSE_PROPS : near(x, y, 'cf') ? FIELD_PROPS : YARD_PROPS;
      // taken in turn, not by chance, so neighbouring things differ
      P.push({ frame: set[(turn[set[0]] = (turn[set[0]] ?? -1) + 1) % set.length], tx: x, ty: y, layer: 'object', solid: { w: 1, h: 1 } });
    } else if (c === 'b' && at(x - 1, y) !== 'b') {
      let n = 1; while (at(x + n, y) === 'b') n++;
      P.push({ frame: 'bridge_wood', tx: x + Math.floor((n - 1) / 2), ty: y + 1, oy: BRIDGE_OY, layer: 'deck' });
    } else if (beds.has(`${x},${y}`)) {
      P.push({ frame: FLOWERS[x % FLOWERS.length], tx: x, ty: y, ox: -6, oy: -6, layer: 'decal' }, { frame: FLOWERS[(x + y) % 2], tx: x, ty: y, ox: 7, oy: -1, layer: 'decal' });
    } else if (c === 'g' && !edge) {
      const byTree = near(x, y, 't'), byTrack = near(x, y, 'pso');
      if (byTree && r < 0.45) P.push({ frame: r < 0.04 ? 'mushrooms_red' : r < 0.07 ? 'mushrooms_tan' : r < 0.25 ? 'fern' : 'clump', tx: x, ty: y, ox, oy, layer: 'decal' });
      else if (cluster(x, y, 5) > 0.6 && r < 0.5) P.push({ frame: FLOWERS[Math.floor(hash(x, y, 9) * FLOWERS.length)], tx: x, ty: y, ox, oy, layer: 'decal' });
      else if (r < (byTrack ? 0.12 : 0.1)) P.push({ frame: `gd_${Math.floor(hash(x, y, 14) * 8)}`, atlas: 'terrain', tx: x, ty: y, ox, oy: byTrack ? 10 : oy, layer: 'decal' });
    }
  }
  return P;
}

/** Flower beds along the front of each house, on open grass, leaving the doorway clear. */
export function flowerBeds(m: CompiledMap): [number, number][] {
  const out: [number, number][] = [];
  for (const b of buildings(m)) {
    if (b.y1 === b.y0 || b.door?.id.startsWith('inn') || isRuin(m, b)) continue;
    const door = b.door?.x ?? Math.floor((b.x0 + b.x1) / 2), y = b.y1 + 1;
    for (let x = b.x0; x <= b.x1; x++) if (Math.abs(x - door) > 1 && m.rows[y]?.[x] === 'g') out.push([x, y]);
  }
  return out;
}

type Dressing = Pick<ArtMap, 'groundOver' | 'variants' | 'reserve' | 'ripples' | 'surfaces'>;
/** What lies flat around the buildings and the river: flagstones before the inn and school, the bridge and the mill's pool. */
export function dressing(m: CompiledMap, props: ArtProp[]): Dressing {
  const d: Dressing = { groundOver: [], variants: [], reserve: [], ripples: [], surfaces: [] };
  for (const b of buildings(m)) {
    if (!b.door) continue;
    for (const tx of [b.door.x - 1, b.door.x, b.door.x + 1]) {
      const ty = b.door.y + 1; if (!'gp'.includes(m.rows[ty]?.[tx] ?? ' ')) continue;
      d.groundOver.push({ tx, ty, ground: 'stone' }); d.variants.push({ tx, ty, variant: 1 });
    }
  }
  const inside = (x0: number, y0: number, x1: number, y1: number) => ({ x0: Math.max(0, x0), y0: Math.max(0, y0), x1: Math.min(m.width - 1, x1), y1: Math.min(m.height - 1, y1) });
  for (const p of props.filter(q => q.frame === 'bridge_wood')) {
    let x = p.tx; const y = p.ty - 1; while (m.rows[y][x - 1] === 'b') x--;
    let n = 1; while (m.rows[y][x + n] === 'b') n++;
    d.surfaces.push({ frame: p.frame, tx: p.tx, ty: p.ty, oy: p.oy, band: { y0: 22, y1: 38 }, tiles: Array.from({ length: n }, (_, i) => [x + i, y] as [number, number]) });
    d.reserve.push(inside(x - 1, y - 1, x + n, y + 2));
    for (const [px, py, id, ph] of [[x * T + 6, (y + 1) * T + 14, 'wr_5', 0], [(x + n) * T - 5, (y + 1) * T + 14, 'wr_5', 3], [x * T + 8, (y + 1) * T + 30, 'wr_1', 5], [(x + n) * T - 7, (y + 1) * T + 30, 'wr_1', 1]] as const) d.ripples.push({ x: px, y: py, id, ph });
  }
  for (const p of props.filter(q => q.wheel)) {
    const sx = p.tx * T + T / 2 + (p.ox ?? 0) + p.wheel!.splashDx, sy = (p.ty + 1) * T + p.wheel!.splashDy;
    d.reserve.push(inside(Math.floor(sx / T) - 1, p.ty - 3, Math.floor(sx / T) + 1, p.ty + 1));
    d.ripples.push({ x: sx - 4, y: sy + 10, id: 'wr_7', ph: 2 }, { x: sx + 8, y: sy + 16, id: 'wr_3', ph: 6 });
  }
  return d;
}

/** Tap targets: a building's doorway means its door; a marked object's sprite means that object. */
export function villageTargets(m: CompiledMap, props: ArtProp[]): ArtTarget[] {
  const out: ArtTarget[] = [];
  const target = (id: string, mark: string, p: ArtProp, region: ArtTarget['region']) => out.push({ id, mark, prop: { frame: p.frame, tx: p.tx, ty: p.ty, ox: p.ox, oy: p.oy }, region });
  for (const b of buildings(m)) {
    const p = buildingProps(m, b)[0]; const region = DOORS[p.frame];
    if (b.door && region) target(`${b.door.id}-art`, b.door.id, p, region);
  }
  for (const mk of m.marks) {
    if (!['facility', 'sign', 'look'].includes(mk.def.type)) continue;
    const p = props.find(q => q.tx === mk.x && q.ty === mk.y && q.solid);
    if (p) target(`${mk.id}-art`, mk.id, p, 'all');
  }
  return out;
}

/** A round plaza: where there is a fountain, the paving and the ring road are drawn as true circles about it (the tiles still decide where one may walk). */
export function plaza(m: CompiledMap): GroundShape[] | undefined {
  const basin = extent(m, 'F'); if (!basin) return undefined;
  const cx = ((basin.x0 + basin.x1 + 1) * T) / 2, cy = ((basin.y0 + basin.y1 + 1) * T) / 2;
  let r = ((basin.x1 - basin.x0 + 1) * T) / 2; while (m.rows[Math.floor(cy / T)][Math.floor((cx - r - T / 2) / T)] === 's') r += T / 2;
  if (r < 3 * T) return undefined;
  return [{ kind: 'ring', cx, cy, r: r + T / 4, r1: r + 2.25 * T, ground: 'path' }, { kind: 'disc', cx, cy, r: r + T / 4, ground: 'stone' }];
}

/** The art description of a village map. Read lazily: the map's content is registered at boot, after this module loads. */
export function villageArt(mapId: string, opts: { orchard?: boolean } = {}): ArtMap {
  let targets: ArtTarget[] | null = null; let shapes: GroundShape[] | undefined | null = null; let flat: Dressing | null = null;
  const map = () => mapById(mapId)!;
  const dressed = () => (flat ??= dressing(map(), villageProps(map(), opts)));
  return {
    mapId, tilePx: T, surround: 'forest',
    ground: { g: 'grass', p: 'path', s: 'stone', o: 'stone', w: 'water', b: 'water', c: 'soil', X: 'path', E: 'path', S: mapId === 'millbrook' ? 'path' : 'grass', P: 'path' },
    overrides: [],
    get groundOver() { return dressed().groundOver; }, get variants() { return dressed().variants; }, get reserve() { return dressed().reserve; },
    get surfaces() { return dressed().surfaces; }, get ripples() { return dressed().ripples; },
    get targets() { return (targets ??= villageTargets(map(), villageProps(map(), opts))); },
    get shapes() { if (shapes === null) shapes = plaza(map()); return shapes; },
    props: m => villageProps(m, opts),
  };
}
