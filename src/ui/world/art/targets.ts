/**
 * Touch target regions: where on a sprite a tap means "that door", "that stall", "that bench". PRESENTATION ONLY, reusable for any art map. A target is tied to an
 * existing interaction identifier (a map mark's id); its region is a rectangle in the SPRITE's own pixel coordinates, optionally restricted to the sprite's
 * opaque pixels, so transparent corners never respond and a roof never activates a doorway. Targets are independent of collision footprints: they decide only
 * which interaction a tap means; where the hero then walks and whether it may interact is still the spatial layer's business (planTap, collision, access).
 */
export interface ArtTarget {
  id: string;
  /** the existing map mark (door, facility or sign) this region stands for; absent for a recognisable entrance that is not supported yet */
  mark?: string;
  /** an entrance or object the artwork shows but the game does not support yet: the tap walks to `tile` (in front of it) and says `message`; nothing is entered or opened */
  unsupported?: { tile: { x: number; y: number }; message: string };
  /** which sprite instance carries the region (same placement rules as ArtProp: bottom-centre of tile (tx, ty), plus optional pixel offsets) */
  prop: { frame: string; tx: number; ty: number; ox?: number; oy?: number; atlas?: 'terrain' };
  /** 'all' = the whole sprite; otherwise a rectangle in sprite pixels, x0/y0 inclusive, x1/y1 exclusive */
  region: 'all' | { x0: number; y0: number; x1: number; y1: number };
  /** require an opaque pixel under the tap (default true) */
  opaque?: boolean;
}
export interface TargetEnv {
  tilePx: number;
  frame(id: string, atlas?: 'terrain'): { w: number; h: number; ax: number; ay: number } | undefined;
  /** alpha (0-255) of a sprite pixel */
  alpha(id: string, atlas: 'terrain' | undefined, x: number, y: number): number;
}
/** The region of a target in map pixels (null when its frame does not exist). */
export function targetRect(t: ArtTarget, env: TargetEnv): { x0: number; y0: number; x1: number; y1: number; left: number; top: number } | null {
  const f = env.frame(t.prop.frame, t.prop.atlas); if (!f) return null; const T = env.tilePx;
  const ax = t.prop.tx * T + T / 2 + (t.prop.ox ?? 0), ay = t.prop.ty * T + T + (t.prop.oy ?? 0); const left = ax - f.ax, top = ay - f.ay;
  const r = t.region === 'all' ? { x0: 0, y0: 0, x1: f.w, y1: f.h } : { x0: Math.max(0, t.region.x0), y0: Math.max(0, t.region.y0), x1: Math.min(f.w, t.region.x1), y1: Math.min(f.h, t.region.y1) };
  return { x0: left + r.x0, y0: top + r.y0, x1: left + r.x1, y1: top + r.y1, left, top };
}
/** The target under a map-pixel point, or null. Targets are listed back to front: where regions overlap the LATER one wins. */
export function targetAt(targets: readonly ArtTarget[], env: TargetEnv, px: number, py: number): ArtTarget | null {
  for (let i = targets.length - 1; i >= 0; i--) {
    const t = targets[i]; const r = targetRect(t, env); if (!r) continue;
    if (px < r.x0 || px >= r.x1 || py < r.y0 || py >= r.y1) continue;
    if (t.opaque !== false && env.alpha(t.prop.frame, t.prop.atlas, Math.floor(px - r.left), Math.floor(py - r.top)) === 0) continue;
    return t;
  }
  return null;
}
