/** Renderer configuration. Nothing else in src/ui/world hard-codes a viewport size, tile size or timing: change it here (or by ?view=WxH). */
export interface WorldConfig {
  /** camera size in tiles */
  viewTilesW: number; viewTilesH: number;
  /** source pixels per tile */
  tilePx: number;
  /** presentation time of one walked tile (ms); also the logic repeat interval */
  stepMs: number;
  /** camera easing rate (1/s); higher = snappier */
  cameraRate: number;
  /** redraw interval while nothing moves (water shimmer only) */
  idleMs: number;
  /** length of the warp fade (ms) */
  fadeMs: number;
  /** removes fades and the camera glide */
  reducedMotion: boolean;
  /** 'window': the camera fills the whole window (default). 'fixed': a viewTilesW x viewTilesH camera, as ?view=WxH asks for */
  fit: 'window' | 'fixed';
  /** window mode: tiles that must be visible across the shorter side of the screen */
  minTilesShort: number;
}

export const DEFAULT_CONFIG: WorldConfig = {
  viewTilesW: 20, viewTilesH: 15, tilePx: 16, stepMs: 140, cameraRate: 14, idleMs: 125, fadeMs: 320, reducedMotion: false, fit: 'window', minTilesShort: 11,
};

/** `?view=16x20` overrides the camera size (for trying other sizes and aspect ratios without a rebuild). */
export function configFromSearch(search: string, base: WorldConfig = DEFAULT_CONFIG): WorldConfig {
  // `?mintiles=9` overrides the tiles shown across the shorter side in window mode (camera comparisons; the default policy is unchanged)
  const mt = /[?&]mintiles=(\d{1,2})(?:&|$)/.exec(search); if (mt) base = { ...base, minTilesShort: Math.min(24, Math.max(6, Number(mt[1]))) };
  const m = /[?&]view=(\d{1,2})x(\d{1,2})(?:&|$)/.exec(search);
  if (!m) return { ...base };
  const w = Math.min(40, Math.max(6, Number(m[1]))), h = Math.min(40, Math.max(6, Number(m[2])));
  return { ...base, viewTilesW: w, viewTilesH: h, fit: 'fixed' };
}

export const logicalSize = (c: Pick<WorldConfig, 'viewTilesW' | 'viewTilesH' | 'tilePx'>) => ({ w: c.viewTilesW * c.tilePx, h: c.viewTilesH * c.tilePx });
