/** S19 balance measurements (auto-chosen commands, the real pipeline). `npx vite-node scripts/s19-balance.ts` */
import { all, applyEffects, newCtx, type RunState } from '../src/core';
import { tracks } from '../src/core/progress';
import * as B from '../src/systems/combat/balance';
import { makeBeast } from '../src/systems/beasts/model';
import { life } from '../src/systems/combat/command/testkit';

const out = (l = '') => process.stdout.write(l + '\n');
const N = Number(process.env.N ?? 60);

// ---------------- 1. the two damage models at equal and unequal level
const stat = (L: number) => B.enemyStatsForLevel(L);
const s19 = (a: number, d: number, p: number) => { const s = a + 0.6 * p; return (s * s) / (s + d); };
const xv = (a: number, d: number, p: number) => (0.4 * p * a) / d;
// XV gives no free blow: power 0 deals nothing, so its basic strike is given the power that matches S19 at level 1
const xvBasic = s19(stat(1).atk, stat(1).def, 0) / (0.4 * stat(1).atk / stat(1).def);
out('## Hits to defeat (basic blow, no variance)');
out('| attacker L | defender L | S19 | 0.40 x power x atk/def |');
out('|---|---|---|---|');
for (const [a, d] of [[1, 1], [5, 5], [10, 10], [20, 20], [5, 1], [10, 2], [20, 5], [1, 5], [5, 10]]) {
  const A = stat(a), D = stat(d);
  out(`| ${a} | ${d} | ${(D.hp / s19(A.atk, D.def, 0)).toFixed(1)} | ${(D.hp / xv(A.atk, D.def, xvBasic)).toFixed(1)} |`);
}

// ---------------- 2. whole fights
type Build = { name: string; set: (s: RunState) => void };
const track = (s: RunState, k: string, system: string, rank: number) => { tracks(s)[k] = { system, rank, xp: 0, mult: 1, capBonus: 0, ready: false }; };
const vigor = (s: RunState) => { s.res.vigor = { cur: 40, max: 40 }; };
const mana = (s: RunState) => { s.res.mana = { cur: 40, max: 40 }; };
const stats = (s: RunState, L: number) => { s.hero.attrs.might = 3 + L * 2; s.hero.attrs.agility = 3 + L; s.hero.attrs.intellect = 3 + L * 2; s.hero.attrs.willpower = 3 + L; const hp = 14 + 12 * L; s.res.health = { cur: hp, max: hp }; };
const builds: Build[] = [
  { name: 'untrained', set: () => {} },
  { name: 'martial', set: s => { vigor(s); track(s, 'martial', 'martial', 6); } },
  { name: 'magic', set: s => { mana(s); track(s, 'school:lightning', 'magic', 3); track(s, 'school:water', 'magic', 1); track(s, 'school:healing', 'magic', 1); track(s, 'school:warding', 'magic', 1); } },
  { name: 'hybrid', set: s => { vigor(s); mana(s); track(s, 'martial', 'martial', 3); track(s, 'school:fire', 'magic', 2); } },
  { name: 'beast', set: s => { vigor(s); track(s, 'tamer', 'bond', 3); const b = makeBeast(s, all('beast').find(x => x.abilities.some(a => a.id === 'ember_bite'))!.id, { bond: 4 }); ((s.sys.beasts as { party: unknown[] } | undefined)?.party ?? ((s.sys.beasts = { party: [], eggs: [], lost: {} }) as { party: unknown[] }).party).push(b); } },
  { name: 'fast', set: s => { vigor(s); track(s, 'martial', 'martial', 3); s.hero.attrs.agility *= 2; } },
  { name: 'tough', set: s => { vigor(s); track(s, 'martial', 'martial', 3); s.res.health = { cur: s.res.health.cur * 1.6, max: s.res.health.max * 1.6 }; s.hero.attrs.might = Math.round(s.hero.attrs.might * 0.7); } },
];
type Row = { win: number; fled: number; rounds: number; hpLeft: number };
function run(build: Build, L: number, enemy: string, loadout?: string[], deadly = false): Row {
  const r: Row = { win: 0, fled: 0, rounds: 0, hpLeft: 0 };
  for (let i = 0; i < N; i++) {
    const s = life(1000 + i); stats(s, L); build.set(s);
    if (loadout) s.sys['fight:book'] = { loadout };
    applyEffects(s, [{ op: 'combat', enemy, deadly } as never], newCtx({ source: 'sim' }));
    const last = (s.sys.combat as { last: { outcome: string; rounds: number; healthBefore: number; healthAfter: number } }).last;
    r.win += last.outcome === 'won' ? 1 : 0; r.fled += last.outcome === 'fled' ? 1 : 0; r.rounds += last.rounds; r.hpLeft += last.healthAfter / Math.max(1, last.healthBefore);
  }
  return r;
}
const cell = (r: Row) => `${Math.round((100 * r.win) / N)}% / ${(r.rounds / N).toFixed(1)}r / ${Math.round((100 * r.hpLeft) / N)}%`;
for (const [title, rows] of [['equal level', [['wolf', 1], ['skeleton', 1], ['knight', 3], ['cultist', 2], ['troll', 3], ['duelist', 3], ['barrow_king', 7]]], ['hero 4 above', [['wolf', 5], ['knight', 7], ['barrow_king', 11]]], ['hero 4 below', [['troll', 1], ['barrow_king', 3]]]] as const) {
  out(`\n## ${title}: wins / rounds / health left (${N} lives each)`);
  out(`| enemy (hero L) | ${builds.map(b => b.name).join(' | ')} |`);
  out(`|---|${builds.map(() => '---').join('|')}|`);
  for (const [enemy, L] of rows) out(`| ${enemy} (${L}) | ${builds.map(b => cell(run(b, L, enemy))).join(' | ')} |`);
}
out('\n## Single-ability dominance (martial build, equal level): loadout of one ability vs the chosen six');
const martial = builds[1];
out('| loadout | knight | troll | barrow_king |'); out('|---|---|---|---|');
for (const l of [['still_guard'], ['bell_strike'], ['crosswake'], ['lead_line'], ['catch_the_hilt'], ['stone_heel'], ['thread_the_eye', 'read_the_stance']]) out(`| ${l.join('+')} | ${cell(run(martial, 3, 'knight', l))} | ${cell(run(martial, 3, 'troll', l))} | ${cell(run(martial, 7, 'barrow_king', l))} |`);

out('\n## Same lives under the older resolver (no command flag): wins / rounds / health left');
const old = (b: Build): Build => ({ name: b.name, set: s => { delete s.flags['combat:command']; b.set(s); } });
out(`| enemy (hero L) | ${builds.map(b => b.name).join(' | ')} |`); out(`|---|${builds.map(() => '---').join('|')}|`);
for (const [enemy, L] of [['wolf', 1], ['knight', 3], ['troll', 3], ['barrow_king', 7], ['barrow_king', 3]] as const) out(`| ${enemy} (${L}) | ${builds.map(b => cell(run(old(b), L, enemy))).join(' | ')} |`);
