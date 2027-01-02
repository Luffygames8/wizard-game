/**
 * How you have treated the townspeople decides what they do (words in data/outings/trust.table.ts). Someone who trusts you (standing, and help actually
 * given) offers something once; someone you have wronged has it out with you instead, and can be put right. Kept in `outing:heard:*` flags, so a
 * successor starts clean.
 */
import { ageYears, COMING_OF_AGE, isOpeningLife, log, type RunState } from '../../core';
import { TIES, type Tie } from '../../data/outings/trust.table';
import type { OutingState } from './state';

export const TRUST_AT = 30, COOL_AT = -5;
/** someone you told you would do it again takes longer to let you in */
export const TRUST_AT_STOOD = 50;
export const trustFlag = (key: Tie['key']) => `outing:heard:trust_${key}`;
export const mendFlag = (key: Tie['key']) => `outing:heard:mend_${key}`;

/** a deed that stands against you with this person, until put right */
function wronged(s: RunState, o: OutingState, t: Tie): boolean {
  if ((s.relations[t.npc]?.value ?? 0) <= COOL_AT) return true;
  return t.key === 'wren' && (o.otter?.pick === 'flush' || o.sit?.done.bridge2?.pick === 'beech');
}
/** help actually given: a high number from gifts and greetings alone is not trust */
const helpedBy = (s: RunState, o: OutingState, key: Tie['key']) => !!s.flags[`outing:helped:${key}`]
  || (key === 'odo' ? o.round.n >= 3 : key === 'wren' ? o.basket.n >= 3 : key === 'bramble' ? o.wander.stage === 3 : o.grown.work.n >= 2);

export function standingWith(s: RunState, o: OutingState, t: Tie): 'warm' | 'cool' | undefined {
  if (!isOpeningLife(s) || ageYears(s) < COMING_OF_AGE || !s.npcs[t.npc]?.alive) return undefined;
  if (wronged(s, o, t) && !s.flags[mendFlag(t.key)]) return 'cool';
  const bar = s.flags[mendFlag(t.key)] === 'stand' ? TRUST_AT_STOOD : TRUST_AT;
  return !s.flags[trustFlag(t.key)] && (s.relations[t.npc]?.value ?? 0) >= bar && helpedBy(s, o, t.key) ? 'warm' : undefined;
}
export const trustDue = (s: RunState, o: OutingState) => TIES.flatMap(t => { const side = standingWith(s, o, t); return side ? [{ tie: t, side }] : []; });
/** who will turn out to help with a public work: those who have let you in */
export const backers = (s: RunState) => TIES.filter(t => s.flags[trustFlag(t.key)] && s.npcs[t.npc]?.alive && s.npcs[t.npc].location === 'millbrook');

/** say once that someone has something for you (or against you) */
export function tellTrust(s: RunState, o: OutingState) {
  if (s.status !== 'active' || s.location !== 'millbrook') return;
  for (const { tie, side } of trustDue(s, o)) {
    const flag = `outing:heard:told_${tie.key}`; if (s.flags[flag] === side) continue;
    s.flags[flag] = side; const name = s.npcs[tie.npc].name;
    log(s, side === 'warm' ? `${name} has something to ask you, when you are by.` : `${name} is short with you, and it will not mend by itself.`, 'info');
  }
}
