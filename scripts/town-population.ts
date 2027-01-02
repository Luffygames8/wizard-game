// QA: who is still alive in Millbrook over a long life. usage: npx vite-node scripts/town-population.ts [seeds] [years]
import { ageYears, closeEvent, choiceViews, choose, declineEvent, canDecline, debtNotice, ackDebtNotice, doAction, type RunState } from '../src/core';
import { newOpeningRun } from '../src/systems/awakening';
import { ensureBoot, metaFor } from '../src/sim/sim';

ensureBoot();
const SEEDS = Number(process.argv[2] ?? 8), YEARS = Number(process.argv[3] ?? 150), MARKS = [0, 10, 25, 50, 75, 100, 150].filter(y => y <= YEARS);
const NAMED = ['hl_miller_odo', 'hl_reeve_hollis', 'hl_herbalist_wren', 'hl_tamer_bramble'];
const settle = (s: RunState) => {
  for (let i = 0; i < 40; i++) {
    if (debtNotice(s)) { ackDebtNotice(s); continue; }
    if (s.sys.fight || !s.pending) return;
    if (s.pending.result) { closeEvent(s); continue; }
    const v = choiceViews(s).filter(c => c.enabled);
    if (v.length) choose(s, v[v.length - 1].index); else if (canDecline(s)) declineEvent(s); else return;
  }
};
const town = (s: RunState) => Object.values(s.npcs).filter(n => n.alive && !n.echo && n.location === 'millbrook');
const rows: Record<number, { named: number; all: number; young: number; n: number }> = {};
const why = new Map<string, number>();
for (let seed = 1; seed <= SEEDS; seed++) {
  const s = newOpeningRun({ seed, race: 'elf' }, metaFor('all'));
  s.location = 'millbrook'; s.status = 'active'; s.hero.ageSeasons = 64;
  for (let season = 0; season <= YEARS * 4; season++) {
    if (season % 4 === 0 && MARKS.includes(season / 4)) {
      const r = (rows[season / 4] ??= { named: 0, all: 0, young: 0, n: 0 });
      r.named += town(s).filter(n => NAMED.includes(n.id)).length; r.all += town(s).length; r.n++;
      r.young += town(s).filter(n => (s.clock.turn - (n.bornTurn ?? 0)) / 4 < 45).length;
    }
    if (s.status !== 'active') { why.set(s.status, (why.get(s.status) ?? 0) + 1); break; }
    settle(s);
    if (s.sys.fight) { why.set('fight', (why.get('fight') ?? 0) + 1); delete s.sys.fight; }
    const turn = s.clock.turn; doAction(s, 'end_season'); settle(s);
    if (s.clock.turn === turn) { why.set('stuck', (why.get('stuck') ?? 0) + 1); break; }
  }
}
console.log(`mean living people in Millbrook, ${SEEDS} seeds, hero starting at 16 (${ageYears(newOpeningRun({ seed: 1 }, metaFor('all')))} at creation)`);
console.log('years  named(of 4)  everyone  under45  lives');
for (const y of MARKS) { const r = rows[y]; if (r) console.log(`${String(y).padStart(5)}  ${(r.named / r.n).toFixed(1).padStart(11)}  ${(r.all / r.n).toFixed(1).padStart(8)}  ${(r.young / r.n).toFixed(1).padStart(7)}  ${String(r.n).padStart(5)}`); }
if (why.size) console.log('stopped early:', Object.fromEntries(why));
