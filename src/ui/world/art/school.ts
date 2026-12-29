/**
 * The schoolroom, dressed with pieces from the approved sheets (tools/assets/interior.mjs). PRESENTATION ONLY: the map's own rows decide what can be
 * walked on. Walls stand on the wall tiles, the teacher's counter and the pupils' tables on their blocked tiles, stools lie flat where people stand.
 */
import type { ArtMap, ArtProp } from './artMaps';

const piece = (frame: string, tx: number, ty: number, ox = 0, oy = 0, layer: 'object' | 'decal' = 'object'): ArtProp => ({ frame, tx, ty, ox, oy, layer, atlas: 'interior' });
/** a piece on the back wall, centred on map pixel `x` */
const wall = (frame: string, x: number, oy = 0) => piece(frame, 0, 0, x - 16, oy, 'decal');   // flat on the wall, painted in list order: windows and the board over the panels
const W = 10, H = 9;

function props(): ArtProp[] {
  const P: ArtProp[] = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) P.push(piece('floor', x, y, 0, -1, 'decal'));
  for (let i = 0; i < 8; i++) P.push(wall(i % 3 === 0 ? 'wall_cross' : 'wall_plain', 20 + 40 * i, 15));
  P.push(wall('window', 60, 6), wall('window', 260, 6), wall('board', 160, 10));
  for (let y = 1; y <= 7; y++) P.push(piece('side_left', 0, y, -10), piece('side_right', W - 1, y, 9));
  for (let x = 0; x < W; x++) if (x !== 4) P.push(piece('low_wall', x, H - 1));
  P.push(piece('counter', 3, 1, 16), piece('counter', 5, 1, 16));
  for (const [x, y] of [[3, 4], [6, 4], [3, 6], [6, 6]]) P.push(piece('table_round', x, y, 0, -2));
  for (const [x, y] of [[4, 5], [2, 4], [7, 4], [2, 6], [7, 6]]) P.push(piece('stool', x, y, 0, -6, 'decal'));
  return P;
}

export const SCHOOL: ArtMap = {
  mapId: 'millbrook_school', tilePx: 32, ground: Object.fromEntries(['W', '_', 'c', 't', 'S', 'O', 'T', '1', '2', '3', '4'].map(c => [c, 'stone' as const])),
  overrides: [], groundOver: [], variants: [], reserve: [], surfaces: [], targets: [], ripples: [], props,
};
