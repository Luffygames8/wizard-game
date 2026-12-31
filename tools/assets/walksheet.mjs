/**
 * One-step check of a delivered walk sheet: cuts it, measures turning alignment, stride and arm swing, and draws it walking at game size.
 * Development only; writes into --out, and into the off-by-default ?hd experiment only with --install.
 *
 *   node tools/assets/walksheet.mjs --out OUT --sheet walk.png            one sheet, rows down,left,right,up (change with --rows)
 *   node tools/assets/walksheet.mjs --out OUT --down d.png --left l.png --right r.png --up u.png      one strip per direction
 *   options: --cell 96x144  (or 64x96)   --cols A,I,B,I (default: from the strip width, 3 or 4)   --install
 *
 * OUT gets report.json, frames/hero_<direction>_<pose>.png (the names tools/sprite-forge/review.py reads), game-size.webp and slowed.webp.
 * The numbers point at what to look at. They do not judge whether the walk looks right: watch the previews.
 */
import fs from 'node:fs';
import sharp from 'sharp';
import { readImage, writePng, crop, blank, paste, scaleNearest, alphaBox } from './lib.mjs';

const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : d; };
const DIRS = ['down', 'left', 'right', 'up'], POSE = { A: 'stepA', I: 'idle', B: 'stepB' };
const out = arg('out'); if (!out) throw new Error('--out is required');
const [cw, ch] = arg('cell', '96x144').split('x').map(Number), feet = Math.round(ch * 46 / 48) + (ch === 144 ? 2 : 1);   // row 140 of 144, row 93 of 96
const perLogical = cw / 32;

const frames = {};
const sheetRows = arg('rows', DIRS.join(',')).split(',');
for (const [r, d] of sheetRows.entries()) {
  const file = arg('sheet') ?? arg(d); if (!file) throw new Error(`no file for ${d}: give --sheet, or --down --left --right --up`);
  const img = await readImage(file); const n = img.w / cw;
  if (!Number.isInteger(n) || img.h !== (arg('sheet') ? ch * sheetRows.length : ch)) throw new Error(`${file} is ${img.w}x${img.h}: not whole ${cw}x${ch} cells (was it enlarged or padded?)`);
  const cols = arg('cols', n === 3 ? 'A,I,B' : n === 4 ? 'A,I,B,I' : '').split(','); if (cols.length !== n) throw new Error(`${n} columns: name them with --cols`);
  frames[d] = cols.map((c, i) => ({ pose: c, img: crop(img, [i * cw, (arg('sheet') ? r : 0) * ch, (i + 1) * cw, (arg('sheet') ? r : 0) * ch + ch]) }));
}

// ---- measurements
const opaque = (im, x, y) => im.d[(y * im.w + x) * 4 + 3] > 0;
const centre = (im, y0, y1) => { let lo = im.w, hi = -1; for (let y = y0; y < y1; y++) for (let x = 0; x < im.w; x++) if (opaque(im, x, y)) { lo = Math.min(lo, x); hi = Math.max(hi, x); } return hi < 0 ? null : (lo + hi) / 2; };
/** pixels that differ clearly between two frames inside rows y0..y1 */
const differ = (a, b, y0, y1) => { let n = 0; for (let k = y0 * a.w * 4; k < y1 * a.w * 4; k += 4) if (Math.abs(a.d[k] - b.d[k]) + Math.abs(a.d[k + 1] - b.d[k + 1]) + Math.abs(a.d[k + 2] - b.d[k + 2]) > 60 || (a.d[k + 3] > 0) !== (b.d[k + 3] > 0)) n++; return n; };
const report = { cell: [cw, ch], feetRow: feet, directions: {}, warnings: [] };
const warn = s => report.warnings.push(s);
for (const d of DIRS) {
  const f = frames[d]; const get = p => f.find(x => x.pose === p)?.img;
  const rows = f.map(({ pose, img }) => { const b = alphaBox(img); if (!b) throw new Error(`${d} ${pose}: empty`); const top = b.y ?? b[1], bottom = (b.y !== undefined ? b.y + b.h : b[3]) - 1, hgt = bottom - top + 1;
    return { pose, top, lowest: bottom, headX: centre(img, top, top + Math.round(hgt * 0.4)), bodyX: centre(img, top + Math.round(hgt * 0.55), top + Math.round(hgt * 0.75)), softAlpha: img.d.some((v, i) => i % 4 === 3 && v > 0 && v < 255) }; });
  const A = get('A'), I = get('I'), B = get('B'); const y = k => Math.round(ch * k);
  const idles = f.filter(x => x.pose === 'I');
  report.directions[d] = {
    frames: rows,
    // contact frames against each other and against standing: arms are the middle band, legs the bottom one
    armsChange: { AtoB: differ(A, B, y(0.55), y(0.76)), AtoStand: differ(A, I, y(0.55), y(0.76)) },
    legsChange: { AtoB: differ(A, B, y(0.76), ch), AtoStand: differ(A, I, y(0.76), ch) },
    repeatedStandIdentical: idles.length > 1 ? idles.every(x => differ(idles[0].img, x.img, 0, ch) === 0) : null,
  };
  for (const r of rows) { if (r.lowest !== feet) warn(`${d} ${r.pose}: lowest pixel on row ${r.lowest}, not ${feet}`); if (r.softAlpha) warn(`${d} ${r.pose}: partly transparent pixels`); }
  if (report.directions[d].legsChange.AtoB < cw * 2) warn(`${d}: the two contact frames barely differ in the legs; left and right may not read`);
  if (report.directions[d].armsChange.AtoB < cw) warn(`${d}: the arms barely change between the two contacts`);
}
// turning on the spot: the standing head and body should stay put from one direction to the next
const stand = d => report.directions[d].frames.find(r => r.pose === 'I');
report.turning = Object.fromEntries(['headX', 'bodyX', 'top'].map(k => [k, Object.fromEntries(DIRS.map(d => [d, stand(d)[k]]))]));
for (const k of ['headX', 'bodyX', 'top']) { const v = Object.values(report.turning[k]); const spread = Math.max(...v) - Math.min(...v); if (spread > perLogical) warn(`turning: standing ${k} moves ${spread} source px (${(spread / perLogical).toFixed(1)} game px) between directions`); }

fs.mkdirSync(`${out}/frames`, { recursive: true });
for (const d of DIRS) for (const { pose, img } of frames[d]) await writePng(img, `${out}/frames/hero_${d}_${POSE[pose]}.png`);
fs.writeFileSync(`${out}/report.json`, JSON.stringify(report, null, 1) + '\n');

// ---- previews on grass, each game pixel `perLogical` screen pixels, so the sprite is pixel for pixel as a sharp phone shows it
const terr = JSON.parse(fs.readFileSync('src/art/millbrook/terrain.json', 'utf8')).frames.g_plain_0;
const grass = scaleNearest(crop(await readImage('src/art/millbrook/terrain.png'), [terr.x, terr.y, terr.x + terr.w, terr.y + terr.h]), perLogical);
const ground = () => { const c = blank(cw * 6, ch * 1.5); for (let y = 0; y < c.h; y += grass.h) for (let x = 0; x < c.w; x += grass.w) paste(c, grass, x, y); return c; };
const over = (base, s, ox, oy) => { for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const k = (y * s.w + x) * 4, X = ox + x, Y = oy + y; if (s.d[k + 3] && X >= 0 && Y >= 0 && X < base.w && Y < base.h) base.d.set(s.d.subarray(k, k + 4), (Y * base.w + X) * 4); } };
/** the game's rhythm: a contact frame for the first half of each 140 ms tile, alternating, then standing */
const at = (d, ms) => { const step = Math.floor(ms / 140), half = (ms % 140) < 70; return frames[d].find(x => x.pose === (half ? (step % 2 ? 'B' : 'A') : 'I')).img; };
const pictures = []; for (let ms = 0; ms < 560; ms += 70) { const c = ground(); DIRS.forEach((d, i) => over(c, at(d, ms), Math.round(cw * (0.25 + i * 1.5)), Math.round(ch * 0.25))); pictures.push(c); }
for (const [name, delay] of [['game-size', 70], ['slowed', 350]]) {
  const raw = pictures.map(c => Buffer.from(c.d.buffer, c.d.byteOffset, c.d.length));
  await sharp(Buffer.concat(raw), { raw: { width: pictures[0].w, height: pictures[0].h * pictures.length, channels: 4, pageHeight: pictures[0].h } }).webp({ lossless: true, delay: pictures.map(() => delay), loop: 0 }).toFile(`${out}/${name}.webp`);
}

if (process.argv.includes('--install')) {   // into the ?hd experiment only: the same files the trial already reads
  const dir = 'src/art/trial96/walk'; const get = (d, p) => frames[d].find(x => x.pose === p).img;
  for (const [d, side] of [['left', 'left'], ['right', 'right']]) for (const [p, n] of [['A', 'stepA'], ['I', 'stand'], ['B', 'stepB']]) await writePng(get(d, p), `${dir}/${side}_${n}.png`);
  for (const [d, n] of [['down', 'front'], ['up', 'back']]) { for (const [i, p] of ['A', 'A', 'I', 'I', 'B', 'B', 'I', 'I'].entries()) await writePng(get(d, p), `${dir}/${n}_${i}.png`); await writePng(get(d, 'I'), `${dir}/${n}_stand.png`); }
  console.log('installed into the ?hd experiment; review with git diff before keeping it');
}
console.log(report.warnings.length ? report.warnings.join('\n') : 'no measured problems; watch the previews');
