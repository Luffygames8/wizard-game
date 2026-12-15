/**
 * Balance simulator CLI (runs under vite-node because content loads through import.meta.glob):
 *
 *   npx vite-node src/sim/cli.ts -- --bot sensible --class wizard --runs 200       one configuration
 *   npx vite-node src/sim/cli.ts -- --bot random --runs 300 --shard 0/4            a quarter of the seeds
 *   npx vite-node src/sim/cli.ts -- --all --runs 300 --jobs 4                      every bot, in parallel processes
 *   npx vite-node src/sim/cli.ts -- --report                                       merge sim-out/*.json into the target table
 *   npx vite-node src/sim/cli.ts -- --repeat-ev | --arena-ev                       focused analyses
 *
 * Options: --meta none|all (meta unlocks), --race <id>, --seed0 <n> (first seed, default 1), --steps <cap>.
 * Results: sim-out/<config>.json (records) and sim-out/summary.{json,md}.
 */
import { all } from '../core/db';
import { simulate, ensureBoot, type RunRecord } from './sim';
import { getBot, ALL_BOTS, CLASS_IDS, SINGLE_MINDED } from './bots';
import { summarize, coverage, type Summary } from './metrics';
import { repetitionEV, repetitionTable, arenaEV } from './analysis';

const proc = (globalThis as any).process;
const argv: string[] = proc.argv.slice(2).filter((a: string) => a !== '--');
const arg = (k: string, d?: string) => { const i = argv.indexOf(`--${k}`); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : d; };
const flag = (k: string) => argv.includes(`--${k}`);
const OUT = 'sim-out';

async function fs() { return (await import('node:' + 'fs')) as any; }
async function save(name: string, data: unknown) { const f = await fs(); f.mkdirSync(OUT, { recursive: true }); f.writeFileSync(`${OUT}/${name}`, JSON.stringify(data)); }

function configs(): { bot: string; meta: 'none' | 'all' }[] {
  const out: { bot: string; meta: 'none' | 'all' }[] = [];
  for (const b of ALL_BOTS) out.push({ bot: b, meta: 'none' });
  for (const c of CLASS_IDS) out.push({ bot: `sensible_${c}`, meta: 'all' });
  out.push({ bot: 'gambler_informed', meta: 'none' });
  return out;
}

async function runConfig(botId: string, meta: 'none' | 'all', runs: number, seed0: number, shard?: string, extra: { cls?: string; race?: string; steps?: number } = {}) {
  ensureBoot();
  let seeds = Array.from({ length: runs }, (_, i) => seed0 + i);
  let tag = '';
  if (shard) { const [i, n] = shard.split('/').map(Number); seeds = seeds.filter((_, k) => k % n === i); tag = `.s${i}of${n}`; }
  const t0 = Date.now();
  const recs = simulate({ bot: getBot(botId), cls: extra.cls, race: extra.race, seeds, meta, maxSteps: extra.steps, keepEvents: true });
  const secs = (Date.now() - t0) / 1000;
  const name = `${botId}${extra.cls && !botId.startsWith('sensible') ? '_' + extra.cls : ''}_${meta}${tag}.json`;
  await save(name, { bot: botId, meta, seeds: seeds.length, secs, records: recs });
  const sm = summarize(recs);
  console.log(`${name}: ${recs.length} runs in ${secs.toFixed(0)}s (${(recs.length / secs).toFixed(2)} runs/s) win ${sm.winPct}% [${sm.winCI.join('–')}] age ${sm.ageMean} crashes ${sm.crashes}`);
  console.log('  outcomes', JSON.stringify(sm.outcomes));
}

async function runAll(runs: number, jobs: number) {
  const cp = (await import('node:' + 'child_process')) as any;
  const tasks: string[][] = [];
  for (const c of configs()) for (let i = 0; i < jobs; i++) tasks.push(['--bot', c.bot, '--meta', c.meta, '--runs', String(runs), '--shard', `${i}/${jobs}`]);
  // longest first: sensible bots live longest
  tasks.sort((a, b) => Number(b[1].startsWith('sensible')) - Number(a[1].startsWith('sensible')));
  let next = 0;
  const t0 = Date.now();
  await new Promise<void>(done => {
    let running = 0;
    const launch = () => {
      while (running < jobs && next < tasks.length) {
        const args = tasks[next++]; running++;
        const p = cp.spawn('npx', ['vite-node', 'src/sim/cli.ts', '--', ...args], { stdio: ['ignore', 'pipe', 'inherit'] });
        p.stdout.on('data', (d: unknown) => proc.stdout.write(String(d)));
        p.on('exit', () => { running--; if (next >= tasks.length && running === 0) done(); else launch(); });
      }
    };
    launch();
  });
  console.log(`all configs done in ${((Date.now() - t0) / 60000).toFixed(1)} min`);
  await report();
}

// ---------------------------------------------------------------- report
const TARGETS: Record<string, { desc: string; ok: (s: Summary) => boolean }> = {
  random: { desc: 'loses > 85%', ok: s => s.losePct + s.caps * 0 > 85 && s.winPct < 15 },
  greedy_gold: { desc: 'wins ≤ 30%', ok: s => s.winPct <= 30 },
  pure_study: { desc: 'wins ≤ 30%', ok: s => s.winPct <= 30 },
  combat_heavy: { desc: 'wins ≤ 30%', ok: s => s.winPct <= 30 },
  social: { desc: 'wins ≤ 30%', ok: s => s.winPct <= 30 },
  gambler: { desc: 'wins ≤ 30%', ok: s => s.winPct <= 30 },
};
async function loadAll(): Promise<Record<string, RunRecord[]>> {
  const f = await fs();
  const groups: Record<string, RunRecord[]> = {};
  if (!f.existsSync(OUT)) return groups;
  for (const file of f.readdirSync(OUT) as string[]) {
    if (!file.endsWith('.json') || file.startsWith('summary') || file.startsWith('repeat') || file.startsWith('arena')) continue;
    const d = JSON.parse(f.readFileSync(`${OUT}/${file}`, 'utf8'));
    const key = `${d.bot}|${d.meta}`;
    (groups[key] ??= []).push(...d.records);
  }
  return groups;
}
async function report() {
  ensureBoot();
  const groups = await loadAll();
  const sums: Record<string, Summary> = {};
  for (const [k, rs] of Object.entries(groups)) sums[k] = summarize(rs);
  const lines: string[] = [];
  const row = (cells: (string | number)[]) => lines.push(`| ${cells.join(' | ')} |`);
  lines.push('| Bot | Meta | Runs | Win % [95% CI] | Target | Pass | Median age | Age 50+ | Top outcomes |', '|---|---|---|---|---|---|---|---|---|');
  const order = Object.keys(sums).sort((a, b) => ALL_BOTS.indexOf(a.split('|')[0]) - ALL_BOTS.indexOf(b.split('|')[0]) || a.localeCompare(b));
  const sensNone = order.filter(k => k.startsWith('sensible_') && k.endsWith('|none'));
  const avg = sensNone.length ? sensNone.reduce((a, k) => a + sums[k].winPct, 0) / sensNone.length : 0;
  for (const k of order) {
    const [bot, meta] = k.split('|'); const s = sums[k];
    let target = TARGETS[bot]?.desc ?? '', pass = TARGETS[bot] ? (TARGETS[bot].ok(s) ? 'yes' : 'NO') : '';
    if (bot.startsWith('sensible_') && meta === 'none') { target = `20–35%, within 8pp of ${avg.toFixed(1)}`; pass = s.winPct >= 20 && s.winPct <= 35 && Math.abs(s.winPct - avg) <= 8 ? 'yes' : 'NO'; }
    if (bot.startsWith('sensible_') && meta === 'all') { const base = sums[`${bot}|none`]; target = `> no-unlock (${base?.winPct ?? '?'}%)`; pass = base && s.winPct > base.winPct ? 'yes' : 'NO'; }
    const top = Object.entries(s.outcomes).slice(0, 4).map(([o, c]) => `${o} ${Math.round((100 * c) / s.n)}%`).join(', ');
    row([bot, meta, s.n, `${s.winPct} [${s.winCI[0]}–${s.winCI[1]}]`, target, pass, s.ageMedian, `${s.age50Pct}%`, top]);
  }
  const allRecs = Object.values(groups).flat();
  const cov = coverage(allRecs, all('event').map(e => ({ id: e.id, decks: e.decks, kind: e.kind })));
  const out = { generated: new Date().toISOString(), sensibleAvgWin: avg, summaries: sums, coverage: { ...cov, deckTotals: undefined } };
  await save('summary.json', out);
  const f = await fs(); f.writeFileSync(`${OUT}/summary.md`, lines.join('\n') + '\n');
  console.log(lines.join('\n'));
  console.log(`\nsensible (no unlocks) average win ${avg.toFixed(1)}%; events fired ${cov.fired}/${cov.events}; decks that never fired: ${cov.deadDecks.length}`);
}

async function main() {
  const runs = Number(arg('runs', '100'));
  const seed0 = Number(arg('seed0', '1'));
  const meta = (arg('meta', 'none') as 'none' | 'all');
  if (flag('report')) return report();
  if (flag('all')) return runAll(runs, Number(arg('jobs', '4')));
  if (flag('repeat-ev')) {
    ensureBoot();
    const rows = repetitionEV(); const table = repetitionTable(rows);
    await save('repeat_ev.json', { rows, table });
    for (const r of table) console.log(`${r.flag ? 'FLAG' : '    '} ${r.action.padEnd(28)} n=${String(r.samples).padStart(2)}  ${r.ev.map(v => (v === null ? '   -' : String(v).padStart(6))).join(' ')}`);
    return;
  }
  if (flag('arena-ev')) { const r = arenaEV(Number(arg('seeds', '40'))); await save('arena_ev.json', r); console.log(r); return; }
  const bot = arg('bot', 'random')!;
  const cls = arg('class');
  const steps = arg('steps') ? Number(arg('steps')) : undefined;
  const shard = arg('shard');
  if (bot === 'sensible') {
    for (const c of cls ? [cls] : CLASS_IDS) await runConfig(`sensible_${c}`, meta, runs, seed0, shard, { race: arg('race'), steps });
    return;
  }
  if (!ALL_BOTS.includes(bot) && bot !== 'gambler_informed' && !bot.startsWith('sensible_')) throw new Error(`unknown bot ${bot}; try ${[...ALL_BOTS, 'sensible'].join(', ')}`);
  await runConfig(bot, meta, runs, seed0, shard, { cls, race: arg('race'), steps });
  void SINGLE_MINDED;
}
main().catch(e => { console.error(e); proc.exit(1); });
