/** Parameter choices for social and lineage actions (UI pickers, bots). Behaviour lives in actions.ts. */
import { registerActionOptions, find, type RunState, type ActionOption } from '../../core';
import { soc } from './state';
import { tierOf, TIER_NAMES, atTier } from './tiers';
import { HERO, connected } from './lineage';
import { withYou, INSTITUTION_KINDS, licenseCost } from './actions';

const label = (s: RunState, id: string) => `${s.npcs[id].name} (${TIER_NAMES[tierOf(s, id)]}, ${s.npcs[id].role})`;
/** People with you: here, companions, travelling apprentices. Known people (with a relation) first. */
export function peopleWithYou(s: RunState): string[] {
  return Object.keys(s.npcs).filter(id => s.npcs[id].alive && withYou(s, id))
    .sort((a, b) => (s.relations[b]?.value ?? -999) - (s.relations[a]?.value ?? -999));
}
/** Everyone you have a bond with, anywhere. */
const known = (s: RunState) => Object.keys(s.relations).filter(id => s.npcs[id]?.alive).sort((a, b) => s.relations[b].value - s.relations[a].value);
const opts = (who: (s: RunState) => string[]) => (s: RunState): ActionOption[] => who(s).map(id => ({ label: label(s, id), params: { npc: id } }));
const here = opts(peopleWithYou);
const hereAt = (tier: string) => opts(s => peopleWithYou(s).filter(id => atTier(s, id, tier)));
const directs = (s: RunState) => Object.keys(soc(s).appr).filter(id => s.npcs[id]?.alive && s.npcs[id].mentor === HERO && connected(s, id));

export function installOptions() {
  registerActionOptions('social_visit', here);
  registerActionOptions('social_gift', s => peopleWithYou(s).flatMap(id => [15, 50].map(g => ({ label: `${label(s, id)}: ${g} gold`, params: { npc: id, gold: g } }))));
  registerActionOptions('social_trade', s => {
    const items = s.inventory.filter(i => i.qty > 0 && (find('item', i.id)?.value ?? 0) > 0);
    return peopleWithYou(s).filter(id => atTier(s, id, 'acquaintance')).flatMap(id => items.map(i => ({
      label: `Sell ${find('item', i.id)?.name ?? i.id} x${i.qty} to ${s.npcs[id].name}`, params: { npc: id, item: i.id }, hint: `worth about ${find('item', i.id)?.value ?? 0} each`,
    })));
  });
  registerActionOptions('social_rumors', hereAt('acquaintance'));
  registerActionOptions('social_spar', hereAt('friend'));
  registerActionOptions('social_borrow', hereAt('friend'));
  registerActionOptions('social_repay', s => Object.keys(soc(s).debts).filter(id => s.npcs[id]?.alive)
    .map(id => ({ label: `${s.npcs[id].name}: ${soc(s).debts[id].amount} gold`, params: { npc: id } })));
  registerActionOptions('social_companion', hereAt('close_friend'));
  registerActionOptions('social_dismiss', s => soc(s).companions.filter(id => s.npcs[id]).map(id => ({ label: s.npcs[id].name, params: { npc: id } })));
  registerActionOptions('social_introduce', hereAt('close_friend'));
  registerActionOptions('social_vouch', hereAt('close_friend'));
  registerActionOptions('social_learn', hereAt('confidant'));
  registerActionOptions('social_shelter', hereAt('confidant'));
  registerActionOptions('social_secrets', hereAt('confidant'));
  registerActionOptions('social_custodian', opts(s => known(s).filter(id => atTier(s, id, 'sworn_ally'))));
  registerActionOptions('social_lend_influence', opts(s => known(s).filter(id => atTier(s, id, 'sworn_ally'))));
  registerActionOptions('social_duel', s => {
    const id = s.flags.duel_challenge;
    if (typeof id !== 'string' || !s.npcs[id]) return [];
    return [{ label: `Accept ${s.npcs[id].name}'s challenge`, params: { npc: id, accept: true } }, { label: 'Refuse (lose a little honor)', params: { npc: id, accept: false } }];
  });
  registerActionOptions('appr_take', s => [
    { label: 'A promising youngster from here', params: {} as { npc?: string } },
    ...peopleWithYou(s).filter(id => !soc(s).appr[id] && s.npcs[id].mentor !== HERO).map(id => ({ label: label(s, id), params: { npc: id } })),
  ]);
  registerActionOptions('appr_teach', s => directs(s).flatMap(id => [
    { label: `${s.npcs[id].name}: a lesson`, params: { npc: id, season: false } },
    { label: `${s.npcs[id].name}: a whole season`, params: { npc: id, season: true } },
  ]));
  for (const id of ['appr_contract', 'appr_guild', 'appr_court', 'appr_arena']) registerActionOptions(id, opts(s => directs(s).filter(a => !soc(s).appr[a].placement)));
  registerActionOptions('appr_recall', opts(s => Object.keys(soc(s).appr).filter(id => s.npcs[id]?.alive && soc(s).appr[id].placement)));
  registerActionOptions('appr_answer', opts(s => directs(s).filter(id => soc(s).appr[id].challenge !== undefined)));
  registerActionOptions('social_found', s => {
    const c = licenseCost(s);
    return Object.entries(INSTITUTION_KINDS).map(([kind, name]) => ({ label: name, params: { kind }, hint: `License: ${c.influence} Influence, ${c.gold} gold` }));
  });
}
