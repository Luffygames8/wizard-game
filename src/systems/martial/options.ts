/** Parameter choices for martial actions (UI pickers, bots). Behaviour lives in index.ts. */
import { registerActionOptions, type ActionOption } from '../../core/registry';
import { find } from '../../core/db';
import type { RunState } from '../../core/state';
import { styleRank, level, type MartialState } from './state';
import { TRIALS, trialCostText, trialOdds, type TrialKind } from './logic';

const styleOpts = (s: RunState): ActionOption<{ style?: string }>[] => {
  // peek, never create: martial state's existence changes martial sync behaviour
  const st = (s.sys.martial as MartialState | undefined)?.styles ?? [];
  const base: ActionOption<{ style?: string }>[] = [{ label: st.length ? 'Your best style' : 'General forms', params: {} }];
  if (st.length > 1) for (const id of st) base.push({ label: find('martialStyle', id)?.name ?? id, params: { style: id }, hint: `rank ${styleRank(s, id)}` });
  return base;
};
const hereNpcs = (s: RunState) => Object.values(s.npcs).filter(n => n.alive && n.location === s.location);

export function installOptions() {
  registerActionOptions('martial_drill', styleOpts);
  registerActionOptions('martial_season', styleOpts);
  registerActionOptions('martial_spar', s => [
    { label: 'At a training hall', params: {} as { npc?: string } },
    ...hereNpcs(s).filter(n => (s.relations[n.id]?.value ?? 0) >= 20).map(n => ({ label: `With ${n.name}`, params: { npc: n.id }, hint: `martial skill ${n.skills.martial ?? 0}` })),
  ]);
  registerActionOptions('martial_master', s => hereNpcs(s).filter(n => (n.skills.martial ?? 0) > level(s))
    .map(n => ({ label: n.name, params: { npc: n.id }, hint: `${n.role} · martial ${n.skills.martial}` })));
  registerActionOptions('martial_trial', s => (Object.keys(TRIALS) as TrialKind[]).map(kind => ({
    label: TRIALS[kind].name, params: { kind }, hint: `${trialCostText(s, kind)} · odds ${trialOdds(s, kind).text}`,
  })));
  registerActionOptions('martial_manual', s => s.inventory.filter(i => i.qty > 0 && find('item', i.id)?.tags.includes('martial_manual'))
    .map(i => ({ label: find('item', i.id)?.name ?? i.id, params: { item: i.id } })));
}
