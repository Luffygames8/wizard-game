/**
 * The first Assessment sitting and the offers that follow it: opening children live their first year through the real week plan, then sit it.
 *   npx vite-node scripts/balance-assessment.ts [-- seeds]
 */
import { boot } from '../src/core/boot';
import { advanceMinutes, calendar, choiceViews, choose, closeEvent, DAY, doAction, HOUR, markPos, SCHOOL, type RunState } from '../src/core';
import { ensureSpatial, spatial } from '../src/systems/spatial';
import { newOpeningRun } from '../src/systems/awakening';
import { teacherId } from '../src/systems/morning';
import { weekOptions } from '../src/systems/morning/week';
import { assessmentState, visiting } from '../src/systems/assessment';
import { offersFor } from '../src/systems/institutions/recruit';
import { metaFor } from '../src/sim/sim';

boot();
const META = metaFor('all');
const SEEDS = Number(process.argv.slice(2).find(a => /^\d+$/.test(a)) ?? 40);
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
const PLANS = { 'Lessons only': undefined, 'Lessons + faith': 'faith', 'Lessons + research': 'research' } as const;
function run(plan: keyof typeof PLANS, seed: number) {
  const s = newOpeningRun({ seed, family: ['destitute', 'peasant', 'commoner', 'burgher'][seed % 4] }, META);
  at(s, 19, 8); doAction(s, 'opening_wait_awakening'); doAction(s, 'opening_go_home'); until(s, 9);
  if (doAction(s, 'spatial_talk', { npc: teacherId(s) }).ok) settle(s, ['Just say hello']);
  for (let i = 0; i < 200 && !(visiting(s) && s.flags['assessment:news']); i++) {
    settle(s); at(s, 19, 8);
    const o = weekOptions(s); const d = PLANS[plan];
    const r = typeof o === 'string' ? { ok: false } : doAction(s, 'child_week', { lesson: o.lessonOffered, ...(d && o.interests.some(x => x.id === d) ? { interest: d } : {}) });
    if (!r.ok) { until(s, 22); doAction(s, 'opening_go_home'); advanceMinutes(s, DAY); }
    settle(s);
  }
  settle(s); until(s, 9);
  const seat = markPos(SCHOOL.map, SCHOOL.seat)!; at(s, seat.x + 1, seat.y, SCHOOL.map);
  if (!doAction(s, 'assessment_sit').ok) return undefined;
  settle(s, [PLANS[plan] === 'faith' ? 'The lamp observance' : 'Quiet attention', 'No, that', 'Steadily']);
  return assessmentState(s).results.length ? { s, r: assessmentState(s).results[0] } : undefined;
}
for (const plan of Object.keys(PLANS) as (keyof typeof PLANS)[]) {
  const got = Array.from({ length: SEEDS }, (_, i) => run(plan, 500 + i)).filter(x => !!x);
  const share = got.map(x => x.r.place / x.r.of).sort((a, b) => a - b);
  const offers = got.map(x => offersFor(x.s, { ...x.r, published: true }).length);
  console.log(plan, { sat: got.length, of: SEEDS, composite: +(got.reduce((a, x) => a + x.r.composite, 0) / got.length).toFixed(1), medianShare: +share[share.length >> 1]?.toFixed(2), bestShare: +share[0]?.toFixed(3), withAnOffer: offers.filter(n => n > 0).length, meanOffers: +(offers.reduce((a, b) => a + b, 0) / offers.length).toFixed(2) });
}
