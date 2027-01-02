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
  // a low number they brought about themselves (a betrayal) is not the hero's wrong to put right
  const rel = s.relations[t.npc];
  if ((rel?.value ?? 0) <= COOL_AT && !rel?.tags.includes('betrayed')) return true;
  return (DEEDS[t.key] ?? []).some(([beat, pick]) => o.sit?.done[beat]?.pick === pick) || (t.key === 'wren' && o.otter?.pick === 'flush');
}
/** choices in the town's matters that a person holds against you (data/outings/sit.table.ts) */
const DEEDS: Record<Tie['key'], readonly (readonly [string, string])[]> = {
  odo: [['water2', 'sign']], hollis: [['water2', 'sign']], wren: [['bridge2', 'beech']], bramble: [['eyes1', 'wren']] };
/** someone who is having it out with you keeps back what they would have given freely, until it is settled */
export function coolWith(s: RunState, o: OutingState, key: Tie['key']) { return standingWith(s, o, TIES.find(t => t.key === key)!) === 'cool'; }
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

export const PUPILS = ['nan', 'joss', 'aldous', 'hazel'] as const;
const grownNew = (s: RunState) => isOpeningLife(s) && ageYears(s) >= COMING_OF_AGE;
export const HOLLIS_ID = 'hl_reeve_hollis';
/** someone whose lessons were seen through has something for their pupil: which way was learnt decides what */
export function pupilDue(s: RunState, o: OutingState): { key: (typeof PUPILS)[number]; npc: string; way: string }[] {
  if (!grownNew(s)) return [];
  return PUPILS.flatMap(key => {
    const npc = s.flags[`folk:${key}`], t = o.train?.[key];
    return typeof npc === 'string' && s.npcs[npc]?.alive && t && t.n >= 3 && !s.flags[`outing:heard:pupil_${key}`] ? [{ key, npc, way: t.way }] : [];
  });
}
/** Hollis retiring, and how that falls on you: `undefined` until it happens or once answered */
export function retireDue(s: RunState, o: OutingState): 'trusted' | 'plain' | 'cool' | undefined {
  const n = s.npcs[HOLLIS_ID];
  if (!grownNew(s) || !n?.alive || n.role !== 'retired' || s.flags['outing:heard:retire']) return undefined;
  const tie = TIES.find(t => t.key === 'hollis')!;
  if (standingWith(s, o, tie) === 'cool' || s.flags[mendFlag('hollis')] === 'stand') return 'cool';
  return s.flags[trustFlag('hollis')] || standingWith(s, o, tie) === 'warm' ? 'trusted' : 'plain';
}
/** say once that someone has something for you (or against you) */
export function tellTrust(s: RunState, o: OutingState) {
  if (s.status !== 'active' || s.location !== 'millbrook') return;
  if (s.npcs[HOLLIS_ID]?.role === 'retired' && grownNew(s) && !s.flags['outing:heard:retire_told']) {
    s.flags['outing:heard:retire_told'] = true;
    log(s, `${s.npcs[HOLLIS_ID].name} has handed in notice. Nobody will take the seal, so the town still finds her at the same table, retired and holding it.`, 'info');
  }
  for (const p of pupilDue(s, o)) {
    if (s.flags[`outing:heard:told_${p.key}`]) continue;
    s.flags[`outing:heard:told_${p.key}`] = true; log(s, `${s.npcs[p.npc].name} has something put by for the one they taught.`, 'info');
  }
  for (const { tie, side } of trustDue(s, o)) {
    const flag = `outing:heard:told_${tie.key}`; if (s.flags[flag] === side) continue;
    s.flags[flag] = side; const name = s.npcs[tie.npc].name;
    log(s, side === 'warm' ? `${name} has something to ask you, when you are by.` : `${name} is short with you, and it will not mend by itself.`, 'info');
  }
}
