/** Aggregation of run records into the numbers the balance report needs (GDD §13). */
import type { RunRecord } from './sim';

export function wilson(k: number, n: number, z = 1.96): [number, number] {
  if (!n) return [0, 0];
  const p = k / n, d = 1 + z * z / n;
  const c = (p + z * z / (2 * n)) / d, h = (z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n))) / d;
  return [Math.max(0, c - h), Math.min(1, c + h)];
}
const median = (a: number[]) => { if (!a.length) return NaN; const b = [...a].sort((x, y) => x - y); const m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
const mean = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN);
const pct = (k: number, n: number) => (n ? Math.round((1000 * k) / n) / 10 : 0);
const tally = (xs: string[]) => { const t: Record<string, number> = {}; for (const x of xs) t[x] = (t[x] ?? 0) + 1; return Object.fromEntries(Object.entries(t).sort((a, b) => b[1] - a[1])); };

export interface Summary {
  n: number; wins: number; winPct: number; winCI: [number, number]; losePct: number;
  outcomes: Record<string, number>; winPaths: Record<string, number>; lossCauses: Record<string, number>;
  ageMean: number; ageMedian: number; age50Pct: number; age60Pct: number; seasonsMean: number;
  debtRunPct: number; debtLossPct: number; debtSeasonsMean: number; prisonRunPct: number; arrestRunPct: number; crashes: number; caps: number;
  goldByAge: Record<number, number>; peakGoldMedian: number;
  primaryRankAgeMedian: Record<number, number>; primaryRankReachPct: Record<number, number>; primaryPeakMedian: number;
  calamityChainStartPct: number; calamityChainDonePct: number; calamityAvertedPct: number; anyChainDonePct: number; chainsDoneMean: number;
  dungeonsClearedMean: number; delvesMean: number; arenaFightsMean: number; arenaBetsMean: number; betStaked: number; betProfit: number; betRoi: number;
  feats: number; eventsMean: number; deathEnemies: Record<string, number>; deathEvents: Record<string, number>;
  meters: Record<string, number>;
}
export function summarize(rs: RunRecord[]): Summary {
  const n = rs.length;
  const wins = rs.filter(r => r.kind === 'win').length;
  const losses = rs.filter(r => r.kind === 'loss').length;
  const goldByAge: Record<number, number> = {};
  for (const age of [20, 25, 30, 40, 50, 60, 70]) {
    const vals = rs.map(r => r.goldCurve.find(g => g[0] >= age)).filter(Boolean).map(g => g![1] - g![2]);
    if (vals.length >= Math.max(3, n * 0.1)) goldByAge[age] = Math.round(median(vals));
  }
  const prAge: Record<number, number> = {}, prReach: Record<number, number> = {};
  for (let r = 1; r <= 10; r++) {
    const ages = rs.map(x => x.primaryRankAge[r]).filter(a => a !== undefined);
    if (ages.length) { prAge[r] = median(ages); prReach[r] = pct(ages.length, n); }
  }
  const calStarted = rs.filter(r => r.calamityChain && r.chainsStarted.includes(r.calamityChain)).length;
  const calDone = rs.filter(r => r.calamityChain && r.chainsDone.includes(r.calamityChain)).length;
  const deaths = rs.filter(r => r.cause === 'death');
  const staked = rs.reduce((a, r) => a + r.arenaStaked, 0), profit = rs.reduce((a, r) => a + r.betProfit, 0);
  const meters: Record<string, number> = {};
  for (const m of ['fame', 'prestige', 'infamy', 'honor', 'influence', 'morality', 'social_class']) meters[m] = Math.round(mean(rs.map(r => r.meters[m] ?? 0)));
  return {
    n, wins, winPct: pct(wins, n), winCI: wilson(wins, n).map(x => Math.round(x * 1000) / 10) as [number, number], losePct: pct(losses, n),
    outcomes: tally(rs.map(r => r.outcome)), winPaths: tally(rs.filter(r => r.kind === 'win').map(r => r.path!)), lossCauses: tally(rs.filter(r => r.kind === 'loss').map(r => r.cause!)),
    ageMean: Math.round(mean(rs.map(r => r.ageEnd)) * 10) / 10, ageMedian: median(rs.map(r => r.ageEnd)),
    age50Pct: pct(rs.filter(r => r.ageEnd >= 50).length, n), age60Pct: pct(rs.filter(r => r.ageEnd >= 60).length, n),
    seasonsMean: Math.round(mean(rs.map(r => r.seasons))),
    debtRunPct: pct(rs.filter(r => r.debtSeasons > 0).length, n), debtLossPct: pct(rs.filter(r => r.cause === 'debt').length, n),
    debtSeasonsMean: Math.round(mean(rs.map(r => r.debtSeasons)) * 10) / 10, // prison is served inside one event (flag set and cleared in the same effect list), so count the events instead
    prisonRunPct: pct(rs.filter(r => r.prisonSeasons > 0 || (r.eventIds ?? []).some(e => e.startsWith('standing_prison'))).length, n),
    arrestRunPct: pct(rs.filter(r => (r.eventIds ?? []).includes('standing_arrest')).length, n),
    crashes: rs.filter(r => r.kind === 'crash').length, caps: rs.filter(r => r.kind === 'cap').length,
    goldByAge, peakGoldMedian: median(rs.map(r => r.peakGold)),
    primaryRankAgeMedian: prAge, primaryRankReachPct: prReach, primaryPeakMedian: median(rs.map(r => r.primaryPeak)),
    calamityChainStartPct: pct(calStarted, n), calamityChainDonePct: pct(calDone, n), calamityAvertedPct: pct(rs.filter(r => r.calamityAverted).length, n),
    anyChainDonePct: pct(rs.filter(r => r.chainsDone.length).length, n), chainsDoneMean: Math.round(mean(rs.map(r => r.chainsDone.length)) * 100) / 100,
    dungeonsClearedMean: Math.round(mean(rs.map(r => r.dungeonsCleared)) * 100) / 100, delvesMean: Math.round(mean(rs.map(r => r.delves)) * 10) / 10,
    arenaFightsMean: Math.round(mean(rs.map(r => r.arenaFights)) * 10) / 10, arenaBetsMean: Math.round(mean(rs.map(r => r.arenaBets)) * 10) / 10,
    betStaked: staked, betProfit: profit, betRoi: staked ? Math.round((profit / staked) * 1000) / 10 : 0,
    feats: Math.round(mean(rs.map(r => r.feats)) * 10) / 10, eventsMean: Math.round(mean(rs.map(r => r.events))),
    deathEnemies: tally(deaths.filter(r => r.lastCombat === 'lost').map(r => r.lastEnemy ?? '?')),
    deathEvents: tally(deaths.map(r => r.lastEvent ?? r.lastAction ?? '?')),
    meters,
  };
}

/** Events coverage across runs: which events and decks never fired. */
export function coverage(rs: RunRecord[], allEvents: { id: string; decks: string[]; kind: string }[]) {
  const seen = new Map<string, number>();
  for (const r of rs) for (const id of r.eventIds ?? []) seen.set(id, (seen.get(id) ?? 0) + 1);
  const never = allEvents.filter(e => !seen.has(e.id));
  const deckTotals: Record<string, { total: number; fired: number }> = {};
  for (const e of allEvents) for (const d of e.decks) { const x = (deckTotals[d] ??= { total: 0, fired: 0 }); x.total++; if (seen.has(e.id)) x.fired++; }
  const deadDecks = Object.entries(deckTotals).filter(([, v]) => v.fired === 0).map(([d, v]) => `${d} (${v.total})`);
  return { events: allEvents.length, fired: allEvents.length - never.length, neverFired: never.map(e => e.id), deadDecks, deckTotals };
}
