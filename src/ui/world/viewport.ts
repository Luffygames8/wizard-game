/** Pure viewport maths: integer scale, camera clamping and pointer-to-tile mapping. No DOM. */

export interface ScaleInput { availW: number; availH: number; dpr: number; logicalW: number; logicalH: number }
export interface ScaleResult {
  /** device pixels per logical pixel (integer when the space allows; a fraction below 1 only when even 1x does not fit) */
  k: number;
  /** canvas CSS size: exactly logical * k / dpr */
  cssW: number; cssH: number;
  /** backing store size in device pixels: logical * k */
  backW: number; backH: number;
}

export function computeScale({ availW, availH, dpr, logicalW, logicalH }: ScaleInput): ScaleResult {
  const d = dpr > 0 ? dpr : 1;
  const fit = Math.min((availW * d) / logicalW, (availH * d) / logicalH);
  const k = fit >= 1 ? Math.floor(fit) : Math.max(fit, 0.25);
  return { k, cssW: (logicalW * k) / d, cssH: (logicalH * k) / d, backW: Math.round(logicalW * k), backH: Math.round(logicalH * k) };
}

/** Camera top-left on one axis (logical pixels): follows `centre`, stays inside the map, and centres a map smaller than the view. */
export function cameraAxis(centre: number, view: number, map: number): number {
  if (map <= view) return -Math.floor((view - map) / 2);
  const c = Math.round(centre - view / 2);
  return Math.max(0, Math.min(map - view, c));
}

export interface CameraInput { centreX: number; centreY: number; viewW: number; viewH: number; mapW: number; mapH: number }
export function cameraFor(i: CameraInput): { x: number; y: number } {
  return { x: cameraAxis(i.centreX, i.viewW, i.mapW), y: cameraAxis(i.centreY, i.viewH, i.mapH) };
}

export interface PointerInput {
  clientX: number; clientY: number;
  /** the canvas's bounding client rect */
  rect: { left: number; top: number; width: number; height: number };
  logicalW: number; logicalH: number; tilePx: number;
  /** integer camera top-left in logical pixels */
  cam: { x: number; y: number };
}
/** The tile under a pointer, or null when it is outside the canvas. The tile may lie outside the map (the caller checks). */
export function pointerToTile(p: PointerInput): { x: number; y: number } | null {
  if (p.rect.width <= 0 || p.rect.height <= 0) return null;
  const fx = (p.clientX - p.rect.left) / p.rect.width, fy = (p.clientY - p.rect.top) / p.rect.height;
  if (fx < 0 || fy < 0 || fx >= 1 || fy >= 1) return null;
  const wx = Math.floor(fx * p.logicalW) + p.cam.x, wy = Math.floor(fy * p.logicalH) + p.cam.y;
  return { x: Math.floor(wx / p.tilePx), y: Math.floor(wy / p.tilePx) };
}
