/**
 * Lasting changes the hero's outings leave on a map, drawn from the approved sheets. PRESENTATION ONLY: the world names the changes in
 * `view.scenery`; nothing here reads game state. Positions are tiles from a mark (or fixed tiles), pieces are not solid and cannot be tapped.
 */
import type { ArtProp } from './artMaps';

export type SceneryKey = 'holt' | 'slide' | 'den_flag' | 'waystation_camp' | 'waystation_crates' | 'story_pies' | 'custom_bridge_lamps' | WorkKey | EndKey;
/** public works seen through (`work_<id>_<pick>`). Not drawn, for want of an honest piece or open tiles: the second crossing (all three), school room and shelf, hall with a hearth. */
type WorkKey = 'work_school_yard' | 'work_well_deep' | 'work_well_cistern' | 'work_well_pipe' | 'work_orchard_apple' | 'work_orchard_herb' | 'work_orchard_wild' | 'work_hall_porch' | 'work_hall_shed';
/** how a town story ended (`end_<thread>_<ending>`); endings not listed leave the map as it was */
type EndKey = 'end_bridge_toll' | 'end_bridge_name' | 'end_marget_rig' | 'end_field_city' | 'end_field_common' | 'end_friend_here' | 'end_friend_buy' | 'end_friend_wren'
  | 'end_cures_work' | 'end_cures_nurse' | 'end_pies_both' | 'end_pies_feed' | 'end_ring_bread' | 'end_water_maps'
  // the later-life stories; `end_reeve_keep` has no piece that would say it, so it draws nothing
  | 'end_colour_book' | 'end_colour_pupil' | 'end_colour_banks' | 'end_wheels_join' | 'end_wheels_charter' | 'end_wheels_rivals' | 'end_reeve_council' | 'end_reeve_open'
  | 'end_newcomer_names' | 'end_newcomer_welcome' | 'end_newcomer_blank' | 'end_pupil_bless' | 'end_pupil_both' | 'end_pupil_argue';
const at = (tx: number, ty: number) => (frame: string, ox = 0, oy = 0, atlas?: 'terrain' | 'interior'): ArtProp => ({ frame, tx, ty, ox, oy, layer: 'object', ...(atlas ? { atlas } : {}) });

/** a piece placed from a mark of the map (`mark`), not from fixed tiles */
type SceneryProp = ArtProp & { mark?: string };
export const SCENERY: Record<SceneryKey, { map: string; parts: SceneryProp[] }> = (() => {
  const town = (...parts: SceneryProp[]) => ({ map: 'millbrook', parts });
  const orchard = (...parts: SceneryProp[]) => ({ map: 'millbrook_orchard', parts });
  const cloths = town(at(29, 35)('drying_rack'));
  const cures = town(at(3, 18)('counter', 0, 0, 'interior'), at(3, 18)('goods_potions', 0, -22));
  const pies = town({ ...at(0, 0)('goods_bread', 13, -14), layer: 'overhead', mark: 'hollow_log' });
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
    end_bridge_toll: town(at(21, 20)('crate'), at(21, 20)('signpost', 13, -2)),
    end_bridge_name: town(at(22, 20)('flowers_white', -4, -2), at(22, 20)('flowers_yellow', 8, 0)),
    end_marget_rig: town(at(20, 10)('hoist', 6, 0, 'interior')),
    end_field_city: town(at(2, 19)('gate', 4, 0, 'interior')),
    end_field_common: town(at(2, 20)('soil_box'), at(2, 20)('crop_cabbage', 20, -2), at(2, 20)('fence_post', -18, 0)),
    end_friend_here: cloths, end_friend_buy: cloths, end_friend_wren: cloths,
    end_cures_work: cures, end_cures_nurse: cures,
    end_pies_both: pies, end_pies_feed: pies,
    end_ring_bread: town({ ...at(0, 0)('goods_bread', 12, -2), mark: 'marked_stone' }),
    end_water_maps: town(at(12, 18)('notice_board')),
    end_colour_book: town(at(29, 38)('notice_board')),
    end_colour_pupil: town(at(29, 39)('drying_rack'), at(29, 38)('goods_cloth')),
    end_colour_banks: town(at(29, 38)('barrel'), at(29, 39)('barrel_violet'), at(30, 39)('drying_rack')),
    end_wheels_join: town(at(28, 14)('cart'), at(28, 15)('sack_flour'), at(28, 15)('sack_flour', 10, 5)),
    end_wheels_charter: town(at(28, 15)('notice_board')),
    end_wheels_rivals: town(at(27, 14)('signpost'), at(27, 18)('signpost')),
    end_reeve_council: town(at(3, 44)('bench'), at(5, 44)('bench')),
    end_reeve_open: town(at(3, 44)('bench')),
    end_newcomer_names: town(at(22, 19)('tablet')),
    end_newcomer_welcome: town(at(22, 19)('tablet'), at(22, 19)('flowers_yellow', 13, 4), at(22, 19)('flowers_white', -13, 4)),
    end_newcomer_blank: town(at(22, 19)('tablet')),
    end_pupil_bless: town(at(23, 44)('log')),
    end_pupil_both: town(at(23, 44)('log'), at(24, 41)('log')),
    end_pupil_argue: town(at(23, 44)('bench')),
    // the lamps chosen on bridge day: one at each bank; like every lamp they light as it gets dark
    custom_bridge_lamps: town(at(23, 20)('lamp_post', 8, 4), at(27, 20)('lamp_post', -6, 4)),
    // public works: what was built stays
    work_school_yard: town(at(9, 35)('shelter'), at(9, 35)('bench', 0, -6)),
    work_well_deep: town(at(13, 18)('well')),
    work_well_cistern: town(at(20, 8)('barrel_water'), at(20, 9)('barrel_water'), at(20, 9)('trough', 0, 10)),
    work_well_pipe: town(at(5, 11)('trough'), at(8, 34)('trough')),
    work_orchard_apple: orchard(at(5, 9)('tree_apple'), at(8, 9)('tree_apple'), at(11, 9)('tree_apple')),
    work_orchard_herb: orchard(at(5, 9)('soil_box'), at(7, 9)('soil_box'), at(9, 9)('soil_box'), at(6, 9)('plant_broad', 0, -4, 'terrain')),
    work_orchard_wild: orchard(at(6, 9)('bush_small'), at(9, 11)('flowers_white'), at(9, 11)('fern', 13, 0), at(11, 8)('bush_flowering_white'), at(5, 11)('clump')),
    work_hall_porch: town(at(20, 25)('shelter'), at(20, 25)('bench', 0, -6)),
    work_hall_shed: town(at(20, 25)('woodshed', -8, 0), at(20, 25)('hay_bale', 18, 2)),
    // the pie story: a small trestle with its baking, on the open grass by the orchard wall (the trees south of the wall itself would hide it)
    story_pies: { map: 'millbrook', parts: [{ ...at(0, 0)('table_round', 96, -32, 'interior'), mark: 'orchard_wall' }, { ...at(0, 0)('goods_bread', 96, -45), mark: 'orchard_wall' }] },
  };
})();

/** a pennant above the place where a matter is waiting (`matter_<mark id>`), drawn over everything: trees stand in front of several of these places */
const waiting = (mark: string): SceneryProp => ({ ...at(0, 0)('banner_purple', 13, -12), layer: 'overhead', mark });

/** Where something small lies waiting to be noticed (`glint_<mark id>`): the marks named that this map has. No sprite; the renderer twinkles there now and then. */
export function glintSpots(map: { byPos: ReadonlyMap<number, { id: string; x: number; y: number }> }, keys: readonly string[]): { x: number; y: number }[] {
  const ids = new Set(keys.filter(k => k.startsWith('glint_')).map(k => k.slice(6)));
  return ids.size ? [...map.byPos.values()].filter(m => ids.has(m.id)).map(({ x, y }) => ({ x, y })) : [];
}
/** One twinkle every GLINT_EVERY ms, GLINT_FOR ms long: 0 for nothing, 1 small, 2 full. Each spot has its own offset. */
export const GLINT_EVERY = 3600, GLINT_FOR = 480;
export function glintSize(t: number, x: number, y: number): 0 | 1 | 2 {
  const p = (t + ((x * 977 + y * 613) % GLINT_EVERY)) % GLINT_EVERY;
  return p >= GLINT_FOR ? 0 : p < GLINT_FOR / 4 || p >= (GLINT_FOR * 3) / 4 ? 1 : 2;
}

/** The pieces to draw on a map for the changes named; unknown names, and marks the map does not have, are ignored. */
export function sceneryProps(map: { id: string; byPos: ReadonlyMap<number, { id: string; x: number; y: number }> }, keys: readonly string[]): ArtProp[] {
  const marks = new Map([...map.byPos.values()].map(m => [m.id, m]));
  return keys.flatMap(k => {
    if (k.startsWith('matter_')) return [waiting(k.slice(7))];
    const s = Object.prototype.hasOwnProperty.call(SCENERY, k) ? SCENERY[k as SceneryKey] : undefined; return s && s.map === map.id ? s.parts : [];
  }).flatMap((p: SceneryProp) => { if (!p.mark) return [p]; const m = marks.get(p.mark); return m ? [{ ...p, tx: m.x, ty: m.y }] : []; });
}
