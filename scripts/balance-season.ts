/**
 * First-season balance run (S1-S6 together): opening children live through the REAL week plan, conversations and scenes. Positions are set directly instead of walking.
 *   npx vite-node scripts/balance-season.ts [-- seeds years]
 */
import { boot } from '../src/core/boot';
import { advanceMinutes, ageYears, calendar, character, choiceViews, choose, closeEvent, doAction, HOUR, type RunState } from '../src/core';
import { ensureSpatial, spatial } from '../src/systems/spatial';
import { newOpeningRun, awakeningState } from '../src/systems/awakening';
import { guardianId, teacherId, voiceOf } from '../src/systems/morning';
import { weekOptions } from '../src/systems/morning/week';
import { interestsView } from '../src/systems/childhood';
import { metaFor } from '../src/sim/sim';

boot();
const META = metaFor('all');
const args = process.argv.slice(2).filter(a => /^\d+$/.test(a)).map(Number);
const SEEDS = args[0] ?? 12; const YEARS = args[1] ?? 6;
const FAMILIES = ['destitute', 'peasant', 'commoner', 'burgher'];
const DAY_ONE_SEASON = 90;
type S = RunState;
const at = (s: S, x: number, y: number, map = 'millbrook') => { ensureSpatial(s); const t = spatial(s)!; t.map = map; t.x = x; t.y = y; };
const until = (s: S, h: number) => advanceMinutes(s, ((h - calendar(s).hour + 24) % 24) * HOUR);
const seen: Record<string, number> = {};
let dead = 0;
const exceptions: string[] = [];
/** finish whatever is open, taking the choices a curious child would; soft locks are counted */
function settle(s: S, wants: string[] = []) {
  for (let i = 0; i < 12 && s.pending; i++) {
    if (s.pending.result) { closeEvent(s); continue; }
    seen[s.pending.id] = (seen[s.pending.id] ?? 0) + 1;
    const v = choiceViews(s); const c = wants.map(w => v.find(x => x.text.includes(w))).find(Boolean) ?? v.find(x => /my thing|Sit down|Thank you|That is all/.test(x.text)) ?? v[0];
    if (!c) { dead++; s.pending = undefined; return; }
    choose(s, c.index);
  }
  if (s.pending) { dead++; s.pending = undefined; }
}
const talk = (s: S, id: string | undefined, wants: string[] = []) => { if (id && doAction(s, 'spatial_talk', { npc: id }).ok) settle(s, wants); };
const ADULTS: [string, string][] = [['hl_miller_odo', 'sack'], ['hl_reeve_hollis', 'frowning'], ['hl_herbalist_wren', 'two leaves'], ['hl_tamer_bramble', 'Wait with him']];

/** the first days by hand: meet people, one lesson, share what each adult offers, try the interests */
function begin(s: S, school: boolean) {
  until(s, 9); talk(s, teacherId(s), ['Just say hello']); talk(s, guardianId(s), ['Strange', 'Quiet']);
  if (school) { at(s, 4, 6, 'millbrook_school'); if (doAction(s, 'child_lessons').ok) settle(s, ['No, not me']); at(s, 19, 8); }
  for (const [id, offer] of ADULTS) talk(s, id, [offer, 'Tell the farmer', 'an hour each', 'Turn them over', 'grey-green', 'look somewhere else']);
}
/** one day's practice by hand, so that an interest can then be planned */
function tryInterest(s: S, d: string) {
  until(s, 15);
  const G: Record<string, [() => string | undefined, string[]]> = {
    research: [() => teacherId(s), ['something else', 'practise something', 'Study']], magic: [() => teacherId(s), ['something else', 'practise something', 'Quiet attention']],
    faith: [() => guardianId(s), ['lamp observance', 'Sit down']], smithing: [() => 'hl_miller_odo', ['ironwork']], exploration: [() => 'hl_reeve_hollis', ['bounds']],
    alchemy: [() => 'hl_herbalist_wren', ['herbs']], bond: [() => 'hl_tamer_bramble', ['animals']],
  };
  const g = G[d]; if (g) { talk(s, g[0](), g[1]); settle(s); }
}

type Plan = { lesson: boolean; interests: string[] };
const PLANS: Record<string, Plan> = {
  'Lessons only': { lesson: true, interests: [] },
  'Lessons + one interest': { lesson: true, interests: ['faith'] },
  'Lessons + rotating': { lesson: true, interests: ['faith', 'smithing', 'alchemy', 'bond', 'exploration'] },
  'Interest only': { lesson: false, interests: ['smithing'] },
};
const stat = (s: S) => ({
  xp: Object.entries(s.stats).filter(([k]) => k.startsWith('charxp:')).reduce((a, [, v]) => a + v, 0), level: character(s).level, gold: s.gold,
  attrs: Object.values(s.hero.attrs).reduce((a, b) => a + b, 0),
  practice: Math.max(0, ...Object.values((s.sys.childhood as { practice?: Record<string, number> }).practice ?? {})),
  maxRel: Math.max(0, ...Object.values(s.relations).map(r => r.value)), moments: Object.keys(s.flags).filter(k => k.startsWith('small:seen:')).length,
  minRel: Math.min(0, ...Object.values(s.relations).map(r => r.value)), betrayals: s.stats.betrayals ?? 0,
  news: s.flags['assessment:news'] ? 1 : 0, interests: interestsView(s).length, age: ageYears(s),
});
function run(name: string, seed: number, family: string, days: number) {
  const plan = PLANS[name]; const s = newOpeningRun({ seed, family }, META); at(s, 19, 8); doAction(s, 'opening_wait_awakening'); doAction(s, 'opening_go_home');
  const start = stat(s); begin(s, plan.lesson); for (const d of plan.interests) { until(s, 6); tryInterest(s, d); }
  const t0 = s.clock.turn; let weeks = 0, stuck = 0, stops = 0;
  const elapsed = () => (s.clock.turn - t0) * DAY_ONE_SEASON + calendar(s).dayOfSeason;
  while (elapsed() < days && s.status === 'active') {
    settle(s); at(s, 19, 8);
    const before = elapsed(); const o = weekOptions(s);
    const want = plan.interests[weeks % Math.max(1, plan.interests.length)];
    const have = typeof o === 'string' ? undefined : o.interests.find(i => i.id === want)?.id;
    const r = typeof o === 'string' ? { ok: false } : doAction(s, 'child_week', { lesson: plan.lesson && o.lessonOffered, ...(have ? { interest: have } : {}) });
    if (r.ok) { weeks++; if (s.pending) stops++; }
    else { until(s, 22); doAction(s, 'opening_go_home'); if (elapsed() === before) advanceMinutes(s, 24 * HOUR); stuck++; }
    settle(s);
  }
  const end = stat(s);
  // the day of the season the game itself recorded for the notice; every exception to "day 60 of the first season" is listed, never averaged away
  const recorded = s.flags['assessment:day'] as number | undefined;
  const newsDay = recorded === undefined ? 0 : recorded - t0 * 1000;
  if (newsDay !== 60) exceptions.push(`${name} / ${family} / seed ${seed} / ${days} days: notice ${recorded === undefined ? 'never arrived' : `on day ${newsDay}`}`);
  const lessons = (s.sys.childhood as { lessons?: number }).lessons ?? 0;
  if (!plan.lesson && lessons) throw new Error(`${name} took ${lessons} lessons`);
  return { minRel: end.minRel, betrayals: end.betrayals, xp: end.xp - start.xp, level: end.level, gold: end.gold - start.gold, attrs: end.attrs - start.attrs, practice: end.practice, maxRel: end.maxRel, moments: end.moments, news: end.news, newsDay, interests: end.interests, weeks, stops, byHand: stuck };
}
const mean = (v: number[]) => +(v.reduce((a, b) => a + b, 0) / v.length).toFixed(1);
const row = (rs: ReturnType<typeof run>[]) => Object.fromEntries(Object.keys(rs[0]).map(k => [k, k === 'maxRel' || k === 'practice' ? +Math.max(...rs.map(r => (r as Record<string, number>)[k])).toFixed(1) : mean(rs.map(r => (r as Record<string, number>)[k]))]));

for (const [label, days] of [['One season', DAY_ONE_SEASON], [`${YEARS} years`, DAY_ONE_SEASON * 4 * YEARS]] as const) {
  const table: Record<string, object> = {};
  for (const name of Object.keys(PLANS)) table[name] = row(FAMILIES.flatMap(f => Array.from({ length: days > DAY_ONE_SEASON ? 2 : SEEDS }, (_, i) => run(name, 200 + i, f, days))));
  console.log(`\n${label} (executed; practice and maxRel are the highest seen, the rest means)`); console.table(table);
}
const fam: Record<string, object> = {};
for (const f of FAMILIES) fam[f] = row(Array.from({ length: SEEDS }, (_, i) => run('Lessons + one interest', 200 + i, f, DAY_ONE_SEASON)));
console.log('\nBy household, one season'); console.table(fam);
console.log(exceptions.length ? `notice exceptions (${exceptions.length}):\n${exceptions.join('\n')}` : 'notice: day 60 in every run, no exceptions');
console.log('soft locks:', dead, '| moments seen:', Object.keys(seen).filter(k => k.startsWith('sm_')).length, 'of 13 | scenes opened:', Object.keys(seen).length);
