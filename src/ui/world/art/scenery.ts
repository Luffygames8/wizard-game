/**
 * Lasting changes the hero's outings leave on a map, drawn from the approved sheets. PRESENTATION ONLY: the world names the changes in
 * `view.scenery`; nothing here reads game state. Positions are tiles from a mark (or fixed tiles), pieces are not solid and cannot be tapped.
 */
import type { ArtProp } from './artMaps';

export type SceneryKey = 'holt' | 'slide' | 'den_flag' | 'waystation_camp' | 'waystation_crates';
const at = (tx: number, ty: number) => (frame: string, ox = 0, oy = 0, atlas?: 'terrain'): ArtProp => ({ frame, tx, ty, ox, oy, layer: 'object', ...(atlas ? { atlas } : {}) });

export const SCENERY: Record<SceneryKey, { map: string; parts: ArtProp[] }> = (() => {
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
  };
})();

/** The pieces to draw on `mapId` for the changes named; unknown names are ignored, so an older or newer world never breaks the picture. */
export const sceneryProps = (mapId: string, keys: readonly string[]): ArtProp[] =>
  keys.flatMap(k => { const s = Object.prototype.hasOwnProperty.call(SCENERY, k) ? SCENERY[k as SceneryKey] : undefined; return s && s.map === mapId ? s.parts : []; });
