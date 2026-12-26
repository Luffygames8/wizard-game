/** Playing the academy the way a player does: admission, terms, examinations. Shared by the balance and career simulators; nothing is injected. */
import { newRun } from '../../src/core/run';
import { ageYears, choiceViews, choose, closeEvent, doAction, get, listActionOptions, type RunState } from '../../src/core';
import { endSeason } from '../../src/core/clock';
import { st } from '../../src/systems/institutions/state';
import { campusOf, campusDef } from '../../src/systems/institutions/campus';
import { openParts, coursesWanted } from '../../src/systems/institutions/term';
import { inTerm, faculty } from '../../src/systems/institutions/academylife';
import { ID } from '../../src/systems/institutions/campus.testkit';
import { settle, lesson, liveOneWeek, meetGuardian, meetTeacher, newChild } from '../../src/sim/childDriver';
import { openLetters } from '../../src/systems/institutions/intake';
import { metaFor } from '../../src/sim/sim';

export type S = RunState;
type Pick_ = 'best' | 'first' | 'worst';
export interface Plan {
  who?: 'exceptional' | 'ordinary' | 'weak';
  exam?: Pick_; events?: Pick_;
  pursuit?: string; path?: string;
  /** every n-th term is let go by unplanned */
  skip?: number;
  /** courses taken by how useful they are, or whatever is listed first from the end */
  courses?: 'smart' | 'careless';
  mentor?: boolean; lectures?: number;
  breaks?: string;
  /** stays away for the first two terms, then works */
  absent?: boolean;
  /** never uses a learned technique at an examination */
  noCraft?: boolean;
  child?: 'faith' | 'research' | 'magic';
  controlled?: boolean;
  /** the realistic plan with resources topped up, to measure what that alone does */
  refill?: boolean;
}
export const diligent: Plan = { who: 'ordinary', exam: 'best', events: 'best', pursuit: 'library', path: 'scholarship', courses: 'smart', mentor: true, breaks: 'archive' };
export const d = (p: Plan = {}): Plan => ({ ...diligent, ...p });
export const BUY = { exceptional: { intellect: 3, willpower: 3, charisma: 3 }, ordinary: {}, weak: {} } as const;
export function adult(seed: number, p: Plan, cls?: string): S | string {
  const weak = p.who === 'weak';
  const s = newRun({ mode: 'custom', seed, startAge: 16, class: cls ?? (weak ? 'swordsman' : 'wizard'), race: weak ? 'ghoul' : 'wight', attrBuy: { ...BUY[p.who ?? 'ordinary'] } }, metaFor('all'));
  const prev: Record<string, string | null> = { [s.location]: null }, q = [s.location];
  while (q.length) { const a = q.shift()!; for (const b of Object.keys(get('location', a).connections ?? {})) if (!(b in prev)) { prev[b] = a; q.push(b); } }
  const road: string[] = [];
  for (let x: string | null = 'duskhallow'; x && x !== s.location; x = prev[x] ?? null) road.unshift(x);
  for (const to of road) { drain(s, p); const r = doAction(s, 'travel', { to }); if (!r.ok) return `road: ${r.msg}`; }
  for (let i = 0; i < 16 && !st(s).academy && s.status === 'active'; i++) { drain(s, p); doAction(s, 'academy_apply', { academy: ID }); if (!st(s).academy) endSeason(s); }
  return st(s).academy ? s : 'never admitted';
}
/** An opening child lives by the ordinary weekly actions until the Ossuary's letter comes, and accepts it. */
export function child(seed: number, p: Plan): S | string {
  const s = newChild(seed, ['destitute', 'peasant', 'commoner', 'burgher'][seed % 4], metaFor('all'));
  meetTeacher(s); meetGuardian(s); lesson(s);
  for (let i = 0; i < 1200 && ageYears(s) < 16; i++) {
    settle(s);
    for (const l of openLetters(s)) { if (l.academy === ID) { if (doAction(s, 'academy_set_out', { academy: ID }).ok) return s; } else doAction(s, 'academy_decline', { academy: l.academy }); }
    for (const o of ['academy_send_application', 'academy_trial']) for (const x of listActionOptions(s, o).map(y => y.params)) if (!(x as { approach?: string }).approach || (x as { approach: string }).approach === 'steady') doAction(s, o, x);
    settle(s);
    liveOneWeek(s, p.child!, true);
  }
  return 'no offer';
}

export interface Tally { first: number; firstPass: number; resits: number; resitPass: number; minSanity: number; years: number[]; year: number; craftUsed: number; probation: number; core: number[]; own: number[]; ready: number[]; seed: number }
export function answer(s: S, p: Plan, t?: Tally) {
  if (s.pending!.result) { closeEvent(s); return; }
  const open = choiceViews(s).filter(v => v.enabled);
  const exam = s.pending!.id.startsWith('oss_ex_');
  const how = (exam ? p.exam : p.events) ?? 'first';
  let pool = p.noCraft && exam ? open.filter(v => v.badge !== 'Practised') : open;
  if (!pool.length) pool = open;
  // a thoughtful player takes the best attempt there is rather than putting it off; only scenes with something to attempt are weighed
  const tries = pool.filter(x => x.odds);
  const v = how === 'first' || !tries.length ? pool[0] : [...tries].sort((a, b) => (how === 'best' ? b.odds!.pSuccess - a.odds!.pSuccess : a.odds!.pSuccess - b.odds!.pSuccess))[0];
  const sitting = exam ? campusOf(s)?.term?.exams?.find(x => x.state === 'open') : undefined;
  if (exam && t && v.badge === 'Practised') t.craftUsed++;
  if (sitting && t) t.ready.push(Math.min(4, Math.floor(((campusOf(s)!.prep[sitting.part] ?? 0) + (st(s).academy!.prep ?? 0)) / 2)) + (st(s).academy!.mentor ? 1 : 0));
  choose(s, v.index);
  if (sitting && t && sitting.tier) {
    const passed = sitting.tier === 'merit' || sitting.tier === 'pass' || (sitting.tier === 'scrape' && sitting.sitting === 2);
    if (sitting.sitting === 1) { t.first++; if (passed) t.firstPass++; } else { t.resits++; if (passed) t.resitPass++; }
  }
}
export function drain(s: S, p: Plan, t?: Tally) { for (let i = 0; i < 20 && s.pending && s.status === 'active'; i++) answer(s, p, t); }

function courses(s: S, p: Plan, path: string) {
  const open = openParts(s);
  const rank = (o: { path: string; part: number }) => (o.path === 'core' ? 0 : o.path === path ? 1 : 3) + (o.part === 2 ? 1.5 : 0);
  const sorted = p.courses === 'careless' ? [...open].reverse() : [...open].sort((a, b) => rank(a) - rank(b));
  const out: string[] = [];
  let outside = 0;
  for (const o of sorted) { if (out.length >= coursesWanted(s)) break; if (o.path !== 'core' && o.path !== path && outside++) continue; out.push(o.id); }
  return out;
}
export const newTally = (seed: number): Tally => ({ first: 0, firstPass: 0, resits: 0, resitPass: 0, minSanity: 1, years: [], year: 1, craftUsed: 0, probation: 0, core: [], own: [], ready: [], seed });
const worn = (s: S) => ['health', 'sanity'].some(id => s.res[id] && s.res[id].cur < s.res[id].max * 0.4);

export function study(s: S, p: Plan, t: Tally, until?: (s: S) => boolean) {
  const def = campusDef(ID)!;
  let term = 0, lastTurn = -1, asked = -1, lectured = -1, away = 0;
  for (let i = 0; i < 900 && s.status === 'active' && st(s).academy && !until?.(s); i++) {
    const e = st(s).academy!;
    if (p.refill) for (const id of ['health', 'stamina', 'sanity']) s.res[id].cur = s.res[id].max;
    t.minSanity = Math.min(t.minSanity, s.res.sanity.cur / s.res.sanity.max);
    if ((e.year ?? 1) > t.year) {
      const C0 = campusOf(s)!, has = (path: string) => def.courses.filter(c => c.path === path && e.passed.includes(c.id)).length;
      t.years.push(e.credits); t.core.push(has('core')); t.own.push(has(C0.path)); t.year = e.year ?? 1;
    }
    if (s.pending) { answer(s, p, t); continue; }
    const C = campusOf(s)!, path = p.path ?? 'scholarship';
    if (inTerm(s)) {
      if (p.mentor && !e.mentor && asked !== s.clock.turn) { asked = s.clock.turn; for (const f of faculty(s, ID)) if (!st(s).academy?.mentor) doAction(s, 'academy_seek_mentor', { npc: f.npc }); continue; }
      if (C.path !== path) doAction(s, 'campus_change_path', { path });
      if (s.clock.turn !== lastTurn) { lastTurn = s.clock.turn; term++; }
      if (p.lectures && lectured !== s.clock.turn && !C.term) { lectured = s.clock.turn; for (let k = 0; k < p.lectures; k++) doAction(s, 'academy_lecture', { npc: faculty(s, ID)[k % 5].npc }); continue; }
      // which terms are missed varies from life to life and year to year, so skipping never happens to line up with the last term
      if (!(p.skip && ((Math.imul(t.seed * 31 + term, 2654435761) >>> 16) % p.skip) === 0)) {
        let chosen = courses(s, p, C.path);
        if (C.path !== path && (e.year ?? 1) >= 2) { const other = openParts(s).find(o => o.path === path); if (other && !chosen.includes(other.id)) chosen = [chosen[0], other.id].filter(Boolean); }
        const pursuit = p.events === 'best' && worn(s) ? 'rest' : p.pursuit ?? 'library';
        if (doAction(s, 'campus_term', { courses: chosen, pursuit: def.pursuits.some(x => x.id === pursuit) ? pursuit : 'library' }).ok) continue;
        if (s.pending) continue;
      }
    } else if (p.absent && away === 0) {
      // goes off in the first break and does not come back for two terms: absent without leave, a strike, probation
      away = 1; const to = Object.keys(get('location', s.location).connections ?? {})[0];
      if (doAction(s, 'travel', { to }).ok) { for (let k = 0; k < 8 && s.clock.turn - e.enrolledTurn < 6 && s.status === 'active'; k++) { drain(s, p, t); endSeason(s); } drain(s, p, t); doAction(s, 'travel', { to: 'duskhallow' }); if (st(s).academy?.status === 'probation') t.probation = 1; }
      continue;
    } else if (doAction(s, 'campus_break', { activity: p.events === 'best' && worn(s) ? 'rest' : p.breaks ?? 'archive' }).ok) continue;
    endSeason(s);
  }
}

