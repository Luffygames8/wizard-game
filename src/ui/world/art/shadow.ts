/**
 * Shadows: a hybrid system. Small things get a procedural contact ellipse; buildings, trees and props also get a shadow PROJECTED from their own
 * silhouette (their alpha mask, sheared along the light direction and flattened onto the ground), which is the "custom mask" for every sprite for free
 * and always matches the artwork. Light comes from the upper left, so shadows fall to the lower right. Everything here is parameterised by a `Lighting`
 * value so a later time-of-day, weather or local-light system only has to supply a different one (no such system exists yet). Pure functions.
 */
export interface Lighting {
  /** direction shadows fall on the ground (screen space; +x right, +y down). Upper-left light = (+, +). */
  dir: { x: number; y: number };
  /** shadow colour and strength (0..1) */
  color: [number, number, number]; alpha: number;
}
export const DEFAULT_LIGHT: Lighting = { dir: { x: 0.8, y: 0.38 }, color: [20, 32, 58], alpha: 0.24 };
export type ShadowKind = 'none' | 'contact' | 'prop' | 'building' | 'tree';
/** How far a point shadows per pixel of height (reach), and how flat the ground projection is. Tuned by eye against the references. */
/** `maxH`: only the part of the sprite below this height (px above the ground point) casts, so a building's shadow follows its FOUNDATION (a thin strip along the
 *  base, and a short step to the right) instead of throwing the whole roof as a dark rectangle; a tree's canopy casts a compact blob; `contact` scales the ellipse. */
const KIND: Record<ShadowKind, { reach: number; squash: number; contact: number; maxH: number }> = {
  none: { reach: 0, squash: 0, contact: 0, maxH: 0 }, contact: { reach: 0, squash: 0, contact: 1, maxH: 0 }, prop: { reach: 0.3, squash: 0.4, contact: 0.8, maxH: 26 },
  building: { reach: 0.4, squash: 0.35, contact: 0, maxH: 20 }, tree: { reach: 0.2, squash: 0.35, contact: 0.7, maxH: 9999 },
};
export interface ShadowMask { x: number; y: number; w: number; h: number; a: Uint8Array }   // x,y relative to the sprite's anchor (its ground point)

/** The shadow mask of a sprite (opaque pixels = 1). `ax, ay` is the ground point. Contact ellipse width follows `footW` (the sprite's ground footprint in px). */
export function shadowMask(sprite: { w: number; h: number; d: Uint8ClampedArray }, ax: number, ay: number, kind: ShadowKind, light: Lighting, footW: number): ShadowMask {
  const k = KIND[kind]; const len = Math.hypot(light.dir.x, light.dir.y) || 1; const dx = light.dir.x / len, dy = light.dir.y / len;
  const reach = k.reach, vy = k.squash;
  // extent
  const ery = Math.max(2, Math.round(Math.max(3, Math.round(footW / 2 * k.contact)) * 0.3));
  let minX = -Math.ceil(footW / 2) - 2, maxX = Math.ceil(footW / 2) + 2, minY = -ery - 1, maxY = Math.max(4, ery + 1);
  const pts: number[] = [];
  if (reach > 0) for (let y = 0; y < sprite.h; y++) { const h = Math.max(0, ay - y); if (h > k.maxH) continue; for (let x = 0; x < sprite.w; x++) if (sprite.d[(y * sprite.w + x) * 4 + 3]) {
    const px = Math.round(x - ax + h * reach * dx * 1.6), py = Math.round(h * reach * (light.dir.y / Math.max(Math.abs(light.dir.x), 0.3)) * 1.5 * (0.6 + vy));
    pts.push(px, py); if (px < minX) minX = px; if (px > maxX) maxX = px; if (py > maxY) maxY = py; if (py < minY) minY = py;
  } }
  const w = maxX - minX + 1, hh = maxY - minY + 4; const a = new Uint8Array(w * hh), oy = -minY + 1;
  for (let i = 0; i < pts.length; i += 2) { const px = pts[i] - minX, py = pts[i + 1] + oy; if (py >= 0 && py < hh) a[py * w + px] = 1; }
  // contact ellipse under the ground point
  if (k.contact) { const rx = Math.max(3, Math.round(footW / 2 * k.contact)), ry = Math.max(2, Math.round(rx * 0.3));
    for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x * x) / (rx * rx) + (y * y) / (ry * ry) <= 1) { const px = x - minX, py = y + oy; if (px >= 0 && px < w && py >= 0 && py < hh) a[py * w + px] = 1; } }
  // pixel-art edge: boundary pixels are marked 2 and painted as a checker (a half-tone rim), interior pixels stay flat
  for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) if (a[y * w + x] === 1) { const edge = x === 0 || y === 0 || x === w - 1 || y === hh - 1 || !a[y * w + x - 1] || !a[y * w + x + 1] || !a[(y - 1) * w + x] || !a[(y + 1) * w + x]; if (edge) a[y * w + x] = 2; }
  return { x: minX, y: -oy, w, h: hh, a };
}
/** Paint masks into an RGBA buffer with the lighting's colour and alpha (union, hard edges: no blended pixels, so the pixel-art look holds). */
export function paintShadow(dst: Uint8ClampedArray, dw: number, dh: number, m: ShadowMask, gx: number, gy: number, light: Lighting) {
  const al = Math.round(light.alpha * 255);
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (m.a[y * m.w + x]) {
    const X = gx + m.x + x, Y = gy + m.y + y; if (X < 0 || Y < 0 || X >= dw || Y >= dh) continue;
    if (m.a[y * m.w + x] === 2 && (X + Y) % 2) continue;   // half-tone rim
    const o = (Y * dw + X) * 4; dst[o] = light.color[0]; dst[o + 1] = light.color[1]; dst[o + 2] = light.color[2]; dst[o + 3] = al;
  }
}
/** A dynamic actor's contact shadow as an ellipse mask (drawn each frame under the sprite). */
export function actorShadow(rx = 7, ry = 3): ShadowMask {
  const w = rx * 2 + 1, h = ry * 2 + 1; const a = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = x - rx, Y = y - ry; if ((X * X) / (rx * rx + 0.5) + (Y * Y) / (ry * ry + 0.5) <= 1) a[y * w + x] = 1; }
  return { x: -rx, y: -ry, w, h, a };
}
