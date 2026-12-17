/** Parameter choices for standing actions (UI pickers, bots). Behaviour lives in noble.ts / meters.ts. */
import { registerActionOptions, all, find, type RunState } from '../../core';
import { activeDecrees, decreeCost } from './noble';
import { FAVOR_COST } from './meters';
import { templesHere } from './state';

const deityOpts = (s: RunState) => templesHere(s).map(d => ({ label: find('deity', d)?.name ?? d, params: { deity: d } }));

export function installOptions() {
  registerActionOptions('standing:pass_decree', s => all('decree').filter(d => !s.flags[`decree:${d.id}`])
    .map(d => ({ label: d.name, params: { decree: d.id }, hint: `${decreeCost(s)} Influence · ${d.desc}` })));
  registerActionOptions('standing:repeal_decree', s => activeDecrees(s).map(d => ({ label: d.name, params: { decree: d.id }, hint: '10 Influence' })));
  registerActionOptions('standing:declare_war', s => {
    const here = find('location', s.location)?.region;
    const regions = all('region').filter(r => r.id !== here).map(r => ({ label: r.name, params: { target: r.id }, group: 'Regions' }));
    const factions = all('faction').map(f => ({ label: f.name, params: { target: `faction:${f.id}` }, group: 'Factions' }));
    return [...regions, ...factions];
  });
  registerActionOptions<{ kind: string; license?: string }>('standing:favor', () => [
    { label: 'Gold', params: { kind: 'gold' as const }, hint: `${FAVOR_COST.gold} Influence` },
    { label: 'Prestige', params: { kind: 'prestige' as const }, hint: `${FAVOR_COST.prestige} Influence` },
    { label: 'Local goodwill', params: { kind: 'reputation' as const }, hint: `${FAVOR_COST.reputation} Influence` },
    { label: 'A trade license', params: { kind: 'license' as const, license: 'trade' }, hint: `${FAVOR_COST.license} Influence` },
    { label: 'Block a rival', params: { kind: 'block_rival' as const }, hint: `${FAVOR_COST.block_rival} Influence` },
  ]);
  registerActionOptions<{ dir: string }>('standing:lifestyle', () => [
    { label: 'Live more modestly', params: { dir: 'down' as const }, hint: 'Drop a social class: lower upkeep' },
    { label: 'Live as your wealth allows', params: { dir: 'up' as const } },
  ]);
  registerActionOptions('standing:offering', deityOpts);
  registerActionOptions('standing:temple_service', deityOpts);
  registerActionOptions('standing:temple_healing', deityOpts);
}
