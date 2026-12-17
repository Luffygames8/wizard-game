/**
 * Art for the maps that have it: which ground each tile character is, and which sprites stand where. PRESENTATION ONLY: nothing here decides what
 * is walkable (the map's own characters do), so imperfect artwork never changes collision. Props are anchored at the bottom-centre of a tile.
 */
import type { CompiledMap } from '../../../systems/spatial';
import type { Layer } from './atlas';

export type Ground = 'grass' | 'path' | 'stone' | 'water';
export interface ArtProp {
  frame: string; tx: number; ty: number; ox?: number; oy?: number; layer?: Layer;
  /** the collision footprint this sprite is meant to stand on, in tiles, bottom row at `ty` and centred on `tx` (checked against the map by tests) */
  solid?: { w: number; h: number };
  /** an animated wheel drawn over this sprite, offset from its anchor */
  wheel?: { dx: number; dy: number };
}
export interface ArtMap {
  mapId: string; tilePx: number;
  /** tile character -> ground. Characters not listed take the ground of their neighbours (a building's base, a mark). */
  ground: Record<string, Ground>;
  /** whole-tile overrides painted onto the baked ground */
  overrides: { tx: number; ty: number; frame: string }[];
  props: (m: CompiledMap) => ArtProp[];
}

export const hash = (x: number, y: number, n = 0) => { let h = (x * 374761393 + y * 668265263 + n * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

const TREES = ['tree_oak', 'tree_medium', 'tree_birch', 'tree_apple'];
const BUSHES = ['bush_medium', 'bush_small', 'bush_flowering_white', 'bush_flowering_pink', 'bush_large'];
const FLOWERS = ['flowers_white', 'flowers_yellow', 'flowers_blue', 'flowers_lavender'];

function millProps(m: CompiledMap): ArtProp[] {
  const P: ArtProp[] = [
    { frame: 'inn', tx: 6, ty: 8, layer: 'object', solid: { w: 7, h: 6 } },
    { frame: 'cottage', tx: 13, ty: 6, layer: 'object', solid: { w: 5, h: 5 } },
    { frame: 'mill_body', tx: 19, ty: 9, ox: 16, layer: 'object', solid: { w: 5, h: 5 }, wheel: { dx: 44, dy: -37 } },
    { frame: 'stall', tx: 12, ty: 14, ox: 16, layer: 'object', solid: { w: 2, h: 1 } },
    { frame: 'crates', tx: 11, ty: 14, layer: 'object', solid: { w: 1, h: 1 } },
    { frame: 'bench', tx: 10, ty: 16, layer: 'object', solid: { w: 1, h: 1 } },
    { frame: 'signpost', tx: 8, ty: 10, layer: 'object', solid: { w: 1, h: 1 } },
    { frame: 'well', tx: 15, ty: 15, layer: 'object', solid: { w: 1, h: 1 } },
    { frame: 'scarecrow', tx: 19, ty: 16, layer: 'object', solid: { w: 1, h: 1 } },
    { frame: 'bridge_wood', tx: 23, ty: 12, ox: 0, oy: 0, layer: 'decal' },
  ];
  for (let y = 0; y < m.height; y++) for (let x = 0; x < m.width; x++) {
    const c = m.rows[y][x]; const r = hash(x, y, 1);
    if (c === 't') P.push({ frame: TREES[Math.floor(hash(x, y, 2) * TREES.length)], tx: x, ty: y, layer: 'object', solid: { w: 1, h: 1 } });
    else if (c === 'h') P.push({ frame: BUSHES[Math.floor(hash(x, y, 3) * BUSHES.length)], tx: x, ty: y, layer: 'object', solid: { w: 1, h: 1 } });
    else if (c === 'f') P.push({ frame: m.rows[y][x - 1] === 'f' || m.rows[y][x + 1] === 'f' ? 'fence_a' : 'fence_post', tx: x, ty: y, layer: 'object', solid: { w: 1, h: 1 } });
    else if (c === 'g' && r < 0.10) P.push({ frame: FLOWERS[Math.floor(hash(x, y, 4) * FLOWERS.length)], tx: x, ty: y, ox: Math.round((hash(x, y, 5) - 0.5) * 12), oy: Math.round((hash(x, y, 6) - 0.5) * 10), layer: 'decal' });
    else if (c === 'g' && r > 0.9) P.push({ frame: 'grass_tuft', tx: x, ty: y, ox: Math.round((hash(x, y, 5) - 0.5) * 14), oy: Math.round((hash(x, y, 6) - 0.5) * 10), layer: 'decal' });
  }
  return P;
}

export const ART_MAPS: Record<string, ArtMap> = {
  millbrook_mill: {
    mapId: 'millbrook_mill', tilePx: 32,
    ground: { g: 'grass', p: 'path', s: 'stone', w: 'water', b: 'water', D: 'path', P: 'path', M: 'stone', J: 'stone', N: 'grass' },
    overrides: [{ tx: 12, ty: 15, frame: 'cobble_diamond' }],
    props: millProps,
  },
};
export const artMapFor = (mapId: string): ArtMap | undefined => ART_MAPS[mapId];
