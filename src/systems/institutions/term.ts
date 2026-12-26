/**
 * S13: the term (docs/S13_SPEC.md §3, §10). The player plans two courses and one pursuit; the season then passes in stretches, stopping at every scene that needs a
 * decision, and ends with a played examination for each course. Nothing is ever answered for them, and a reload goes on from the same stop.
 */
import { z } from 'zod';
import {
  addRel, advanceMinutes, applyEffects, calendar, capped, DAY, evalCond, find, gainCharXp, gainXp, log, newCtx, openTrack, pumpQueue, recordAccomplishment, registerAction,
  registerActionOptions, registerCondition, registerEffect, registerModProvider, registerSeasonHook, rint, SEASON_MINUTES, startEvent, weighted, withDerivedRng,
  withoutProof, type RunState,
} from '../../core';
import type { CampusDef } from '../../data/schemas';
import { st, meter, type Enrollment } from './state';
import { faculty, inTerm, onBreak, onLeave, seasonInYear } from './academylife';
import { checkGraduation } from './academy';
import {
  YEAR_GATES, yearShortfall, campusDef, campusOf, companyTravels, creditsOf, ensureCampus, keep, passCapstone, partId, partOf, person, regard, regardFor, releaseCohort,
  studentCampus, growUp, probationPass, LATE, tieKey, type Campus, type Exam, type ExamTier, type Path, type Term,
} from './campus';

const O = 'institutions';
const MARKS = [20, 42, 64], EXAMS_FROM = 78, SEASON_DAYS = SEASON_MINUTES / DAY;
const ROUTINE_CAP = 60;
const dayOf = (s: RunState) => calendar(s).dayOfSeason;
const toDay = (s: RunState, day: number) => advanceMinutes(s, Math.max(0, (day - dayOf(s)) * DAY));
const toSeasonEnd = (s: RunState) => toDay(s, SEASON_DAYS + 1);

/** advanced parts wait for the third year, so the later years have their own work */
export const ADVANCED_FROM = 3;
/** Parts that can be planned now: the core, the path's own, and the first part of another path's course as preparation to change. Resits are sat without planning. */
export function openParts(s: RunState): { id: string; name: string; path: string; part: 1 | 2 }[] {
  const c = studentCampus(s), e = st(s).academy, def = campusDef(e?.id);
  if (!e || !def) return [];
  const passed = new Set(e.passed), path = c?.C.path ?? 'scholarship', resit = c?.C.resit ?? [];
  return def.courses.flatMap(x => {
    const part: 1 | 2 | 0 = !passed.has(x.id) ? 1 : !passed.has(`${x.id}:2`) ? 2 : 0;
    if (!part || (part === 2 && (e.year ?? 1) < ADVANCED_FROM)) return [];
    const id = partId(x.id, part);
    if (resit.includes(id)) return [];
    if (x.path !== 'core' && x.path !== path && (part === 2 || (e.year ?? 1) < 2)) return [];
    return [{ id, name: part === 2 ? `${x.name}, advanced` : x.name, path: x.path, part }];
  });
}
/** Two, unless fewer are open: at most one of them may lie outside the path. */
export function coursesWanted(s: RunState) {
  const open = openParts(s), path = campusOf(s)?.path ?? 'scholarship';
  const own = open.filter(o => o.path === 'core' || o.path === path).length;
  return Math.min(2, own + Math.min(1, open.length - own));
}
export function planProblem(s: RunState, courses: string[], pursuit: string): string | undefined {
  const def = campusDef(st(s).academy?.id); if (!def) return 'Not here';
  const open = openParts(s), want = coursesWanted(s);
  if (!Array.isArray(courses) || courses.length !== want || new Set(courses).size !== courses.length) return `Choose ${want === 1 ? 'a course' : 'two courses'}`;
  if (!courses.every(c => open.some(o => o.id === c))) return 'That course is not open to you';
  if (courses.filter(c => !['core', campusOf(s)?.path ?? 'scholarship'].includes(partOf(def, c)!.course.path)).length > 1) return 'Only one course outside your path at a time';
  if (!def.pursuits.some(p => p.id === pursuit)) return 'Choose what else to do';
  return undefined;
}

/** Teaching under the same limit a season of study has. It proves nothing; examinations do that. */
function teach(s: RunState, track: string, system: string, amount: number) {
  withoutProof(() => {
    if (system === 'magic') { applyEffects(s, [{ op: 'schoolXp', school: track, amount, source: 'study' }], newCtx({ source: 'campus' })); return; }
    openTrack(s, track, system);
    const allowed = capped(s, `${track}:study`, amount, 20);
    if (allowed > 0) gainXp(s, track, allowed, 'study');
  });
}

function stretch(s: RunState, C: Campus, def: CampusDef, term: Term) {
  for (const part of term.courses) {
    const p = partOf(def, part)!;
    teach(s, p.course.teach.track, p.course.teach.system, p.course.teach.amount);
    C.prep[part] = (C.prep[part] ?? 0) + 1;
  }
  gainCharXp(s, 30, 'study');
  const e = st(s).academy!;
  const routine = (id: string, by: number) => { const now = s.relations[id]?.value ?? 0; if (s.npcs[id]?.alive && now < ROUTINE_CAP) addRel(s, id, Math.min(by, ROUTINE_CAP - now)); };
  const prep = (by: number) => { for (const part of term.courses) C.prep[part] = (C.prep[part] ?? 0) + by; };
  const res = (id: string, amount: number) => applyEffects(s, [{ op: 'res', id, amount }], newCtx({ source: 'campus' }));
  const mates = Object.keys(C.cohort).filter(k => person(s, C, k)).sort((a, b) => regardFor(s, C, b) - regardFor(s, C, a) || (a < b ? -1 : 1));
  const pursuit = term.pursuit;
  if (pursuit === 'library') { prep(1); teach(s, 'research', 'research', 3); }
  else if (pursuit === 'mentor') { prep(1); if (e.mentor) routine(e.mentor, 4); else { const f = faculty(s, e.id)[rint(s, 0, 4) % 5]; if (f) routine(f.npc, 3); } }
  else if (pursuit === 'friends') for (const k of [mates[0], mates[1 + term.mark % Math.max(1, mates.length - 1)]]) { if (k) routine(C.cohort[k], 4); }
  else if (pursuit.startsWith('club:')) { for (const m of def.students.filter((_, i) => i % 2 === (pursuit === 'club:candle_and_skull' ? 0 : 1))) if (C.cohort[m.slot]) routine(C.cohort[m.slot], 3); gainCharXp(s, 10, 'study'); }
  else if (pursuit === 'project') teach(s, 'research', 'research', 6);
  else if (pursuit === 'work') s.gold += 25;
  else if (pursuit === 'rest') { res('health', 8); res('stamina', 15); res('sanity', 8); }
  // those who live and work together keep each other in mind
  for (const id of Object.values(C.cohort)) { const r = s.relations[id]; if (r) r.lastTurn = s.clock.turn; }
}

/** The cohort's regard for one another moves once a term, whatever the player does. */
function ties(s: RunState, C: Campus, def: CampusDef) {
  const list = def.students;
  withDerivedRng(s, `campus:ties:${C.academy}:${s.clock.turn}`, () => {
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j];
      const like = a.personality.filter(x => b.personality.includes(x)).length * 3 + (a.path === b.path ? 2 : 0) - 2;
      const k = tieKey(a.slot, b.slot);
      C.ties[k] = Math.max(-60, Math.min(60, (C.ties[k] ?? 0) + rint(s, -6, 6) + like));
    }
  });
}

/** Scenes that could come up now. */
export function eligibleScenes(s: RunState, C: Campus, def: CampusDef, when: 'term' | 'break' | 'home' | 'after', term?: Term) {
  const e = st(s).academy;
  // in a later generation other people hold the year's places; nothing that speaks of the authored students is offered then
  // (and once the year has gone its ways, nobody is at the next table)
  const strangers = def.students.filter(p => C.cohort[p.slot] !== `${def.id}:${p.slot}` || (C.left && when !== 'after')).map(p => p.name.split(' ')[0]);
  return def.scenes.filter(x => {
    if (x.when !== when || C.seen.includes(x.event) || !find('event', x.event)) return false;
    if (x.newcomer) { if (!x.slot || !C.cohort[x.slot] || C.cohort[x.slot] === `${def.id}:${x.slot}`) return false; }
    else if (strangers.length) { const all = JSON.stringify(find('event', x.event)); if ((x.slot && strangers.includes(def.students.find(p => p.slot === x.slot)!.name.split(' ')[0])) || strangers.some(n => all.includes(n))) return false; }
    if (x.pursuit && term?.pursuit !== x.pursuit) return false;
    if (x.path && x.path !== C.path) return false;
    if (x.year && e && ((e.year ?? 1) < x.year[0] || (e.year ?? 1) > x.year[1])) return false;
    if (x.term !== undefined && e && seasonInYear(s, e) !== x.term) return false;
    if (x.slot && !person(s, C, x.slot)) return false;
    // nobody writes as a working adult while still a child in somebody's classroom
    if (when === 'after' && x.slot && person(s, C, x.slot)!.role === 'student') return false;
    if (x.after && !C.seen.includes(x.after)) return false;
    return evalCond(s, find('event', x.event)!.cond, newCtx());
  });
}
export function openScene(s: RunState, C: Campus, def: CampusDef, when: 'term' | 'break' | 'home' | 'after', key: string, term?: Term): boolean {
  const pool = eligibleScenes(s, C, def, when, term);
  if (!pool.length) return false;
  const pick = withDerivedRng(s, `campus:scene:${key}`, () => weighted(s, pool, x => (x.weight ?? 1) * (x.pursuit ? 3 : 1)))!;
  C.seen.push(pick.event);
  startEvent(s, pick.event, pick.slot ? C.cohort[pick.slot] : undefined);
  return true;
}

function examiner(s: RunState, academy: string, part: string) {
  const list = faculty(s, academy);
  let h = 0; for (const ch of part) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return list[h % list.length]?.npc;
}

function settle(s: RunState, C: Campus, def: CampusDef, term: Term) {
  const e = st(s).academy!;
  for (const x of term.exams ?? []) if (x.state !== 'done') x.state = 'missed';
  ties(s, C, def);
  if ((e.year ?? 1) >= 4 && seasonInYear(s, e) >= 2) C.finalSat = true;
  const short = yearShortfall(def, C, e);
  if (!C.legacy && short && seasonInYear(s, e) === 1) {
    log(s, `This year still asks ${short}. Without that by the break you repeat the year.`, 'bad');
    if (find('event', 'oss_warning')) s.queue.push('oss_warning');
  }
}

/** Go on with the term until something needs the player, or it is over. */
export function liveTerm(s: RunState): string {
  const c = studentCampus(s); if (!c?.C.term) return 'No term is planned.';
  const { C, def } = c; const term = C.term!;
  for (let guard = 0; guard < 24; guard++) {
    if (s.status !== 'active') return 'It ends here.';
    if (s.pending || s.queue.length) return 'Something needs you.';
    const e = st(s).academy;
    if (!e || e.id !== C.academy || s.clock.turn !== term.turn || !inTerm(s)) { C.term = undefined; return 'The term has ended.'; }
    if (term.mark >= MARKS.length || dayOf(s) >= EXAMS_FROM) {
      if (!term.exams) {
        if (dayOf(s) < EXAMS_FROM) toDay(s, EXAMS_FROM);
        if (s.clock.turn !== term.turn) continue;
        term.exams = [...C.resit.map(part => ({ part, sitting: 2, state: 'due' }) as Exam), ...term.courses.map(part => ({ part, sitting: 1, state: 'due' }) as Exam)];
        continue;
      }
      // a scene left without an answer leaves the sitting still to be taken
      for (const x of term.exams) if (x.state === 'open') x.state = 'due';
      const next = term.exams.find(x => x.state === 'due');
      if (next) {
        const course = partOf(def, next.part);
        if (!course || !find('event', course.course.exam)) { next.state = 'missed'; continue; }
        next.state = 'open';
        startEvent(s, course.course.exam, examiner(s, C.academy, next.part));
        return `${next.sitting === 2 ? 'Resit' : 'Examination'}: ${course.course.name}${course.part === 2 ? ', advanced' : ''}.`;
      }
      settle(s, C, def, term);
      C.term = undefined;
      if (!s.queue.length) toSeasonEnd(s);
      checkGraduation(s);
      pumpQueue(s);
      return 'The term is over.';
    }
    const mark = term.mark;
    if (dayOf(s) < MARKS[mark]) toDay(s, MARKS[mark]);
    term.mark++;
    if (s.clock.turn !== term.turn) continue;
    stretch(s, C, def, term);
    // the capstone comes up in the last year, once there is enough behind it
    if (mark === 1 && (e.year ?? 1) >= 4 && !e.capstone && e.credits >= 18) {
      const cap = `oss_cap_${C.path}`;
      if (find('event', cap)) { startEvent(s, cap); return 'Your capstone.'; }
    }
    if (openScene(s, C, def, 'term', `${term.turn}:${mark}`, term)) return 'Something needs you.';
  }
  return 'The term goes on.';
}

/** A campus student on break stays on: a few weeks of their own, then whatever comes of them. */
function liveBreak(s: RunState, activity: string): string {
  const c = studentCampus(s)!; const { C, def } = c;
  const turn = s.clock.turn;
  if (activity === 'archive') { teach(s, 'research', 'research', 10); for (const p of Object.keys(C.prep)) C.prep[p]++; }
  else if (activity === 'vigil') { teach(s, 'faith:morrowen', 'faith', 10); meter(s, 'piety', 3, 'morrowen'); }
  // one of the year has nowhere else to go
  else if (activity === 'friends') { const now = regardFor(s, C, 'maud'); if (!C.left && now < ROUTINE_CAP) regard(s, C, 'maud', Math.min(8, ROUTINE_CAP - now)); }
  else if (activity === 'work') s.gold += 80;
  else for (const id of ['health', 'stamina', 'sanity']) applyEffects(s, [{ op: 'res', id, amount: 30 }], newCtx({ source: 'campus' }));
  toDay(s, 30);
  if (s.clock.turn === turn && !s.pending && !s.queue.length) openScene(s, C, def, 'break', `${turn}:break`);
  return 'You stay on through the break.';
}

export const BREAK_ACTIVITIES: [string, string, string][] = [
  ['archive', 'Work in the open archive', 'Study, and preparation for what you have not yet passed.'], ['vigil', 'Keep the vigil with Sister Ashveil', 'Faith.'],
  ['friends', 'Spend it with whoever else stayed', 'One of your year stays every break.'], ['work', 'Take paid work in the city', 'Coin.'], ['rest', 'Rest', 'Health and spirits.'],
];

/** A day of pay for finishing a part, once in a life: credits, a technique from the advanced part, and proof of rank in a school. */
function pass(s: RunState, C: Campus, def: CampusDef, part: string, tier: ExamTier, thorough: boolean) {
  const e = st(s).academy!; const p = partOf(def, part)!;
  if (e.passed.includes(part)) return;
  e.passed.push(part); e.credits += creditsOf(def, part);
  probationPass(s, e);
  // sustained preparation shows: a sound first paper from a thoroughly prepared student is worth more than a sound one
  C.marks.push(tier === 'merit' ? 3 : tier === 'pass' ? (thorough && C.rules === 2 ? 2.5 : 2) : 1);
  if (tier === 'merit') meter(s, 'prestige', 1);
  if (p.course.school) {
    if (p.part === 1) withoutProof(() => applyEffects(s, [{ op: 'learnSchool', school: p.course.school!, rank: 1 }], newCtx({ source: 'campus' })));
    else recordAccomplishment(s, `school:${p.course.school}`, 'thesis');
  }
  if (p.part === 2) {
    const craft = def.crafts.find(x => x.id === p.course.craft)!;
    C.crafts[craft.id] = s.clock.turn;
    log(s, `You have learned ${craft.name}: ${craft.desc}`, 'gold');
  }
}

/** How ready a student is for a paper: study and preparation behind that course, and a master's hand. */
export const readiness = (C: Campus, e: Enrollment, part: string) => Math.min(4, Math.floor(((C.prep[part] ?? 0) + (e.prep ?? 0)) / 2) + (e.mentor ? 1 : 0));
/** Thorough preparation is work beyond attending: a course's three stretches alone make 3, study alongside them makes 6. */
export const THOROUGH = 6;

export function installTerm() {
  registerModProvider('campus_exam', s => {
    const c = studentCampus(s); const x = c?.C.term?.exams?.find(x => x.state === 'open');
    if (!c || !x) return [];
    const p = partOf(c.def, x.part)!;
    const ready = readiness(c.C, c.e, x.part);
    return [{ target: 'check:campus_exam', add: ready - (p.part === 2 ? 3 : 0) }];
  });

  registerEffect('campusExam', (s, e, ctx) => {
    const c = studentCampus(s); const x = c?.C.term?.exams?.find(x => x.state === 'open');
    if (!c || !x) return;
    const { C, def } = c; const thorough = x.sitting === 1 && (C.prep[x.part] ?? 0) + (c.e.prep ?? 0) >= THOROUGH;
    x.state = 'done'; x.tier = e.tier; st(s).academy!.prep = 0;
    C.resit = C.resit.filter(p => p !== x.part);
    // a near thing passes only at the second asking
    if (e.tier === 'fail' || (e.tier === 'scrape' && x.sitting === 1)) {
      C.prep[x.part] = (C.prep[x.part] ?? 0) + 2;
      if (x.sitting === 1) { C.resit.push(x.part); ctx.notes.push('Not passed. You may resit it next term.'); }
      else ctx.notes.push('Not passed again. You will have to take the course again.');
      return;
    }
    const before = st(s).academy!.credits;
    pass(s, C, def, x.part, e.tier, thorough);
    ctx.notes.push(`+${st(s).academy!.credits - before} credits`);
  }, { owner: O, schema: z.object({ op: z.literal('campusExam'), tier: z.enum(['merit', 'pass', 'scrape', 'fail']) }).strict() });

  const withCampus = (f: (s: RunState, C: Campus, e: any, ctx: any) => void) => (s: RunState, e: any, ctx: any) => { const c = studentCampus(s) ?? (campusOf(s) ? { C: campusOf(s)! } : undefined); if (c) f(s, c.C, e, ctx); };
  registerEffect('campusRel', withCampus((s, C, e, ctx) => { regard(s, C, e.slot, e.amount); const n = person(s, C, e.slot); if (n) ctx.notes.push(`${n.name}: ${e.amount > 0 ? '+' : ''}${e.amount}`); }),
    { owner: O, schema: z.object({ op: z.literal('campusRel'), slot: z.string(), amount: z.number().int() }).strict() });
  registerEffect('campusEdge', withCampus((_s, C, e) => { C.edge[e.slot] = Math.max(0, Math.min(100, (C.edge[e.slot] ?? 0) + e.amount)); }),
    { owner: O, schema: z.object({ op: z.literal('campusEdge'), slot: z.string(), amount: z.number().int() }).strict() });
  registerEffect('campusTie', withCampus((_s, C, e) => { const k = tieKey(e.a, e.b); C.ties[k] = Math.max(-60, Math.min(60, (C.ties[k] ?? 0) + e.amount)); }),
    { owner: O, schema: z.object({ op: z.literal('campusTie'), a: z.string(), b: z.string(), amount: z.number().int() }).strict() });
  registerEffect('campusKeep', withCampus((s, C, e, ctx) => { keep(s, C, e.id); const k = campusDef(C.academy)?.keepsakes.find(x => x.id === e.id); if (k) ctx.notes.push(`Kept: ${k.name}`); }),
    { owner: O, schema: z.object({ op: z.literal('campusKeep'), id: z.string() }).strict() });
  registerEffect('campusPrep', withCampus((s, C, e, ctx) => { for (const p of C.term?.courses ?? openParts(s).map(o => o.id)) C.prep[p] = Math.max(0, (C.prep[p] ?? 0) + e.amount); ctx.notes.push(e.amount > 0 ? 'Better prepared' : 'Less prepared'); }),
    { owner: O, schema: z.object({ op: z.literal('campusPrep'), amount: z.number().int() }).strict() });
  registerEffect('campusTeach', (s, e) => teach(s, e.track, e.system, e.amount),
    { owner: O, schema: z.object({ op: z.literal('campusTeach'), track: z.string(), system: z.string(), amount: z.number() }).strict() });
  /** a hard day costs something, but never more than a student has to give */
  registerEffect('campusStrain', (s, e) => { const r = s.res.sanity; if (r) r.cur = Math.max(Math.min(r.cur, 10), r.cur - e.amount); },
    { owner: O, schema: z.object({ op: z.literal('campusStrain'), amount: z.number().int().positive() }).strict() });
  registerEffect('campusCapstone', s => passCapstone(s), { owner: O, schema: z.object({ op: z.literal('campusCapstone') }).strict() });

  registerCondition('craft', (s, a: string) => campusOf(s)?.crafts[a] !== undefined, { owner: O, schema: z.string() });
  registerCondition('campusPath', (s, a: string) => campusOf(s)?.path === a, { owner: O, schema: z.string() });
  registerCondition('campusRel', (s, a: { slot: string; min?: number; max?: number }) => { const C = campusOf(s); if (!C) return false; const v = regardFor(s, C, a.slot); return v >= (a.min ?? -100) && v <= (a.max ?? 100); },
    { owner: O, schema: z.object({ slot: z.string(), min: z.number().optional(), max: z.number().optional() }).strict() });
  registerCondition('campusEdge', (s, a: { slot: string; min: number }) => (campusOf(s)?.edge[a.slot] ?? 0) >= a.min, { owner: O, schema: z.object({ slot: z.string(), min: z.number() }).strict() });

  const studying = (s: RunState) => { const e = st(s).academy; return e && campusDef(e.id) && s.status === 'active' && !onLeave(s, e) ? e : undefined; };
  registerAction<{ courses?: string[]; pursuit?: string }>({
    id: 'campus_term', name: 'The term', category: 'academy', unlisted: true, slots: 0, minutes: () => 0,
    desc: 'Plan two courses and one other thing, then live the term. It stops whenever something needs you.',
    available: (s, p) => {
      const e = studying(s); if (!e || !inTerm(s)) return 'hidden';
      if (s.location !== find('academy', e.id)!.location) return 'You are away from the academy';
      if (campusOf(s)?.term) return true;
      if (dayOf(s) >= LATE) return p?.courses ? 'This term is too far gone to begin. Settle in; the next one starts soon.' : true;
      if (!p?.courses) return 'Choose your courses';
      return planProblem(s, p.courses, p.pursuit ?? '') ?? true;
    },
    run: (s, p) => {
      const c = ensureCampus(s)!; const { C } = c;
      companyTravels(s, false);
      // whatever is already waiting is shown first
      if (s.queue.length && !s.pending) { pumpQueue(s); if (s.pending) return { ok: true, msg: 'Something needs you.' }; }
      if (C.term && C.term.turn !== s.clock.turn) C.term = undefined;
      if (!C.term) {
        if (dayOf(s) >= LATE) { toSeasonEnd(s); return { ok: true, msg: 'You settle in until the next term.' }; }
        if (!p?.courses) return { ok: false, msg: 'Choose your courses' };
        const why = planProblem(s, p.courses, p.pursuit!); if (why) return { ok: false, msg: why };
        C.term = { turn: s.clock.turn, courses: [...p.courses], pursuit: p.pursuit!, mark: 0 };
        for (const part of p.courses) { const school = partOf(c.def, part)!.course.school; if (school) teach(s, school, 'magic', 4); }
      }
      return { ok: true, msg: liveTerm(s) };
    },
  });
  registerAction({
    id: 'campus_settle', name: 'Settle in until next term', category: 'academy', unlisted: true, slots: 0, minutes: () => 0,
    available: s => { const e = studying(s); return e && inTerm(s) && s.location === find('academy', e.id)!.location && !campusOf(s)?.term && dayOf(s) >= LATE ? true : 'hidden'; },
    run: s => { toSeasonEnd(s); return { ok: true, msg: 'You settle in.' }; },
  });
  registerAction<{ activity: string }>({
    id: 'campus_break', name: 'Stay on through the break', category: 'academy', unlisted: true, slots: 0, minutes: () => 0,
    available: (s, p) => {
      const c = studentCampus(s); if (!c || !onBreak(s, c.e) || s.location !== find('academy', c.e.id)?.location || dayOf(s) >= 30) return 'hidden';
      return p?.activity && BREAK_ACTIVITIES.some(a => a[0] === p.activity) ? true : 'Choose how to spend it';
    },
    run: (s, p) => ({ ok: true, msg: liveBreak(s, p.activity) }),
  });
  registerAction<{ path: Path }>({
    id: 'campus_change_path', name: 'Change your path', category: 'academy', unlisted: true, slots: 0, minutes: () => 0,
    desc: 'From the second year, once a year, after passing a course of the other path. What you have learned stays yours.',
    available: (s, p) => {
      const c = studentCampus(s); if (!c) return 'hidden';
      if (!p?.path || !c.def.paths.some(x => x.id === p.path)) return 'Choose a path';
      return changeProblem(s, p.path) ?? true;
    },
    run: (s, p) => { const c = studentCampus(s)!; c.C.path = p.path; c.C.changed = c.e.year; return { ok: true, msg: `You take up the path of the ${c.def.paths.find(x => x.id === p.path)!.name.toLowerCase()}.` }; },
  });
  registerActionOptions<{ path: Path }>('campus_change_path', s => (studentCampus(s)?.def.paths ?? []).filter(p => p.id !== campusOf(s)!.path).map(p => ({ label: p.name, params: { path: p.id as Path }, hint: p.desc })));

  // a term ended any other way (end of season, leave): nothing is passed or failed behind the student's back
  registerSeasonHook('institutions:campus_term', 514, s => {
    const c = studentCampus(s); const C = campusOf(s); if (!C?.term || C.term.turn >= s.clock.turn) return;
    for (const x of C.term.exams ?? []) if (x.state !== 'done') x.state = 'missed';
    if (c) log(s, 'The term ended without you finishing it.', 'bad');
    C.term = undefined;
  });
  registerSeasonHook('institutions:campus_people', 516, s => {
    // first: a year nobody's record holds any more (a successor's world) still grows up
    growUp(s);
    const C = campusOf(s); const def = campusDef(C?.academy); if (!C || !def) return;
    // they wait for a hero who is still studying beside them
    if (!C.left && s.clock.turn >= C.leaves && st(s).academy?.id !== C.academy) releaseCohort(s, C);
    // in later years, now and then, one of them turns up
    if (C.left && st(s).academy?.id !== C.academy && (s.clock.turn - C.leaves) % 4 === 0 && !s.pending) {
      const pool = eligibleScenes(s, C, def, 'after').filter(x => !x.slot || regardFor(s, C, x.slot) >= 20 || (C.edge[x.slot] ?? 0) >= 25);
      const next = withDerivedRng(s, `campus:after:${s.clock.turn}`, () => (pool.length && rint(s, 0, 1) ? weighted(s, pool, x => x.weight ?? 1) : undefined));
      if (next) { C.seen.push(next.event); s.queue.push(next.event); }
    }
  });
}

/** Everything the Academy page shows. Reading it changes nothing and makes no record. */
export function campusView(s: RunState) {
  const e = st(s).academy, C = campusOf(s);
  const def = campusDef(e?.id && campusDef(e.id) ? e.id : C?.academy);
  if (!def) return undefined;
  const here = e?.id === def.id ? e : undefined;
  const academy = find('academy', def.id)!;
  const path = C?.path ?? 'scholarship';
  const standing = (id: string, slot: string) => {
    const v = s.relations[id]?.value ?? 0;
    const base = v >= 55 ? 'Close friend' : v >= 25 ? 'Friend' : v >= 10 ? 'On good terms' : v <= -20 ? 'At odds' : 'Classmate';
    return (C?.edge[slot] ?? 0) >= 25 ? `${base}, and a rival` : base;
  };
  const people = Object.entries(C?.cohort ?? {}).flatMap(([slot, id]) => {
    const n = s.npcs[id]; if (!n) return [];
    const p = def.students.find(x => `${def.id}:${x.slot}` === id);
    return [{ id, name: n.name, standing: standing(id, slot), gone: !n.alive,
      about: p ? (C!.left && n.role !== 'student' ? `${p.after.note[0].toUpperCase()}${p.after.note.slice(1)}.` : `${p.desc}${p.roommate ? '' : ''} Ambition: ${p.ambition}`) : slot.startsWith('mill:') ? 'From home.' : 'In your year.' }];
  });
  const running = here ? C?.term : undefined;
  const open = here ? openParts(s).map(o => ({ ...o, desc: partOf(def, o.id)!.course.desc, credits: creditsOf(def, o.id) })) : [];
  return {
    name: def.name, studying: !!here,
    year: here?.year ?? 1, season: here ? seasonInYear(s, here) : 0, credits: here?.credits ?? 0, need: academy.creditsToGraduate,
    gate: here && !C?.legacy ? YEAR_GATES[(here.year ?? 1) - 1] : undefined,
    short: here && C && !C.legacy ? yearShortfall(def, C, here) : undefined,
    path, pathName: def.paths.find(p => p.id === path)!.name,
    inTerm: !!here && inTerm(s), away: !!here && s.location !== academy.location, leave: !!here && onLeave(s, here), late: dayOf(s) >= LATE,
    onBreak: !!here && onBreak(s, here) && dayOf(s) < 30,
    running: running ? { courses: running.courses.map(c => partOf(def, c)!.course.name), resits: C!.resit.length } : undefined,
    wanted: here ? coursesWanted(s) : 0, open, resits: (C?.resit ?? []).map(p => partOf(def, p)!.course.name),
    pursuits: def.pursuits,
    paths: def.paths.map(p => ({ ...p, why: here && C ? changeProblem(s, p.id as Path) : 'After your first term.' })),
    people, crafts: def.crafts.filter(c => C?.crafts[c.id] !== undefined),
    keepsakes: (C?.keepsakes ?? []).flatMap(k => { const d = def.keepsakes.find(x => x.id === k.id); return d ? [d] : []; }),
  };
}
function changeProblem(s: RunState, path: Path): string | undefined {
  const c = studentCampus(s); if (!c) return 'Not yet';
  const { C, e, def } = c;
  if (path === C.path) return 'Your path';
  if ((e.year ?? 1) < 2) return 'Not before the second year';
  if (C.term) return 'Finish the term first';
  if (C.changed === e.year) return 'Once a year';
  if (!def.courses.some(x => x.path === path && e.passed.includes(x.id))) return 'First pass one course of that path, as preparation';
  return undefined;
}

/** Coming home for a break: whatever is waiting there. */
export function campusHome(s: RunState) {
  const c = studentCampus(s); if (!c) return;
  companyTravels(s, true);
  if (!s.pending && !s.queue.length) openScene(s, c.C, c.def, 'home', `${s.clock.turn}:home`);
}