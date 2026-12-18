/**
 * Developer-only collision and interaction overlay (`?debug=collision`, or `window.__arcane.overlay(true)` in test mode). Draws, over the world and in map pixels:
 * walkable tiles (green), blocked tiles (red), sprite collision footprints (blue outline), interaction marks (doors cyan, facilities magenta, signs orange,
 * exits yellow), artwork touch-target regions (white dashed), walkable artwork surfaces (the deck band the feet must stand on, lime), people (their tile)
 * and the hero's foot point. It READS the compiled map and the art description and never changes either; art and collision stay separate, the overlay shows
 * whether they line up. Reusable on any map; absent from normal play.
 */
import type { CompiledMap, ViewNpc } from '../../systems/spatial';

export interface Rect { x0: number; y0: number; x1: number; y1: number }
export interface OverlayGeometry {
  /** collision footprints in TILES (inclusive tile ranges converted to [x0,x1) form) */
  footprints: Rect[];
  /** touch target regions in map pixels, with ids */
  targets: (Rect & { id: string; mark?: string })[];
  /** walkable artwork surfaces in map pixels: the band the feet must stand on */
  surfaces: (Rect & { frame: string })[];
}
export const EMPTY_GEOMETRY: OverlayGeometry = { footprints: [], targets: [], surfaces: [] };

const MARK_COLOUR: Record<string, string> = { door: '#00e5ff', facility: '#ff40ff', sign: '#ff9a1a', exit: '#ffee00' };

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export function drawOverlay(c: Ctx, map: CompiledMap, geo: OverlayGeometry, npcs: readonly ViewNpc[], hero: { footX: number; footY: number }, cam: { x: number; y: number }, T: number, view: { w: number; h: number }) {
  c.save(); c.translate(-cam.x, -cam.y);
  const x0 = Math.max(0, Math.floor(cam.x / T)), y0 = Math.max(0, Math.floor(cam.y / T)), x1 = Math.min(map.width, Math.ceil((cam.x + view.w) / T)), y1 = Math.min(map.height, Math.ceil((cam.y + view.h) / T));
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { c.fillStyle = map.solid[y * map.width + x] ? 'rgba(255,40,40,0.28)' : 'rgba(40,255,90,0.16)'; c.fillRect(x * T + 1, y * T + 1, T - 2, T - 2); }
  c.lineWidth = 1; c.strokeStyle = '#4da3ff'; for (const f of geo.footprints) c.strokeRect(f.x0 * T + 0.5, f.y0 * T + 0.5, (f.x1 - f.x0) * T - 1, (f.y1 - f.y0) * T - 1);
  c.strokeStyle = '#b6ff00'; c.fillStyle = 'rgba(182,255,0,0.22)'; for (const s of geo.surfaces) { c.fillRect(s.x0, s.y0, s.x1 - s.x0, s.y1 - s.y0); c.strokeRect(s.x0 + 0.5, s.y0 + 0.5, s.x1 - s.x0 - 1, s.y1 - s.y0 - 1); }
  c.setLineDash([3, 2]); c.strokeStyle = '#ffffff'; for (const t of geo.targets) c.strokeRect(t.x0 + 0.5, t.y0 + 0.5, t.x1 - t.x0 - 1, t.y1 - t.y0 - 1); c.setLineDash([]);
  for (const m of map.marks) { const col = MARK_COLOUR[m.type]; if (!col) continue; c.strokeStyle = col; c.lineWidth = 2; c.strokeRect(m.x * T + 2, m.y * T + 2, T - 4, T - 4); c.lineWidth = 1; }
  c.fillStyle = '#ffd000'; for (const n of npcs) c.fillRect(n.x * T + T / 2 - 2, n.y * T + T / 2 - 2, 4, 4);
  c.fillStyle = '#ffffff'; c.fillRect(hero.footX - 1, hero.footY - 1, 3, 3); c.fillStyle = '#000'; c.fillRect(hero.footX, hero.footY, 1, 1);
  c.restore();
}
