/**
 * S13 balance: four years at the Ossuary against the same four years of self-study, by real actions.      npx vite-node scripts/balance-campus.ts [-- seeds]
 * "mentor-led" is the same with a master close at hand. Study is closed to children, so these start at 16.
 * "self-taught" gives each term two weeks' study of each of two disciplines; "self-taught hard" six weeks of each (about what a student's spare time would allow at most).
 */
import { boot } from '../src/core/boot';
import { doAction, tracks, character, ageYears } from '../src/core';
import { endSeason } from '../src/core/clock';
import { newRun } from '../src/core/run';
import { applyEffects, newCtx } from '../src/core/effects';
import { st } from '../src/systems/institutions/state';
import { campusOf, campusRank } from '../src/systems/institutions/campus';
import { career, well, answer, ID } from '../src/systems/institutions/campus.testkit';
import type { RunState } from '../src/core/state';

boot();
const N = Number(process.argv.find(a => /^\d+$/.test(a)) ?? 40);
const wizard = (seed: number, age: number, wit?: number) => {
  const s = newRun({ mode: 'custom', seed, startAge: age, class: 'wizard', race: 'human' });
  if (wit !== undefined) for (const a of ['intellect', 'willpower', 'charisma'] as const) s.hero.attrs[a] = wit;
  return s;
};
const total = (s: RunState, pick: (system: string) => boolean) => Object.values(tracks(s)).filter(t => pick(t.system)).reduce((n, t) => n + t.rank + t.xp / 200, 0);
const measure = (s: RunState) => ({ magic: total(s, x => x === 'magic'), research: total(s, x => x === 'research'), faith: total(s, x => x === 'faith'), level: character(s).level, gold: s.gold });

function academy(seed: number, age: number, wit: number | undefined, path: string, pursuit: string) {
  let s = wizard(seed, age, wit);
  applyEffects(s, [{ op: 'enroll', academy: ID }], newCtx()); s.location = 'duskhallow';
  const start = s.clock.turn;
  s = career(s, { path, pursuit });
  const C = campusOf(s)!;
  return { ...measure(s), graduated: s.flags[`graduated:${ID}`] ? 1 : 0, expelled: st(s).expelled.includes(ID) ? 1 : 0, held: C.heldBack ?? 0, terms: s.clock.turn - start,
    rank: s.flags[`graduated:${ID}`] ? campusRank(C) : '-', scenes: C.seen.length, seen: C.seen, crafts: Object.keys(C.crafts).length, age: ageYears(s),
    friends: Object.values(C.cohort).filter(id => (s.relations[id]?.value ?? 0) >= 25).length };
}
function self(seed: number, age: number, weeks: number, keys: string[], mentor = false) {
  const s = wizard(seed, age);
  if (mentor) { applyEffects(s, [{ op: 'meetNpc', npc: 'uw_magister_orvane' }], newCtx()); s.relations.uw_magister_orvane = { value: 50, loyalty: 0, lastTurn: 0, tags: [] }; }
  applyEffects(s, [{ op: 'learnSchool', school: 'necromancy', rank: 1 }], newCtx()); s.location = 'duskhallow';
  for (let season = 0; season < 16; season++) {
    well(s); if (s.pending) answer(s);
    if (mentor) s.relations.uw_magister_orvane.lastTurn = s.clock.turn;
    for (let w = 0; w < weeks; w++) for (const key of keys) { well(s); s.pending = undefined; s.queue = []; doAction(s, 'study', { key, span: 'week' }); }
    well(s); s.pending = undefined; s.queue = []; endSeason(s);
  }
  return measure(s);
}

const mean = (rows: any[], k: string) => (rows.reduce((n, r) => n + r[k], 0) / rows.length);
const line = (label: string, rows: any[], keys: string[]) => console.log(label.padEnd(44), keys.map(k => `${k} ${mean(rows, k).toFixed(k === 'graduated' || k === 'expelled' ? 2 : 1)}`).join('  '));
const seeds = Array.from({ length: N }, (_, i) => i + 1);
const core = ['magic', 'research', 'faith', 'level', 'gold'];
const extra = [...core, 'graduated', 'expelled', 'held', 'terms', 'scenes', 'crafts', 'friends'];
const seenAll = new Set<string>();
const run = (label: string, age: number, wit: number | undefined, path: string, pursuit: string) => {
  const rows = seeds.map(k => academy(k, age, wit, path, pursuit));
  rows.forEach(r => r.seen.forEach((x: string) => seenAll.add(x)));
  line(label, rows, extra);
  const ranks = rows.reduce((o: any, r) => ((o[r.rank] = (o[r.rank] ?? 0) + 1), o), {});
  console.log(''.padEnd(44), 'degrees', JSON.stringify(ranks));
};
console.log(`${N} seeds each; magic/research/faith are summed ranks (with a fraction for progress)`);
for (const path of ['scholarship', 'remembrancers', 'archivists']) for (const age of [10, 16]) run(`academy ${path} from ${age}`, age, undefined, path, 'library');
for (const pursuit of ['mentor', 'friends', 'club:candle_and_skull', 'club:quiet_choir', 'project', 'work', 'rest']) run(`academy scholarship from 16, ${pursuit}`, 16, undefined, 'scholarship', pursuit);
run('academy scholarship from 16, weak (5)', 16, 5, 'scholarship', 'rest');
run('academy scholarship from 16, very weak (1)', 16, 1, 'scholarship', 'work');
run('academy scholarship from 16, strong (24)', 16, 24, 'scholarship', 'library');
for (const weeks of [2, 6]) for (const mentor of [false, true]) line(`${mentor ? 'mentor-led' : 'self-taught'} ${weeks}w from 16 (necromancy+research)`, seeds.map(k => self(k, 16, weeks, ['school:necromancy', 'research'], mentor)), core);
console.log('scenes met at least once:', seenAll.size);
import('../src/systems/institutions/campus').then(({ campusDef }) => console.log('never met:', campusDef(ID)!.scenes.map(x => x.event).filter(e => !seenAll.has(e)).join(' ') || 'none'));
