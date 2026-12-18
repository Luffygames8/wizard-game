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

export interface FitInput {
  availW: number; availH: number; dpr: number; tilePx: number;
  /** tiles that must show across the shorter side (the portrait rule) */
  minTilesShort: number; maxScale?: number;
  /** Stage 4A.1 orientation policy (evaluation settings). Omitted = the legacy policy exactly: one rule for every orientation. */
  policy?: 'legacy' | 'orientation';
  /** landscape: tiles across the shorter side (the window's height) */
  landscapeMinTiles?: number;
  /** very small portrait screens: used only where the portrait rule would give a tile smaller than `smallTileCss` css px and this rule gives a larger integer scale */
  smallPortraitMinTiles?: number; smallTileCss?: number;
  /** landscape never zooms in beyond what the same device uses in portrait (needs the device's physical short side in device px; no cap when unknown) */
  landscapeCap?: boolean; deviceShortPx?: number;
}
export type FitRule = 'legacy' | 'portrait' | 'small-portrait' | 'landscape' | 'landscape-capped';
export interface FitResult extends ScaleResult { logicalW: number; logicalH: number; rule: FitRule }
/**
 * Full-window viewport. The integer scale k is the largest that still shows at least the rule's number of tiles across the SHORTER side
 * of the window; the camera then covers the whole window (logical size = window / k), so extra screen shows more world rather than a
 * bigger or stretched picture. Edges that do not divide by k are under k device pixels. Scale stays an integer (pixel-perfect).
 * Legacy policy: one rule (`minTilesShort`) for every orientation. Orientation policy: portrait keeps that rule, very small portrait
 * screens may use a lower one, and landscape uses its own (lower) rule, because there the short side is the HEIGHT left after browser bars.
 */
export function fitViewport({ availW, availH, dpr, tilePx, minTilesShort, maxScale = 12, policy = 'legacy', landscapeMinTiles = 8, smallPortraitMinTiles = 10, smallTileCss = 24, landscapeCap = true, deviceShortPx }: FitInput): FitResult {
  const d = dpr > 0 ? dpr : 1;
  const devW = Math.max(1, availW * d), devH = Math.max(1, availH * d), devShort = Math.min(devW, devH);
  const kOf = (short: number, tiles: number) => Math.min(maxScale, Math.max(1, Math.floor(short / (tilePx * tiles))));
  const portraitK = (short: number): { k: number; small: boolean } => {
    let k = kOf(short, minTilesShort); let small = false;
    if (policy === 'orientation' && (tilePx * k) / d < smallTileCss) { const k2 = kOf(short, smallPortraitMinTiles); if (k2 > k) { k = k2; small = true; } }
    return { k, small };
  };
  let k: number; let rule: FitRule = 'legacy';
  if (policy !== 'orientation') k = kOf(devShort, minTilesShort);
  else if (devW > devH) {
    k = kOf(devShort, landscapeMinTiles); rule = 'landscape';
    if (landscapeCap && deviceShortPx && deviceShortPx > 0) { const ref = portraitK(deviceShortPx).k; if (k > ref) { k = Math.max(ref, kOf(devShort, minTilesShort)); rule = 'landscape-capped'; } }   // never below what the legacy rule would give this window, even if `screen` under-reports
  } else { const p = portraitK(devShort); k = p.k; rule = p.small ? 'small-portrait' : 'portrait'; }
  const logicalW = Math.max(tilePx * 4, Math.floor(devW / k)), logicalH = Math.max(tilePx * 4, Math.floor(devH / k));
  return { k, logicalW, logicalH, backW: logicalW * k, backH: logicalH * k, cssW: (logicalW * k) / d, cssH: (logicalH * k) / d, rule };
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

/** The map-pixel point under a pointer (fractional), or null outside the canvas. `pointerToTile` is this point divided by the tile size. */
export function pointerToPoint(p: PointerInput): { px: number; py: number } | null {
  if (p.rect.width <= 0 || p.rect.height <= 0) return null;
  const fx = (p.clientX - p.rect.left) / p.rect.width, fy = (p.clientY - p.rect.top) / p.rect.height;
  if (fx < 0 || fy < 0 || fx >= 1 || fy >= 1) return null;
  return { px: fx * p.logicalW + p.cam.x, py: fy * p.logicalH + p.cam.y };
}
