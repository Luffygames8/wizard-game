/**
 * The little one let into the den: once the den is handed on they can be seen there, and two seasons later they have a trouble of their own.
 * Nothing here unless they were let in. Words in src/data/outings/little.content.ts.
 */
import { calendar, type RunState } from '../../core';
import type { OutingState } from './state';

export const BY_DEN = [[30, 40], [30, 35]] as const;   // never in the one-wide way down to the water (standing.test.ts)
export const littleOpen = (s: RunState, o: OutingState) => {
  const d = o.den, since = d.done ?? d.gift;
  return d.step === 6 && !!d.let && !d.little && since !== undefined && s.clock.turn >= since + 2;
};
export const littleLook = (s: RunState, o: OutingState, spot: string) => (spot === 'den' && littleOpen(s, o) ? 'ou_den_little' : undefined);
export function littleStanding(s: RunState, o: OutingState): { at: typeof BY_DEN; id: string } | undefined {
  const id = o.den.littleId, h = calendar(s).hour;
  return id && s.npcs[id]?.alive && h >= 13 && h < 19 ? { at: BY_DEN, id } : undefined;
}
