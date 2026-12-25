/**
 * Assessment sittings and the offers that follow them, for opening children who live the years through the real week plan and actually practise what they show.
 * The same child sits at the examiners' 1st, 3rd and 5th visits (a retake needs two years).
 *   npx vite-node scripts/balance-assessment.ts [-- seeds]
 */
import { boot } from '../src/core/boot';
import { advanceMinutes, calendar, choiceViews, choose, closeEvent, DAY, doAction, HOUR, markPos, SCHOOL, type RunState } from '../src/core';
import { ensureSpatial, spatial } from '../src/systems/spatial';
import { newOpeningRun } from '../src/systems/awakening';
import { guardianId, teacherId } from '../src/systems/morning';
import { weekOptions } from '../src/systems/morning/week';
import { assessmentState, visiting } from '../src/systems/assessment';
import { offersFor, openLetters } from '../src/systems/institutions/recruit';
import { deserialize, serialize } from '../src/core';
import { st } from '../src/systems/institutions/state';
import { metaFor } from '../src/sim/sim';

boot();
const META = metaFor('all');
const [SEEDS = 12] = process.argv.slice(2).filter(a => /^\d+$/.test(a)).map(Number);
type S = RunState;
const at = (s: S, x: number, y: number, map = 'millbrook') => { ensureSpatial(s); Object.assign(spatial(s)!, { map, x, y }); };
const until = (s: S, h: number) => advanceMinutes(s, ((h - calendar(s).hour + 24) % 24) * HOUR);
function settle(s: S, wants: string[] = []) {
  for (let i = 0; i < 12 && s.pending; i++) {
    if (s.pending.result) { closeEvent(s); continue; }
    const v = choiceViews(s); choose(s, (wants.map(w => v.find(x => x.text.includes(w))).find(Boolean) ?? v.find(x => /my thing|Sit down|Thank you|That is all/.test(x.text)) ?? v[0]).index);
  }
  s.pending = undefined;
}
const talk = (s: S, id: string | undefined, wants: string[] = []) => { if (id && doAction(s, 'spatial_talk', { npc: id }).ok) settle(s, wants); };
/** interest, what is shown, who offers it and the words that accept (as in balance-season) */
interface Plan { interest?: string; shows?: string; who?: (s: S) => string | undefined; offer?: string[]; practise?: string[] }
const PLANS: Record<string, Plan> = {
  'Lessons, common paper only': {},
  'Lessons, shows magic': { shows: 'Quiet attention' },
  'Lessons + lamp observance': { interest: 'faith', shows: 'The lamp observance', who: guardianId, offer: ['Strange', 'Quiet'], practise: ['lamp observance', 'Sit down'] },
  'Lessons + ironwork': { interest: 'smithing', shows: 'Ironwork', who: () => 'hl_miller_odo', offer: ['sack', 'an hour each'], practise: ['ironwork'] },
  'Lessons + herbs': { interest: 'alchemy', shows: 'Herbs', who: () => 'hl_herbalist_wren', offer: ['two leaves', 'Turn them over', 'grey-green'], practise: ['herbs'] },
};
function begin(s: S, p: Plan) {
  at(s, 19, 8); doAction(s, 'opening_wait_awakening'); doAction(s, 'opening_go_home'); until(s, 9);
  talk(s, teacherId(s), ['Just say hello']); talk(s, guardianId(s), ['Strange', 'Quiet']);
  at(s, 4, 6, 'millbrook_school'); if (doAction(s, 'child_lessons').ok) settle(s, ['No, not me']); at(s, 19, 8);
  if (!p.who) return;
  talk(s, p.who(s), p.offer);
  // the first real session: come back on later days until the interest can be planned
  for (let day = 0; day < 6; day++) {
    until(s, 15); talk(s, p.who(s), ['Go on', ...p.practise!]); settle(s);
    const o = weekOptions(s); if (typeof o !== 'string' && o.interests.some(i => i.id === p.interest)) return;
    until(s, 22); at(s, 19, 8); doAction(s, 'opening_go_home'); settle(s);
  }
}
function week(s: S, p: Plan) {
  settle(s); at(s, 19, 8);
  const o = weekOptions(s);
  const r = typeof o === 'string' ? { ok: false } : doAction(s, 'child_week', { lesson: o.lessonOffered, ...(p.interest && o.interests.some(x => x.id === p.interest) ? { interest: p.interest } : {}) });
  if (!r.ok) { until(s, 22); doAction(s, 'opening_go_home'); advanceMinutes(s, DAY); }
  settle(s);
}
function run(p: Plan, seed: number) {
  const s = newOpeningRun({ seed, family: ['destitute', 'peasant', 'commoner', 'burgher'][seed % 4] }, META); begin(s, p);
  const got: { visit: number; share: number; eligible: boolean; generated: boolean; delivered: boolean; accepted: boolean; enrolled: boolean; composite: number; subjects: string; sessions: number; lessons: number; research: number; age: number }[] = [];
  let visit = 0, was = false;
  for (let i = 0; i < 2500 && visit < 5; i++) {
    const now = visiting(s) && !!s.flags['assessment:news'];
    if (now && !was && ++visit % 2 === 1) {
      settle(s); until(s, 9); const seat = markPos(SCHOOL.map, SCHOOL.seat)!; at(s, seat.x + 1, seat.y, SCHOOL.map);
      const before = assessmentState(s).results.length;
      if (doAction(s, 'assessment_sit').ok) settle(s, [p.shows ?? 'Only the common paper', 'No, that', 'Steadily']);
      const rs = assessmentState(s).results; if (rs.length !== before + 1) throw new Error(`visit ${visit}: did not sit (seed ${seed})`);
      const r = rs[rs.length - 1];
      const sessions = p.interest ? (s.sys.childhood as { practice?: Record<string, number> }).practice?.[p.interest] ?? 0 : 0;
      if (p.interest && sessions <= 0) throw new Error(`${p.interest} was never practised (seed ${seed})`);
      const eligible = offersFor(s, { ...r, published: true }).length > 0;
      const row = { visit, share: r.place / r.of, eligible, composite: r.composite, subjects: Object.keys(r.letters).join('+'), sessions,
        lessons: (s.sys.childhood as { lessons?: number }).lessons ?? 0, research: (s.sys.childhood as { practice?: Record<string, number> }).practice?.research ?? 0, age: s.hero.ageSeasons / 4 };
      // live on until the results are out and judged: letters are only what actually arrives
      for (let w = 0; w < 8 && (st(s).judged ?? -1) < r.turn; w++) week(s, p);
      if ((st(s).judged ?? -1) !== r.turn || !rs[rs.length - 1].published) throw new Error(`sitting ${r.turn} was never published and judged (seed ${seed})`);
      const sent = openLetters(s).filter(l => l.turn >= r.turn);
      // take one up on a copy, so that the life itself goes on as before
      const c = deserialize(serialize(s, 0)); settle(c); const first = openLetters(c)[0];
      const accepted = !!first && doAction(c, 'academy_set_out', { academy: first.academy }).ok;
      got.push({ ...row, generated: sent.length > 0, delivered: openLetters(s).length > 0, accepted, enrolled: accepted && st(c).academy?.id === first!.academy });
    }
    was = now; week(s, p);
  }
  if (got.length !== 3) throw new Error(`only ${got.length} sittings (seed ${seed})`);
  return got;
}
const mean = (v: number[]) => +(v.reduce((a, b) => a + b, 0) / v.length).toFixed(2);
for (const [name, p] of Object.entries(PLANS)) {
  const all = Array.from({ length: SEEDS }, (_, i) => run(p, 500 + i)).flat();
  for (const v of [1, 3, 5]) {
    const g = all.filter(x => x.visit === v); if (!g.length) continue;
    console.log(`${name} | visit ${v} | n ${g.length} | composite ${mean(g.map(x => x.composite))} | top share (mean) ${mean(g.map(x => x.share))} | eligible ${g.filter(x => x.eligible).length} | new letters ${g.filter(x => x.generated).length} | holding letters ${g.filter(x => x.delivered).length} | accepted ${g.filter(x => x.accepted).length} | enrolled ${g.filter(x => x.enrolled).length} | shown ${g[0].subjects} | practice tally ${mean(g.map(x => x.sessions))} | lessons ${mean(g.map(x => x.lessons))} | research tally ${mean(g.map(x => x.research))} | age ${mean(g.map(x => x.age))}`);
  }
}
