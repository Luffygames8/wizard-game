/**
 * Art for the maps that have it: which ground each tile character is, and which sprites stand where. PRESENTATION ONLY: nothing here decides what
 * is walkable (the map's own characters do), so imperfect artwork never changes collision. Props are anchored at the bottom-centre of a tile.
 */
import type { CompiledMap } from '../../../systems/spatial';
import type { Layer } from './atlas';

export type Ground = 'grass' | 'soil' | 'path' | 'stone' | 'water';
export interface ArtProp {
  frame: string; tx: number; ty: number; ox?: number; oy?: number; layer?: Layer;
  /** the collision footprint this sprite is meant to stand on, in tiles, bottom row at `ty` and centred on `tx` (checked against the map by tests) */
  solid?: { w: number; h: number };
  /** a waterwheel drawn over this sprite (static rim and hub) with a splash animation at its foot, offset from the sprite's anchor */
  wheel?: { dx: number; dy: number; splashDx: number; splashDy: number };
}
export interface ArtMap {
  mapId: string; tilePx: number;
  /** tile character -> ground. Characters not listed take the ground of their neighbours (a building's base, a mark). */
  ground: Record<string, Ground>;
  /** whole-tile overrides painted onto the baked ground */
  overrides: { tx: number; ty: number; frame: string }[];
  /** visual-only ground changes (a cobbled forecourt, a trodden trail, a flower bed); they never change what is walkable */
  groundOver: { tx: number; ty: number; ground: Ground }[];
  props: (m: CompiledMap) => ArtProp[];
}

export { hash } from './hash';
import { hash } from './hash';

/** Clustered noise in [0,1]: meadow patches rather than uniform scatter. */
const cluster = (x: number, y: number, n: number) => { const g = (a: number, b: number) => hash(a, b, n); const fx = x / 4, fy = y / 4, ix = Math.floor(fx), iy = Math.floor(fy), u = fx - ix, v = fy - iy; return (g(ix, iy) * (1 - u) + g(ix + 1, iy) * u) * (1 - v) + (g(ix, iy + 1) * (1 - u) + g(ix + 1, iy + 1) * u) * v; };
const EDGE_TREES = ['tree_conifer', 'tree_oak', 'tree_birch', 'tree_medium', 'tree_apple', 'tree_yellow', 'tree_conifer', 'tree_oak'];
const INNER_TREES = ['tree_oak', 'tree_medium', 'tree_birch', 'tree_apple', 'tree_yellow', 'tree_sapling'];
const BUSHES = ['hedge', 'bush_large', 'bush_yellow', 'bush_flowering_white', 'bush_flowering_pink', 'bush_flowering_red', 'bush_medium'];
const FLOWERS = ['flowers_white', 'flowers_yellow', 'flowers_blue', 'flowers_lavender'];
/** crops by garden tile: two small plants per tile, one crop type per tile, so the plot reads as rows */
const GARDEN = [[18, 15, 'crop_wheat'], [19, 15, 'crop_carrot'], [20, 15, 'crop_cabbage'], [18, 16, 'crop_tomato'], [20, 16, 'crop_pumpkin']] as const;
/** furnishings and working objects on the blocked 'o' tiles of this map (the map's characters decide collision; this only says what stands there) */
const FURNISH: Record<string, string> = {
  '4,9': 'lamp_post', '8,9': 'lamp_post', '9,13': 'lamp_post', '15,13': 'lamp_post', '14,16': 'planter_yellow', '16,16': 'planter_white',
  '17,10': 'barrel_water', '21,10': 'sack_grain', '16,3': 'woodshed', '15,9': 'cart',
  '21,3': 'rocks_mossy', '25,4': 'rocks_big', '25,8': 'rocks', '25,16': 'rocks_mossy', '25,20': 'rocks',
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
    { frame: 'bridge_wood', tx: 23, ty: 12, ox: 0, oy: 0, layer: 'decal' },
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
    else if (!nearPath && r < 0.1) P.push({ frame: r < 0.04 ? 'fern' : 'grass_tuft', tx: x, ty: y, ox, oy, layer: 'decal' });
    else if (nearPath && r < 0.12) P.push({ frame: 'grass_tuft', tx: x, ty: y, ox, oy: 10, layer: 'decal' });
  }
  // flower beds along the cottage front
  for (const x of [11, 12, 14, 15]) P.push({ frame: FLOWERS[x % 4], tx: x, ty: 7, ox: 0, oy: -4, layer: 'decal' }, { frame: 'flowers_white', tx: x, ty: 7, ox: -9, oy: 0, layer: 'decal' });
  return P;
}

export const ART_MAPS: Record<string, ArtMap> = {
  millbrook_mill: {
    mapId: 'millbrook_mill', tilePx: 32,
    ground: { g: 'grass', p: 'path', s: 'stone', w: 'water', b: 'water', c: 'soil', D: 'path', P: 'path', M: 'stone', J: 'stone', N: 'grass' },   // o, W, f, h, t take the ground around them
    overrides: [{ tx: 12, ty: 15, frame: 'cobble_diamond' }],
    groundOver: [
      // cobbled forecourt in front of the inn (visual only: it never changes what is walkable)
      { tx: 5, ty: 9, ground: 'stone' }, { tx: 6, ty: 9, ground: 'stone' }, { tx: 7, ty: 9, ground: 'stone' }, { tx: 5, ty: 10, ground: 'stone' }, { tx: 6, ty: 10, ground: 'stone' }, { tx: 7, ty: 10, ground: 'stone' },
    ],
    props: millProps,
  },
};
export const artMapFor = (mapId: string): ArtMap | undefined => ART_MAPS[mapId];
