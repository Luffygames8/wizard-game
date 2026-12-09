/**
 * Owning an academy (roadmap §6.10): a full career with active management and visible results.
 * A private academy business (bought, founded, or inherited by a successor) gains a faculty, departments, a student
 * body and an admissions policy. Its season finances come from tuition less salaries and department upkeep; once a
 * year a class graduates, and the graduates' quality, set by the teaching in the departments they studied in and by
 * how selective admission was, moves the academy's prestige, which sets the tuition it can charge and the applicants
 * it draws.
 */
import { find, log, registerAction, registerActionOptions, rint, withDerivedRng, type RunState } from '../../core';
import { DAY } from '../../core/clock';
import type { Business } from './index';

export interface Faculty { name: string; dept: string; teaching: number; research: number; salary: number }
export interface AcademyBook {
  faculty: Faculty[]; departments: string[]; students: number; policy: 'open' | 'selective';
  prestige: number; gradQuality: number; graduates: number;
  /** world year of the last intake */
  admitted?: number;
}
export const DEPARTMENTS = ['magic', 'martial', 'alchemy', 'smithing', 'beasts', 'research'] as const;
export const DEPT_COST = 250, DEPT_UPKEEP = 12, MAX_FACULTY = 8;
const NAMES = ['Magister Orla', 'Doctor Venn', 'Master Ruel', 'Dame Isolde', 'Brother Cael', 'Mistress Tamsin', 'Old Harrow', 'Sister Wen', 'Lector Pim', 'Archivist Sorn', 'Master Edda', 'Doctor Quill'];

export const isAcademy = (b: Business) => b.type === 'private_academy';
const fresh = (): AcademyBook => ({ faculty: [], departments: [], students: 6, policy: 'open', prestige: 15, gradQuality: 3, graduates: 0 });
/** The academy's book, created on first management. */
export function book(b: Business): AcademyBook {
  const x = b as Business & { academy?: AcademyBook };
  return (x.academy ??= fresh());
}
/** Read without creating (availability checks and views must not change state). */
export const peek = (b: Business): AcademyBook => (b as Business & { academy?: AcademyBook }).academy ?? fresh();
/** Teaching that reaches students: the best teacher in each open department, averaged; departments without a teacher teach 1. */
export function teachingOf(a: AcademyBook): number {
  if (!a.departments.length) return 1;
  return a.departments.reduce((sum, d) => sum + Math.max(1, ...a.faculty.filter(f => f.dept === d).map(f => f.teaching)), 0) / a.departments.length;
}
export const researchOf = (a: AcademyBook) => (a.faculty.length ? a.faculty.reduce((x, f) => x + f.research, 0) / a.faculty.length : 0);
/** Tuition per student per season grows with prestige. */
export const tuition = (a: AcademyBook) => Math.round(4 + a.prestige / 8);
/** Season finances of an academy (replaces the plain business forecast for an academy with a book). */
export function academyForecast(a: AcademyBook, attendance: number) {
  const income = Math.round(a.students * tuition(a) * (0.7 + 0.3 * attendance));
  const costs = a.faculty.reduce((x, f) => x + f.salary, 0) + a.departments.length * DEPT_UPKEEP;
  return { income, costs };
}
/** Expected graduate quality (1..10) for the current teaching and policy. */
export const expectedQuality = (a: AcademyBook) => Math.min(10, teachingOf(a) * (a.policy === 'selective' ? 1.15 : 0.9));

/** Candidates for a post this season: a trade-off between teaching and research, and better ones ask more. */
export function candidates(s: RunState, b: Business): Faculty[] {
  const a = peek(b);
  return withDerivedRng(s, `faculty:${b.id}:${s.clock.turn}`, () => [0, 1, 2].map(i => {
    const total = rint(s, 7, 12) + Math.floor(a.prestige / 25);
    const teaching = Math.max(1, Math.min(10, rint(s, 1, total - 1)));
    const research = Math.max(1, Math.min(10, total - teaching));
    const dept = a.departments.length ? a.departments[rint(s, 0, a.departments.length - 1)] : DEPARTMENTS[rint(s, 0, DEPARTMENTS.length - 1)];
    return { name: NAMES[(s.clock.turn * 3 + i + a.faculty.length) % NAMES.length], dept, teaching, research, salary: 6 + 2 * (teaching + research) };
  }));
}

/** Once a year: a class graduates, prestige follows graduate quality and research, and the next intake is drawn. */
export function academyYear(s: RunState, b: Business, attendance: number) {
  const a = book(b);
  a.gradQuality = Math.round(expectedQuality(a) * (0.85 + 0.15 * attendance) * 10) / 10;
  const grads = Math.floor(a.students / 4);
  a.students -= grads; a.graduates += grads;
  const drift = (a.gradQuality - 5) * 2 + researchOf(a) * 0.5 - (attendance < 1 ? 2 : 0);
  a.prestige = Math.max(0, Math.min(100, Math.round(a.prestige + drift)));
  if (grads) log(s, `${b.name}: ${grads} graduate${grads === 1 ? '' : 's'} (quality ${a.gradQuality}/10). Prestige ${a.prestige}.`, a.gradQuality >= 5 ? 'good' : 'info');
}

export function installAcademy(at: (s: RunState, id?: string) => Business | undefined, here: (s: RunState, b: Business) => true | string) {
  const owned = (s: RunState, id?: string): Business | string => {
    const b = at(s, id);
    if (!b || !isAcademy(b)) return 'hidden';
    const h = here(s, b); return h === true ? b : h;
  };
  registerAction<{ id: string; pick: number }>({
    id: 'academy_hire', name: 'Hire faculty', category: 'business', slots: 0, minutes: DAY,
    desc: 'Appoint a teacher to a department. A famous researcher is not always a good teacher.',
    available: (s, p) => {
      const b = owned(s, p?.id); if (typeof b === 'string') return b;
      if (peek(b).faculty.length >= MAX_FACULTY) return 'The faculty is full';
      return p && p.pick >= 0 && p.pick < 3 ? true : 'Choose a candidate';
    },
    run: (s, p) => {
      const b = at(s, p.id)!; const c = candidates(s, b)[p.pick];
      book(b).faculty.push(c); b.managed = s.clock.turn;
      return { ok: true, msg: `${c.name} joins the ${c.dept} faculty (teaching ${c.teaching}, research ${c.research}).` };
    },
  });
  registerAction<{ id: string; dept: string }>({
    id: 'academy_department', name: 'Open a department', category: 'business', slots: 1,
    desc: `Found a department (${DEPT_COST} gold, then ${DEPT_UPKEEP} a season). It teaches only as well as its best teacher.`,
    available: (s, p) => {
      const b = owned(s, p?.id); if (typeof b === 'string') return b;
      if (!p?.dept || !(DEPARTMENTS as readonly string[]).includes(p.dept)) return 'Choose a department';
      if (peek(b).departments.includes(p.dept)) return 'Already open';
      return s.gold >= DEPT_COST ? true : `Costs ${DEPT_COST} gold`;
    },
    run: (s, p) => {
      const b = at(s, p.id)!; s.gold -= DEPT_COST; book(b).departments.push(p.dept); b.managed = s.clock.turn;
      return { ok: true, msg: `${b.name} opens a department of ${p.dept}.` };
    },
  });
  registerAction<{ id: string; policy: 'open' | 'selective' }>({
    id: 'academy_admit', name: 'Admit students', category: 'business', slots: 1,
    desc: 'Take in this year’s students. Open admission fills the halls; selective admission takes fewer, better students.',
    available: (s, p) => {
      const b = owned(s, p?.id); if (typeof b === 'string') return b;
      if (p?.policy !== 'open' && p?.policy !== 'selective') return 'Choose a policy';
      return peek(b).admitted === year(s) ? 'This year’s students are already in' : true;
    },
    run: (s, p) => {
      const b = at(s, p.id)!; const a = book(b);
      const pull = 1 + a.prestige / 50;
      const n = Math.round((p.policy === 'open' ? 8 : 4) * pull);
      a.policy = p.policy; a.students += n; a.admitted = year(s); b.managed = s.clock.turn;
      return { ok: true, msg: `${n} new students enter ${b.name}.` };
    },
  });
  void find;
}
/** Picker options for the academy actions, given the academies here. */
export function academyOptions(list: (s: RunState) => Business[]) {
  registerActionOptions<{ id: string; pick: number }>('academy_hire', s => list(s).filter(isAcademy).flatMap(b => candidates(s, b).map((c, i) => ({
    params: { id: b.id, pick: i }, label: `${c.name}: ${c.dept}, teaching ${c.teaching}, research ${c.research}, ${c.salary}/season`,
  }))));
  registerActionOptions<{ id: string; dept: string }>('academy_department', s => list(s).filter(isAcademy).flatMap(b => DEPARTMENTS.filter(d => !peek(b).departments.includes(d)).map(dept => ({ params: { id: b.id, dept }, label: dept }))));
  registerActionOptions<{ id: string; policy: 'open' | 'selective' }>('academy_admit', s => list(s).filter(isAcademy).flatMap(b => (['open', 'selective'] as const).map(policy => ({ params: { id: b.id, policy }, label: `${b.name}: ${policy}` }))));
}
const year = (s: RunState) => s.clock.startYear + Math.floor(s.clock.turn / 4);
