/**
 * The indoor rooms (schoolroom and inn), dressed with the Brief 2 artwork (tools/assets/interior.mjs). PRESENTATION ONLY: the map's own rows decide what can be
 * walked on. Walls stand on the wall tiles, the teacher's desk and the pupils' desks on their blocked tiles, stools lie flat where people stand.
 */
import type { ArtMap, ArtProp } from './artMaps';

const piece = (frame: string, tx: number, ty: number, ox = 0, oy = 0, layer: 'object' | 'decal' = 'object'): ArtProp => ({ frame, tx, ty, ox, oy, layer, atlas: 'interior' });
/** something standing or hanging against the back wall, centred on map pixel `x`. It belongs to row 0, so it may rise above the room and everyone walks in front of it. */
const wall = (frame: string, x: number, oy = 0) => piece(frame, 0, 0, x - 16, oy);
/** the shell every room shares: floor, back wall (`bays` names each two-tile piece), side walls and a low front wall with a gap and a mat at the door */
function shell(W: number, H: number, doorX: number, floor: string, bays: ('b2_wall' | 'b2_wall_window')[]): ArtProp[] {
  const P: ArtProp[] = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) P.push(piece(floor, x, y, 0, 0, 'decal'));
  bays.forEach((f, i) => P.push(piece(f, 0, -1, 32 + 64 * i - 16, 32)));   // sorted a row earlier, so whatever hangs on the wall is in front of it
  for (let y = 1; y < H - 1; y++) P.push(piece('side_left', 0, y, -10), piece('side_right', W - 1, y, 9));
  // two tiles a length, overlapped where needed so the gap stays exactly the door
  const run = (from: number, to: number) => { for (let x = from; x < to; x += 2) P.push(piece('b2_low_wall', Math.min(x, to - 2), H - 1, 16)); };
  run(0, doorX); run(doorX + 1, W);
  P.push(piece('b2_door_mat', doorX, H - 1, 0, -8, 'decal'));
  return P;
}

function school(): ArtProp[] {
  const P = shell(10, 9, 4, 'b2_floor_stone', ['b2_wall_window', 'b2_wall', 'b2_wall', 'b2_wall', 'b2_wall_window']);
  P.push(wall('b2_chalkboard', 88, -4), wall('b2_wall_map', 232, -12), wall('b2_bookcase', 288), wall('b2_globe', 40));
  P.push(piece('b2_teacher_desk', 5, 1, -16));
  for (const [x, y] of [[3, 4], [6, 4], [3, 6], [6, 6]]) P.push(piece('b2_pupil_desk', x, y));
  for (const [x, y] of [[4, 5], [2, 4], [7, 4], [2, 6], [7, 6]]) P.push(piece('b2_pupil_stool', x, y, 0, -6, 'decal'));
  return P;
}

function inn(): ArtProp[] {
  const P = shell(12, 8, 6, 'b2_floor_wood', ['b2_wall', 'b2_wall_window', 'b2_wall', 'b2_wall', 'b2_wall_window', 'b2_wall']);
  // the casks behind the counter, the hearth, the bar and the bed for rent
  P.push(wall('b2_keg_shelf', 208, -18));
  P.push(piece('b2_hearth', 2, 1));
  P.push(piece('b2_bar', 6, 1, 16), piece('b2_candles', 4, 1, 2));
  P.push(piece('b2_bed', 10, 1));
  for (const x of [2, 8]) P.push(piece('b2_round_table', x, 3, 16));
  for (const [x, y] of [[2, 4], [3, 4], [8, 4]]) P.push(piece('b2_stool', x, y, 0, -6, 'decal'));
  P.push(piece('b2_rug', 5, 6, 16, 0, 'decal'));
  return P;
}

const room = (mapId: string, chars: string[], props: () => ArtProp[]): ArtMap => ({
  mapId, tilePx: 32, ground: Object.fromEntries(chars.map(c => [c, 'stone' as const])),
  overrides: [], groundOver: [], variants: [], reserve: [], surfaces: [], targets: [], ripples: [], props,
});
export const SCHOOL = room('millbrook_school', ['W', '_', 'c', 't', 'S', 'O', 'T', '1', '2', '3', '4'], school);
export const INN = room('millbrook_inn', ['W', '_', 'h', 'c', 'K', 'B', 't', 'r', 'O', '1', '2', '3'], inn);
