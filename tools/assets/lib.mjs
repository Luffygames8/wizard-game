/**
 * Asset-processing primitives (development-time only; nothing here ships in the game). Plain typed arrays + sharp for file IO and palette quantization.
 * An "image" is { w, h, d } with d a Uint8ClampedArray of RGBA.
 */
import sharp from 'sharp';
import fs from 'node:fs';
import crypto from 'node:crypto';

export async function readImage(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { w: info.width, h: info.height, d: new Uint8ClampedArray(data.buffer, data.byteOffset, data.length) };
}
export async function writePng(img, file, opts = {}) {
  await sharp(Buffer.from(img.d.buffer, img.d.byteOffset, img.d.length), { raw: { width: img.w, height: img.h, channels: 4 } }).png(opts).toFile(file);
}
export const sha256 = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
export const blank = (w, h) => ({ w, h, d: new Uint8ClampedArray(w * h * 4) });
export function crop(img, [x0, y0, x1, y1]) {
  x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(img.w, x1); y1 = Math.min(img.h, y1);
  const o = blank(x1 - x0, y1 - y0);
  for (let y = 0; y < o.h; y++) o.d.set(img.d.subarray(((y0 + y) * img.w + x0) * 4, ((y0 + y) * img.w + x1) * 4), y * o.w * 4);
  return o;
}
/** Bounding box of pixels with alpha >= t, as [x0,y0,x1,y1) or null. */
export function alphaBox(img, t = 128) {
  let x0 = img.w, y0 = img.h, x1 = -1, y1 = -1;
  for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) if (img.d[(y * img.w + x) * 4 + 3] >= t) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 < 0 ? null : [x0, y0, x1 + 1, y1 + 1];
}
/**
 * Area-average resize. With `mask` true the result is a cut-out sprite: shape = coverage of pixels with alpha >= shapeT (hard edge, no soft alpha),
 * colour = average over only the CONFIDENT pixels (alpha >= colourT) in each box, so the generator's pink/red matte fringe never leaks into edge pixels.
 */
export function resizeArea(img, ow, oh, { mask = false, shapeT = 128, colourT = 224, cover = 0.5, median = false } = {}) {
  const o = blank(ow, oh); const sx = img.w / ow, sy = img.h / oh;
  for (let oy = 0; oy < oh; oy++) for (let ox = 0; ox < ow; ox++) {
    const x0 = ox * sx, x1 = (ox + 1) * sx, y0 = oy * sy, y1 = (oy + 1) * sy;
    let wsum = 0, shape = 0, cw = 0, r = 0, g = 0, b = 0, ar = 0, ag = 0, ab = 0;
    for (let y = Math.floor(y0); y < Math.min(img.h, Math.ceil(y1)); y++) {
      const wy = Math.min(y + 1, y1) - Math.max(y, y0);
      for (let x = Math.floor(x0); x < Math.min(img.w, Math.ceil(x1)); x++) {
        const w = wy * (Math.min(x + 1, x1) - Math.max(x, x0)); const i = (y * img.w + x) * 4; const a = img.d[i + 3];
        wsum += w; ar += img.d[i] * w; ag += img.d[i + 1] * w; ab += img.d[i + 2] * w;
        if (a >= shapeT) shape += w;
        if (a >= colourT) { cw += w; r += img.d[i] * w; g += img.d[i + 1] * w; b += img.d[i + 2] * w; }
      }
    }
    const j = (oy * ow + ox) * 4;
    if (median) { const xs = [], ys = [], zs = []; for (let y = Math.floor(y0); y < Math.min(img.h, Math.ceil(y1)); y++) for (let x = Math.floor(x0); x < Math.min(img.w, Math.ceil(x1)); x++) { const i = (y * img.w + x) * 4; if (img.d[i + 3] >= colourT || !mask) { xs.push(img.d[i]); ys.push(img.d[i + 1]); zs.push(img.d[i + 2]); } } if (xs.length) { const m = a => (a.sort((p, q) => p - q), a[a.length >> 1]); r = m(xs); g = m(ys); b = m(zs); cw = 1; ar = r * wsum; ag = g * wsum; ab = b * wsum; } }
    if (!mask) { o.d[j] = ar / wsum; o.d[j + 1] = ag / wsum; o.d[j + 2] = ab / wsum; o.d[j + 3] = 255; continue; }
    if (shape / wsum >= cover && cw > 0) { o.d[j] = r / cw; o.d[j + 1] = g / cw; o.d[j + 2] = b / cw; o.d[j + 3] = 255; }
  }
  return o;
}
/** Light 3x3 sharpen on opaque pixels only (restores the crisp edges that area averaging softens). amount 0..1 */
export function sharpen(img, amount = 0.5) {
  const o = { w: img.w, h: img.h, d: new Uint8ClampedArray(img.d) };
  for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) {
    const i = (y * img.w + x) * 4; if (img.d[i + 3] === 0) continue;
    for (let c = 0; c < 3; c++) {
      let s = 0, n = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= img.w || yy >= img.h) continue; const k = (yy * img.w + xx) * 4; if (img.d[k + 3] === 0) continue; s += img.d[k + c]; n++; }
      if (n) o.d[i + c] = img.d[i + c] + (img.d[i + c] - s / n) * amount;
    }
  }
  return o;
}
/** Make a texture tile seamlessly: cross-fade with its half-shifted self (weight 0 at the borders), so opposite edges become identical. */
export function makeSeamless(img) {
  const { w, h } = img; const o = blank(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const wx = Math.sin(Math.PI * (x + 0.5) / w) ** 2, wy = Math.sin(Math.PI * (y + 0.5) / h) ** 2; const k = Math.min(1, wx * wy * 2.2);
    const i = (y * w + x) * 4, j = (((y + (h >> 1)) % h) * w + ((x + (w >> 1)) % w)) * 4;
    for (let c = 0; c < 3; c++) o.d[i + c] = img.d[i + c] * k + img.d[j + c] * (1 - k);
    o.d[i + 3] = 255;
  }
  return o;
}
/** Seam metric: mean absolute RGB difference across the wrap (right edge to left edge, bottom to top) relative to the same measure between interior neighbours. 1.0 = invisible. */
export function seamScore(img) {
  const { w, h, d } = img; let wrap = 0, inner = 0, n1 = 0, n2 = 0;
  const diff = (i, j) => (Math.abs(d[i] - d[j]) + Math.abs(d[i + 1] - d[j + 1]) + Math.abs(d[i + 2] - d[j + 2])) / 3;
  for (let y = 0; y < h; y++) { wrap += diff((y * w + w - 1) * 4, (y * w) * 4); n1++; for (let x = 0; x < w - 1; x++) { inner += diff((y * w + x) * 4, (y * w + x + 1) * 4); n2++; } }
  for (let x = 0; x < w; x++) { wrap += diff(((h - 1) * w + x) * 4, x * 4); n1++; for (let y = 0; y < h - 1; y++) { inner += diff((y * w + x) * 4, ((y + 1) * w + x) * 4); n2++; } }
  const a = wrap / n1, b = inner / n2; return +(b / Math.max(a, 1e-6)).toFixed(3);
}
export function uniqueColours(img) { const s = new Set(); for (let i = 0; i < img.d.length; i += 4) if (img.d[i + 3]) s.add((img.d[i] << 16) | (img.d[i + 1] << 8) | img.d[i + 2]); return s.size; }
export function stats(img) { let op = 0; for (let i = 3; i < img.d.length; i += 4) if (img.d[i]) op++; return { opaque: op, total: img.w * img.h, colours: uniqueColours(img) }; }
export function flipH(img) { const o = blank(img.w, img.h); for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) o.d.set(img.d.subarray((y * img.w + x) * 4, (y * img.w + x) * 4 + 4), (y * img.w + (img.w - 1 - x)) * 4); return o; }
export function paste(dst, src, ox, oy) {
  for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) {
    const X = ox + x, Y = oy + y; if (X < 0 || Y < 0 || X >= dst.w || Y >= dst.h) continue; const i = (y * src.w + x) * 4; if (!src.d[i + 3]) continue;
    dst.d.set(src.d.subarray(i, i + 4), (Y * dst.w + X) * 4);
  }
}
export function scaleNearest(img, k) { const o = blank(img.w * k, img.h * k); for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) o.d.set(img.d.subarray(((y / k | 0) * img.w + (x / k | 0)) * 4, ((y / k | 0) * img.w + (x / k | 0)) * 4 + 4), (y * o.w + x) * 4); return o; }
export function checker(img, a = [58, 58, 70], b = [74, 74, 88], cell = 8) {
  const o = blank(img.w, img.h);
  for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) {
    const i = (y * img.w + x) * 4; const c = ((x / cell | 0) + (y / cell | 0)) % 2 ? a : b; const al = img.d[i + 3] / 255;
    o.d[i] = img.d[i] * al + c[0] * (1 - al); o.d[i + 1] = img.d[i + 1] * al + c[1] * (1 - al); o.d[i + 2] = img.d[i + 2] * al + c[2] * (1 - al); o.d[i + 3] = 255;
  }
  return o;
}

/** Median-cut palette reduction of an RGBA image to at most n colours (alpha is kept as is: 0 or 255). No dithering: flat colours stay flat. Returns a new image. */
export function quantize(img, n) {
  const count = new Map();
  for (let i = 0; i < img.d.length; i += 4) if (img.d[i + 3]) { const k = (img.d[i] << 16) | (img.d[i + 1] << 8) | img.d[i + 2]; count.set(k, (count.get(k) ?? 0) + 1); }
  let boxes = [{ cols: [...count.entries()].map(([k, c]) => [k >> 16, (k >> 8) & 255, k & 255, c]) }];
  const range = b => { const r = [255, 255, 255], x = [0, 0, 0]; for (const c of b.cols) for (let j = 0; j < 3; j++) { if (c[j] < r[j]) r[j] = c[j]; if (c[j] > x[j]) x[j] = c[j]; } return [x[0] - r[0], x[1] - r[1], x[2] - r[2]]; };
  while (boxes.length < n) {
    let bi = -1, bs = 0, bc = 0;
    boxes.forEach((b, i) => { if (b.cols.length < 2) return; const r = range(b); const m = Math.max(...r); const s = m * Math.log2(2 + b.cols.reduce((s, c) => s + c[3], 0)); if (s > bs) { bs = s; bi = i; bc = r.indexOf(m); } });
    if (bi < 0) break;
    const b = boxes[bi]; b.cols.sort((p, q) => p[bc] - q[bc]); const total = b.cols.reduce((s, c) => s + c[3], 0); let acc = 0, cut = 1;
    for (let i = 0; i < b.cols.length - 1; i++) { acc += b.cols[i][3]; if (acc >= total / 2) { cut = i + 1; break; } }
    boxes.splice(bi, 1, { cols: b.cols.slice(0, cut) }, { cols: b.cols.slice(cut) });
  }
  const pal = boxes.map(b => { let w = 0, r = 0, g = 0, bl = 0; for (const c of b.cols) { w += c[3]; r += c[0] * c[3]; g += c[1] * c[3]; bl += c[2] * c[3]; } return [Math.round(r / w), Math.round(g / w), Math.round(bl / w)]; });
  const cache = new Map(); const o = { w: img.w, h: img.h, d: new Uint8ClampedArray(img.d.length) };
  for (let i = 0; i < img.d.length; i += 4) {
    if (!img.d[i + 3]) continue; const k = (img.d[i] << 16) | (img.d[i + 1] << 8) | img.d[i + 2]; let p = cache.get(k);
    if (!p) { let bd = 1e9; for (const c of pal) { const d = (c[0] - img.d[i]) ** 2 * 0.3 + (c[1] - img.d[i + 1]) ** 2 * 0.59 + (c[2] - img.d[i + 2]) ** 2 * 0.11; if (d < bd) { bd = d; p = c; } } cache.set(k, p); }
    o.d[i] = p[0]; o.d[i + 1] = p[1]; o.d[i + 2] = p[2]; o.d[i + 3] = 255;
  }
  return o;
}
