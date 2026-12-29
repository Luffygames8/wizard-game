/** Parameter choices for smithing and gear actions (UI pickers, bots). Behaviour lives in forge/gear/ancient/commissions. */
import { isTwoHanded } from './gear';
import { find, all } from '../../core/db';
import { registerActionOptions, type ActionOption } from '../../core/registry';
import { modded } from '../../core/mods';
import type { RunState } from '../../core/state';
import { st, gradeIdx, matQty, smithRank, RANK_NAMES, type GearKind, type GearInst } from './state';
import { sellPrice } from './forge';
import { COMMISSION, smithSkill } from './commissions';

const MAT_QTY: Record<string, number> = { weapon: 2, armor: 3, tool: 1 };
const gearLabel = (g: GearInst) => `${g.name}${g.quality !== 'normal' ? ` (${g.quality})` : ''}`;
const gearHint = (g: GearInst) => `${g.grade} ${g.kind === 'weapon' ? `${g.type ?? 'weapon'}, attack` : `${g.slot ?? 'armor'}, defense`} ${g.power}`;
const ownedMats = (s: RunState, need: number) => all('material').filter(m => matQty(s, m.id) >= need);
/** Forgeable base patterns (common..masterwork, not ancient) at or below what your rank allows. */
function patterns(s: RunState, kind: GearKind, maxGrade = Infinity) {
  const list = kind === 'weapon' ? all('weapon') : all('armor');
  return list.filter(t => gradeIdx(t.grade) <= gradeIdx('masterwork') && !('ancient' in t && t.ancient) && gradeIdx(t.grade) + 1 <= maxGrade);
}

export function installOptions() {
  registerActionOptions('smith_buy_material', s => {
    const tierCap = Math.min(3, (find('location', s.location)?.tier ?? 1) + 1);
    return all('material').filter(m => m.tier <= tierCap).flatMap(m => [1, 3].map(qty => ({
      label: `${m.name} x${qty}`, params: { id: m.id, qty }, hint: `${Math.round(modded(s, 'price:buy', m.value)) * qty} gold · tier ${m.tier} · you have ${matQty(s, m.id)}`, group: m.name,
    })));
  });
  registerActionOptions('smith_forge', s => {
    const out: ActionOption<{ kind: 'weapon' | 'armor' | 'tool'; template: string; material: string }>[] = [];
    const rank = Math.max(1, smithRank(s));
    for (const kind of ['weapon', 'armor'] as const) for (const mat of ownedMats(s, MAT_QTY[kind])) for (const t of patterns(s, kind, rank))
      out.push({ label: `${t.name} (${mat.name})`, params: { kind, template: t.id, material: mat.id }, hint: `${t.grade} ${kind} · ${MAT_QTY[kind]} ${mat.name}`, group: kind === 'weapon' ? 'Weapons' : 'Armor' });
    for (const mat of ownedMats(s, 1)) for (const it of all('item').filter(i => i.kind === 'tool'))
      out.push({ label: `${it.name} (${mat.name})`, params: { kind: 'tool', template: it.id, material: mat.id }, hint: `tool · 1 ${mat.name}`, group: 'Tools' });
    return out;
  });
  registerActionOptions('smith_start_unique', s => {
    const out: ActionOption<{ kind?: GearKind; base: string; material: string }>[] = [];
    for (const kind of ['weapon', 'armor'] as const) for (const mat of ownedMats(s, 3)) for (const t of patterns(s, kind))
      out.push({ label: `Unique ${t.name} (${mat.name})`, params: { kind, base: t.id, material: mat.id }, hint: `3 ${mat.name}, no catalysts`, group: kind === 'weapon' ? 'Weapons' : 'Armor' });
    return out;
  });
  registerActionOptions('smith_work', () => [
    { label: 'A whole season', params: { slots: 4 } }, { label: 'Half a season', params: { slots: 2 } }, { label: 'A short session', params: { slots: 1 } },
  ]);
  registerActionOptions('smith_sell', s => st(s).gear.filter(g => !Object.values(st(s).equipped).includes(g.uid) && !g.tpl.startsWith('keepsake_'))
    .map(g => ({ label: gearLabel(g), params: { uid: g.uid }, hint: `${gearHint(g)} · about ${sellPrice(s, g.uid)} gold` })));
  registerActionOptions('smith_masterpiece', s => st(s).gear.filter(g => (g.forgedBy === 'hero' || g.reforgedBy === 'hero') && !g.judged)
    .map(g => ({ label: gearLabel(g), params: { uid: g.uid }, hint: gearHint(g) })));
  registerActionOptions('smith_reforge_legendary', s => st(s).gear.filter(g => g.kind === 'weapon' && ['unique', 'ancient'].includes(g.grade))
    .map(g => ({ label: gearLabel(g), params: { uid: g.uid }, hint: gearHint(g) })));
  registerActionOptions('smith_awaken', s => st(s).gear.filter(g => g.dormant).map(g => ({ label: gearLabel(g), params: { uid: g.uid }, hint: gearHint(g) })));
  registerActionOptions('smith_equip', s => st(s).gear.filter(g => !Object.values(st(s).equipped).includes(g.uid))
    .flatMap(g => [{ label: gearLabel(g), params: { uid: g.uid } as { uid: string; offhand?: boolean }, hint: gearHint(g) },
      ...(g.kind === 'weapon' && !isTwoHanded(g) ? [{ label: `${gearLabel(g)} (off-hand)`, params: { uid: g.uid, offhand: true }, hint: gearHint(g) }] : [])]));
  registerActionOptions('smith_unequip', s => Object.entries(st(s).equipped).filter(([, uid]) => uid)
    .map(([slot, uid]) => ({ label: `${slot}: ${st(s).gear.find(g => g.uid === uid)?.name ?? uid}`, params: { slot: slot as 'weapon' } })));
  registerActionOptions('smith_give_weapon', s => {
    const here = Object.values(s.npcs).filter(n => n.alive && n.location === s.location && s.relations[n.id]);
    return st(s).gear.filter(g => g.kind === 'weapon').flatMap(g => here.map(n => ({ label: `${g.name} to ${n.name}`, params: { uid: g.uid, npc: n.id }, hint: n.role, group: g.name })));
  });
  registerActionOptions('smith_commission', s => {
    const out: ActionOption[] = [];
    const smiths = Object.values(s.npcs).filter(n => smithSkill(n) > 0 && n.location === s.location);
    for (const n of smiths) {
      const group = `${n.name} (smith ${smithSkill(n)})`;
      for (const kind of ['masterwork', 'unique'] as const) {
        const need = kind === 'unique' ? 3 : 2;
        for (const mat of ownedMats(s, need)) for (const t of patterns(s, 'weapon').slice(0, 12))
          out.push({ label: `${kind === 'unique' ? 'Unique' : 'Masterwork'} ${t.name} (${mat.name})`, params: { npc: n.id, kind, base: t.id, gearKind: 'weapon', material: mat.id }, hint: `${COMMISSION[kind].gold(t.value, mat.tier)} gold · ${COMMISSION[kind].seasons} season(s)`, group });
      }
      for (const g of st(s).gear.filter(x => x.dormant)) out.push({ label: `Awaken ${g.name}`, params: { npc: n.id, kind: 'awaken', uid: g.uid }, hint: `${COMMISSION.awaken.gold()} gold`, group });
      for (const g of st(s).gear.filter(x => x.kind === 'weapon' && ['unique', 'ancient'].includes(x.grade))) out.push({ label: `Reforge ${g.name} as Legendary`, params: { npc: n.id, kind: 'legendary', uid: g.uid }, hint: `${COMMISSION.legendary.gold()} gold`, group });
    }
    return out;
  });
  void RANK_NAMES;
}
