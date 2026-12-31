/**
 * Yearly town customs (src/data/outings/custom.table.ts). A matter that has ended (flag `outing:sit:<key>`, whoever ended it) leaves one occasion a year in
 * its season. A missed year costs nothing and skips nothing: the next one attended is the next one told. State: `s.sys.outings.custom` (additive).
 */
import { seasonName, type RunState } from '../../core';
import { CUSTOMS, type Custom } from '../../data/outings/custom.table';
import type { OutingState } from './state';

/** seasons between occasions: a year, then every third year once the four tellings have been heard */
const wait = (n: number) => (n >= 4 ? 12 : 4);
export const customBy = (key: string) => CUSTOMS.find(u => u.key === key);
const here = (s: RunState, id: string) => !!s.npcs[id]?.alive && s.npcs[id].location === 'millbrook';

/** Which telling comes next: the four in order, then the last three round again (their openings answer the choice made before). */
export const yearOf = (n: number) => (n < 4 ? n : 1 + ((n - 1) % 3));

/** The scene this custom would open now, if it is due. */
export function customScene(s: RunState, o: OutingState, u: Custom): string | undefined {
  const ending = s.flags[`outing:sit:${u.key}`];
  if (typeof ending !== 'string' || seasonName(s) !== u.season || !here(s, u.who)) return undefined;
  const st = o.custom?.[u.key], over = o.sit?.done[`${u.key}3`]?.at;
  if (st ? s.clock.turn < st.at + wait(st.n) : over !== undefined && s.clock.turn <= over) return undefined;
  const year = yearOf(st?.n ?? 0), opening = st ? st.pick : ending;
  if (!(opening in u.years[year].openings)) return undefined;
  // an ending with no record of one's own was a predecessor's (D21)
  return `ou_custom_${u.key}_${year}_${!st && over === undefined ? 'before_' : ''}${opening}`;
}
export const customLook = (s: RunState, o: OutingState, spot: string) => CUSTOMS.filter(u => u.mark === spot).map(u => customScene(s, o, u)).find(Boolean);
