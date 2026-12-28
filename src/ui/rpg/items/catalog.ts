/**
 * The Bag's view of the one authoritative item system (core/items: every holder's ItemView). Pure functions: which pocket an item belongs
 * to, how it looks (icon, rarity), what it says about itself, and which of the engine's own actions can be done with it. Nothing here
 * stores anything; the Character screen reuses these to list compatible gear.
 */
import { actionView, find, formatDuration, type ActionView, type ItemView, type RunState } from '../../../core';
import { itemDetail } from '../../../systems/trade';
import { previewEquip, type EquipChange, type Preview } from '../../../systems/smithing';
import { effectText } from '../../game/engine';

export type PocketId = 'all' | 'equipment' | 'consumables' | 'materials' | 'tomes' | 'key' | 'misc';
export interface Pocket { id: PocketId; name: string; icon: string }
/** Display order. 'all' is a view, not a place: every item lives in exactly one of the others. */
export const POCKETS: Pocket[] = [
  { id: 'all', name: 'All items', icon: 'bag' }, { id: 'equipment', name: 'Equipment', icon: 'equipment' }, { id: 'consumables', name: 'Consumables', icon: 'potion' },
  { id: 'materials', name: 'Materials', icon: 'gem' }, { id: 'tomes', name: 'Tomes and books', icon: 'book' }, { id: 'key', name: 'Key items', icon: 'key' }, { id: 'misc', name: 'Miscellaneous', icon: 'sack' },
];

const POCKET_OF: Record<string, Exclude<PocketId, 'all'>> = {
  weapon: 'equipment', armor: 'equipment',
  consumable: 'consumables', food: 'consumables', supply: 'consumables', potion: 'consumables',
  material: 'materials', ingredient: 'materials', catalyst: 'materials', gem: 'materials', trade: 'materials',
  tome: 'tomes', manual: 'tomes',
  key: 'key', artifact: 'key',
  tool: 'misc', misc: 'misc',
};
/** Unknown categories land in Miscellaneous, so nothing is ever hidden. */
export const pocketOf = (v: Pick<ItemView, 'category'>): Exclude<PocketId, 'all'> => POCKET_OF[v.category] ?? 'misc';

const ICON_OF: Record<string, string> = {
  weapon: 'sword', armor: 'armor', consumable: 'potion', potion: 'potion', food: 'bread', supply: 'sack', material: 'gem', ingredient: 'leaf', catalyst: 'gem', gem: 'gem', trade: 'sack',
  tome: 'book', manual: 'scroll', key: 'key', artifact: 'star', tool: 'tool', misc: 'sack',
};
export const iconOf = (v: Pick<ItemView, 'category'>) => ICON_OF[v.category] ?? 'sack';
/** Like iconOf, but knows a wand from a sword (the weapon template's type). Same icon everywhere the item appears. */
export function iconForItem(s: RunState, v: ItemView): string {
  if (v.holder === 'smithing' && v.category === 'weapon') {
    const g = (s.sys.smithing as { gear?: { uid: string; tpl: string }[] } | undefined)?.gear?.find(x => x.uid === v.id);
    const tpl = g ? find('weapon', g.tpl) : undefined;
    if (tpl && (tpl.type === 'wand' || tpl.type === 'staff')) return 'wand';
  }
  if (v.holder === 'smithing' && v.category === 'armor') {
    const g = (s.sys.smithing as { gear?: { uid: string; slot?: string }[] } | undefined)?.gear?.find(x => x.uid === v.id);
    const bySlot: Record<string, string> = { shield: 'shield', head: 'hat', hands: 'glove', feet: 'boot', cloak: 'cloak', accessory: 'ring', body: 'armor' };
    if (g?.slot && bySlot[g.slot]) return bySlot[g.slot];
  }
  return iconOf(v);
}

export const RARITY: Record<string, { word: string; color: string }> = {
  common: { word: 'Common', color: '#9a9488' }, uncommon: { word: 'Uncommon', color: '#4f9a4a' }, rare: { word: 'Rare', color: '#3f7fd0' }, epic: { word: 'Epic', color: '#8a52c8' },
  legendary: { word: 'Legendary', color: '#e08a2a' }, mythical: { word: 'Mythical', color: '#d0403a' }, one_of_a_kind: { word: 'One of a kind', color: '#e8c24a' },
  // smithing grades
  unique: { word: 'One of a kind', color: '#e8c24a' }, masterwork: { word: 'Masterwork', color: '#3f7fd0' },
};
export const RARITY_ORDER = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythical', 'one_of_a_kind'];
export function rarityOf(v: Pick<ItemView, 'rarity' | 'unique'>) {
  if (v.unique) return RARITY.one_of_a_kind;
  return RARITY[v.rarity ?? 'common'] ?? { word: (v.rarity ?? 'common').replace(/_/g, ' '), color: RARITY.common.color };
}

/** Pocket order, equipped first, then rarest, then name: a stable, predictable list. */
export function bagItems(all: ItemView[], pocket: PocketId): ItemView[] {
  const rank = (v: ItemView) => (v.unique ? RARITY_ORDER.length : Math.max(0, RARITY_ORDER.indexOf(v.rarity ?? 'common')));
  return all.filter(v => pocket === 'all' || pocketOf(v) === pocket)
    .sort((a, b) => POCKETS.findIndex(p => p.id === pocketOf(a)) - POCKETS.findIndex(p => p.id === pocketOf(b)) || Number(!!b.equipped) - Number(!!a.equipped) || rank(b) - rank(a) || a.name.localeCompare(b.name));
}
export const pocketCounts = (all: ItemView[]) => Object.fromEntries(POCKETS.map(p => [p.id, p.id === 'all' ? all.length : all.filter(v => pocketOf(v) === p.id).length])) as Record<PocketId, number>;

export interface ItemInfo { desc?: string; effects: string[]; facts: { label: string; value: string }[] }
const HIDE_FACTS = new Set(['Kind', 'Uses', 'Offered here', 'Base value', 'Availability', 'Quality', 'Uniqueness']);
export function describeItem(s: RunState, v: ItemView): ItemInfo {
  let desc: string | undefined; const effects: string[] = [];
  if (v.holder === 'core') {
    const d = find('item', v.id) ?? undefined;
    const art = find('artifact', v.id) ?? undefined;
    desc = d?.desc ?? art?.desc;
    for (const e of d?.effects ?? []) effects.push(effectText(e as never));
  } else if (v.holder === 'alchemy') {
    const d = v.category === 'potion' ? find('potion', v.id) : find('ingredient', v.id);
    desc = d?.desc;
    if (v.category === 'potion') for (const e of (d as { effects?: unknown[] } | undefined)?.effects ?? []) effects.push(effectText(e as never));
  } else if (v.holder === 'smithing') {
    if (v.category === 'material') desc = find('material', v.id)?.desc;
    else { const g = (s.sys.smithing as { gear?: { uid: string; tpl: string }[] } | undefined)?.gear?.find(x => x.uid === v.id); desc = (g && (find('weapon', g.tpl) ?? find('armor', g.tpl)))?.desc; }
  }
  let facts: ItemInfo['facts'] = [];
  try { facts = itemDetail(s, v.ref).filter(f => !HIDE_FACTS.has(f.label)); } catch { facts = []; }
  if (v.quality && v.quality !== 'normal') facts.unshift({ label: 'Quality', value: v.quality });
  return { desc, effects, facts };
}

export interface ItemAction { key: string; label: string; action: string; params: unknown; view: ActionView; /** set when it takes an hour or more, or does more than change what you wear: ask first */ confirm?: string; /** equipment: what would change */ preview?: Preview }
/** The engine's own actions that apply to this item. Eligibility, time and reasons are the engine's (`actionView`); nothing is decided here. */
export function itemActions(s: RunState, v: ItemView): ItemAction[] {
  const wanted: { label: string; action: string; params: unknown }[] = [];
  if (v.holder === 'core' && v.uses.includes('consume')) wanted.push({ label: 'Use', action: 'use_item', params: { item: v.id } });
  if (v.holder === 'core' && v.uses.includes('study') && find('item', v.id)?.study) wanted.push({ label: 'Read', action: 'study_tome', params: { item: v.id } });
  if (v.holder === 'alchemy' && v.category === 'potion' && v.uses.includes('consume')) wanted.push({ label: 'Drink', action: 'alchemy_drink', params: { potion: v.id } });
  const out: ItemAction[] = [];
  const gear = gearAction(s, v); if (gear) out.push(gear);
  for (const w of wanted) {
    let view: ActionView; try { view = actionView(s, w.action, w.params); } catch { continue; }
    if (!view.ok && view.why === 'hidden') continue;
    out.push({ key: `${w.action}:${v.ref}`, ...w, view, confirm: view.minutes >= 60 ? `This takes ${formatDuration(view.minutes)}.` : undefined });
  }
  return out;
}

/** Equip or take off a piece of gear straight from the Bag (the main hand for weapons; the off-hand stays on the Character screen). */
function gearAction(s: RunState, v: ItemView): ItemAction | undefined {
  if (v.holder !== 'smithing' || !v.uses.includes('equip')) return undefined;
  const worn = (s.sys.smithing as { equipped?: Record<string, string> } | undefined)?.equipped ?? {};
  const slot = Object.keys(worn).find(k => worn[k] === v.id);
  if (slot === 'barding') return undefined;
  const change: EquipChange = slot ? { kind: 'unequip', slot: slot as never } : { kind: 'equip', uid: v.id };
  const action = slot ? 'smith_unequip' : 'smith_equip';
  const params = slot ? { slot } : { uid: v.id };
  let view: ActionView; try { view = actionView(s, action, params); } catch { return undefined; }
  if (!view.ok && view.why === 'hidden') return undefined;
  const preview = view.ok ? previewEquip(s, change) : undefined;
  // the engine can still refuse on running it (a weapon that will not let go): show that before, not after
  if (preview && !preview.ok) view = { ...view, ok: false, why: preview.why };
  const c = preview?.ok ? preview.consequences : undefined;
  const confirm = c && (c.victory || c.pending) ? (c.victory ? 'This would secure a victory.' : 'Something would happen as you do.') : undefined;
  return { key: `${action}:${v.ref}`, label: slot ? 'Take off' : 'Equip', action, params, view, preview, confirm };
}
