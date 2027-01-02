/**
 * A long life's weighty matters (words in data/outings/late.table.ts). One at a time, each once, each only where the hero's own history gives it a root.
 * The first from fifty; after each is answered the next waits longer the older the hero is, so a very long life thins out instead of filling up.
 * Nothing expires: one left unanswered simply waits. Kept in `outing:heard:*` flags, so a successor starts clean.
 */
import { ageYears, isOpeningLife, log, npcAge, type RunState } from '../../core';
import { LATE, type Late } from '../../data/outings/late.table';
import type { OutingState } from './state';

export const LATE_FROM = 50;
export const lateGap = (age: number) => (age < 80 ? 5 : age < 130 ? 9 : 16);
export const lateFlag = (id: string) => `outing:heard:late_${id}`;
const CUR = 'outing:heard:late_cur', NEXT = 'outing:heard:late_next';
const BY: Record<Late['by'], string> = { odo: 'hl_miller_odo', hollis: 'hl_reeve_hollis', wren: 'hl_herbalist_wren', bramble: 'hl_tamer_bramble' };

const pupils = (s: RunState) => Object.values(s.npcs).filter(n => n.alive && n.mentor === 'hero' && !(s.sys.social as { appr?: Record<string, { defected?: boolean }> } | undefined)?.appr?.[n.id]?.defected);
const has = (s: RunState, ...flags: string[]) => flags.some(f => !!s.flags[f]);
/** what in the hero's own history each matter grows from */
/** the youngest age each may come at, so a long life does not spend them all before eighty */
const FROM: Record<string, number> = { firstone: 60, seed: 65, ledger: 80, memoir: 70, marker: 100, elders: 125, round: 150, tree: 175, stay: 190 };
const ROOT: Record<string, (s: RunState, o: OutingState) => boolean> = {
  bridge: s => has(s, 'outing:work:bridge'),
  schoolname: s => has(s, 'outing:work:school'),
  toll: s => s.flags['outing:sit:bridge'] === 'toll',
  leave: s => pupils(s).some(n => npcAge(s, n) >= 20),
  return: s => s.flags[lateFlag('leave')] === 'own',
  firstone: s => has(s, 'outing:heard:new_wren', 'outing:heard:new_odo', 'outing:heard:new_hollis', 'outing:heard:new_bramble'),
  ledger: (s, o) => has(s, 'outing:heard:chair') || s.flags['outing:heard:trust_hollis'] === 'debts' || o.grown.work.n >= 6,
  seed: (s, o) => has(s, 'outing:heard:trust_wren') || o.basket.n >= 6,
  memoir: () => true,
  reader: s => has(s, lateFlag('memoir')),
  marker: (s, o) => has(s, 'town:own') || Object.keys(o.roles?.cases ?? {}).length >= 8,
  round: (_s, o) => o.round.n >= 1 || o.town.seen.length >= 1,
  // the oldest matters need only a life the town has been part of
  elders: s => has(s, 'outing:heard:new_wren', 'outing:heard:new_odo', 'outing:heard:new_hollis', 'outing:heard:new_bramble'),
  tree: s => LATE.some(m => s.flags[lateFlag(m.id)]),
  stay: s => LATE.some(m => s.flags[lateFlag(m.id)]),
};
const mix = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0; };
/** someone to bring it: whoever it belongs to, or the Reeve */
export const bringerOf = (s: RunState, m: Late) => [BY[m.by], BY.hollis].find(id => s.npcs[id]?.alive && s.npcs[id].location === 'millbrook');

export function lateDue(s: RunState): Late | undefined {
  const m = LATE.find(x => x.id === s.flags[CUR]);
  return m && !s.flags[lateFlag(m.id)] && bringerOf(s, m) ? m : undefined;
}
export function lateAnswered(s: RunState, id: string, way: string) {
  s.flags[lateFlag(id)] = way; delete s.flags[CUR];
  s.flags[NEXT] = s.clock.turn + lateGap(ageYears(s)) * 4;
}
/** Season hook: put the next one forward when its time has come. */
export function pickLate(s: RunState, o: OutingState) {
  if (s.status !== 'active' || !s.sys.outings || !isOpeningLife(s) || ageYears(s) < LATE_FROM || lateDue(s) || s.clock.turn < Number(s.flags[NEXT] ?? 0)) return;
  // one that follows from an earlier answer comes before a new one; among the rest, the draw is fixed by the seed
  const open = LATE.filter(m => !s.flags[lateFlag(m.id)] && ageYears(s) >= (FROM[m.id] ?? LATE_FROM) && ROOT[m.id](s, o) && bringerOf(s, m))
    .sort((a, b) => Number(['return', 'reader'].includes(b.id)) - Number(['return', 'reader'].includes(a.id)) || mix(`${s.seed}:late:${a.id}`) - mix(`${s.seed}:late:${b.id}`));
  if (!open.length) return;
  s.flags[CUR] = open[0].id;
  if (s.location === 'millbrook') log(s, `Word in Millbrook, for you in particular: ${open[0].title.toLowerCase()}.`, 'info');
}
