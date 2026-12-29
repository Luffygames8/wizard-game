/**
 * Lasting changes the hero's outings leave on a map, drawn from the approved sheets. PRESENTATION ONLY: the world names the changes in
 * `view.scenery`; nothing here reads game state. Positions are tiles from a mark (or fixed tiles), pieces are not solid and cannot be tapped.
 */
import type { ArtProp } from './artMaps';

export type SceneryKey = 'holt' | 'slide' | 'den_flag' | 'waystation_camp' | 'waystation_crates' | 'story_pies';
const at = (tx: number, ty: number) => (frame: string, ox = 0, oy = 0, atlas?: 'terrain' | 'interior'): ArtProp => ({ frame, tx, ty, ox, oy, layer: 'object', ...(atlas ? { atlas } : {}) });

/** a piece placed from a mark of the map (`mark`), not from fixed tiles */
type SceneryProp = ArtProp & { mark?: string };
export const SCENERY: Record<SceneryKey, { map: string; parts: SceneryProp[] }> = (() => {
  const holt = at(26, 12), bank = at(29, 36), den = at(30, 37), way = at(33, 5);
  return {
    // a driftwood holt on the river by the mill
    holt: { map: 'millbrook', parts: [holt('log_a', 2, -6, 'terrain'), holt('roots_b', 0, -12, 'terrain'), holt('branch', 8, -2, 'terrain')] },
    // a mud slide worn down the willow bank into the water
    slide: { map: 'millbrook', parts: [bank('earth_a', -4, -10, 'terrain'), bank('earth_b', -18, -2, 'terrain')] },
    // the den is claimed: a little flag beside it
    den_flag: { map: 'millbrook', parts: [den('banner_purple', 18, -2)] },
    // the carter stays: a lean-to with its lantern against the back wall of the ruin, and the cart
    waystation_camp: { map: 'millbrook_road', parts: [way('shelter', -4, 6), way('cart', 50, 14)] },
    // the carter has gone to town and left stacked crates behind
    waystation_crates: { map: 'millbrook_road', parts: [way('crates', 0, 6)] },
    // the pie story: a small trestle with its baking, on the open grass by the orchard wall (the trees south of the wall itself would hide it)
    story_pies: { map: 'millbrook', parts: [{ ...at(0, 0)('table_round', 96, -32, 'interior'), mark: 'orchard_wall' }, { ...at(0, 0)('goods_bread', 96, -45), mark: 'orchard_wall' }] },
  };
})();

/** a pennant above the place where a matter is waiting (`matter_<mark id>`), drawn over everything: trees stand in front of several of these places */
const waiting = (mark: string): SceneryProp => ({ ...at(0, 0)('banner_purple', 13, -12), layer: 'overhead', mark });

/** The pieces to draw on a map for the changes named; unknown names, and marks the map does not have, are ignored. */
export function sceneryProps(map: { id: string; byPos: ReadonlyMap<number, { id: string; x: number; y: number }> }, keys: readonly string[]): ArtProp[] {
  const marks = new Map([...map.byPos.values()].map(m => [m.id, m]));
  return keys.flatMap(k => {
    if (k.startsWith('matter_')) return [waiting(k.slice(7))];
    const s = Object.prototype.hasOwnProperty.call(SCENERY, k) ? SCENERY[k as SceneryKey] : undefined; return s && s.map === map.id ? s.parts : [];
  }).flatMap((p: SceneryProp) => { if (!p.mark) return [p]; const m = marks.get(p.mark); return m ? [{ ...p, tx: m.x, ty: m.y }] : []; });
}
