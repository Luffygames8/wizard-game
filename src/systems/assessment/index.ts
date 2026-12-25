/**
 * The World Awakening Assessment (docs/S10_SPEC.md): held for those who awakened, on a later day than the ceremony, free, every summer, and open again to anyone whose
 * last sitting was two years ago. Lazy private state `s.sys.assessment` (no save bump); only lives with an awakening record ever have it. Other systems' state is read as plain data.
 */
import { z } from 'zod';
import {
  actionInFlight, advanceMinutes, calendar, find, HOUR, isOpeningLife, log, markPos, registerAction, registerCondition, registerEffect, registerPostAction, SCHOOL, startEvent, SEASON_MINUTES, type RunState,
} from '../../core';
import { APPROACHES, composite, letterFor, LETTERS, SKILLS, skillScore, standing, type Approach, type Letter, type Skill } from './score';

export * from './score';
export const SITTING_DAYS = [45, 60] as const;
export const SITTING_HOURS = [8, 14] as const;
export const RETAKE_SEASONS = 8;
export const RESULT_DAYS = 14;
const PAPER_HOURS = 6;
/** Where the schoolroom is: the desks are set out there and nowhere else. */
const SCHOOL_TOWN = 'millbrook';

export interface Result { turn: number; day: number; letters: Partial<Record<Skill, Letter>>; composite: number; place: number; of: number; published: boolean }
export interface AssessmentState { v: 1; results: Result[] }
export const assessmentState = (s: RunState): AssessmentState => (s.sys.assessment as AssessmentState | undefined) ?? { v: 1, results: [] };

type Cohort = { cohorts?: Record<string, { atMinute: number; members: string[] }>; household?: string[] };
/** The hero's cohort year and the season it awakened into; nothing for anyone who never awakened. */
function cohortOf(s: RunState) {
  const e = Object.entries((s.sys.awakening as Cohort | undefined)?.cohorts ?? {}).find(([, c]) => c.members.includes('hero'));
  return e ? { year: Number(e[0]), turn: Math.round(e[1].atMinute / SEASON_MINUTES) } : undefined;
}
const absDay = (s: RunState) => s.clock.turn * 90 + calendar(s).dayOfSeason;
/** Examiners come in the season after the notice's season, then every fourth season. */
export function visiting(s: RunState): boolean {
  const c = cohortOf(s); if (!c) return false;
  const since = s.clock.turn - (c.turn + 1); const day = calendar(s).dayOfSeason;
  return since >= 0 && since % 4 === 0 && day >= SITTING_DAYS[0] && day <= SITTING_DAYS[1];
}
export function mayEnter(s: RunState): boolean {
  const { results } = assessmentState(s); const last = results[results.length - 1];
  return !!s.flags['assessment:news'] && !!cohortOf(s) && s.status === 'active' && (!last || s.clock.turn - last.turn >= RETAKE_SEASONS);
}
const atSeat = (s: RunState) => {
  const sp = s.sys.spatial as { map?: string; x?: number; y?: number } | undefined, seat = markPos(SCHOOL.map, SCHOOL.seat);
  return s.location === SCHOOL_TOWN && sp?.map === SCHOOL.map && !!seat && Math.abs((sp.x ?? -9) - seat.x) + Math.abs((sp.y ?? -9) - seat.y) === 1;
};
/** Who brings word: the teacher if they are about, else the guardian, else no one (the scene then stands alone). */
function bringer(s: RunState): string | undefined {
  return [s.flags['morning:teacher'] as string | undefined, (s.sys.awakening as Cohort | undefined)?.household?.[0]].find(id => !!id && !!s.npcs[id]?.alive && s.npcs[id].location === s.location);
}
const morning = (s: RunState) => { const h = calendar(s).hour; return h >= 6 && h < 10; };

/** A new morning: word that the examiners have come, or that results are out. */
export function assessmentDay(s: RunState) {
  if (s.pending || s.queue.length || !morning(s)) return;
  const st = s.sys.assessment as AssessmentState | undefined;
  const due = st?.results.find(r => !r.published && absDay(s) >= r.day + RESULT_DAYS);
  if (due) {
    due.published = true;
    const letters = SKILLS.filter(d => due.letters[d]).map(d => `${d} ${due.letters[d]}`).join(', ');
    log(s, `Assessment results: place ${due.place} of ${due.of}. ${letters}.`, 'gold');
    startEvent(s, 'as_results', bringer(s));
    return;
  }
  const key = `assessment:called:${s.clock.turn}`;
  if (s.location === SCHOOL_TOWN && mayEnter(s) && visiting(s) && !s.flags[key]) { s.flags[key] = true; startEvent(s, 'as_window', bringer(s)); }
}

export function sit(s: RunState, approach: Approach) {
  const shown = [s.flags['assess:first'], s.flags['assess:second']].filter((d): d is Skill => SKILLS.includes(d as Skill));
  delete s.flags['assess:first']; delete s.flags['assess:second'];
  if (!mayEnter(s) || !visiting(s)) return;
  const st = (s.sys.assessment ??= { v: 1, results: [] }) as AssessmentState;
  const parts = [...new Set<Skill>(['research', ...shown])];
  const scores = parts.map(d => skillScore(s, d, s.clock.turn, approach));
  const c = cohortOf(s)!; const score = composite(scores);
  const { place, of } = standing(s, c.year, Math.floor((s.clock.turn - c.turn) / 4), score);
  st.results.push({ turn: s.clock.turn, day: absDay(s), letters: Object.fromEntries(parts.map((d, i) => [d, letterFor(scores[i])])), composite: score, place, of, published: false });
  log(s, 'You sit the World Awakening Assessment. The results will come in a fortnight.', 'info');
  advanceMinutes(s, PAPER_HOURS * HOUR);
}
/** The best published letter for a skill, over every sitting. */
export function bestLetter(s: RunState, d: Skill): Letter | undefined {
  return assessmentState(s).results.filter(r => r.published).map(r => r.letters[d]).filter(Boolean).sort((a, b) => LETTERS.indexOf(b!) - LETTERS.indexOf(a!))[0];
}

const O = 'assessment';
const WAKING = ['opening_go_home', 'sleep', 'spatial_wait', 'rest', 'end_season'];
export function install() {
  registerAction({
    id: 'assessment_sit', name: 'Sit the World Awakening Assessment', category: 'childhood', slots: 0, minutes: () => 0,
    desc: 'Six hours at a desk in the schoolroom. It costs nothing.',
    available: s => {
      if (!mayEnter(s) || !visiting(s)) return 'hidden';
      const h = calendar(s).hour;
      if (!atSeat(s)) return 'The examiners sit in the schoolroom: take your seat there.';
      if (h < SITTING_HOURS[0] || h >= SITTING_HOURS[1]) return 'Papers are given out from eight until two.';
      return true;
    },
    run: s => { startEvent(s, 'as_begin'); return { ok: true, msg: 'You take your place.' }; },
  });
  registerEffect('assessSit', (s, e) => sit(s, e.approach as Approach), { owner: O, schema: z.object({ op: z.literal('assessSit'), approach: z.enum(Object.keys(APPROACHES) as [string, ...string[]]) }).strict() });
  registerEffect('assessmentDay', s => assessmentDay(s), { owner: O, schema: z.object({ op: z.literal('assessmentDay') }).strict() });
  registerCondition('assessmentOpen', (s, want: boolean) => (mayEnter(s) && visiting(s)) === want, { owner: O, schema: z.boolean() });
  registerPostAction('assessment', s => { if (WAKING.includes(actionInFlight()?.id ?? '') && (isOpeningLife(s) || !!cohortOf(s)) && find('event', 'as_window')) assessmentDay(s); });
}
