/**
 * Recruitment balance. Opening children live from ten to sixteen, apply wherever they may, sit the Assessment at the examiners' 1st, 3rd and 5th visits and meet the
 * real yearly intakes. Every life is played by `src/sim/childDriver.ts`: actions and choices only, the same ones a player has. The same seeds are used in every scenario.
 *
 * Two kinds of scenario, always reported apart:
 *   - player-achievable: no talent, practice or decision is set by hand. Gold is emptied (nothing may depend on it), and the driver waits to the hour it wants,
 *     which a player reaches by waiting an hour at a time;
 *   - synthetic (`syn_…`): talent is set, the unnamed field is made stronger or weaker, or the child is born into a household the opening never deals. No player can choose either; they exist to measure the extremes.
 *
 *   npx vite-node scripts/balance-recruitment.ts -- <out.jsonl> <seeds> <scenario...>      (no scenario: list them)
 *   npx vite-node scripts/balance-recruitment.ts -- --report <out.jsonl...>
 */
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { boot } from '../src/core/boot';
import { ageYears, calendar, character, deserialize, doAction, listActionOptions, markPos, SCHOOL, serialize, type RunState } from '../src/core';
import { ensureSpatial, spatial } from '../src/systems/spatial';
import { assessmentState, visiting } from '../src/systems/assessment';
import { st } from '../src/systems/institutions/state';
import { ACADEMIES, DISC, type Disc } from '../src/systems/institutions/admission';
import { gather, holdIntake, openLetters, recruiting } from '../src/systems/institutions/intake';
import { lesson, liveOneWeek, meetGuardian, meetTeacher, newChild, settle, waitTo } from '../src/sim/childDriver';
import { metaFor } from '../src/sim/sim';

type S = RunState;
/** the households an opening life is actually born into (awakening/opening.ts) */
const FAMILIES = ['destitute', 'peasant', 'commoner', 'burgher'];
interface Plan { family?: string; lessons?: boolean; meet?: boolean; interests?: Disc[]; from?: number; /** stop after this many weeks of practice */ weeks?: number; sits?: boolean; talent?: Partial<Record<Disc, number>>; strength?: number }
const base: Plan = { lessons: true, meet: true, sits: true };
const max = (d: Disc, p: Plan = {}): Plan => ({ ...base, interests: [d], talent: { [d]: 6 }, ...p });
const SCENARIOS: Record<string, Plan> = {
  // ---- player-achievable
  ...Object.fromEntries(DISC.map(d => [`focus_${d}`, { ...base, interests: [d] }])),
  lessons_only: { ...base, interests: [] },
  nothing: { ...base, lessons: false, interests: [], sits: false },
  generalist: { ...base, interests: ['smithing', 'alchemy', 'bond'] },
  pair_magic_research: { ...base, interests: ['research', 'magic'] },
  pair_faith_research: { ...base, interests: ['faith', 'research'] },
  pair_exploration_bond: { ...base, interests: ['exploration', 'bond'] },
  pair_exploration_research: { ...base, interests: ['exploration', 'research'] },
  pair_alchemy_bond: { ...base, interests: ['alchemy', 'bond'] },
  pair_smithing_research: { ...base, interests: ['smithing', 'research'] },
  pair_martial_magic: { ...base, interests: ['martial', 'magic'] },
  no_teacher: { ...base, lessons: false, meet: false, interests: ['smithing'] },
  skip_smithing: { ...base, interests: ['smithing'], sits: false },
  skip_magic: { ...base, interests: ['magic'], sits: false },
  late_smithing: { ...base, interests: ['smithing'], from: 13 },
  late_magic: { ...base, interests: ['magic'], from: 13 },
  late_faith: { ...base, interests: ['faith'], from: 13 },
  brief_smithing: { ...base, interests: ['smithing'], weeks: 3 },
  brief6_smithing: { ...base, interests: ['smithing'], weeks: 6 },
  ...Object.fromEntries(FAMILIES.map(f => [`family_${f}`, { ...base, family: f, interests: ['alchemy'] }])),
  // ---- synthetic
  ...Object.fromEntries((['magic', 'research', 'smithing', 'bond', 'alchemy', 'martial', 'faith', 'exploration'] as Disc[]).map(d => [`syn_max_${d}`, max(d)])),
  syn_max_none: { ...base, interests: [], talent: Object.fromEntries(DISC.map(d => [d, 6])) },
  syn_max_brief: max('magic', { weeks: 3 }),
  syn_max_six_weeks: max('faith', { weeks: 6 }),
  syn_max_idle: { ...base, lessons: false, interests: [], talent: Object.fromEntries(DISC.map(d => [d, 6])) },
  ...Object.fromEntries(['gentry', 'noble'].map(f => [`syn_family_${f}`, { ...base, family: f, interests: ['alchemy'] }])),
  syn_max_unrelated: { ...base, interests: ['smithing'], talent: { magic: 6 } },
  syn_max_late: max('magic', { from: 13 }),
  syn_weak_field: { ...base, interests: ['smithing'], strength: -5 },
  syn_strong_field: { ...base, interests: ['smithing'], strength: 5 },
};

function life(name: string, p: Plan, seed: number) {
  const s = newChild(seed, p.family ?? FAMILIES[seed % FAMILIES.length], metaFor('all')); s.gold = 0;
  for (const [d, v] of Object.entries(p.talent ?? {})) character(s).talent[d] = v;
  if (p.meet) meetTeacher(s);
  meetGuardian(s);
  if (p.lessons) lesson(s);
  const start = s.clock.turn, seen = new Set<string>();
  const rows: Record<string, { applied: number; offered: number; full: number; standard: number; unpractised: number; scores: number[] }> = {};
  let first: { academy: string; accepted: boolean; enrolled: boolean; age: number } | undefined;
  let visit = 0, was = false, weekNo = 0, practised = 0; const sittings: number[] = [];
  const read = () => {
    for (const [key, k] of Object.entries(recruiting(s).intakes)) if (!seen.has(key) && k.hero) {
      seen.add(key); const id = key.split(':')[0]; const row = (rows[id] ??= { applied: 0, offered: 0, full: 0, standard: 0, unpractised: 0, scores: [] });
      if (k.hero !== 'no_trial') { row.applied++; row[k.hero]++; row.scores.push(k.score!); }
    }
    settle(s);
    // take up the first letter on a copy, to see the whole way to a place; on the life itself turn letters down so it can keep being measured
    const letters = openLetters(s);
    if (letters.length && !first) {
      const c = deserialize(serialize(s, 0)); settle(c);
      const ok = doAction(c, 'academy_set_out', { academy: letters[0].academy }).ok;
      first = { academy: letters[0].academy, accepted: ok, enrolled: ok && st(c).academy?.id === letters[0].academy, age: ageYears(s) };
    }
    for (const l of letters) doAction(s, 'academy_decline', { academy: l.academy });
  };
  for (let i = 0; i < 1200 && ageYears(s) < 16; i++) {
    read();
    for (const o of listActionOptions(s, 'academy_send_application')) doAction(s, 'academy_send_application', o.params);
    for (const o of listActionOptions(s, 'academy_trial')) if ((o.params as { approach: string }).approach === 'steady') doAction(s, 'academy_trial', o.params);
    settle(s);
    const now = visiting(s) && !!s.flags['assessment:news'];
    if (p.sits && now && !was && ++visit % 2 === 1) {
      waitTo(s, 9); const seat = markPos(SCHOOL.map, SCHOOL.seat)!; ensureSpatial(s); Object.assign(spatial(s)!, { map: SCHOOL.map, x: seat.x + 1, y: seat.y });
      const show = (p.interests ?? [])[0];
      if (doAction(s, 'assessment_sit').ok) { settle(s, [show ? NAMES[show]! : 'Only the common paper', 'No, that', 'Steadily']); sittings.push(assessmentState(s).results.length); }
    }
    was = now;
    // synthetic only: decide this coming season's intakes with a stronger or weaker field before the hook would
    if (p.strength) for (const [id, a] of Object.entries(ACADEMIES)) {
      const next = { spring: 0, summer: 1, autumn: 2, winter: 3 }[a.season];
      if (calendar(s).dayOfSeason >= 80 && (['spring', 'summer', 'autumn', 'winter'].indexOf(calendar(s).season) + 1) % 4 === next) { s.clock.turn++; gather(s); holdIntake(s, id, p.strength); s.clock.turn--; settle(s); }
    }
    const active = (!p.from || ageYears(s) >= p.from) && (p.weeks === undefined || practised < p.weeks) ? p.interests ?? [] : [];
    const interest = active.length ? active[weekNo++ % active.length] : undefined;
    if (interest) practised++;
    liveOneWeek(s, interest, !!p.lessons);
  }
  read();   // an answer that came in the last week counts too
  const practice = (s.sys.childhood as { practice?: Record<string, number> }).practice ?? {};
  // a child with no teacher has no one to begin study or quiet attention with; every other interest asked for must have been reached
  for (const d of p.interests ?? []) if (!(practice[d] > 0)) throw new Error(`${name} seed ${seed}: ${d} was never practised`);
  if (p.sits && sittings.length < 3) throw new Error(`${name} seed ${seed}: only ${sittings.length} sittings`);
  return { name, seed, family: s.hero.family, seasons: s.clock.turn - start, rows, first, obs: recruiting(s).ev.obs.length, appraisals: recruiting(s).ev.appraisals.length };
}
const NAMES: Partial<Record<Disc, string>> = { research: 'Study', magic: 'Quiet attention', faith: 'lamp', smithing: 'Ironwork', alchemy: 'Herbs', bond: 'Animals', exploration: 'bounds', martial: 'Staff' };

function report(files: string[]) {
  const all = files.flatMap(f => readFileSync(f, 'utf8').trim().split('\n').map(l => JSON.parse(l))) as ReturnType<typeof life>[];
  const order = Object.keys(SCENARIOS);
  const names = [...new Set(all.map(l => l.name))].sort((a, b) => order.indexOf(a) - order.indexOf(b));
  const short: Record<string, string> = { royal_arcanum: 'Royal', skald_dojo: 'Skald', starlight_conservatory: 'Starlight', anvil_college: 'Anvil', tidewright_college: 'Tidewright', ossuary_athenaeum: 'Ossuary', concordium_arcanum: 'Concord', grand_forge_collegium: 'Forge' };
  const pct = (n: number, d: number) => (d ? Math.round((100 * n) / d) : 0);
  const table = (title: string, group: string[]) => {
    console.log(`\n${title}: share of lives, % | offer from each academy | any offer | delivered = accepted = enrolled | median age of first offer`);
    console.log(`| scenario | n | ${Object.values(short).join(' | ')} | any | accepted | enrolled | age |`);
    console.log(`|---|---|${'---|'.repeat(12)}`);
    for (const n of group) {
      const g = all.filter(l => l.name === n), offered = g.filter(l => l.first);
      const ages = offered.map(l => l.first!.age).sort((a, b) => a - b);
      console.log(`| ${n} | ${g.length} | ${Object.keys(short).map(a => pct(g.filter(l => l.rows[a]?.offered).length, g.length)).join(' | ')} | ${pct(offered.length, g.length)} | ${pct(offered.filter(l => l.first!.accepted).length, g.length)} | ${pct(offered.filter(l => l.first!.enrolled).length, g.length)} | ${ages.length ? ages[Math.floor(ages.length / 2)] : '-'} |`);
    }
  };
  table('Player-achievable', names.filter(n => !n.startsWith('syn_')));
  table('Synthetic experiments', names.filter(n => n.startsWith('syn_')));
  console.log('\nPer application, player-achievable lives:  academy | route | applications | offered % | refused full % | below standard % | too little own work % | median score');
  for (const [a, label] of Object.entries(short)) {
    const rs = all.filter(l => !l.name.startsWith('syn_')).map(l => l.rows[a]).filter(Boolean); const sum = (k: 'applied' | 'offered' | 'full' | 'standard' | 'unpractised') => rs.reduce((x, r) => x + r[k], 0);
    const sc = rs.flatMap(r => r.scores).sort((x, y) => x - y);
    console.log(`| ${label} | ${ACADEMIES[a].route} | ${sum('applied')} | ${pct(sum('offered'), sum('applied'))} | ${pct(sum('full'), sum('applied'))} | ${pct(sum('standard'), sum('applied'))} | ${pct(sum('unpractised'), sum('applied'))} | ${sc.length ? sc[Math.floor(sc.length / 2)] : '-'} |`);
  }
}

const argv = process.argv.slice(2).filter(a => a !== '--' && !a.endsWith('.ts'));
if (argv[0] === '--report') report(argv.slice(1));
else if (argv.length < 3) console.log(Object.keys(SCENARIOS).join(' '));
else {
  boot();
  const [out, seeds, ...names] = argv;
  // a run that was cut short goes on from what it had written
  const have = new Set(existsSync(out) ? readFileSync(out, 'utf8').trim().split('\n').filter(Boolean).map(l => { const x = JSON.parse(l); return `${x.name}:${x.seed}`; }) : []);
  for (const name of names) {
    for (let i = 0; i < Number(seeds); i++) if (!have.has(`${name}:${1000 + i}`)) appendFileSync(out, `${JSON.stringify(life(name, SCENARIOS[name], 1000 + i))}\n`);
    console.log(`done ${name}`);
  }
}
