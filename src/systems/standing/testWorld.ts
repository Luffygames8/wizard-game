/** Shared test world for the standing tests. */
import { setup, run } from '../../core/__tests__/fixture';
import { registerContent, registerCondition, type RunState } from '../../core';
import { install } from './index';
import titles from '../../data/standing/titles.content';
import noble from '../../data/standing/noble.content';
import decrees from '../../data/standing/decrees.content';
import feats from '../../data/standing/feats.content';
import law from '../../data/standing/law.content';

export function world(opts: { stubs?: boolean } = {}) {
  setup();
  install();
  if (opts.stubs !== false) {
    // other systems' condition leaves used by class title tracks (stubs read flags so tests can drive them)
    for (const k of ['martialLevel', 'smithRank', 'alchemyRank', 'beastCount'])
      registerCondition(k, (s, a) => ((s.flags[`stub:${k}`] as number) ?? 0) >= (a.min ?? 0), { owner: 'stub', override: true });
    registerCondition('beast', (s, a) => !!s.flags[`stub:beast:${a.rarity}`], { owner: 'stub', override: true });
    registerCondition('anySchool', (s, a) => ((s.flags['stub:anySchool'] as number) ?? 0) >= (a.rank ?? 0), { owner: 'stub', override: true });
  }
  for (const p of [titles, noble, decrees, feats, law]) registerContent(p.type, p.items, `standing/${p.type}`);
  registerContent('deity', [
    { id: 'sun', name: 'The Sun', domain: 'light', desc: 'd', tenets: ['shine'], rivals: ['moon'], blessings: [{ piety: 25, name: 'Warmth', mods: [{ target: 'res:health:max', add: 5 }] }, { piety: 60, name: 'Radiance', mods: [{ target: 'check:*', add: 1 }] }] },
    { id: 'moon', name: 'The Moon', domain: 'night', desc: 'd', tenets: ['hide'], rivals: ['sun'] },
  ]);
  registerContent('faction', [
    { id: 'crown', name: 'Crown', desc: 'd', rivals: ['thieves'] },
    { id: 'thieves', name: 'Thieves', desc: 'd', rivals: ['crown'] },
  ]);
  registerContent('location', [
    { id: 'capital', name: 'Capital', desc: 'd', region: 'vale', kind: 'city', tier: 3, connections: {}, services: ['court', 'market', 'temple:moon'], danger: 0 },
  ]);
}
export function hero(o: Parameters<typeof run>[0] = {}): RunState { const s = run(o); s.location = 'town'; return s; }
export function season(s: RunState, n = 1) {
  for (let i = 0; i < n; i++) { s.pending = undefined; s.queue = []; s.clock.slot = 0; spend(s); }
}
import { spendTime } from '../../core';
function spend(s: RunState) { spendTime(s, 4); }
