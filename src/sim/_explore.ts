import { ensureBoot } from './sim';
import { newRun } from '../core/run';
import { doAction } from '../core/actions';
import { choiceViews, choose, closeEvent, activeDecks, eligible } from '../core/events';
import { all } from '../core/db';
import { sensibleBot } from './bots/sensible';
import { bestEventChoice } from './policy';
import { hash } from '../core/rng';
ensureBoot();
const cls = 'alchemist';
const bot = sensibleBot(cls);
const s = newRun({ mode: 'custom', seed: 2000, class: cls, race: 'orc' });
const ctx = { rng: { rng: (2000 ^ hash('bot:sensible_alchemist')) | 0 }, mem: {} as any };
let lastChains = '';
const evCount: Record<string, number> = {};
for (let i = 0; i < 2000 && s.status === 'active'; i++) {
  if (s.pending) { if (s.pending.result) { closeEvent(s); continue; } const v = choiceViews(s); if (!v.some(x=>x.enabled)) { closeEvent(s); continue; } const idx = bestEventChoice(s, v, bot.weights); if (s.location==='aldermere') evCount[s.pending.id]=(evCount[s.pending.id]??0)+1; if (s.pending.id.includes('_c_')) console.log('EVENT', s.pending.id, '->', idx, v.map(x=>x.index+':'+x.text.slice(0,30)+(x.enabled?'':'(x)')).join(' | ')); choose(s, idx); continue; }
  const d = bot.act(s, ctx);
  if (d.id === 'explore' && s.location === 'aldermere' && Math.random() < 0.05) {
    const decks = activeDecks(s);
    const pool = all('event').filter(e => eligible(s, e, decks));
    console.log('pool', pool.length, pool.filter(e=>e.id.includes('dragon')).map(e=>e.id).join(','), 'seen council', s.seen['dragon_c_council'], 'turn', s.clock.turn);
  }
  doAction(s, d.id, d.params);
  const ch = JSON.stringify(s.chains);
  if (ch !== lastChains) { console.log('turn', s.clock.turn, 'loc', s.location, ch, 'mem', ctx.mem.s?.expedition); lastChains = ch; }
}
console.log(s.result?.cause, s.clock.turn, JSON.stringify(ctx.mem.s.cool), JSON.stringify(ctx.mem.s.stepTries));
console.log(Object.entries(evCount).sort((a,b)=>b[1]-a[1]).slice(0,15));
import { activeChains, chainStepLocations, stepToward, routes, healthFrac } from './world';
const s2 = newRun({ mode: 'custom', seed: 2000, class: cls, race: 'orc' });
s2.chains = { chain_dragon: 'council' } as any;
console.log(activeChains(s2), chainStepLocations('chain_dragon', 'council'), stepToward(s2, ['aldermere']), [...routes(s2).entries()].slice(0,5), healthFrac(s2), s2.location);
import { actionView } from '../core/actions';
console.log('R', routes(s2).get('aldermere'), actionView(s2, 'travel', { to: 'aldermere' }), s2.discovered);
