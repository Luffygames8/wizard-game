/**
 * S18: whole lives from the ordinary New Life, using only what a player can do. Childhood by routine (or by hand), then adult years played by the simulator's players.
 *   npx vite-node scripts/integrated-lives.ts
 */
import { ageYears, all, actionMenu, choiceViews, choose, closeEvent, doAction, find, markPos, SCHOOL, type RunState } from '../src/core';
import { ensureSpatial, spatial } from '../src/systems/spatial';
import { newOpeningRun } from '../src/systems/awakening';
import type { OpeningOpts } from '../src/systems/awakening/opening';
import { weekOptions } from '../src/systems/morning/week';
import { visiting } from '../src/systems/assessment';
import { openLetters } from '../src/systems/institutions/intake';
import { lesson, liveOneWeek, meetGuardian, meetTeacher, settle, tryInterest, waitTo } from '../src/sim/childDriver';
import { ensureBoot, metaFor, runOne } from '../src/sim/sim';
import { getBot } from '../src/sim/bots';
import type { Discipline } from '../src/systems/childhood';

ensureBoot();
const META = metaFor('all');
interface Plan { label: string; opts: OpeningOpts; interest?: Discipline; manual?: boolean; sit?: boolean; academy?: boolean; bot: string; calling?: string }
interface Count { starts: number; scenes: number; actions: number }

const at = (s: RunState, map: string, x: number, y: number) => { ensureSpatial(s); Object.assign(spatial(s)!, { map, x, y }); };
function childhood(p: Plan, seed: number, n: Count): RunState {
  const s = newOpeningRun({ ...p.opts, seed, ...(process.env.CLASSIC ? { combat: 'classic' as const } : {}) }, META);
  at(s, 'millbrook', 19, 8); doAction(s, 'opening_wait_awakening'); doAction(s, 'opening_go_home'); settle(s);
  meetTeacher(s); meetGuardian(s); lesson(s);
  if (p.interest) tryInterest(s, p.interest);
  let sat = false;
  for (let i = 0; i < 700 && ageYears(s) < 16; i++) {
    for (let j = 0; j < 30 && s.pending; j++) { if (s.pending.result) closeEvent(s); else { n.scenes++; settle(s); } }
    if (p.sit && !sat && visiting(s)) {
      waitTo(s, 9); const seat = markPos(SCHOOL.map, SCHOOL.seat)!; at(s, SCHOOL.map, seat.x + 1, seat.y);
      if (doAction(s, 'assessment_sit').ok) { n.actions++; settle(s, ['Steadily', 'No, that']); sat = true; }
    }
    for (const l of openLetters(s)) { if (p.academy) { if (doAction(s, 'academy_set_out', { academy: l.academy }).ok) n.actions++; } else doAction(s, 'academy_decline', { academy: l.academy }); }
    if (p.academy) for (const a of ['academy_send_application', 'academy_trial']) { const e = actionMenu(s).find(x => x.id === a); const o = e?.options?.find(x => x.ok); if (o && doAction(s, a, o.params).ok) n.actions++; }
    // away at an academy there is no walking map: the player gets the action list, and lets the season pass (by-hand lives included)
    if (s.location !== 'millbrook') { doAction(s, 'end_season'); n.actions++; continue; }
    if (p.manual) { liveOneWeek(s, p.interest, true); n.starts++; continue; }
    const o = weekOptions(s); const can = typeof o === 'string' ? undefined : o;
    const interest = can?.interests.find(x => x.id === p.interest)?.id;
    const r = doAction(s, 'child_routine', { lesson: !!can?.lessonOffered, ...(interest ? { interest } : {}), until: 'something' });
    if (r.ok) { n.starts++; continue; }
    // what a player does when the routine says it cannot go on: the thing it named, then try again
    if (/schoolroom/.test(r.msg ?? '')) { lesson(s); n.actions++; } else if (s.location !== 'millbrook') { doAction(s, 'end_season'); n.actions++; }
    else { const q = doAction(s, 'child_routine', { lesson: false, until: 'something' }); if (q.ok) n.starts++; else { doAction(s, 'opening_go_home'); n.actions++; } }
  }
  return s;
}

const BOT = (id: string) => getBot(id);
const races = all('race').map(r => r.id), families = all('family').map(f => f.id);
const ups = all('background').filter(b => b.kind === 'upbringing').map(b => b.id), presets = all('background').filter(b => b.kind === 'preset').map(b => b.id);
const interests: Discipline[] = ['research', 'magic', 'faith', 'smithing', 'alchemy', 'bond', 'exploration', 'martial'];
const callings = ['wizard', 'alchemist', 'beast_tamer', 'swordsman', 'blacksmith'];
const plans: Plan[] = [];
// every race and household, and every background, once
for (let i = 0; i < Math.max(races.length, families.length, ups.length + presets.length); i++) {
  const calling = callings[i % callings.length];
  const bg = [...ups, ...presets][i % (ups.length + presets.length)];
  const preset = find('background', bg)!.kind === 'preset';
  plans.push({
    label: `${races[i % races.length]}/${families[i % families.length]}/${bg}`,
    opts: preset ? { mode: 'preset', preset: bg } : { race: races[i % races.length], family: families[i % families.length], background: bg, ...(i % 3 === 0 ? { flaw: 'indebted' } : {}) },
    interest: interests[i % interests.length], sit: i % 2 === 0, academy: i % 4 === 0, manual: i % 7 === 0, bot: `sensible_${calling}`, calling,
  });
}
plans.push({ label: 'no teacher, no interest, no Assessment, no calling', opts: {}, bot: 'sensible_wizard' });
plans.push({ label: 'fully random', opts: { mode: 'random' }, interest: 'research', bot: 'sensible_alchemist', calling: 'alchemist' });

let failed = 0;
const tally = { n: 0, ended: 0, died: 0, age: 0, peak: 0, gold: 0 };
for (const [i, p] of plans.entries()) {
  const n: Count = { starts: 0, scenes: 0, actions: 0 }; let grown: RunState | undefined; let least = Infinity; const t0 = Date.now();
  try {
    const seed = 100 + i + Number(process.env.SEED_BASE ?? 0);
    const rec = runOne({ bot: BOT(p.bot), seeds: [seed], meta: 'all', maxSteps: 900,
      from: () => {
        const s = childhood(p, seed, n);
        // the day after the last season: the coming-of-age scene opens on the next thing done, and is answered
        for (let i = 0; i < 3 && s.status === 'active'; i++) { settle(s); if (!s.flags['grown:marked'] && !s.pending) doAction(s, 'spatial_wait', { hours: 1 }); }
        settle(s);
        if (s.status === 'active' && ageYears(s) >= 16 && !s.hero.class && p.calling) doAction(s, 'come_of_age', { profession: p.calling });
        grown = structuredClone(s);
        if (s.status === 'active') least = actionMenu(s).filter(e => e.ok).length;
        return s;
      } }, seed);
    const g = grown!;
    const bad = [ageYears(g) < 16 && 'never reached sixteen', g.status !== 'active' && `ended in childhood (${g.result?.cause})`, rec.kind === 'crash' && `crash ${rec.error?.split('\n')[0]}`, least < 5 && `only ${least} things to do at sixteen`, g.sys.openingKit && `kept kit never handed over (grown ${g.flags['grown:marked']}, pending ${g.pending?.id})`].filter(Boolean);
    if (bad.length) failed++;
    tally.n++; tally.age += rec.ageEnd; tally.peak += rec.primaryPeak; tally.gold += rec.endGold; if (rec.kind !== 'alive' && /death|loss/.test(`${rec.outcome}`)) { tally.ended++; if (/death|slain/i.test(JSON.stringify(rec))) tally.died++; }
    console.log(`${bad.length ? 'FAIL' : 'ok  '} ${p.label} | child: ${n.starts} starts, ${n.scenes} scenes, ${n.actions} acts${p.manual ? ' (by hand)' : ''} | 16: ${g.hero.class || 'no calling'}, ${g.location}, ${g.gold}g debt ${g.debt.amount}, ${least} things | later: age ${rec.ageEnd} ${rec.outcome} peak ${rec.primaryPeak} gold ${rec.endGold} | ${((Date.now() - t0) / 1000).toFixed(0)}s ${bad.join('; ')}`);
  } catch (e) { failed++; console.log(`FAIL ${p.label}: ${String((e as Error).stack).slice(0, 400)}`); }
}
console.log(`combat rules: ${process.env.CLASSIC ? 'classic' : 'command'} | ${tally.n} lives: ended ${tally.ended} (deaths ${tally.died}), mean end age ${(tally.age / tally.n).toFixed(1)}, mean peak rank ${(tally.peak / tally.n).toFixed(2)}, mean gold ${Math.round(tally.gold / tally.n)}`);
console.log(`${plans.length - failed} of ${plans.length} lives without a fault`);
