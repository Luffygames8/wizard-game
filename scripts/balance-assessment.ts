/**
 * The first Assessment sitting and the offers that follow it: opening children live their first year through the real week plan, then sit it.
 *   npx vite-node scripts/balance-assessment.ts [-- seeds sitting]   (sitting 1 is the first summer, 3 is two years later)
 */
import { boot } from '../src/core/boot';
import { advanceMinutes, calendar, choiceViews, choose, closeEvent, DAY, doAction, HOUR, markPos, SCHOOL, type RunState } from '../src/core';
import { ensureSpatial, spatial } from '../src/systems/spatial';
import { newOpeningRun } from '../src/systems/awakening';
import { guardianId, teacherId } from '../src/systems/morning';
import { weekOptions } from '../src/systems/morning/week';
import { assessmentState, visiting } from '../src/systems/assessment';
import { offersFor } from '../src/systems/institutions/recruit';
import { metaFor } from '../src/sim/sim';

boot();
const META = metaFor('all');
const [SEEDS = 40, SITTING = 1] = process.argv.slice(2).filter(a => /^\d+$/.test(a)).map(Number);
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
function talk(s: S, id: string | undefined, wants: string[] = []) { if (id && doAction(s, 'spatial_talk', { npc: id }).ok) settle(s, wants); }
const PLANS = { 'Lessons only': undefined, 'Lessons + faith': 'faith', 'Lessons + research': 'research', 'Lessons + smithing': 'smithing', 'Lessons + herbs': 'alchemy' } as const;
function run(plan: keyof typeof PLANS, seed: number) {
  const s = newOpeningRun({ seed, family: ['destitute', 'peasant', 'commoner', 'burgher'][seed % 4] }, META);
  at(s, 19, 8); doAction(s, 'opening_wait_awakening'); doAction(s, 'opening_go_home'); until(s, 9);
  // the first days by hand, as balance-season does: meet people, one lesson, then take up the interest (the planner opens after these)
  talk(s, teacherId(s), ['Just say hello']); talk(s, guardianId(s), ['Strange', 'Quiet']);
  at(s, 4, 6, 'millbrook_school'); if (doAction(s, 'child_lessons').ok) settle(s, ['No, not me']); at(s, 19, 8);
  const first = PLANS[plan]; until(s, 15);
  if (first) { if (first === 'smithing') talk(s, 'hl_miller_odo', ['ironwork', 'an hour each', 'sack']); else if (first === 'alchemy') talk(s, 'hl_herbalist_wren', ['herbs', 'two leaves']); else if (first === 'faith') talk(s, guardianId(s), ['lamp observance', 'Sit down']); else talk(s, teacherId(s), ['something else', 'practise something', 'Study']); settle(s); }
  let came = 0, was = false;
  for (let i = 0; i < 2000 && came < SITTING; i++) {
    const now = visiting(s) && !!s.flags['assessment:news']; if (now && !was && ++came >= SITTING) break; was = now;
    settle(s); at(s, 19, 8);
    const o = weekOptions(s); const d = PLANS[plan];
    const r = typeof o === 'string' ? { ok: false } : doAction(s, 'child_week', { lesson: o.lessonOffered, ...(d && o.interests.some(x => x.id === d) ? { interest: d } : {}) });
    if (!r.ok) { until(s, 22); doAction(s, 'opening_go_home'); advanceMinutes(s, DAY); }
    settle(s);
  }
  settle(s); until(s, 9);
  const seat = markPos(SCHOOL.map, SCHOOL.seat)!; at(s, seat.x + 1, seat.y, SCHOOL.map);
  if (!doAction(s, 'assessment_sit').ok) return undefined;
  settle(s, [({ faith: 'The lamp observance', smithing: 'Ironwork', alchemy: 'Herbs' } as Record<string, string>)[PLANS[plan] ?? ''] ?? 'Quiet attention', 'No, that', 'Steadily']);
  const practice = (s.sys.childhood as { practice?: Record<string, number> }).practice ?? {};
  return assessmentState(s).results.length ? { s, r: assessmentState(s).results[0], practice } : undefined;
}
for (const plan of Object.keys(PLANS) as (keyof typeof PLANS)[]) {
  const got = Array.from({ length: SEEDS }, (_, i) => run(plan, 500 + i)).filter(x => !!x);
  const share = got.map(x => x.r.place / x.r.of).sort((a, b) => a - b);
  const offers = got.map(x => offersFor(x.s, { ...x.r, published: true }).length);
  console.log(plan, { sat: got.length, of: SEEDS, composite: +(got.reduce((a, x) => a + x.r.composite, 0) / got.length).toFixed(1), medianShare: +share[share.length >> 1]?.toFixed(2), bestShare: +share[0]?.toFixed(3), practice: JSON.stringify(got[0]?.practice), letters: JSON.stringify(got[0]?.r.letters), withAnOffer: offers.filter(n => n > 0).length, meanOffers: +(offers.reduce((a, b) => a + b, 0) / offers.length).toFixed(2) });
}
