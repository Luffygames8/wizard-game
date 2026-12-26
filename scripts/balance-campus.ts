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
import { ageYears, type RunState } from '../src/core';
import { st } from '../src/systems/institutions/state';
import { campusOf, campusRank } from '../src/systems/institutions/campus';
import { career, student, ID } from '../src/systems/institutions/campus.testkit';
import { adult, child, study, newTally, d, type Plan, type Tally, type S } from './lib/academy-play';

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

function life(name: string, p: Plan, seed: number) {
  const t: Tally = newTally(seed);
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

