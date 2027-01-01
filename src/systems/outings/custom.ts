/**
 * Yearly town customs (src/data/outings/custom.table.ts). A matter that has ended (flag `outing:sit:<key>`, whoever ended it) leaves one occasion a year in
 * its season. A missed year costs nothing and skips nothing: the next one attended is the next one told. State: `s.sys.outings.custom` (additive).
 */
import { hash, seasonName, type RunState } from '../../core';
import { AFTERWARDS } from '../../data/outings/custom.after';
import { CUSTOMS, type Custom } from '../../data/outings/custom.table';
import type { OutingState } from './state';

/** seasons between occasions: a year, then every third year once the four tellings have been heard */
const wait = (n: number) => (n >= 4 ? 12 : 4);
export const customBy = (key: string) => CUSTOMS.find(u => u.key === key);
const here = (s: RunState, id: string) => !!s.npcs[id]?.alive && s.npcs[id].location === 'millbrook';

/** times attended after which there are no new words */
export const HAND_ON_AT = 7;
/** Which telling comes next: the four in order, then the last three round again (their openings answer the choice made before). */
export const yearOf = (n: number) => (n < 4 ? n : 1 + ((n - 1) % 3));

/** The scene this custom would open if it has its turn, ignoring the others due. */
function dueScene(s: RunState, o: OutingState, u: Custom): string | undefined {
  const ending = s.flags[`outing:sit:${u.key}`];
  if (o.custom?.[u.key]?.end === 'given') return undefined;
  if (typeof ending !== 'string' || seasonName(s) !== u.season || !here(s, u.who)) return undefined;
  const st = o.custom?.[u.key], over = o.sit?.done[`${u.key}3`]?.at;
  if (st ? s.clock.turn < st.at + wait(st.n) : over !== undefined && s.clock.turn <= over) return undefined;
  const year = yearOf(st?.n ?? 0), opening = st ? st.pick : ending;
  if (!(opening in u.years[year].openings)) return undefined;
  // an ending with no record of one's own was a predecessor's (D21)
  const times = st?.n ?? 0;
  // nothing new left to say: ask, once, whether to hand it on
  if (times >= HAND_ON_AT && !st!.end) return `ou_custom_${u.key}_handon`;
  if (times >= 4 && times - 4 < (u.later?.length ?? 0)) return `ou_custom_${u.key}_later_${times - 4}`;
  return `ou_custom_${u.key}_${year}_${!st && over === undefined ? 'before_' : ''}${opening}`;
}
/** One custom a season: among those due, each year draws the turn afresh (from the life's seed, so a reload agrees), so one left alone never crowds out the rest and none is lost. */
export function customScene(s: RunState, o: OutingState, u: Custom): string | undefined {
  const due = CUSTOMS.filter(x => dueScene(s, o, x));
  const year = Math.floor(s.clock.turn / 4), draw = (x: Custom) => hash(`${s.seed}:custom:${x.key}:${year}`);
  // every other year the least often attended goes first, so none waits long for its turn; in between it is the draw alone
  const often = (x: Custom) => (year % 2 ? 0 : o.custom?.[x.key]?.n ?? 0);
  return due.sort((a, b) => often(a) - often(b) || draw(a) - draw(b))[0] === u ? dueScene(s, o, u) : undefined;
}
export const customLook = (s: RunState, o: OutingState, spot: string) => CUSTOMS.filter(u => u.mark === spot).map(u => customScene(s, o, u)).find(Boolean);

/** Who a choice pleases: the person it touches, or whoever keeps the custom. */
export const pleased = (u: Custom, pick: string) => AFTERWARDS[u.key]?.[pick]?.[0] ?? u.who;

/** What this person has to say about something chosen at a custom within the year, if they have not said it yet. */
export function customSaid(s: RunState, o: OutingState, npc: string): string | undefined {
  for (const u of CUSTOMS) {
    const st = o.custom?.[u.key]; if (!st || s.clock.turn - st.at >= 4) continue;
    if (AFTERWARDS[u.key]?.[st.pick]?.[0] === npc && s.flags[`outing:heard:${u.key}`] !== st.at) return `sp_custom_${u.key}_${st.pick}`;
  }
  return undefined;
}
