/**
 * S13.1 academic balance. Every life is played through actions and choices a player has: admission by the entrance examination (or an opening child's letter and
 * journey), no refilling of health, stamina or sanity, no cleared scenes. Controlled rows (`ctl_…`) keep the old test fixture (resources refilled, enrolled by effect)
 * so the two can be compared. Adults are born underworld, so the road to Duskhallow is open to them.
 *
 *   npx vite-node scripts/balance-campus.ts -- <out.jsonl> <seeds> <scenario...>     (no scenario: list them)
 *   npx vite-node scripts/balance-campus.ts -- --report <out.jsonl...>
 */
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { boot } from '../src/core/boot';
import { newRun } from '../src/core/run';
import { ageYears, choiceViews, choose, closeEvent, doAction, get, listActionOptions, type RunState } from '../src/core';
import { endSeason } from '../src/core/clock';
import { st } from '../src/systems/institutions/state';
import { campusOf, campusRank, campusDef } from '../src/systems/institutions/campus';
import { openParts, coursesWanted } from '../src/systems/institutions/term';
import { inTerm, faculty } from '../src/systems/institutions/academylife';
import { career, student, ID } from '../src/systems/institutions/campus.testkit';
import { settle, lesson, liveOneWeek, meetGuardian, meetTeacher, newChild } from '../src/sim/childDriver';
import { openLetters } from '../src/systems/institutions/intake';
import { metaFor } from '../src/sim/sim';

type S = RunState;
type Pick_ = 'best' | 'first' | 'worst';
interface Plan {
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
const diligent: Plan = { who: 'ordinary', exam: 'best', events: 'best', pursuit: 'library', path: 'scholarship', courses: 'smart', mentor: true, breaks: 'archive' };
const d = (p: Plan = {}): Plan => ({ ...diligent, ...p });
const SCENARIOS: Record<string, Plan> = {
  exceptional: d({ who: 'exceptional', lectures: 2 }),
  diligent: d(),
  diligent_remembrancers: d({ path: 'remembrancers' }),
  diligent_archivists: d({ path: 'archivists' }),
  weak_diligent: d({ who: 'weak', lectures: 2 }),
  neglectful: d({ skip: 2, pursuit: 'rest', exam: 'first', events: 'first', courses: 'careless', mentor: false, breaks: 'rest' }),
  neglectful_weak: d({ who: 'weak', skip: 2, pursuit: 'rest', exam: 'first', events: 'first', courses: 'careless', mentor: false, breaks: 'rest' }),
  work: d({ pursuit: 'work', breaks: 'work', mentor: false }),
  friends: d({ pursuit: 'friends', breaks: 'friends', mentor: false }),
  mastery: d({ path: 'remembrancers', pursuit: 'mentor', lectures: 4 }),
  unprepared: d({ exam: 'worst' }),
  unprepared_weak: d({ who: 'weak', exam: 'worst' }),
  automatic: d({ exam: 'first', events: 'first', mentor: false }),
  no_technique: d({ noCraft: true }),
  no_mentor: d({ mentor: false }),
  careless_courses: d({ courses: 'careless' }),
  rest: d({ pursuit: 'rest', breaks: 'rest' }),
  club: d({ pursuit: 'club:quiet_choir' }),
  project: d({ pursuit: 'project' }),
  probation: d({ absent: true }),
  probation_weak: d({ who: 'weak', absent: true }),
  child_faith: d({ child: 'faith', path: 'remembrancers', mentor: false }),
  child_research: d({ child: 'research', path: 'archivists', mentor: false }),
  skip_half: d({ skip: 2 }),
  skip_third: d({ skip: 3 }),
  careless_only: d({ pursuit: 'rest', exam: 'first', events: 'first', courses: 'careless', mentor: false, breaks: 'rest' }),
  refill_diligent: d({ refill: true }),
  ctl_diligent: d({ controlled: true }),
  ctl_weak: d({ who: 'weak', controlled: true }),
};

const BUY = { exceptional: { intellect: 3, willpower: 3, charisma: 3 }, ordinary: {}, weak: {} } as const;
function adult(seed: number, p: Plan): S | string {
  const weak = p.who === 'weak';
  const s = newRun({ mode: 'custom', seed, startAge: 16, class: weak ? 'swordsman' : 'wizard', race: weak ? 'ghoul' : 'wight', attrBuy: { ...BUY[p.who ?? 'ordinary'] } }, metaFor('all'));
  const prev: Record<string, string | null> = { [s.location]: null }, q = [s.location];
  while (q.length) { const a = q.shift()!; for (const b of Object.keys(get('location', a).connections ?? {})) if (!(b in prev)) { prev[b] = a; q.push(b); } }
  const road: string[] = [];
  for (let x: string | null = 'duskhallow'; x && x !== s.location; x = prev[x] ?? null) road.unshift(x);
  for (const to of road) { drain(s, p); const r = doAction(s, 'travel', { to }); if (!r.ok) return `road: ${r.msg}`; }
  for (let i = 0; i < 16 && !st(s).academy && s.status === 'active'; i++) { drain(s, p); doAction(s, 'academy_apply', { academy: ID }); if (!st(s).academy) endSeason(s); }
  return st(s).academy ? s : 'never admitted';
}
/** An opening child lives by the ordinary weekly actions until the Ossuary's letter comes, and accepts it. */
function child(seed: number, p: Plan): S | string {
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

interface Tally { first: number; firstPass: number; resits: number; resitPass: number; minSanity: number; years: number[]; year: number; craftUsed: number; probation: number; core: number[]; own: number[]; ready: number[]; seed: number }
function answer(s: S, p: Plan, t?: Tally) {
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
function drain(s: S, p: Plan, t?: Tally) { for (let i = 0; i < 20 && s.pending && s.status === 'active'; i++) answer(s, p, t); }

function courses(s: S, p: Plan, path: string) {
  const open = openParts(s);
  const rank = (o: { path: string; part: number }) => (o.path === 'core' ? 0 : o.path === path ? 1 : 3) + (o.part === 2 ? 1.5 : 0);
  const sorted = p.courses === 'careless' ? [...open].reverse() : [...open].sort((a, b) => rank(a) - rank(b));
  const out: string[] = [];
  let outside = 0;
  for (const o of sorted) { if (out.length >= coursesWanted(s)) break; if (o.path !== 'core' && o.path !== path && outside++) continue; out.push(o.id); }
  return out;
}
const worn = (s: S) => ['health', 'sanity'].some(id => s.res[id] && s.res[id].cur < s.res[id].max * 0.4);

function study(s: S, p: Plan, t: Tally) {
  const def = campusDef(ID)!;
  let term = 0, lastTurn = -1, asked = -1, lectured = -1, away = 0;
  for (let i = 0; i < 900 && s.status === 'active' && st(s).academy; i++) {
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

function life(name: string, p: Plan, seed: number) {
  const t: Tally = { first: 0, firstPass: 0, resits: 0, resitPass: 0, minSanity: 1, years: [], year: 1, craftUsed: 0, probation: 0, core: [], own: [], ready: [], seed };
  let s: S | string;
  if (p.controlled) {
    s = student(seed, 16, p.who === 'weak' ? 5 : 9);
    s = career(s, { path: p.path, pursuit: p.pursuit });
  } else {
    s = p.child ? child(seed, p) : adult(seed, p);
    if (typeof s === 'string') return { name, seed, out: s };
    const age = ageYears(s);
    const gold = s.gold;
    study(s, p, t);
    Object.assign(t, { entry: age, gold: s.gold - gold });
  }
  const C = campusOf(s)!;
  const out = s.flags[`graduated:${ID}`] ? 'graduated' : st(s).expelled.includes(ID) ? 'expelled' : s.status !== 'active' ? `lost:${s.status}` : 'unfinished';
  return { name, seed, out, rank: out === 'graduated' ? campusRank(C) : undefined, held: C.heldBack ?? 0, mean: C.marks.length ? C.marks.reduce((a, b) => a + b, 0) / C.marks.length : 0,
    crafts: Object.keys(C.crafts).length, friends: Object.values(C.cohort).filter(id => (s as S).relations[id]?.value >= 25).length, scenes: C.seen.length, ...t };
}

function report(files: string[]) {
  const all = files.flatMap(f => readFileSync(f, 'utf8').trim().split('\n').map(l => JSON.parse(l))) as any[];
  const names = Object.keys(SCENARIOS).filter(n => all.some(l => l.name === n));
  console.log('| scenario | studied | graduated % | expelled % | other % | held back % | pass / merit / honours % of degrees | first sitting passed % | mean mark | credits at end of years 1,2,3 | techniques | friends | lowest sanity % | put on probation % |');
  console.log(`|---|${'---|'.repeat(13)}`);
  for (const n of names) {
    const every = all.filter(l => l.name === n), g = every.filter(l => l.held !== undefined);
    const pct = (k: number, m = g.length) => (m ? Math.round((100 * k) / m) : 0);
    const mean = (f: (l: any) => number | undefined) => { const v = g.map(f).filter((x): x is number => x !== undefined); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0; };
    const grads = g.filter(l => l.out === 'graduated'), deg = (r: string) => pct(grads.filter(l => l.rank === r).length, grads.length);
    const first = g.reduce((a, l) => a + (l.first ?? 0), 0);
    console.log(`| ${n} | ${g.length}/${every.length} | ${pct(grads.length)} | ${pct(g.filter(l => l.out === 'expelled').length)} | ${pct(g.filter(l => !['graduated', 'expelled'].includes(l.out)).length)} | ${pct(g.filter(l => l.held).length)} | ${deg('pass')} / ${deg('merit')} / ${deg('honours')} | ${first ? pct(g.reduce((a, l) => a + l.firstPass, 0), first) : '-'} | ${mean(l => l.mean).toFixed(2)} | ${[0, 1, 2].map(i => mean(l => l.years?.[i]).toFixed(0)).join(', ')} | ${mean(l => l.crafts).toFixed(1)} | ${mean(l => l.friends).toFixed(1)} | ${Math.round(100 * mean(l => l.minSanity ?? 1))} | ${pct(g.filter(l => l.probation).length)} |`);
  }
}

const argv = process.argv.slice(2).filter(a => a !== '--' && !a.endsWith('.ts'));
if (argv[0] === '--report') { boot(); report(argv.slice(1)); }
else if (argv.length < 3) console.log(Object.keys(SCENARIOS).join(' '));
else {
  boot();
  const [out, seeds, ...names] = argv;
  const have = new Set(existsSync(out) ? readFileSync(out, 'utf8').trim().split('\n').filter(Boolean).map(l => { const x = JSON.parse(l); return `${x.name}:${x.seed}`; }) : []);
  for (const name of names) {
    for (let i = 0; i < Number(seeds); i++) if (!have.has(`${name}:${1000 + i}`)) appendFileSync(out, `${JSON.stringify(life(name, SCENARIOS[name], 1000 + i))}\n`);
    console.log(`done ${name}`);
  }
}

