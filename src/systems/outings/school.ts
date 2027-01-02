/**
 * The one who stays behind (words in data/outings/school.table.ts). New Life, grown. One child a season, late in the afternoon. The afternoons are this
 * hero's own (`outing:heard:school_*`); what the child grew into belongs to the town (`school:*`), so a successor meets the grown one too. No dice.
 */
import { ageYears, calendar, COMING_OF_AGE, isOpeningLife, tracks, withDerivedRng, type RunState } from '../../core';
import { CHILDREN, GROWN, LESSONS_IN, type Child, type Lesson } from '../../data/outings/school.table';
import { generateNpc } from '../social/npcs';
import type { Opportunity } from './types';

/** free floor by the wall; the second tile is for when the hero is on the first */
export const SCHOOL_AT = [[8, 3], [8, 2]] as const;
/** seasons between the last afternoon and coming back grown */
export const GROWN_AFTER = 28;
const AWAY = 'aldermere';
const DONE = (k: string) => `school:${k}`, DONE_AT = (k: string) => `school:${k}:at`, SEEN = (k: string) => `school:${k}:back`;
const H = (k: string) => `outing:heard:school_${k}`, H_AT = (k: string) => `outing:heard:school_at_${k}`;
const may = (s: RunState) => isOpeningLife(s) && ageYears(s) >= COMING_OF_AGE;
const mix = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0; };
const taken = (s: RunState, key: string) => (typeof s.flags[H(key)] === 'string' ? (s.flags[H(key)] as string).split(',') : []) as Lesson[];
const due = (s: RunState, c: Child) => !!s.flags[DONE(c.key)] && !s.flags[SEEN(c.key)] && s.clock.turn >= Number(s.flags[DONE_AT(c.key)] ?? 0) + GROWN_AFTER;
const here = (s: RunState) => CHILDREN.find(c => c.key === s.flags['school:cur']);
const idOf = (s: RunState, key: string) => s.flags[`school:id:${key}`] as string | undefined;

const SYSTEMS: Partial<Record<Lesson, readonly string[]>> = { wonder: ['magic'], strength: ['martial'], creatures: ['bond'], hands: ['smithing', 'alchemy'] };
/** can this hero show that? listening needs nothing */
export const knows = (s: RunState, l: Lesson) => !SYSTEMS[l] || Object.entries(tracks(s)).some(([k, t]) => t.rank > 0 && (SYSTEMS[l]!.includes(t.system) || SYSTEMS[l]!.includes(k)));

/** Season hook: who is still at their desk this season. A grown one come to visit goes first. */
export function stayBehind(s: RunState) {
  if (s.status !== 'active' || !may(s) || !s.sys.outings) return;
  const before = here(s), old = before && idOf(s, before.key);
  if (old && s.npcs[old]?.location === 'millbrook') s.npcs[old].location = AWAY;
  delete s.flags['school:cur'];
  const order = [...CHILDREN].sort((a, b) => mix(`${s.seed}:school:${a.key}`) - mix(`${s.seed}:school:${b.key}`));
  const from = order.findIndex(c => c.key === (before?.key ?? s.flags['school:last']));
  const round = order.map((_, i) => order[(from + 1 + i) % order.length]);
  const c = round.find(x => due(s, x)) ?? round.find(x => x !== before && !s.flags[DONE(x.key)]) ?? (before && !s.flags[DONE(before.key)] ? before : undefined);
  if (!c) return;
  let id = idOf(s, c.key);
  if (!id || !s.npcs[id]?.alive) {
    id = withDerivedRng(s, `school:${c.key}:${s.clock.turn}`, () => { const n = generateNpc(s, { location: 'millbrook', age: 10 }); n.name = c.name; n.class = undefined; n.role = 'child'; n.young = !s.flags[DONE(c.key)]; return n.id; });
    s.flags[`school:id:${c.key}`] = id;
  }
  const n = s.npcs[id];
  if (s.flags[DONE(c.key)]) { n.young = false; n.role = 'traveler'; }
  n.location = 'millbrook'; s.flags['school:cur'] = s.flags['school:last'] = c.key;
}

const present = (s: RunState) => { const c = here(s), id = c && idOf(s, c.key); return c && id && may(s) && s.npcs[id]?.alive && s.npcs[id].location === 'millbrook' ? { c, id } : undefined; };
export function schoolStanding(s: RunState): { at: typeof SCHOOL_AT; id: string } | undefined {
  const w = present(s), h = calendar(s).hour;
  return w && h >= 15 && h < 19 ? { at: SCHOOL_AT, id: w.id } : undefined;
}
/** the scene waiting with this child, if any: a lesson (one a season), or what they made of themselves */
function sceneOf(s: RunState, c: Child): string | undefined {
  if (s.flags[DONE(c.key)]) return due(s, c) ? `ou_school_${c.key}_${taken(s, c.key).length ? `grown_${s.flags[DONE(c.key)]}` : 'heir'}` : undefined;
  return s.flags[H_AT(c.key)] === s.clock.turn ? undefined : `ou_school_${c.key}_${taken(s, c.key).length + 1}`;
}
export function schoolAsks(s: RunState, npc: string): { id: string; label: string; scene: string }[] {
  const w = present(s); const scene = w && w.id === npc ? sceneOf(s, w.c) : undefined;
  return scene ? [{ id: `school_${w!.c.key}`, label: s.flags[DONE(w!.c.key)] ? 'Greet them' : 'Ask what is keeping them', scene }] : [];
}
export const schoolTalk = (s: RunState, npc: string) => (present(s)?.id === npc ? 'ou_school_talk' : undefined);

export function schoolRow(s: RunState): Omit<Opportunity, 'place' | 'person'> | undefined {
  const w = present(s);
  if (!w || !sceneOf(s, w.c) || !CHILDREN.some(c => s.flags[H(c.key)] || s.flags[DONE(c.key)])) return undefined;
  const now = !!schoolStanding(s);
  return { id: 'school', kind: 'errand', title: s.flags[DONE(w.c.key)] ? `${w.c.name} is visiting` : `${w.c.name} stays behind`, reward: 'What they make of it', where: 'The schoolroom, late afternoon',
    state: now ? 'open' : 'active', hint: now ? 'Still at their desk' : 'There from three until seven',
    ...(now && s.location === 'millbrook' ? { lead: `${w.c.name} is still at school`, at: { map: 'millbrook_school', mark: 'teacher' } } : {}) };
}

export interface SchoolKit { warm: (npc: string) => void; grow: (n: number) => void; gift: (g: 'potion' | 'silverleaf' | 'gold' | 'pearl' | 'practice') => void }
export function schoolStep(s: RunState, key: string, what: string | undefined, kit: SchoolKit) {
  const w = present(s); if (!w || w.c.key !== key || !what) return;
  if (what === 'grown' || what === 'heir') {
    const mine = taken(s, key).length > 0;
    if (!due(s, w.c) || mine !== (what === 'grown')) return;
    s.flags[SEEN(key)] = true; kit.warm(w.id); kit.gift(mine ? GROWN[s.flags[DONE(key)] as Lesson].gift : 'silverleaf'); if (mine) kit.grow(60);
    return;
  }
  const l = what as Lesson, had = taken(s, key);
  if (!LESSONS_IN.includes(l) || !knows(s, l) || s.flags[DONE(key)] || s.flags[H_AT(key)] === s.clock.turn || had.length >= 3) return;
  const all = [...had, l];
  s.flags[H(key)] = all.join(','); s.flags[H_AT(key)] = s.clock.turn; kit.warm(w.id); kit.grow(25);
  if (all.length === 3) {
    // what they were shown most; if all differ, the last thing is the one that stuck
    const count = (x: Lesson) => all.filter(y => y === x).length;
    s.flags[DONE(key)] = [...all].reverse().sort((a, b) => count(b) - count(a))[0]; s.flags[DONE_AT(key)] = s.clock.turn;
  }
}
