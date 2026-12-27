/** Parameter choices for beast actions (UI pickers, bots). Behaviour lives in actions.ts. */
import { registerActionOptions, find, type RunState, type ActionOption } from '../../core';
import { st, type BeastInst } from './model';
import { encounters } from './actions';
import { tamePlan, tamerOdds } from './taming';

const label = (b: BeastInst) => `${b.name} (${find('beast', b.def)?.name ?? b.def}, bond ${b.bond})`;
const beastOpts = (s: RunState) => st(s).party.map(b => ({ label: label(b), params: { beast: b.uid } }));

export function installOptions() {
  registerActionOptions('train_beast', beastOpts);
  registerActionOptions('release_beast', beastOpts);
  registerActionOptions('tame_beast', s => encounters(s).map(id => {
    const plan = tamePlan(s, id);
    return { label: find('beast', id)?.name ?? id, params: { beast: id }, hint: plan.ok ? `odds ${tamerOdds(s, plan.check).text}` : plan.why };
  }));
  registerActionOptions('breed_beasts', s => {
    const elig = st(s).party.filter(b => b.bond >= 3);
    const out: ActionOption<{ a: string; b: string }>[] = [];
    for (let i = 0; i < elig.length; i++) for (let j = i + 1; j < elig.length; j++) out.push({ label: `${elig[i].name} + ${elig[j].name}`, params: { a: elig[i].uid, b: elig[j].uid } });
    return out;
  });
  registerActionOptions('beast_accept', s => st(s).waiting.map((b, index) => ({ label: label(b), params: { index } })));
  registerActionOptions('beast_refuse', s => st(s).waiting.map((b, index) => ({ label: label(b), params: { index } })));
  registerActionOptions('fly_travel', s => Object.keys(find('location', s.location)?.connections ?? {})
    .filter(id => s.discovered.includes(id) && find('location', id))
    .map(id => ({ label: find('location', id)!.name, params: { to: id } })));
}
