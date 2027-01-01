/**
 * Art for the maps that have it: which ground each tile character is, and which sprites stand where. PRESENTATION ONLY: nothing here decides what
 * is walkable (the map's own characters do), so imperfect artwork never changes collision. Props are anchored at the bottom-centre of a tile.
 */
import type { CompiledMap } from '../../../systems/spatial';
import type { Layer } from './atlas';
import type { GroundShape } from './ground';
import type { ArtTarget } from './targets';
import { villageArt } from './village';
import { INN, SCHOOL } from './school';

export type Ground = 'grass' | 'soil' | 'path' | 'stone' | 'water';
export interface ArtProp {
  frame: string; tx: number; ty: number; ox?: number; oy?: number; layer?: Layer | 'deck'; atlas?: 'terrain' | 'interior';
  /** the collision footprint this sprite is meant to stand on, in tiles, bottom row at `ty` and centred on `tx` (checked against the map by tests) */
  solid?: { w: number; h: number };
  /** a waterwheel drawn over this sprite (static rim and hub) with a splash animation at its foot, offset from the sprite's anchor */
  wheel?: { dx: number; dy: number; splashDx: number; splashDy: number };
}
export interface ArtMap {
  mapId: string; tilePx: number;
  /** what the screen shows past the edge of a map smaller than the view: woodland, or (absent) the plain dark */
  surround?: 'forest';
  /** EXPERIMENTAL analytic ground shapes (plaza lab only; see GroundShape in ground.ts). Absent for every shipped map. */
  shapes?: GroundShape[];
  /** tile character -> ground. Characters not listed take the ground of their neighbours (a building's base, a mark). */
  ground: Record<string, Ground>;
  /** whole-tile overrides painted onto the baked ground */
  overrides: { tx: number; ty: number; frame: string }[];
  /** visual-only ground changes (a cobbled forecourt, a trodden trail, a flower bed); they never change what is walkable */
  groundOver: { tx: number; ty: number; ground: Ground }[];
  /** per-tile material variant: stone 0 weathered cobblestone (public ground), 1 flagstone (maintained, important buildings), 2 decorative paving (reserved for academies and wealthier places); soil 0 plain, 1 furrows east-west, 2 furrows north-south */
  variants: { tx: number; ty: number; variant: number }[];
  /** tile rectangles (inclusive) kept free of shoreline dressing: bridge crossings, the mill wheel's pool */
  reserve: { x0: number; y0: number; x1: number; y1: number }[];
  /** walkable artwork surfaces (a bridge deck): the sprite placement and the band of its pixel rows the feet must stand on. A test checks every walkable tile covered by one against this band (visual alignment of walkable surfaces and artwork). */
  surfaces: { frame: string; tx: number; ty: number; ox?: number; oy?: number; band: { y0: number; y1: number }; tiles: [number, number][] }[];
  /** touch target regions (see targets.ts): which part of which sprite means which existing interaction */
  targets: ArtTarget[];
  /** standing ripples where water meets built things (bridge supports, the mill's footing), in map pixels */
  ripples: { x: number; y: number; id: string; ph: number }[];
  props: (m: CompiledMap) => ArtProp[];
}

export { hash } from './hash';
import { hash } from './hash';

/** Clustered noise in [0,1]: meadow patches rather than uniform scatter. */
export const cluster = (x: number, y: number, n: number) => { const g = (a: number, b: number) => hash(a, b, n); const fx = x / 4, fy = y / 4, ix = Math.floor(fx), iy = Math.floor(fy), u = fx - ix, v = fy - iy; return (g(ix, iy) * (1 - u) + g(ix + 1, iy) * u) * (1 - v) + (g(ix, iy + 1) * (1 - u) + g(ix + 1, iy + 1) * u) * v; };
export const EDGE_TREES = ['tree_conifer', 'tree_oak', 'tree_birch', 'tree_medium', 'tree_apple', 'tree_yellow', 'tree_conifer', 'tree_oak'];
export const INNER_TREES = ['tree_oak', 'tree_medium', 'tree_birch', 'tree_apple', 'tree_yellow', 'tree_sapling'];
export const BUSHES = ['hedge', 'bush_large', 'bush_yellow', 'bush_flowering_white', 'bush_flowering_pink', 'bush_flowering_red', 'bush_medium'];
export const FLOWERS = ['flowers_white', 'flowers_yellow', 'flowers_blue', 'flowers_lavender'];
/** crops by garden tile: two small plants per tile, one crop type per tile, so the plot reads as rows */
const GARDEN = [[18, 15, 'crop_wheat'], [19, 15, 'crop_carrot'], [20, 15, 'crop_cabbage'], [18, 16, 'crop_tomato'], [20, 16, 'crop_pumpkin']] as const;
/** furnishings and working objects on the blocked 'o' tiles of this map (the map's characters decide collision; this only says what stands there) */
/** The bridge sprite's deck (the planks the hero walks on) is its rows 22-38; the sprite is lifted so that band is centred on the feet line of the crossing row (11): feet at row bottom minus 3 = 381, sprite top = 381 - 30. */
export const BRIDGE_OY = -13;
const FURNISH: Record<string, string> = {
  '4,9': 'lamp_post', '8,9': 'lamp_post', '9,13': 'lamp_post', '15,13': 'lamp_post', '14,16': 'planter_yellow', '16,16': 'planter_white',
  '17,10': 'barrel_water', '21,10': 'sack_grain', '16,3': 'woodshed', '15,9': 'cart',
  '21,3': 'rocks_mossy', '25,4': 'rocks_big', '25,8': 'rocks', '26,16': 'rocks_mossy', '26,20': 'rocks',
};

function millProps(m: CompiledMap): ArtProp[] {
  const P: ArtProp[] = [
    { frame: 'inn', tx: 6, ty: 8, layer: 'object', solid: { w: 7, h: 6 } },
    { frame: 'cottage', tx: 13, ty: 6, layer: 'object', solid: { w: 5, h: 5 } },
    { frame: 'mill_body', tx: 19, ty: 9, ox: 16, layer: 'object', solid: { w: 5, h: 5 }, wheel: { dx: 44, dy: -37, splashDx: 70, splashDy: -5 } },
    { frame: 'stall', tx: 12, ty: 14, ox: 16, layer: 'object', solid: { w: 2, h: 1 } },
    // merchandise on the counter (part of the stall: it stands on the stall's own blocked tiles)
    { frame: 'goods_apples', tx: 12, ty: 14, ox: 4, oy: -9, layer: 'object' }, { frame: 'goods_bread', tx: 12, ty: 14, ox: 32, oy: -9, layer: 'object' },
    { frame: 'crates', tx: 11, ty: 14, layer: 'object', solid: { w: 1, h: 1 } },
    { frame: 'bench', tx: 10, ty: 16, layer: 'object', solid: { w: 1, h: 1 } },
    { frame: 'signpost', tx: 8, ty: 10, layer: 'object', solid: { w: 1, h: 1 } },
    { frame: 'well', tx: 15, ty: 15, layer: 'object', solid: { w: 1, h: 1 } },
    { frame: 'scarecrow', tx: 19, ty: 16, layer: 'object', solid: { w: 1, h: 1 } },
    { frame: 'bridge_wood', tx: 23, ty: 12, ox: 0, oy: BRIDGE_OY, layer: 'deck' },
  ];
  for (const [x, y, f] of GARDEN) P.push({ frame: f, tx: x, ty: y, ox: -8, oy: -3, layer: 'object' }, { frame: f, tx: x, ty: y, ox: 8, oy: -3, layer: 'object' });
  const isPath = (x: number, y: number) => 'pDPsMJ'.includes(m.rows[y]?.[x] ?? 'x');
  const open = (x: number, y: number) => m.rows[y]?.[x] === 'g';
  for (let y = 0; y < m.height; y++) for (let x = 0; x < m.width; x++) {
    const c = m.rows[y][x]; const fur = FURNISH[`${x},${y}`]; if (fur && c === 'o') P.push({ frame: fur, tx: x, ty: y, layer: 'object', solid: { w: 1, h: 1 } });
    const edge = x === 0 || y === 0 || x === m.width - 1 || y === m.height - 1; const r = hash(x, y, 2), r2 = hash(x, y, 3);
    if (c === 't') {
      let f = edge ? EDGE_TREES[Math.floor(r * EDGE_TREES.length)] : INNER_TREES[Math.floor(r * INNER_TREES.length)];
      if (!edge && r2 < 0.14) f = 'tree_ancient'; else if (r2 > 0.9) f = edge ? 'tree_dead' : (r < 0.5 ? 'stump' : 'log');
      P.push({ frame: f, tx: x, ty: y, ox: Math.round((hash(x, y, 4) - 0.5) * 10), layer: 'object', solid: { w: 1, h: 1 } });
    } else if (c === 'h') P.push({ frame: BUSHES[Math.floor(r * BUSHES.length)], tx: x, ty: y, layer: 'object', solid: { w: 1, h: 1 } });
    else if (c === 'f') {
      const horiz = m.rows[y][x - 1] === 'f' || m.rows[y][x + 1] === 'f', vert = m.rows[y - 1]?.[x] === 'f' || m.rows[y + 1]?.[x] === 'f';
      const gatePost = m.rows[y][x - 1] === 'g' && m.rows[y][x + 1] === 'f' || m.rows[y][x + 1] === 'g' && m.rows[y][x - 1] === 'f';   // the posts either side of a gap are gate posts
      P.push({ frame: gatePost ? 'fence_post' : horiz && !vert ? 'fence_a' : vert && !horiz ? 'fence_side' : 'fence_post', tx: x, ty: y, layer: 'object', solid: { w: 1, h: 1 } });
    }
  }
  // ground cover in meadow clusters: flowers beside buildings and paths' outer edge, ferns and mushrooms under trees, tufts everywhere else; never on tracks
  for (let y = 1; y < m.height - 1; y++) for (let x = 1; x < m.width - 1; x++) {
    if (!open(x, y)) continue; const cl = cluster(x, y, 5), r = hash(x, y, 6), ox = Math.round((hash(x, y, 7) - 0.5) * 14), oy = Math.round((hash(x, y, 8) - 0.5) * 8);
    const nearTree = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => m.rows[y + dy][x + dx] === 't');
    const nearPath = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => isPath(x + dx, y + dy));
    if (nearTree && r < 0.5) P.push({ frame: r < 0.05 ? 'mushrooms_red' : r < 0.09 ? 'mushrooms_tan' : r < 0.3 ? 'fern' : 'clump', tx: x, ty: y, ox, oy, layer: 'decal' });
    else if (cl > 0.62 && r < 0.5) P.push({ frame: FLOWERS[Math.floor(hash(x, y, 9) * FLOWERS.length)], tx: x, ty: y, ox, oy, layer: 'decal' });
    else if (!nearPath && r < 0.1) P.push(r < 0.04 ? { frame: 'fern', tx: x, ty: y, ox, oy, layer: 'decal' } : { frame: `gd_${Math.floor(hash(x, y, 14) * 8)}`, atlas: 'terrain', tx: x, ty: y, ox, oy, layer: 'decal' });
    else if (nearPath && r < 0.12) P.push({ frame: `gd_${Math.floor(hash(x, y, 14) * 8)}`, atlas: 'terrain', tx: x, ty: y, ox, oy: 10, layer: 'decal' });
  }
  // sparse, purposeful ground detail: pebbles and a worn patch on the roads, cracks and weeds on the cobbles (decals: independent of the base textures, never repeating in a row)
  for (let y = 1; y < m.height - 1; y++) for (let x = 1; x < m.width - 1; x++) {
    const c = m.rows[y][x], r = hash(x, y, 20), ox = Math.round((hash(x, y, 21) - 0.5) * 14), oy = Math.round((hash(x, y, 22) - 0.5) * 8);
    if (c === 'p' && r < 0.07) P.push({ frame: ['pd_0', 'pd_1', 'pd_5'][Math.floor(hash(x, y, 23) * 3)], atlas: 'terrain', tx: x, ty: y, ox, oy, layer: 'decal' });
    else if (c === 'p' && r < 0.1) P.push({ frame: 'pd_2', atlas: 'terrain', tx: x, ty: y, ox, oy, layer: 'decal' });
    else if (c === 's' && r < 0.07) P.push({ frame: ['sd_1', 'sd_5', 'sd_0'][Math.floor(hash(x, y, 24) * 3)], atlas: 'terrain', tx: x, ty: y, ox, oy, layer: 'decal' });
  }
  // flower beds along the cottage front
  for (const x of [11, 12, 14, 15]) P.push({ frame: FLOWERS[x % 4], tx: x, ty: 7, ox: 0, oy: -4, layer: 'decal' }, { frame: 'flowers_white', tx: x, ty: 7, ox: -9, oy: 0, layer: 'decal' });
  return P;
}

export const ART_MAPS: Record<string, ArtMap> = {
  millbrook: villageArt('millbrook'),
  millbrook_orchard: villageArt('millbrook_orchard', { orchard: true }),
  millbrook_road: villageArt('millbrook_road'),
  millbrook_school: SCHOOL,
  millbrook_inn: INN,
  millbrook_mill: {
    mapId: 'millbrook_mill', tilePx: 32,
    ground: { g: 'grass', p: 'path', s: 'stone', w: 'water', b: 'water', c: 'soil', D: 'path', P: 'path', M: 'stone', J: 'stone', N: 'grass' },   // o, W, f, h, t take the ground around them
    overrides: [{ tx: 12, ty: 15, frame: 'cobble_diamond' }],
    groundOver: [
      // cobbled forecourt in front of the inn (visual only: it never changes what is walkable)
      { tx: 5, ty: 9, ground: 'stone' }, { tx: 6, ty: 9, ground: 'stone' }, { tx: 7, ty: 9, ground: 'stone' }, { tx: 5, ty: 10, ground: 'stone' }, { tx: 6, ty: 10, ground: 'stone' }, { tx: 7, ty: 10, ground: 'stone' },
    ],
    variants: [
      ...[5, 6, 7].flatMap(x => [9, 10].map(y => ({ tx: x, ty: y, variant: 1 }))),                       // flagstone forecourt before the inn
      ...[18, 19, 20].flatMap(x => [15, 16].map(y => ({ tx: x, ty: y, variant: 1 }))),                   // the garden's furrows run east-west, the way the crops are planted
    ],
    reserve: [{ x0: 21, y0: 10, x1: 25, y1: 13 }, { x0: 21, y0: 5, x1: 23, y1: 10 }],
    surfaces: [{ frame: 'bridge_wood', tx: 23, ty: 12, oy: BRIDGE_OY, band: { y0: 22, y1: 38 }, tiles: [[22, 11], [23, 11], [24, 11]] }],
    targets: [
      // the inn's doorway and entrance steps only (sprite pixels of the 184 x 188 inn): never the roof, walls, windows or flower boxes
      { id: 'inn-door', mark: 'inn_door', prop: { frame: 'inn', tx: 6, ty: 8 }, region: { x0: 74, y0: 126, x1: 114, y1: 188 } },
      // the whole stall: canopy, counter and merchandise (opaque pixels only)
      { id: 'stall', mark: 'stall', prop: { frame: 'stall', tx: 12, ty: 14, ox: 16 }, region: 'all' },
      // the merchandise on the counter is separate artwork standing in the stall's open front: it is part of the stall
      { id: 'stall-apples', mark: 'stall', prop: { frame: 'goods_apples', tx: 12, ty: 14, ox: 4, oy: -9 }, region: 'all' },
      { id: 'stall-bread', mark: 'stall', prop: { frame: 'goods_bread', tx: 12, ty: 14, ox: 32, oy: -9 }, region: 'all' },
      // the cottage's door is a visible entrance with no interior yet (none is built in this phase): walk to the front of it and say so
      { id: 'cottage-door', unsupported: { tile: { x: 13, y: 7 }, message: 'Not available in this prototype yet' }, prop: { frame: 'cottage', tx: 13, ty: 6 }, region: { x0: 40, y0: 94, x1: 84, y1: 149 } },
      { id: 'bench', mark: 'bench', prop: { frame: 'bench', tx: 10, ty: 16 }, region: 'all' },
      { id: 'sign', mark: 'sign', prop: { frame: 'signpost', tx: 8, ty: 10 }, region: 'all' },
    ],
    ripples: [
      { x: 22 * 32 + 6, y: 12 * 32 + 14, id: 'wr_5', ph: 0 }, { x: 25 * 32 - 5, y: 12 * 32 + 14, id: 'wr_5', ph: 3 }, { x: 22 * 32 + 8, y: 12 * 32 + 30, id: 'wr_1', ph: 5 }, { x: 25 * 32 - 7, y: 12 * 32 + 30, id: 'wr_1', ph: 1 },
      { x: 22 * 32 + 5, y: 9 * 32 + 26, id: 'wr_7', ph: 2 }, { x: 22 * 32 + 18, y: 9 * 32 + 30, id: 'wr_3', ph: 6 },
    ],
    props: millProps,
  },
};
export const artMapFor = (mapId: string): ArtMap | undefined => ART_MAPS[mapId];
