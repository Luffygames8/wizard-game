/**
 * After the cart: Henna stops on the way back and asks what the road should be to them. The choice changes who and what is at the waystation, and pays
 * off the next season. Once a life; a save with the cart already mended is simply asked at the next visit. Words in src/data/outings/henna.content.ts.
 */
import { calendar, type RunState } from '../../core';
import type { OutingState } from './state';
import type { Opportunity } from './types';

/** where Henna waits when the waystation is a halt: a tile, and another if the hero is on it */
/** where she stops: never a tile that is the only way past (standing.test.ts) */
export const HALT = [[31, 7], [30, 7]] as const;
const due = (s: RunState, o: OutingState) => !!o.carter && !o.carter.done && s.clock.turn > o.carter.at;

export function hennaLook(s: RunState, o: OutingState, spot: string): string | undefined {
  if (spot === 'broken_cart' && o.road.cart === 3 && !o.carter) return 'ou_henna_ask';
  return spot === 'waystation' && due(s, o) ? `ou_henna_${o.carter!.pick}` : undefined;
}

/** Henna herself, by day, for as long as the waystation is a halt. */
export function hennaStanding(s: RunState, o: OutingState): { at: typeof HALT; id: string } | undefined {
  const c = o.carter, h = calendar(s).hour;
  return c?.pick === 'stop' && c.id && s.npcs[c.id]?.alive && h >= 8 && h < 19 ? { at: HALT, id: c.id } : undefined;
}

/** The row for what follows the cart. None until the cart is mended. */
export function hennaRow(s: RunState, o: OutingState): Omit<Opportunity, 'place'> | undefined {
  if (o.road.cart !== 3) return undefined;
  const inTown = s.location === 'millbrook', c = o.carter, mark = (m: string) => ({ map: 'millbrook_road', mark: m });
  const base = { id: 'road_cart', kind: 'errand' as const, title: 'The carter on the east road', reward: 'Your say in what the road is for' };
  if (!c) return { ...base, where: 'The cart on the east road', state: 'open', hint: 'Someone is checking your wedge', ...(inTown ? { lead: 'A carter has stopped on the east road', at: mark('broken_cart') } : {}) };
  if (due(s, o)) return { ...base, where: 'The waystation on the east road', state: 'open', hint: 'See what came of it', ...(inTown ? { lead: c.pick === 'town' ? 'Henna will have a tally for you' : 'Something is waiting at the waystation', at: mark('waystation') } : {}) };
  if (c.done) return { ...base, title: 'Left at the waystation', reward: 'A small something, once a season', where: 'The waystation on the east road', state: o.road.gift === s.clock.turn ? 'waiting' : 'open', hint: o.road.gift === s.clock.turn ? 'Nothing more this season' : 'Look on the hearth' };
  return { ...base, where: 'The waystation on the east road', state: 'waiting', hint: 'Settled for now', later: c.pick === 'fee' ? 'The hearth may be cold next season' : 'Look in at the waystation next season' };
}
