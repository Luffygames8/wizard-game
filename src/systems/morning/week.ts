/**
 * S4 "Plan a Week" (opening-test lives only; docs/S4_SPEC.md). Lives seven days of the child's chosen routine with the same effects as doing each by hand, and stops, keeping
 * what was done, the moment something needs the child. No random draws and no saved state of its own.
 */
import { z } from 'zod';
import { advanceMinutes, applyEffects, calendar, DAY, isOpeningLife, log, COMING_OF_AGE, minutesUntilHour, newCtx, evalCond, registerAction, SEASON_MINUTES, SLOT_MINUTES, startEvent, type RunState } from '../../core';
import { interestsView, type Discipline } from '../childhood';
import { awakeningState, CEREMONY_SITE } from '../awakening';
import { isChildTime } from './afterschool';
import { lessonHasNews } from './orchard';

export const PLAN_DAYS = 7;
export const LESSON_HOUR = 10;
export const PRACTICE_HOUR = 15;
export interface WeekPlan { lesson: boolean; interest?: Discipline }
export interface WeekOptions { lessonOffered: boolean; interests: { id: Discipline; name: string; with: string }[] }

let teacherOf: (s: RunState) => string | undefined = () => undefined;
let teacherIsHere: (s: RunState) => boolean = () => false;

const inTown = (s: RunState, id: string) => !!s.npcs[id]?.alive && s.npcs[id].location === CEREMONY_SITE.location;
/** Who the child has practised this interest with, and who is still here to do it. Read from what that person remembers, so no mapping of people to interests is needed. */
export function leadFor(s: RunState, d: Discipline): string | undefined {
  return Object.keys(s.flags).filter(k => k.startsWith('know:') && k.endsWith(`:sessions:${d}`)).map(k => k.slice(5, -`:sessions:${d}`.length)).find(id => inTown(s, id));
}
const dayNumber = (s: RunState) => Math.floor((s.clock.turn * SEASON_MINUTES + s.clock.slot * SLOT_MINUTES + s.clock.minute) / DAY);
const sys = (s: RunState) => s.sys.childhood as { lessonDay?: number; ledger?: { done?: Record<string, number> } } | undefined;

/** What the plan page may offer, or why there is none. */
export function weekOptions(s: RunState): WeekOptions | string {
  if (!isOpeningLife(s) || !awakeningState(s)?.people.hero || !isChildTime(s) || s.status !== 'active' || s.location !== CEREMONY_SITE.location) return 'hidden';
  const lessonOffered = !!s.flags['morning:lesson'] && teacherIsHere(s);
  const interests = interestsView(s).flatMap(i => { const who = leadFor(s, i.id); return who ? [{ id: i.id, name: i.name, with: s.npcs[who].name }] : []; });
  if (!lessonOffered && !interests.length) return 'hidden';
  if (s.pending || s.queue.length) return 'Something is waiting for you first.';
  // only while there is a teacher to tell it: without one the follow-up can never happen and must not block the afternoons
  if (teacherIsHere(s) && lessonHasNews(s, !!awakeningState(s)?.peers.some(id => inTown(s, id)))) return 'Something at the schoolroom needs you in person first: go to a morning lesson.';
  return { lessonOffered, interests };
}

const to = (s: RunState, hour: number) => { const h = calendar(s).hour; if (h < hour) advanceMinutes(s, minutesUntilHour(s, hour)); };

/** Why the week cannot go on, or nothing. Checked before each step so nothing already done is undone. */
function halt(s: RunState, season: number): string | undefined {
  if (s.status !== 'active') return 'Your week ends here.';
  if (s.pending || s.queue.length) return 'Something is waiting for you.';
  if (s.clock.turn !== season) return 'A new season has begun.';
  if (!isChildTime(s)) return 'You are no longer a child.';
  return undefined;
}

/** The Assessment is not to be slept through by accident: a routine hands the child back once more while the examiners are still in town. */
function examiners(s: RunState): string | undefined {
  const key = `plan:examiners:${s.clock.turn}`;
  if (s.flags[key] || !evalCond(s, { assessmentOpen: true } as never)) return undefined;
  s.flags[key] = true; s.flags['plan:held'] = true;
  return 'The examiners are still in town. Your seat is in the schoolroom, mornings until two.';
}

export function liveWeek(s: RunState, plan: WeekPlan): string {
  const r = week(s, plan); log(s, r.msg, 'info'); return r.msg;
}
function week(s: RunState, plan: WeekPlan): { msg: string; why?: string } {
  const season = s.clock.turn; let lessons = 0, sessions = 0; let why: string | undefined;
  const name = plan.interest ? interestsView(s).find(i => i.id === plan.interest)?.name : undefined;
  // today counts for whatever its hour has not passed; if nothing of the plan is left of it, the week starts tomorrow
  const now = calendar(s).hour;
  const lessonLeft = plan.lesson && now <= LESSON_HOUR && sys(s)?.lessonDay !== dayNumber(s); const practiceLeft = plan.interest && now <= PRACTICE_HOUR && sys(s)?.ledger?.done?.practice !== dayNumber(s);
  if (!lessonLeft && !practiceLeft) advanceMinutes(s, minutesUntilHour(s, 6));
  for (let day = 0; day < PLAN_DAYS && !why; day++) {
    to(s, 6); why = halt(s, season); if (why) break;
    applyEffects(s, [{ op: 'assessmentDay' }, { op: 'newsDay' }, { op: 'smallDay' }], newCtx({ source: 'week' })); why = halt(s, season); if (why) break;
    why = examiners(s); if (why) break;
    if (plan.lesson && calendar(s).hour <= LESSON_HOUR && sys(s)?.lessonDay !== dayNumber(s)) {
      if (!teacherIsHere(s)) { why = 'There is no teacher this week.'; break; }
      to(s, LESSON_HOUR);
      applyEffects(s, [{ op: 'childLesson', minutes: 180 }], newCtx({ source: 'week' })); lessons++;
      const k = `know:${teacherOf(s)}:lessons`; s.flags[k] = ((s.flags[k] as number | undefined) ?? 0) + 1;
      why = halt(s, season); if (why) break;
    }
    if (plan.interest && calendar(s).hour <= PRACTICE_HOUR && sys(s)?.ledger?.done?.practice !== dayNumber(s)) {
      const who = leadFor(s, plan.interest);
      if (!who) { why = 'There is no one to practise with any more.'; break; }
      to(s, PRACTICE_HOUR);
      applyEffects(s, [{ op: 'childPractice', discipline: plan.interest, minutes: 120 }], newCtx({ source: 'week', npc: who })); sessions++;
      // a recognition is that person's to say: it opens with them as the speaker
      const next = s.queue[0];
      if (next?.startsWith('pr_rec_')) { s.queue.shift(); startEvent(s, next, who); }
      why = halt(s, season); if (why) break;
    }
    advanceMinutes(s, minutesUntilHour(s, 6));
    why = halt(s, season);
  }
  // the morning after the last day is a new morning too: whatever it brings must not be skipped by stopping there (issue #2 review)
  if (!why) { applyEffects(s, [{ op: 'assessmentDay' }, { op: 'newsDay' }, { op: 'smallDay' }], newCtx({ source: 'week' })); why = halt(s, season); }
  const done = [lessons ? `${lessons} lesson${lessons > 1 ? 's' : ''}` : '', sessions ? `${sessions} session${sessions > 1 ? 's' : ''} of ${name}` : ''].filter(Boolean).join(' and ') || 'a quiet time at home';
  return { msg: `Your week: ${done}.${why ? ` ${why}` : ''}`, why };
}

// ------------------------------------------------------------------ S18: keeping a routine going
export type Span = 'season' | 'something';
export interface RoutinePlan extends WeekPlan { until: Span }
/** However quiet life is, a routine hands the child back after a year. */
export const ROUTINE_WEEKS = 52;
const NEW_SEASON = 'A new season has begun.';

/** May this child let time run on a routine? Unlike a planned week it may be an empty one: nothing to choose is no reason to tap through seasons. */
export function routineOpen(s: RunState): boolean {
  return isOpeningLife(s) && !!awakeningState(s)?.people.hero && isChildTime(s) && s.status === 'active' && s.location === CEREMONY_SITE.location;
}
/** The plan last lived, to be offered again. */
export function lastRoutine(s: RunState): RoutinePlan | undefined {
  const [l, i, u] = String(s.flags['plan:last'] ?? '').split('|');
  return u ? { lesson: l === '1', ...(i ? { interest: i as Discipline } : {}), until: u as Span } : undefined;
}
const needsYou = (s: RunState) => { const o = weekOptions(s); return typeof o === 'string' && o !== 'hidden' ? o : undefined; };

/** Week after week of the same plan, by the very same steps as living each, and handed back the moment anything happens. Nothing is ever answered for the child. */
export function liveRoutine(s: RunState, plan: RoutinePlan): string {
  delete s.flags['plan:held'];
  s.flags['plan:last'] = `${plan.lesson ? 1 : 0}|${plan.interest ?? ''}|${plan.until}`;
  const season = s.clock.turn; let weeks = 0; let why: string | undefined;
  while (weeks < ROUTINE_WEEKS && !why && isChildTime(s)) {
    const newest = s.log[0];
    const r = week(s, plan); weeks++;
    const at = newest ? s.log.indexOf(newest) : s.log.length;
    const due = String(s.flags['recruit:due'] ?? '');
    if (!isChildTime(s)) why = 'Your childhood is over.';
    else if (r.why && r.why !== NEW_SEASON) why = r.why;
    else if (s.pending || s.queue.length) why = 'Something is waiting for you.';
    // once for each: a trial not sent, a letter or invitation in its last season; asked first so the academy is named
    else if (due && s.flags['plan:due_seen'] !== due) { s.flags['plan:due_seen'] = due; s.flags['plan:held'] = true; why = String(s.flags['recruit:due_text'] ?? '') || 'An academy is about to stop waiting for you.'; }
    else if (s.log.slice(0, at < 0 ? s.log.length : at).some(e => e.tone === 'gold')) why = 'Something worth your notice has happened.';
    else if (needsYou(s)) why = needsYou(s);
    else if (plan.until === 'season' && s.clock.turn !== season) why = NEW_SEASON;
    // once: the last season of childhood is not to be slept through
    else if (s.hero.ageSeasons === COMING_OF_AGE * 4 - 1 && !s.flags['plan:last_season']) { s.flags['plan:last_season'] = true; s.flags['plan:held'] = true; why = 'This is the last season of your childhood.'; }
  }
  const msg = `${weeks === 1 ? 'A week' : `${weeks} weeks`} pass${weeks === 1 ? 'es' : ''}.${why ? ` ${why}` : ''}`;
  log(s, msg, 'info');
  return msg;
}

export function installWeek(teacher: (s: RunState) => string | undefined, teacherPresent: (s: RunState) => boolean) {
  teacherOf = teacher; teacherIsHere = teacherPresent;
  registerAction<WeekPlan>({
    id: 'child_week', name: 'Plan your time', category: 'childhood', unlisted: true, slots: 0, minutes: () => 0,
    desc: 'Live seven days of a routine you choose.',
    available: (s, p) => {
      if (!p) return 'hidden';
      const o = weekOptions(s); if (typeof o === 'string') return o;
      const plan = z.object({ lesson: z.boolean(), interest: z.string().optional() }).safeParse(p);
      if (!plan.success || (!p.lesson && !p.interest)) return 'Choose something to do.';
      if (p.lesson && !o.lessonOffered) return 'There is no lesson to plan.';
      if (p.interest && !o.interests.some(i => i.id === p.interest)) return 'That has to be tried by hand first.';
      return true;
    },
    run: (s, p) => ({ ok: true, msg: liveWeek(s, p!) }),
  });
  registerAction<RoutinePlan>({
    id: 'child_routine', name: 'Keep a routine', category: 'childhood', unlisted: true, slots: 0, minutes: () => 0,
    desc: 'Live week after week of a routine until something needs you.',
    available: (s, p) => {
      if (!p || !routineOpen(s)) return 'hidden';
      if (s.pending || s.queue.length) return 'Something is waiting for you first.';
      const plan = z.object({ lesson: z.boolean(), interest: z.string().optional(), until: z.enum(['season', 'something']) }).safeParse(p);
      if (!plan.success) return 'Choose how long.';
      const o = weekOptions(s); if (typeof o === 'string' && o !== 'hidden') return o;
      const can = typeof o === 'string' ? undefined : o;
      if (p.lesson && !can?.lessonOffered) return 'There is no lesson to plan.';
      if (p.interest && !can?.interests.some(i => i.id === p.interest)) return 'That has to be tried by hand first.';
      return true;
    },
    run: (s, p) => ({ ok: true, msg: liveRoutine(s, p!) }),
  });
}
