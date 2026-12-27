/**
 * S14: life after the academy (docs/S14_SPEC.md). Experiences of adult life follow from how a person learned their craft: a degree, a dismissal, years of their own
 * work, the people of their year. At most one comes up at a time, seasons apart, and each only once in a life. Everything is remembered under
 * `s.sys.institutions.after`, never in flags, so a successor inherits none of it. Choosing uses its own random stream: a life nothing applies to is unchanged.
 */
import { z } from 'zod';
import {
  actionInFlight, actionView, addRel, registerAcquaintance, advanceMinutes, ageYears, all, currentMode, DAY, evalCond, find, isOpeningLife, log, newCtx, registerAction, registerCapability, registerCondition,
  registerEffect, registerPostAction, registerSeasonHook, rint, startEvent, tracks, weighted, withDerivedRng, COMING_OF_AGE, type RunState,
} from '../../core';
import type { AftermathDef } from '../../data/schemas';
import { st } from './state';
import { campusDef, campusOf, person, regardFor, type Campus } from './campus';

const O = 'institutions';
export type Fate = 'rising' | 'steady' | 'struggling';
export interface After {
  v: 1;
  last?: number;
  met: Record<string, number>;
  marks: Record<string, number>;
  /** how things stood with each of the year when it went its ways */
  parted?: Record<string, { regard: number; edge: number }>;
  fate?: Record<string, Fate>;
  wrote?: Record<string, number>;
  /** somebody once taught them, person to person */
  mentored?: boolean;
}
export const HOME_ACADEMY = 'ossuary_athenaeum';
/** Ways of being taught by a person. The first two are what counts in ordinary lives, which are not to change. */
const TAUGHT = ['social_learn', 'path_seek_mentor', 'magic_mentor', 'martial_master', 'guild_train'];
const GAP = 2, BOND_REGARD = 20, BOND_EDGE = 25, WRITE_CAP = 60;
const RANKS = ['pass', 'merit', 'honours'] as const;

export const afterOf = (s: RunState): After | undefined => (st(s) as { after?: After }).after;
function ensureAfter(s: RunState): After {
  const S = st(s) as ReturnType<typeof st> & { after?: After };
  return (S.after ??= { v: 1, met: {}, marks: {} });
}

/**
 * How things stood with each of the year is taken on the day the hero leaves, before any years can wear it down; what becomes of them is drawn when the year
 * disperses, from the year itself and never from the day it is looked at. A hero who goes back is beside them again, and the parting is forgotten.
 */
export function settleYear(s: RunState) {
  const C = campusOf(s), def = campusDef(C?.academy);
  if (!C || !def) return;
  // back beside them: the parting is forgotten. Studying somewhere else changes nothing about how these people were left.
  if (st(s).academy?.id === C.academy) { const A = afterOf(s); if (A && !C.left) delete A.parted; return; }
  if (!afterOf(s)?.parted) {
    const A = ensureAfter(s);
    A.parted = {};
    for (const p of def.students) if (C.cohort[p.slot]) A.parted[p.slot] = { regard: regardFor(s, C, p.slot), edge: C.edge[p.slot] ?? 0 };
  }
  if (!C.left || afterOf(s)!.fate) return;
  const A = ensureAfter(s);
  A.fate = {};
  for (const p of def.students) {
    if (!C.cohort[p.slot]) continue;
    // those who were held close by the others tend to be helped along; nothing about how well the hero did enters into it
    const held = Object.entries(C.ties).filter(([k]) => k.split('|').includes(p.slot)).reduce((n, [, v]) => n + v, 0);
    A.fate[p.slot] = withDerivedRng(s, `after:fate:${C.academy}:${C.leaves}:${p.slot}`, () => {
      const roll = rint(s, 1, 20) + Math.max(-4, Math.min(4, Math.round(held / 40)));
      return roll >= 14 ? 'rising' : roll <= 6 ? 'struggling' : 'steady';
    });
  }
}

/** The turn school was left, or adulthood for those who never went. */
export function leftSchool(s: RunState, academy = HOME_ACADEMY): number {
  // time is counted from the school an experience belongs to; another academy attended later does not start it again
  const all_ = (s.hero.char?.education ?? []).filter(e => e.kind === 'academy' && e.toTurn !== undefined);
  const own = all_.filter(e => e.place === academy);
  const ended = (own.length ? own : all_).map(e => e.toTurn!);
  if (ended.length) return Math.max(...ended);
  const degrees = (st(s).qualifications ?? []).map(q => q.turn).filter((t): t is number => t !== undefined);
  if (degrees.length) return Math.max(...degrees);
  return s.clock.turn - Math.max(0, s.hero.ageSeasons - COMING_OF_AGE * 4);
}

const bond = (s: RunState, C: Campus, slot: string) => regardFor(s, C, slot) >= BOND_REGARD || (C.edge[slot] ?? 0) >= BOND_EDGE
  || (afterOf(s)?.parted?.[slot]?.regard ?? 0) >= BOND_REGARD || (afterOf(s)?.parted?.[slot]?.edge ?? 0) >= BOND_EDGE;

/** The classmate an entry brings in, if they can come: alive, grown, the year dispersed, and the right one (authored, or a newcomer of a later year). */
function caller(s: RunState, x: AftermathDef): string | undefined {
  const academy = x.academy ?? HOME_ACADEMY, C = campusOf(s);
  if (!C || !C.left || C.academy !== academy || !x.person) return undefined;
  const n = person(s, C, x.person);
  if (!n || n.role === 'student') return undefined;
  if ((C.cohort[x.person] !== `${academy}:${x.person}`) !== !!x.newcomer) return undefined;
  if (x.bond !== false && !bond(s, C, x.person)) return undefined;
  return n.id;
}

export function eligible(s: RunState): { x: AftermathDef; npc?: string }[] {
  const A = afterOf(s), C = campusOf(s);
  return (all('aftermath') as AftermathDef[]).flatMap(x => {
    const ev = find('event', x.event);
    if (!ev || A?.met[x.id] !== undefined || C?.seen.includes(x.event)) return [];
    // nobody who has died writes, or is met
    if (ev.npc?.id && s.npcs[ev.npc.id] && !s.npcs[ev.npc.id].alive) return [];
    const since = Math.floor((s.clock.turn - leftSchool(s, x.academy)) / 4);
    if (x.years && (since < x.years[0] || since > x.years[1])) return [];
    if (x.since) {
      const at = A?.marks[x.since.mark]; if (at === undefined) return [];
      const gone = s.clock.turn - at; if (gone < x.since.seasons[0] || gone > x.since.seasons[1]) return [];
    }
    let npc: string | undefined;
    if (x.person) { npc = caller(s, x); if (!npc) return []; }
    const ctx = newCtx({ npc });
    return evalCond(s, x.when, ctx) && evalCond(s, ev.cond, ctx) ? [{ x, npc }] : [];
  });
}

/** Whether adult life has room for something to come of the past: grown, out of school, nothing else waiting. */
export function free(s: RunState) {
  return s.status === 'active' && !s.pending && !s.queue.length && !s.victoryChoice && !st(s).academy && ageYears(s) >= COMING_OF_AGE
    && !(isOpeningLife(s) && !s.flags['grown:marked']) && currentMode(s).id === 'world';
}

export function seasonOfAfter(s: RunState) {
  settleYear(s);
  if (!free(s)) return;
  const last = afterOf(s)?.last;
  if (last !== undefined && s.clock.turn - last < GAP) return;
  const pool = eligible(s);
  if (!pool.length) return;
  const next = withDerivedRng(s, `after:${s.clock.turn}`, () => (rint(s, 0, 1) ? weighted(s, pool, p => p.x.weight ?? 1) : undefined));
  if (!next) return;
  const A = ensureAfter(s);
  A.met[next.x.id] = s.clock.turn; A.last = s.clock.turn;
  campusOf(s)?.seen.push(next.x.event);
  startEvent(s, next.x.event, next.npc);
}

export function installAlumni() {
  registerSeasonHook('institutions:after', 970, seasonOfAfter);

  registerEffect('aftermark', (s, e) => { ensureAfter(s).marks[e.id] = s.clock.turn; }, { owner: O, schema: z.object({ op: z.literal('aftermark'), id: z.string() }).strict() });

  registerCondition('alumnus', (s, a: { academy?: string; how?: string; rank?: (typeof RANKS)[number]; path?: string }) => {
    const S = st(s), is = (id: string) => a.academy === undefined || a.academy === id;
    const degree = S.graduated.some(is), expelled = !degree && S.expelled.some(is), withdrew = !degree && !expelled && S.dropouts.some(is);
    const how = a.how ?? 'any';
    if (!(how === 'degree' ? degree : how === 'expelled' ? expelled : how === 'withdrew' ? withdrew : degree || expelled || withdrew)) return false;
    if (a.rank && !(S.qualifications ?? []).some(q => is(q.academy) && RANKS.indexOf(q.rank as never) >= RANKS.indexOf(a.rank!))) return false;
    const C = campusOf(s);
    return !a.path || (!!C && is(C.academy) && C.path === a.path);
  }, { owner: O, schema: z.object({ academy: z.string().optional(), how: z.enum(['degree', 'expelled', 'withdrew', 'any']).optional(), rank: z.enum(RANKS).optional(), path: z.string().optional() }).strict() });
  registerCondition('neverSchooled', (s, a: boolean) => {
    const S = st(s);
    // (a successor who once sat in an Athenaeum year did attend it, whatever the records of their new life say)
    const satThere = s.runId.split('~').slice(1).some(id => id.startsWith(`${HOME_ACADEMY}:`));
    return (!satThere && !S.academy && !S.graduated.length && !S.expelled.length && !S.dropouts.length && !(s.hero.char?.education ?? []).some(e => e.kind === 'academy')) === a;
  }, { owner: O, schema: z.boolean() });
  registerCondition('familySchooled', (s, a: boolean) => (!!s.flags.successor_of && !!s.flags[`family:graduated:${HOME_ACADEMY}`]) === a, { owner: O, schema: z.boolean() });
  // what somebody can demonstrably do, whoever taught them: any track of a discipline at a rank
  registerCondition('mastery', (s, a: { system?: string; min: number }) => Object.values(tracks(s)).some(t => (!a.system || t.system === a.system) && t.rank >= a.min),
    { owner: O, schema: z.object({ system: z.string().optional(), min: z.number().int().positive() }).strict() });
  // the newer experiences belong to opening-test lives only: ordinary lives are not to change
  registerCondition('openingLife', (s, a: boolean) => isOpeningLife(s) === a, { owner: O, schema: z.boolean() });
  registerCondition('mentored', (s, a: boolean) => (!!afterOf(s)?.mentored || (isOpeningLife(s) && !!s.flags.successor_of)) === a, { owner: O, schema: z.boolean() });
  registerPostAction('institutions:parting', settleYear);
  // the people of the hero's year, once their ways have parted: history that others may build on (S16)
  registerAcquaintance(O, s => {
    const C = campusOf(s);
    if (!C?.left) return [];
    return Object.keys(C.cohort).sort().filter(slot => regardFor(s, C, slot) >= 25 && person(s, C, slot)).map(slot => ({ npc: C.cohort[slot], how: 'classmate' }));
  });
  registerPostAction('institutions:mentored', s => { const id = actionInFlight()?.id; if (id && (isOpeningLife(s) ? TAUGHT : TAUGHT.slice(0, 2)).includes(id)) ensureAfter(s).mentored = true; });
  registerCondition('campusParted', (s, a: { slot: string; min?: number; max?: number }) => {
    const p = afterOf(s)?.parted?.[a.slot]; return !!p && p.regard >= (a.min ?? -100) && p.regard <= (a.max ?? 100);
  }, { owner: O, schema: z.object({ slot: z.string(), min: z.number().optional(), max: z.number().optional() }).strict() });
  registerCondition('campusFate', (s, a: { slot: string; is: Fate }) => afterOf(s)?.fate?.[a.slot] === a.is,
    { owner: O, schema: z.object({ slot: z.string(), is: z.enum(['rising', 'steady', 'struggling']) }).strict() });

  // what school gave is one way among others to do a piece of work
  registerCapability('craft', (s, c: { craft: string }) => {
    const C = campusOf(s); if (C?.crafts[c.craft] === undefined) return [];
    return [{ id: `craft:${c.craft}`, label: campusDef(C.academy)?.crafts.find(x => x.id === c.craft)?.name ?? c.craft, system: O, bonus: 3 }];
  });
  registerCapability('degree', (s, c: { degree: string; minRank?: (typeof RANKS)[number] }) => (st(s).qualifications ?? [])
    .filter(q => (c.degree === '*' || q.academy === c.degree) && RANKS.indexOf(q.rank as never) >= RANKS.indexOf(c.minRank ?? 'pass'))
    .map(q => ({ id: `degree:${q.academy}`, label: `${find('academy', q.academy)?.name ?? q.academy}: ${q.rank}`, system: O, bonus: 1 + Math.max(0, RANKS.indexOf(q.rank as never)) })));

  // ---------------------------------------------------------------- writing to someone from your year
  const writable = (s: RunState, slot: string) => {
    const C = campusOf(s); if (!C?.left || st(s).academy) return undefined;
    const n = person(s, C, slot);
    return n && n.role !== 'student' ? { C, n } : undefined;
  };
  registerAction<{ slot: string }>({
    id: 'alumni_write', name: 'Write to someone from your year', category: 'social', unlisted: true, slots: 0, minutes: () => 0,
    available: (s, p) => {
      if (!p?.slot) return 'hidden';
      if (!writable(s, p.slot)) return 'hidden';
      const at = afterOf(s)?.wrote?.[p.slot];
      return at !== undefined && s.clock.turn - at < 4 ? 'You wrote this year' : true;
    },
    run: (s, p) => {
      const { n } = writable(s, p.slot)!;
      settleYear(s);
      const A = ensureAfter(s);
      (A.wrote ??= {})[p.slot] = s.clock.turn;
      const now = s.relations[n.id]?.value ?? 0;
      if (now < WRITE_CAP) addRel(s, n.id, Math.min(3, WRITE_CAP - now));
      advanceMinutes(s, DAY);
      if (!s.npcs[n.id]?.alive || s.status !== 'active') return { ok: true, msg: 'The letter goes. No answer comes back.' };
      const fate = A.fate?.[p.slot] ?? 'steady';
      const answer = now < -10 ? `${n.name} does not answer.`
        : fate === 'rising' ? `${n.name} answers briefly and well: busy, and doing better than either of you expected.`
        : fate === 'struggling' ? `${n.name} answers at length. Things have not gone as they meant them to.`
        : `${n.name} answers with the small news of an ordinary year.`;
      log(s, answer, 'info');
      return { ok: true, msg: answer };
    },
  });
}

/** Lines for the Year page once the year has gone its ways. Reading changes nothing. */
export function afterLine(s: RunState, slot: string): { line?: string; write?: true | string } {
  const C = campusOf(s); if (!C?.left) return {};
  const fate = afterOf(s)?.fate?.[slot];
  const line = fate === 'rising' ? 'Doing well.' : fate === 'struggling' ? 'Having a hard time of it.' : undefined;
  const v = actionView(s, 'alumni_write', { slot });
  return { line, write: v.ok ? true : v.why && v.why !== 'hidden' ? v.why : undefined };
}
