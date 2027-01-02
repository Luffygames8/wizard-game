/**
 * Builds the small indoor atlas (src/art/millbrook/interior.{png,json}) from pieces already on the approved source sheets. Truecolor and separate, so
 * no outdoor artwork is requantised when a room changes. Deterministic. Run: node tools/assets/interior.mjs
 */
import fs from 'node:fs';
import { readImage, writePng, crop, alphaBox, resizeArea, sharpen, makeSeamless, blank, paste } from './lib.mjs';

const S02 = 'sheet02_architecture', S04 = 'sheet04_objects', S05 = 'sheet05_structures';
/** id: sheet, [x0,y0,x1,y1] on the sheet, width in game pixels */
const PIECES = {
  wall_plain: [S02, [610, 36, 686, 119], 44], wall_cross: [S02, [787, 36, 855, 119], 40], window: [S02, [597, 146, 666, 235], 26],
  side_left: [S02, [359, 23, 394, 131], 13], side_right: [S02, [466, 22, 505, 130], 14], low_wall: [S02, [1261, 165, 1344, 203], 33],
  table_round: [S04, [422, 320, 497, 394], 30], stool: [S04, [501, 352, 539, 394], 15], board: [S04, [1260, 306, 1371, 409], 40],
  counter: [S05, [1002, 672, 1114, 740], 62],
  hearth: [S02, [410, 145, 492, 242], 50], bed_frame: [S05, [1419, 376, 1503, 514], 30], blanket: [S05, [1008, 615, 1124, 657], 30],
  gate: [S04, [902, 32, 1064, 120], 50], hoist: [S05, [576, 189, 691, 287], 40],   // used out of doors by scenery.ts
  floor: [S05, [1240, 424, 1304, 472], 32],
};
const sheets = {};
const cut = {};
for (const [id, [sheet, [x0, y0, x1, y1], width, turn]] of Object.entries(PIECES)) {
  let src = crop(sheets[sheet] ??= await readImage(`art/source/${sheet}.png`), [x0, y0, x1, y1]);
  if (id === 'floor') { const f = makeSeamless(resizeArea(src, 32, 32)); for (let i = 0; i < f.d.length; i += 4) for (let c = 0; c < 3; c++) f.d[i + c] = Math.round(f.d[i + c] * 0.8); cut[id] = f; continue; }   // a shade darker, so people stand out
  src = crop(src, alphaBox(src));
  if (turn) { const o = blank(src.h, src.w); for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) o.d.set(src.d.subarray((y * src.w + x) * 4, (y * src.w + x) * 4 + 4), (x * o.w + (o.w - 1 - y)) * 4); src = o; }
  cut[id] = sharpen(resizeArea(src, width, Math.max(1, Math.round(src.h * width / src.w)), { mask: true }), 0.4);
}
// Brief 2 (art/source/brief2): finished pieces at game size, used as delivered apart from two cuts: the mat without its door, and one desk of the pair.
const B2 = { floor_wood: 0, floor_stone: 0, wall: 0, wall_window: 0, low_wall: 0, bar: 0, keg_shelf: 0, hearth: 0, round_table: 0, stool: 0, bed: 0, rug: 0,
  teacher_desk: 0, chalkboard: 0, pupil_desk: [0, 0, 40, 53], pupil_stool: 0, bookcase: 0, wall_map: 0, globe: 0, candles: 0, door_mat: [0, 52, 45, 63] };
for (const [name, part] of Object.entries(B2)) {
  let img = await readImage(`art/source/brief2/${name}.png`); if (part) img = crop(img, part);
  cut[`b2_${name}`] = name.startsWith('floor') ? img : crop(img, alphaBox(img));
}
const W = 256; let x = 1, y = 1, rowH = 0; const pos = {};
for (const [id, img] of Object.entries(cut).sort((a, b) => b[1].h - a[1].h || a[0].localeCompare(b[0]))) { if (x + img.w + 1 > W) { x = 1; y += rowH + 1; rowH = 0; } pos[id] = [x, y]; x += img.w + 1; rowH = Math.max(rowH, img.h); }
const H = y + rowH + 1, atlas = blank(W, H), frames = {};
for (const [id, img] of Object.entries(cut)) { const [px, py] = pos[id]; paste(atlas, img, px, py); frames[id] = { x: px, y: py, w: img.w, h: img.h, ax: Math.floor(img.w / 2), ay: img.h - 1 }; }
await writePng(atlas, 'src/art/millbrook/interior.png');
fs.writeFileSync('src/art/millbrook/interior.json', JSON.stringify({ image: 'interior.png', width: W, height: H, tilePx: 32, generated: 'tools/assets/interior.mjs (do not edit by hand)', frames }, null, 1) + '\n');
console.log(Object.entries(cut).map(([k, v]) => `${k} ${v.w}x${v.h}`).join(', '));
