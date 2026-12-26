/**
 * S12 balance: opening children live from ten to sixteen through the real week plan, apply wherever they may, sit the Assessment at the examiners' 1st, 3rd and 5th
 * visits, and meet the real yearly intakes. The same seeds are used in every scenario. Interests are begun with the effect the game's scenes use (childPractice with the
 * person who offers it); the conversations that lead there are covered by the story tests, not here.
 *   npx vite-node scripts/balance-recruitment.ts -- <out.jsonl> <seeds> <scenario...>      (no scenario: list them)
 *   npx vite-node scripts/balance-recruitment.ts -- --report <out.jsonl...>
 */
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { boot } from '../src/core/boot';
import { advanceMinutes, ageYears, applyEffects, calendar, character, choiceViews, choose, closeEvent, DAY, deserialize, doAction, HOUR, listActionOptions, markPos, newCtx, SCHOOL, serialize, type RunState } from '../src/core';
import { ensureSpatial, spatial } from '../src/systems/spatial';
import { newOpeningRun, awakeningState } from '../src/systems/awakening';
import { guardianId, teacherId } from '../src/systems/morning';
import { weekOptions } from '../src/systems/morning/week';
import { assessmentState, visiting } from '../src/systems/assessment';
import { st } from '../src/systems/institutions/state';
import { ACADEMIES, DISC, type Disc } from '../src/systems/institutions/admission';
import { gather, holdIntake, openLetters, recruiting } from '../src/systems/institutions/intake';
import { metaFor } from '../src/sim/sim';

type S = RunState;
const FAMILIES = ['destitute', 'peasant', 'commoner', 'burgher', 'gentry', 'noble'];
interface Plan { family?: string; lessons?: boolean; meet?: boolean; interests?: Disc[]; from?: number; talent?: number; sits?: boolean; strength?: number }
const base: Plan = { lessons: true, meet: true, sits: true };
const SCENARIOS: Record<string, Plan> = {
  ...Object.fromEntries(DISC.map(d => [`focus_${d}`, { ...base, interests: [d] }])),
  lessons_only: { ...base, interests: [] },
  nothing: { ...base, lessons: false, interests: [], sits: false },
  generalist: { ...base, interests: ['smithing', 'alchemy', 'bond'] },
  mixed: { ...base, interests: ['research', 'magic'] },
  no_teacher: { ...base, lessons: false, meet: false, interests: ['smithing'] },
  skip_smithing: { ...base, interests: ['smithing'], sits: false },
  skip_magic: { ...base, interests: ['magic'], sits: false },
  late_smithing: { ...base, interests: ['smithing'], from: 13 },
  late_magic: { ...base, interests: ['magic'], from: 13 },
  ...Object.fromEntries((['magic', 'research', 'smithing', 'bond', 'alchemy', 'martial'] as Disc[]).map(d => [`gifted_${d}`, { ...base, interests: [d], talent: 6 }])),
  weak_field: { ...base, interests: ['smithing'], strength: -5 },
  strong_field: { ...base, interests: ['smithing'], strength: 5 },
  ...Object.fromEntries(FAMILIES.map(f => [`family_${f}`, { ...base, family: f, interests: ['alchemy'] }])),
};

const at = (s: S, x: number, y: number, map = 'millbrook') => { ensureSpatial(s); Object.assign(spatial(s)!, { map, x, y }); };
const until = (s: S, h: number) => advanceMinutes(s, ((h - calendar(s).hour + 24) % 24) * HOUR);
function settle(s: S, wants: string[] = []) {
  for (let i = 0; i < 20 && s.pending; i++) {
    if (s.pending.result) { closeEvent(s); continue; }
    const v = choiceViews(s); choose(s, (wants.map(w => v.find(x => x.text.includes(w))).find(Boolean) ?? v.find(x => /my thing|Sit down|Thank you|That is all|I will think|I will answer/.test(x.text)) ?? v[0]).index);
  }
  s.pending = undefined; s.queue = [];
}
const who = (s: S, d: Disc): string | undefined => ({
  research: teacherId(s), magic: teacherId(s), faith: guardianId(s), smithing: 'hl_miller_odo', alchemy: 'hl_herbalist_wren',
  bond: 'hl_tamer_bramble', exploration: 'hl_reeve_hollis', martial: awakeningState(s)?.peers[0],
})[d];
const NAMES: Partial<Record<Disc, string>> = { research: 'Study', magic: 'Quiet attention', faith: 'lamp', smithing: 'Ironwork', alchemy: 'Herbs', bond: 'Animals', exploration: 'bounds', martial: 'Staff' };

function life(name: string, p: Plan, seed: number) {
  const s = newOpeningRun({ seed, family: p.family ?? FAMILIES[seed % FAMILIES.length] }, metaFor('all')); s.gold = 0;
  if (p.talent !== undefined) for (const d of p.interests!) character(s).talent[d] = p.talent;
  at(s, 19, 8); doAction(s, 'opening_wait_awakening'); doAction(s, 'opening_go_home'); until(s, 9);
  const talk = (id?: string, wants: string[] = []) => { if (id && doAction(s, 'spatial_talk', { npc: id }).ok) settle(s, wants); };
  if (p.meet) talk(teacherId(s), ['Just say hello']);
  talk(guardianId(s), ['Strange', 'Quiet']);
  if (p.lessons) { at(s, 4, 6, 'millbrook_school'); if (doAction(s, 'child_lessons').ok) settle(s, ['No, not me']); at(s, 19, 8); }
  const start = s.clock.turn, seen = new Set<string>();
  const rows: Record<string, { applied: number; offered: number; full: number; standard: number; scores: number[] }> = {};
  let first: { academy: string; accepted: boolean; enrolled: boolean; age: number } | undefined;
  let visit = 0, was = false, weekNo = 0; const sittings: number[] = [];
  for (let i = 0; i < 1200 && ageYears(s) < 16; i++) {
    const R = recruiting(s);
    // intakes held by the season hooks use an ordinary year; a strong or weak field is measured by deciding first, ourselves
    for (const [key, k] of Object.entries(R.intakes)) if (!seen.has(key) && k.hero) {
      seen.add(key); const id = key.split(':')[0]; const row = (rows[id] ??= { applied: 0, offered: 0, full: 0, standard: 0, scores: [] });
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
    for (const o of listActionOptions(s, 'academy_send_application')) doAction(s, 'academy_send_application', o.params);
    for (const o of listActionOptions(s, 'academy_trial')) if ((o.params as { approach: string }).approach === 'steady') doAction(s, 'academy_trial', o.params);
    settle(s);
    const now = visiting(s) && !!s.flags['assessment:news'];
    if (p.sits && now && !was && ++visit % 2 === 1) {
      until(s, 9); const seat = markPos(SCHOOL.map, SCHOOL.seat)!; at(s, seat.x + 1, seat.y, SCHOOL.map);
      const show = (p.interests ?? [])[0];
      if (doAction(s, 'assessment_sit').ok) { settle(s, [show ? NAMES[show]! : 'Only the common paper', 'No, that', 'Steadily']); sittings.push(assessmentState(s).results.length); }
    }
    was = now;
    // the week itself
    if (p.strength) for (const [id, a] of Object.entries(ACADEMIES)) {
      // decide this coming season's intakes with the stronger or weaker field before the hook would
      const next = { spring: 0, summer: 1, autumn: 2, winter: 3 }[a.season];
      if (calendar(s).dayOfSeason >= 80 && (['spring', 'summer', 'autumn', 'winter'].indexOf(calendar(s).season) + 1) % 4 === next) { s.clock.turn++; gather(s); holdIntake(s, id, p.strength); s.clock.turn--; settle(s); }
    }
    at(s, 19, 8);
    const active = !p.from || ageYears(s) >= p.from ? p.interests ?? [] : [];
    const interest = active.length ? active[weekNo++ % active.length] : undefined;
    const o = weekOptions(s);
    if (interest && (typeof o === 'string' || !o.interests.some(x => x.id === interest))) {
      const npc = who(s, interest);
      if (npc) applyEffects(s, [{ op: 'childPractice', discipline: interest, minutes: 120 } as never], newCtx({ source: 'balance', npc }));
      settle(s);
    }
    const plan = weekOptions(s);
    const r = typeof plan === 'string' ? { ok: false } : doAction(s, 'child_week', { lesson: plan.lessonOffered && !!p.lessons, ...(interest && plan.interests.some(x => x.id === interest) ? { interest } : {}) });
    if (!r.ok) { until(s, 22); doAction(s, 'opening_go_home'); advanceMinutes(s, 6 * DAY); }
    settle(s);
  }
  const practice = (s.sys.childhood as { practice?: Record<string, number> }).practice ?? {};
  for (const d of p.interests ?? []) if (!(practice[d] > 0)) throw new Error(`${name} seed ${seed}: ${d} was never practised`);
  if (p.sits && sittings.length < 3) throw new Error(`${name} seed ${seed}: only ${sittings.length} sittings`);
  return { name, seed, family: s.hero.family, seasons: s.clock.turn - start, rows, first, invited: Object.keys(rows).filter(a => ACADEMIES[a].route === 'invitation'), obs: recruiting(s).ev.obs.length, appraisals: recruiting(s).ev.appraisals.length };
}

function report(files: string[]) {
  const all = files.flatMap(f => readFileSync(f, 'utf8').trim().split('\n').map(l => JSON.parse(l))) as ReturnType<typeof life>[];
  const names = [...new Set(all.map(l => l.name))];
  const short: Record<string, string> = { royal_arcanum: 'Royal', skald_dojo: 'Skald', starlight_conservatory: 'Starlight', anvil_college: 'Anvil', tidewright_college: 'Tidewright', ossuary_athenaeum: 'Ossuary', concordium_arcanum: 'Concord', grand_forge_collegium: 'Forge' };
  const pct = (n: number, d: number) => (d ? Math.round((100 * n) / d) : 0);
  console.log('Lives (of each scenario) with at least one offer from each academy, % | any offer % | first offer enrolled % | median age of first offer');
  console.log(`| scenario | n | ${Object.values(short).join(' | ')} | any | enrolled | age |`);
  console.log(`|---|---|${'---|'.repeat(11)}`);
  for (const n of names) {
    const g = all.filter(l => l.name === n), offered = g.filter(l => l.first);
    const ages = offered.map(l => l.first!.age).sort((a, b) => a - b);
    console.log(`| ${n} | ${g.length} | ${Object.keys(short).map(a => pct(g.filter(l => l.rows[a]?.offered).length, g.length)).join(' | ')} | ${pct(offered.length, g.length)} | ${pct(offered.filter(l => l.first!.enrolled).length, offered.length)} | ${ages.length ? ages[Math.floor(ages.length / 2)] : '-'} |`);
  }
  console.log('\nStages, % of lives: scenario | eligible (met a threshold at some intake) | offer generated | letter delivered | accepted | enrolled');
  for (const n of names) {
    const g = all.filter(l => l.name === n), has = (f: (l: (typeof g)[number]) => boolean) => pct(g.filter(f).length, g.length);
    console.log(`| ${n} | ${has(l => Object.entries(l.rows).some(([a, r]) => r.scores.some(x => x >= ACADEMIES[a].threshold)))} | ${has(l => Object.values(l.rows).some(r => r.offered > 0))} | ${has(l => !!l.first)} | ${has(l => !!l.first?.accepted)} | ${has(l => !!l.first?.enrolled)} |`);
  }
  console.log('\nPer application, all scenarios: academy | route | applications | offered % | refused full % | below standard % | median score');
  for (const [a, label] of Object.entries(short)) {
    const rs = all.map(l => l.rows[a]).filter(Boolean); const sum = (k: 'applied' | 'offered' | 'full' | 'standard') => rs.reduce((x, r) => x + r[k], 0);
    const sc = rs.flatMap(r => r.scores).sort((x, y) => x - y);
    console.log(`| ${label} | ${ACADEMIES[a].route} | ${sum('applied')} | ${pct(sum('offered'), sum('applied'))} | ${pct(sum('full'), sum('applied'))} | ${pct(sum('standard'), sum('applied'))} | ${sc.length ? sc[Math.floor(sc.length / 2)] : '-'} |`);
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
