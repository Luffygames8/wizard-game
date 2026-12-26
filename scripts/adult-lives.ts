/**
 * CONTROLLED CONTENT-AVAILABILITY TEST (not a measure of play): regard, mastery and rank are set directly, resources are refilled every season, and self-taught
 * mastery stands in as martial practice. It says what CAN be offered to each kind of life. For what lives actually earn and receive, see `career-sim.ts`.
 *
 * S14: what different adult lives are offered. Each life is built by the real academy routes where it went to school, then lived for thirty years, answering
 * whatever comes of the past with a seeded choice. Reports how many experiences came, which, what they were worth, and how far apart the lives are.
 *
 *   npx vite-node scripts/adult-lives.ts -- [seeds]
 */
import { boot } from '../src/core/boot';
import { newRun } from '../src/core/run';
import { doAction } from '../src/core/actions';
import { endSeason } from '../src/core/clock';
import { choose, choiceViews, closeEvent } from '../src/core/events';
import { all, openTrack } from '../src/core';
import { st } from '../src/systems/institutions/state';
import { campusOf, campusDef } from '../src/systems/institutions/campus';
import { career, student, well, ID } from '../src/systems/institutions/campus.testkit';
import type { RunState } from '../src/core/state';

boot();
const YEARS = 30;
const plain = (seed: number) => newRun({ mode: 'custom', seed, startAge: 24, class: 'wizard', race: 'human' });
const graduate = (seed: number, wit: number, path = 'scholarship') => career(student(seed, 16, wit), { path });
const early = (seed: number) => career(student(seed), {}, s => (st(s).academy?.year ?? 1) >= 2);
const regard = (s: RunState, v: number, edge = 0) => {
  for (const p of campusDef(ID)!.students) { const id = campusOf(s)!.cohort[p.slot]; if (s.relations[id]) s.relations[id].value = v; if (edge) campusOf(s)!.edge[p.slot] = edge; }
  delete (st(s) as { after?: unknown }).after;
  return s;
};
const master = (s: RunState) => { openTrack(s, 'martial', 'martial').rank = 10; return s; };

const LIVES: Record<string, (seed: number) => RunState> = {
  honours: seed => { const s = graduate(seed, 30, 'remembrancers'); const q = st(s).qualifications?.find(q => q.academy === ID); if (q) q.rank = 'honours'; return s; },
  ordinary: seed => graduate(seed, 9),
  expelled: seed => { const s = early(seed); st(s).academy!.strikes = 99; for (let i = 0; i < 12 && st(s).academy; i++) { s.pending = undefined; s.location = 'aldermere'; endSeason(s); } return s; },
  withdrew: seed => { const s = early(seed); s.pending = undefined; s.queue = []; doAction(s, 'academy_drop_out'); return s; },
  self_taught: seed => master(plain(seed)),
  mentor_taught: seed => { const s = master(plain(seed)); (st(s) as { after?: unknown }).after = { v: 1, met: {}, marks: {}, mentored: true }; return s; },
  friends: seed => regard(graduate(seed, 30), 70),
  rivals: seed => regard(graduate(seed, 30), -20, 60),
  unrelated: seed => { const s = graduate(seed, 30); s.location = 'aldermere'; doAction(s, 'guild_join', { guild: 'adventurers_guild' }); return s; },
  successor: seed => { const s = plain(seed); s.flags.successor_of = 'Old Master'; s.flags['family:graduated:ossuary_athenaeum'] = true; return s; },
};

const entries = all('aftermath');
function live(s: RunState, seed: number) {
  const got: string[] = [];
  let n = seed, offers = 0;
  for (let i = 0; i < YEARS * 4 && s.status === 'active'; i++) {
    well(s); endSeason(s);
    for (let g = 0; g < 12 && s.pending; g++) {
      if (s.pending.result) { closeEvent(s); continue; }
      const x = entries.find(x => x.event === s.pending!.id); if (x) got.push(x.id);
      const open = choiceViews(s).filter(v => v.enabled);
      n = (n * 48271) % 2147483647;
      const before = Object.keys(st(s).offers).length;
      choose(s, open[n % open.length].index);
      offers += Math.max(0, Object.keys(st(s).offers).length - before);
    }
  }
  return { got, offers, alive: s.status === "active" };
}

const seeds = Number(process.argv[process.argv.length - 1]) || 40;
const seen: Record<string, Set<string>> = {};
console.log(`| Life | experiences in ${YEARS} years (mean) | different ones across ${seeds} lives | specialist offers |`);
console.log('|---|---|---|---|');
for (const [name, build] of Object.entries(LIVES)) {
  let count = 0, offers = 0; seen[name] = new Set();
  for (let i = 0; i < seeds; i++) {
    const r = live(build(2000 + i), 77 + i);
    count += r.got.length; offers += r.offers; r.got.forEach(g => seen[name].add(g));
  }
  console.log(`| ${name} | ${(count / seeds).toFixed(1)} | ${seen[name].size} | ${(offers / seeds).toFixed(1)} |`);
}
const overlap = (a: string, b: string) => { const x = seen[a], y = seen[b], both = [...x].filter(i => y.has(i)).length; return both / Math.max(1, new Set([...x, ...y]).size); };
console.log('\nShare of experiences two lives have in common:');
for (const [a, b] of [['honours', 'ordinary'], ['honours', 'expelled'], ['honours', 'self_taught'], ['expelled', 'withdrew'], ['friends', 'rivals'], ['self_taught', 'mentor_taught'], ['honours', 'successor']]) console.log(`- ${a} / ${b}: ${Math.round(100 * overlap(a, b))}%`);
