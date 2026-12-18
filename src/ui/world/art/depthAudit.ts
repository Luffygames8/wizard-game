/**
 * Depth audit: for every solid sprite on a map and every walkable tile around it, where does the hero draw relative to the sprite (in front / behind, by the real
 * sort keys), where SHOULD it draw by geometry, and do the two sprite rectangles overlap enough for a wrong order to be visible?
 * Geometry rule: a hero standing south of the footprint's bottom row is in front; north of its top row, behind; level with the footprint (to its side) the hero is in
 * front once it is at or below the sprite's base row (a roof or eave overhanging the neighbouring tile may then cover the hero only above the base row).
 */
import { rowKey } from './scene';
import { TILE_PX } from './atlas';

export interface AuditProp { frame: string; tx: number; ty: number; ox?: number; oy?: number; solid?: { w: number; h: number } }
export interface Rect { x: number; y: number; w: number; h: number }
export interface DepthRow { frame: string; tile: [number, number]; relation: 'south' | 'north' | 'side-base-row' | 'side-above-base'; order: 'front' | 'behind'; correct: boolean; overlapPx: number }
export const HERO = { w: 32, h: 48, ax: 16, ay: 46 };   // hero frame size and anchor (atlas.test pins these)

export function auditDepth(props: AuditProp[], frames: Record<string, { w: number; h: number; ax: number; ay: number }>, walkable: (x: number, y: number) => boolean, reach = 4): DepthRow[] {
  const T = TILE_PX, out: DepthRow[] = [];
  for (const p of props.filter(q => q.solid && frames[q.frame])) {
    const f = frames[p.frame], s = p.solid!, x0 = p.tx - Math.floor((s.w - 1) / 2), x1 = x0 + s.w - 1, y0 = p.ty - s.h + 1, y1 = p.ty;
    const ax = p.tx * T + T / 2 + (p.ox ?? 0), ay = p.ty * T + T + (p.oy ?? 0); const sprite: Rect = { x: ax - f.ax, y: ay - f.ay, w: f.w, h: f.h };
    for (let y = y0 - reach; y <= y1 + reach; y++) for (let x = x0 - reach; x <= x1 + reach; x++) {
      if ((x >= x0 && x <= x1 && y >= y0 && y <= y1) || !walkable(x, y)) continue;
      const relation: DepthRow['relation'] = y > y1 ? 'south' : y < y0 ? 'north' : y === y1 ? 'side-base-row' : 'side-above-base';
      const order = rowKey(y) >= rowKey(p.ty) ? 'front' : 'behind';   // equal key: the actor is drawn after the object
      const footX = x * T + T / 2, footY = y * T + T - 3; const hero: Rect = { x: footX - HERO.ax, y: footY - HERO.ay, w: HERO.w, h: HERO.h };
      const ox = Math.max(0, Math.min(hero.x + hero.w, sprite.x + sprite.w) - Math.max(hero.x, sprite.x)), oy = Math.max(0, Math.min(hero.y + hero.h, sprite.y + sprite.h) - Math.max(hero.y, sprite.y));
      const correct = relation === 'south' ? order === 'front' : relation === 'north' ? order === 'behind' : relation === 'side-base-row' ? order === 'front' : order === 'behind';
      out.push({ frame: p.frame, tile: [x, y], relation, order, correct, overlapPx: ox * oy });
    }
  }
  return out;
}
export function summarise(rows: DepthRow[]) {
  const by: Record<string, { tiles: number; overlapping: number; wrongOrder: number; worstOverlapPx: number }> = {};
  for (const r of rows) { const k = r.relation; const e = (by[k] ??= { tiles: 0, overlapping: 0, wrongOrder: 0, worstOverlapPx: 0 }); e.tiles++; if (r.overlapPx > 0) e.overlapping++; if (!r.correct) e.wrongOrder++; e.worstOverlapPx = Math.max(e.worstOverlapPx, r.overlapPx); }
  return by;
}
