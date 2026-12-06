import { runOne } from './sim';
import { sensibleBot } from './bots/sensible';
const cls = (globalThis as any).process.argv[2] ?? 'wizard';
const n = +((globalThis as any).process.argv[3] ?? 4);
const t0 = Date.now();
const recs = [];
for (let i = 0; i < n; i++) recs.push(runOne({ bot: sensibleBot(cls), seeds: [], keepActions: true }, 2000 + i));
const tot = recs.reduce((a,r)=>a+r.steps,0);
console.log('ms/run', (Date.now() - t0) / n, 'ms/step', (Date.now()-t0)/tot);
for (const r of recs) {
  console.log(r.cls, r.race, r.outcome, 'age', r.ageEnd, 'steps', r.steps, 'gold', r.endGold, 'peak', r.peakGold, 'debt', r.maxDebt, 'prim', r.primaryPeak, JSON.stringify(r.primaryRankAge), 'chains', JSON.stringify(r.chainState), 'doom', r.doomFrac, r.calamity, 'feats', r.feats, r.error?.slice(0,500) ?? '');
  console.log('   ', Object.entries(r.actionCounts!).sort((a,b)=>b[1]-a[1]).slice(0,18).map(([k,v])=>k+':'+v).join(' '));
  console.log('   ', JSON.stringify(r.peakRanks), JSON.stringify(r.meters), 'last', r.lastAction, r.lastEvent, r.lastEnemy, r.lastCombat);
}
