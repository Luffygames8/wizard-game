/**
 * The indoor rooms (schoolroom and inn), dressed with pieces from the approved sheets (tools/assets/interior.mjs). PRESENTATION ONLY: the map's own rows decide what can be
 * walked on. Walls stand on the wall tiles, the teacher's counter and the pupils' tables on their blocked tiles, stools lie flat where people stand.
 */
import type { ArtMap, ArtProp } from './artMaps';

const piece = (frame: string, tx: number, ty: number, ox = 0, oy = 0, layer: 'object' | 'decal' = 'object'): ArtProp => ({ frame, tx, ty, ox, oy, layer, atlas: 'interior' });
/** a piece on the back wall, centred on map pixel `x` */
const wall = (frame: string, x: number, oy = 0) => piece(frame, 0, 0, x - 16, oy, 'decal');   // flat on the wall, painted in list order: windows and the board over the panels
/** the shell every room shares: plank floor, panelled back wall, side walls and a low front wall with a gap for the door */
function shell(W: number, H: number, doorX: number): ArtProp[] {
  const P: ArtProp[] = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) P.push(piece('floor', x, y, 0, -1, 'decal'));
  for (let i = 0; i < (W * 32) / 40; i++) P.push(wall(i % 3 === 0 ? 'wall_cross' : 'wall_plain', 20 + 40 * i, 15));
  for (let y = 1; y < H - 1; y++) P.push(piece('side_left', 0, y, -10), piece('side_right', W - 1, y, 9));
  for (let x = 0; x < W; x++) if (x !== doorX) P.push(piece('low_wall', x, H - 1));
  return P;
}
/** an outdoor piece (env atlas) standing indoors */
const thing = (frame: string, tx: number, ty: number, ox = 0, oy = 0, layer: 'object' | 'decal' = 'object'): ArtProp => ({ frame, tx, ty, ox, oy, layer });

function school(): ArtProp[] {
  const P = shell(10, 9, 4);
  P.push(wall('window', 60, 6), wall('window', 260, 6), wall('board', 160, 10));
  P.push(piece('counter', 3, 1, 16), piece('counter', 5, 1, 16));
  for (const [x, y] of [[3, 4], [6, 4], [3, 6], [6, 6]]) P.push(piece('table_round', x, y, 0, -2));
  for (const [x, y] of [[4, 5], [2, 4], [7, 4], [2, 6], [7, 6]]) P.push(piece('stool', x, y, 0, -6, 'decal'));
  return P;
}

function inn(): ArtProp[] {
  const P = shell(12, 8, 6);
  P.push(wall('window', 120, 6), wall('window', 360, 6));
  // the hearth and its wood, the counter with its casks behind, the bed for rent
  P.push(piece('hearth', 2, 1), thing('log', 2, 1, 0, -6));
  P.push(thing('barrel', 4, 0, 6, 4), thing('goods_potions', 6, 0, 4, 4), thing('barrel', 8, 0, -6, 4));
  P.push(piece('counter', 4, 1, 15), piece('counter', 6, 1, 0), piece('counter', 7, 1, 17));
  P.push(piece('bed_frame', 10, 1, 0, 2), thing('sack_flour', 10, 1, 0, -30), piece('blanket', 10, 1, 0, -12));
  for (const x of [3, 8]) P.push(piece('table_round', x, 3, 16), thing(x === 3 ? 'goods_bread' : 'goods_apples', x, 3, 16, -14));
  for (const [x, y] of [[2, 4], [3, 4], [8, 4]]) P.push(piece('stool', x, y, 0, -6, 'decal'));
  return P;
}

const room = (mapId: string, chars: string[], props: () => ArtProp[]): ArtMap => ({
  mapId, tilePx: 32, ground: Object.fromEntries(chars.map(c => [c, 'stone' as const])),
  overrides: [], groundOver: [], variants: [], reserve: [], surfaces: [], targets: [], ripples: [], props,
});
export const SCHOOL = room('millbrook_school', ['W', '_', 'c', 't', 'S', 'O', 'T', '1', '2', '3', '4'], school);
export const INN = room('millbrook_inn', ['W', '_', 'h', 'c', 'K', 'B', 't', 'r', 'O', '1', '2', '3'], inn);
