/**
 * A waiting matter flies a pennant over its place. At the edge of a map the camera stops, so the pennant can end up in a corner under the
 * pad or a button, where walking does not bring it out. Whatever covers it is made see-through; nothing on the map moves.
 */
export interface Box { left: number; top: number; right: number; bottom: number }
export interface Cam { cam: { x: number; y: number }; tilePx: number; cssW: number; logicalW: number }

/** Where the pennant over a mark is on screen (matches `waiting` in world/art/scenery.ts: banner_purple, 17 by 29, anchor 8,28, offset 13,-12). */
export function pennantBox(mark: { x: number; y: number }, view: Cam, canvas: { left: number; top: number }): Box {
  const k = view.cssW / view.logicalW, T = view.tilePx;
  const x = mark.x * T + T / 2 + 13 - 8, y = mark.y * T + T - 12 - 28;
  const left = canvas.left + (x - view.cam.x) * k, top = canvas.top + (y - view.cam.y) * k;
  return { left, top, right: left + 17 * k, bottom: top + 29 * k };
}

export const overlaps = (a: Box, b: Box) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
