/**
 * The east road: three milestones that lead to a cache, a cart to mend (after which something is left at the waystation each season), and a lookout.
 * Rules only; words in src/data/outings/road.content.ts. One-off finds pay once a life, the waystation once a season. Nothing expires.
 */
import { seasonName, type RunState } from '../../core';
import type { OutingState } from './state';

export const MILES = [['one', 'mile_one'], ['two', 'mile_two'], ['three', 'mile_three']] as const;
export const ROAD_KEEPSAKE = 'keepsake_road_boots';

export function roadLook(s: RunState, o: OutingState, spot: string): string | undefined {
  const r = o.road;
  const mile = MILES.find(m => m[1] === spot);
  if (mile) return r.miles.includes(mile[0]) ? undefined : `ou_mile_${mile[0]}`;
  if (spot === 'waystation') {
    if (r.miles.length === MILES.length && !r.cache) return 'ou_cache';
    return r.cart === 3 && r.gift !== s.clock.turn ? `ou_left_${seasonName(s)}` : undefined;
  }
  if (spot === 'broken_cart') return r.cart === 0 ? 'ou_cart_broken' : r.cart === 2 ? 'ou_cart_mend' : r.cart === 3 ? 'ou_cart_after' : undefined;
  if (spot === 'stream_ford') return r.cart === 1 ? 'ou_cart_stone' : undefined;
  return spot === 'road_lookout' && !r.view ? 'ou_lookout' : undefined;
}
