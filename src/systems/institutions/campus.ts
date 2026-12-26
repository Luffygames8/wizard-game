/**
 * S13 campus life (docs/S13_SPEC.md): the record of a student at an academy that has a `campus` definition, the people of their cohort, and what graduation asks of them.
 * State is additive under `s.sys.institutions.campus`, made on the first use; looking never makes it. Students are written into the world without drawing on the run's
 * random stream. The term itself is in term.ts.
 */
import { addRel, all, calendar, find, log, relation, seedFromString, withDerivedRng, ageYears, type RunState } from '../../core';
import type { CampusDef } from '../../data/schemas';
import { generateNpc } from '../social/npcs';
import { st, type Enrollment } from './state';

export type Path = 'scholarship' | 'remembrancers' | 'archivists';
export type ExamTier = 'merit' | 'pass' | 'scrape' | 'fail';
export interface Exam { part: string; sitting: 1 | 2; state: 'due' | 'open' | 'done' | 'missed'; tier?: ExamTier }
export interface Term { turn: number; courses: string[]; pursuit: string; mark: number; exams?: Exam[] }
export interface Campus {
  v: 1;
  academy: string;
  /** a student who already had credits when the campus first applied keeps the old graduation rule */
  legacy?: boolean;
  path: Path;
  /** academic year in which the path was last changed */
  changed?: number;
  /** extra preparation per course part (a failed sitting, outside help) */
  prep: Record<string, number>;
  /** technique id -> turn learned */
  crafts: Record<string, number>;
  /** examination marks, for the rank of the degree: merit 3, pass 2, scrape 1 */
  marks: number[];
  /** parts failed once, to be resat at the end of the next term */
  resit: string[];
  term?: Term;
  /** scene event ids already met */
  seen: string[];
  /** student slot -> person */
  cohort: Record<string, string>;
  /** how keen a contest there is with a student, 0..100, apart from regard */
  edge: Record<string, number>;
  /** regard between two students, "a|b" in slot order */
  ties: Record<string, number>;
  keepsakes: { id: string; turn: number }[];
  /** the last year's last term has been sat */
  finalSat?: boolean;
  /** years past the fourth granted for a capstone alone */
  grace?: number;
  heldBack?: number;
  /** parts that have been failed at a sitting: passing them later is a pass, not a thorough one */
  failed?: string[];
  /** S13.1: records made from then on also ask each year for the courses graduation needs, and count thorough preparation in the degree. Older ones keep their rules. */
  rules?: 2;
  /** turn the cohort goes its own ways, and whether it has */
  leaves: number;
  left?: boolean;
}

export const campusDef = (academy: string | undefined): CampusDef | undefined => (academy ? (find('campus', academy) as CampusDef | undefined) : undefined);
/** The record, if there is one. Never makes it. */
export const campusOf = (s: RunState): Campus | undefined => (st(s) as { campus?: Campus }).campus;
/** The record of the enrolled student, when the campus applies to where they study. */
export function studentCampus(s: RunState): { C: Campus; e: Enrollment; def: CampusDef } | undefined {
  const e = st(s).academy, C = campusOf(s), def = campusDef(e?.id);
  return e && C && def && C.academy === e.id ? { C, e, def } : undefined;
}
/** A student the new rules apply to (a student from before them keeps the old ones). */
export const campusRules = (s: RunState) => { const c = studentCampus(s); return c && !c.C.legacy ? c : undefined; };

export const YEAR_GATES = [9, 17, 25];
export const PART_CREDITS = { core: [3, 2], path: [4, 3] } as const;
export const partId = (course: string, part: 1 | 2) => (part === 1 ? course : `${course}:2`);
export function partOf(def: CampusDef, part: string) {
  const [course, n] = part.split(':');
  const c = def.courses.find(x => x.id === course);
  return c ? { course: c, part: (n === '2' ? 2 : 1) as 1 | 2 } : undefined;
}
export const creditsOf = (def: CampusDef, part: string) => { const p = partOf(def, part)!; return PART_CREDITS[p.course.path === 'core' ? 'core' : 'path'][p.part - 1]; };

/** The door a place was offered through decides the first path (set-out keeps it on the enrolment). */
export const pathFromDoor = (def: CampusDef, door?: string): Path => (def.paths.find(p => p.door && p.door === door)?.id as Path | undefined) ?? 'scholarship';

export function ensureCampus(s: RunState, fresh = false): { C: Campus; e: Enrollment; def: CampusDef } | undefined {
  const e = st(s).academy, def = campusDef(e?.id);
  if (!e || !def) return undefined;
  const S = st(s) as ReturnType<typeof st> & { campus?: Campus };
  if (S.campus?.academy !== e.id) {
    S.campus = { v: 1, rules: 2, academy: e.id, ...(!fresh && (e.credits > 0 || e.passed.length) ? { legacy: true } : {}), path: pathFromDoor(def, (e as { door?: string }).door),
      prep: {}, crafts: {}, marks: [], resit: [], seen: [], cohort: {}, edge: {}, ties: {}, keepsakes: [], leaves: e.enrolledTurn + 16 };
    meetCohort(s, S.campus, def);
  }
  return { C: S.campus, e, def };
}

/**
 * A new stay at a campus academy. The record is made here (or taken up again, keeping what was learned and who was met), so only students from before the campus
 * existed are ever treated by the old rules.
 */
export function campusEnrolled(s: RunState) {
  const e = st(s).academy; if (!e || !campusDef(e.id)) return;
  const returning = campusOf(s);
  if (returning?.academy === e.id) { returning.finalSat = false; returning.term = undefined; returning.resit = []; }
  else ensureCampus(s, true);
  // too far into a term to join it: the first year begins with the next
  if (calendar(s).dayOfSeason >= LATE) e.yearStart = s.clock.turn + 1;
}
export const LATE = 60;
export function probationPass(s: RunState, e: Enrollment) {
  if (e.status === 'probation' && ++e.probationPasses >= 2) { e.status = 'good'; e.strikes = 0; log(s, 'Probation lifted.', 'good'); }
}

/** Write the authored students into the world, once, with no draw on the run's stream. Someone already there (a predecessor's year) is never made a classmate again. */
function meetCohort(s: RunState, C: Campus, def: CampusDef) {
  const location = find('academy', def.id)!.location;
  for (const p of def.students) {
    let id = `${def.id}:${p.slot}`;
    const age = Math.max(11, ageYears(s) + p.age);
    if (s.npcs[id] || s.runId.split('~').includes(id)) {
      // (a successor may once have sat beside these students: they are never made their own classmate)
      // a generation later the names have changed: a plain newcomer takes the place in the year
      id = withDerivedRng(s, `campus:${def.id}:${p.slot}:${s.clock.turn}`, () => generateNpc(s, { role: 'student', location, age, young: age < 16 }).id);
    } else {
      s.npcs[id] = { id, name: p.name, race: p.race, role: 'student', location, morality: 5, honor: 10, skills: {}, values: [], personality: [...p.personality], likes: [],
        alive: true, generated: true, seed: seedFromString(`${s.seed}:${id}`), bornTurn: s.clock.turn - age * 4, ...(age < 16 ? { young: true } : {}) };
    }
    C.cohort[p.slot] = id;
    relation(s, id).loyalty = 40;
  }
}

export const person = (s: RunState, C: Campus, slot: string) => { const id = C.cohort[slot]; const n = id ? s.npcs[id] : undefined; return n?.alive ? n : undefined; };
export const regardFor = (s: RunState, C: Campus, slot: string) => s.relations[C.cohort[slot] ?? '']?.value ?? 0;
/** Regard moved by something shared or done in their presence. School quarrels stop short of open hostility. */
export function regard(s: RunState, C: Campus, slot: string, amount: number) {
  const n = person(s, C, slot); if (!n) return;
  const now = relation(s, n.id).value;
  addRel(s, n.id, amount < 0 ? Math.max(amount, Math.min(0, -35 - now)) : amount);
}
export const tieKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);

/** Millbrook classmates with a place here travel with the hero: `home` sends them back for the break, otherwise they go up. */
export function companyTravels(s: RunState, home: boolean) {
  const C = campusOf(s); const def = campusDef(C?.academy); if (!C || !def || st(s).academy?.id !== C.academy) return;
  const places = st(s).recruiting?.places ?? {}, academy = find('academy', C.academy)!.location, town = st(s).home;
  const company = (s.sys.social as { companions?: string[] } | undefined)?.companions ?? [];
  for (const [npc, p] of Object.entries(places)) {
    const n = s.npcs[npc];
    if (p.academy !== C.academy || !n?.alive || company.includes(npc) || n.mentor === 'hero') continue;
    const to = home ? town : academy;
    if (to && n.location !== to && (home ? n.location === academy : n.location === town || !p.left)) { n.location = to; p.left = !home; }
    C.cohort[`mill:${npc}`] = npc;
  }
}

/** What still stands between a student under the campus rules and a degree (the credits, year and capstone are the ordinary ones). */
export function campusBlocks(s: RunState): string | undefined {
  const c = campusRules(s); if (!c) return undefined;
  const { C, e, def } = c;
  if (C.term) return 'the term is not over';
  if (!C.finalSat) return 'the last term has not been sat';
  const passed = new Set(e.passed);
  if (def.courses.some(x => x.path === 'core' && !passed.has(x.id))) return 'a core course is not passed';
  if (def.courses.filter(x => x.path === C.path && passed.has(x.id)).length < 3) return 'three courses of the path are needed';
  if (!e.capstone) return 'the capstone';
  return undefined;
}

/**
 * What this year still asks before the next may begin: credits, and from the second year the courses a degree will need anyway, so a shortfall is seen while there is
 * still a year to mend it.
 */
export function yearShortfall(def: CampusDef, C: Campus, e: Enrollment): string | undefined {
  const year = e.year ?? 1, gate = YEAR_GATES[year - 1];
  if (gate === undefined) return undefined;
  const missing: string[] = [];
  if (e.credits < gate) missing.push(`${gate - e.credits} more of the ${gate} credits`);
  if (C.rules === 2) {
    // a paper still waiting for its resit does not yet count against the year: the resit was promised
    const passed = new Set([...e.passed, ...C.resit]);
    const core = def.courses.filter(c => c.path === 'core' && !passed.has(c.id));
    if (year >= 2 && core.length) missing.push(`the core course${core.length > 1 ? 's' : ''} ${core.map(c => c.name).join(' and ')}`);
    if (year >= 3 && !def.paths.some(p => def.courses.filter(c => c.path === p.id && passed.has(c.id)).length >= 3)) missing.push('three courses of one path');
  }
  return missing.length ? missing.join('; ') : undefined;
}

/** Rank from how the examinations went, so surplus credits do not buy honours. */
export function campusRank(C: Campus): 'pass' | 'merit' | 'honours' {
  const m = C.marks.length ? C.marks.reduce((a, b) => a + b, 0) / C.marks.length : 0;
  const [honours, merit] = C.rules === 2 ? [2.45, 2.2] : [2.55, 2.15];
  // honours is for work sustained over the whole degree: a repeated year rules it out
  return m >= honours && !(C.rules === 2 && C.heldBack) ? 'honours' : m >= merit ? 'merit' : 'pass';
}

/** The cohort goes its own ways. Called when the hero graduates, or once their four years are over and the hero is no longer studying beside them. */
export function releaseCohort(s: RunState, C: Campus) {
  if (C.left) return;
  C.left = true;
  growUp(s);
}
/**
 * Students who have left take up their work once they are grown; until then they are simply young. Also covers a cohort no record holds any more (a hero who died
 * studying, a stranger's year), so nobody stays a student for life.
 */
export function growUp(s: RunState) {
  const C = campusOf(s), studying = st(s).academy?.id;
  for (const def of all('campus') as CampusDef[]) {
    const id = def.id;
    const held = C?.academy === id && !C.left;
    if (studying === id && held) continue;
    const slots = new Set(def.students.map(p => `${id}:${p.slot}`));
    const members = new Set([...slots, ...(C?.academy === id ? Object.values(C.cohort) : [])]);
    for (const nid of members) {
      const n = s.npcs[nid]; if (!n?.alive || n.role !== 'student') continue;
      // whoever travels with the hero or learns from them stays where they are
      if (n.mentor === 'hero' || (s.sys.social as { companions?: string[] } | undefined)?.companions?.includes(nid)) continue;
      const age = (s.clock.turn - (n.bornTurn ?? 0)) / 4;
      if (held || age < 16) continue;
      const p = def.students.find(x => `${id}:${x.slot}` === nid || C?.cohort[x.slot] === nid);
      if (!p) continue;
      n.role = p.after.role; n.location = p.after.location; delete n.young;
    }
  }
}
/** A student of this campus keeps the capstone on their own record, never in a flag a successor would carry. */
export function passCapstone(s: RunState) {
  const c = studentCampus(s); if (!c || c.e.capstone) return;
  c.e.capstone = true;
  log(s, 'Your capstone is accepted.', 'good');
}
export const keep = (s: RunState, C: Campus, id: string) => { if (!C.keepsakes.some(k => k.id === id)) C.keepsakes.push({ id, turn: s.clock.turn }); };
