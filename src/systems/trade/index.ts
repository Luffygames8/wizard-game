/**
 * Trade, donation and the lives of items (roadmap §6.15–6.17, Phase 7).
 *  - merchant offers: what a sale fetches depends on who is buying here (a specialist pays more than a general
 *    store; treasures need a city), on local demand (selling the same thing again pays less), and on your
 *    reputation in the region; haggling is a Charisma check that can win more or end the conversation
 *  - donation to libraries, temples and academies: prestige (and piety at temples); a unique item keeps its identity;
 *    collections (five books to libraries, three treasures anywhere) grant lasting bonuses
 *  - bookshops at libraries and academies: tomes by settlement tier, restocked each season
 *  - NPC reactions to items they know: a previous owner sees what you took from them; famous pieces are recognised
 *  - item detail: every property of an item, hiding what is not yet known
 */
import {
  find, all, get, registerAction, registerActionOptions, registerSeasonHook, registerModProvider, rollCheck, log, shuffle, fork,
  getMeter, addMeter, addRel, allItems, itemByRef, canSellItem, sellItem, merchantOffer, registerOfferMod, registerSaleHook, takeItem, sys,
  modded, type RunState, type ItemView,
} from '../../core';
import type { Modifier } from '../../data/schemas';

import { merchantsAt, MERCHANT_LABEL, installMerchants } from './merchants';
export * from './merchants';
const O = 'trade';
const RARITY_ORDER = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythical', 'one_of_a_kind'];
const rarityIdx = (r?: string) => Math.max(0, RARITY_ORDER.indexOf(r ?? 'common'));
interface TradeState {
  /** "<location>:<item id>" -> turns sold (demand) */
  sold: Record<string, number[]>;
  /** donations by category */
  donated: Record<string, number>;
  /** "<location>:<item id>" -> turn a haggle failed (they will not deal on it this season) */
  refused: Record<string, number>;
  /** item refs already recognised (famous pieces) */
  recognised: string[];
}
export const ts = (s: RunState) => sys<TradeState>(s, O, () => ({ sold: {}, donated: {}, refused: {}, recognised: [] }));
const here = (s: RunState) => find('location', s.location);
const services = (s: RunState) => here(s)?.services ?? [];
const has = (s: RunState, prefix: string) => services(s).some(x => x === prefix || x.startsWith(`${prefix}:`));

/** Merchants at this location (roadmap §6.17 names): who is buying. */
export function merchantsHere(s: RunState): string[] {
  const out: string[] = [];
  if (has(s, 'market')) out.push('general store');
  if (has(s, 'forge')) out.push('weapon merchant');
  if (has(s, 'library') || has(s, 'academy')) out.push('bookshop');
  if (has(s, 'lab')) out.push('alchemy shop');
  if (has(s, 'stable')) out.push('beast specialist');
  if ((here(s)?.tier ?? 1) >= 3 && has(s, 'market')) out.push('rare-goods dealer');
  // named merchants trading here this season (roadmap §6.17)
  const NAMED: Record<string, string> = { blacksmith: 'weapon merchant', rare_materials: 'rare-goods dealer', magical_merchant: 'magical merchant', specialty_equipment: 'specialty equipment' };
  for (const m of merchantsAt(s)) { const label = NAMED[m.type] ?? MERCHANT_LABEL(m.type); if (!out.includes(label)) out.push(label); }
  return out;
}
const SPECIALIST: Record<string, string> = {
  weapon: 'weapon merchant', armor: 'weapon merchant', material: 'weapon merchant', tome: 'bookshop', manual: 'bookshop',
  potion: 'alchemy shop', ingredient: 'alchemy shop', artifact: 'rare-goods dealer', gem: 'rare-goods dealer', trade: 'general store',
};
export function specialtyMult(s: RunState, v: ItemView) {
  const m = merchantsHere(s);
  const spec = SPECIALIST[v.category];
  if (spec && m.includes(spec)) return 1.1;
  if (v.category === 'artifact' || rarityIdx(v.rarity) >= 4) return m.includes('rare-goods dealer') ? 1 : 0.6; // treasures need a city
  return m.length ? 0.85 : 1;
}
export function demandMult(s: RunState, v: ItemView) {
  if (v.holder !== 'core') return 1; // smithing and alchemy keep their own gluts
  const n = (ts(s).sold[`${s.location}:${v.id}`] ?? []).filter(t => s.clock.turn - t < 4).length;
  return Math.max(0.5, 1 - 0.1 * n);
}
export function reputationMult(s: RunState) {
  const region = here(s)?.region;
  if (!region || !find('meter', 'reputation')) return 1;
  return 1 + Math.max(-50, Math.min(100, getMeter(s, 'reputation', region))) / 400;
}

/** Every property of an item (spec §27), hiding what is not yet known. */
export function itemDetail(s: RunState, ref: string): { label: string; value: string }[] {
  const v = itemByRef(s, ref); if (!v) return [];
  const out: { label: string; value: string }[] = [];
  const add = (label: string, value: string | number | undefined) => { if (value !== undefined && value !== '') out.push({ label, value: String(value) }); };
  add('Kind', v.category);
  add('Availability', v.unique ? 'one of a kind' : (v.rarity ?? 'common').replace(/_/g, ' '));
  add('Quality', v.quality); add('Condition', `${v.condition}/100`);
  add('Base value', v.value); add('Offered here', merchantsHere(s).length ? `${merchantOffer(s, v, 1)} gold` : 'no buyers here');
  const gear = v.holder === 'smithing' && v.category !== 'material' ? (s.sys.smithing as { gear: { uid: string; tpl: string; power: number; abilities: string[]; dormant?: boolean; grade: string }[] } | undefined)?.gear.find(g => g.uid === v.id) : undefined;
  if (gear) {
    const tpl = find('weapon', gear.tpl) ?? find('armor', gear.tpl);
    add(v.category === 'weapon' ? 'Power' : 'Defence', gear.power);
    add('Grade', gear.grade);
    add('Abilities', gear.dormant ? '??? (dormant)' : gear.abilities.map(a => find('weaponAbility', a)?.name ?? a).join(', ') || 'none');
    if (tpl && 'type' in tpl) add('Type', `${tpl.type}${['greatsword', 'bow', 'staff', 'hammer'].includes(tpl.type) ? ' (two-handed)' : ''}`);
    if (tpl?.mods.length) add('Effects', tpl.mods.map(modText).join(', '));
    if (tpl?.requires) add('Requires', `${tpl.requires.attr} ${tpl.requires.min}`);
    if (tpl?.set) add('Set', find('itemSet', tpl.set)?.name ?? tpl.set);
  }
  const def = v.holder === 'core' ? find('item', v.id) : undefined;
  if (def?.study) add('Teaches', s.flags[`studied:${def.id}`] ? describeEffects(def.study.effects as never) : '??? (study it to find out)');
  if (def?.mods.length) add('Effects', def.mods.map(modText).join(', '));
  if (v.unique) add('Uniqueness', 'one of a kind: there is no other in this world');
  if (v.provenance.length) add('History', v.provenance.map(p => `${p.origin}${p.by ? ` (${s.npcs[p.by]?.name ?? p.by})` : ''}, year ${Math.floor(p.turn / 4) + 1}`).join('; '));
  add('Uses', v.uses.join(', '));
  return out;
}
const modText = (m: Modifier) => `${m.target.replace(/:/g, ' ')} ${'add' in m && m.add !== undefined ? (m.add >= 0 ? `+${m.add}` : m.add) : ''}${'mul' in m && m.mul !== undefined ? `×${m.mul}` : ''}`;
function describeEffects(es: { op: string; spell?: string; recipe?: string; template?: string; location?: string }[]) {
  return es.map(e => e.op === 'learnSpell' ? `spell: ${find('spell', e.spell)?.name ?? e.spell}` : e.op === 'learnRecipe' ? `recipe: ${find('recipe', e.recipe)?.name ?? e.recipe}`
    : e.op === 'learnBlueprint' ? `blueprint: ${(find('weapon', e.template) ?? find('armor', e.template))?.name ?? e.template}` : e.op === 'discover' ? `the way to ${find('location', e.location)?.name ?? e.location}` : e.op).join(', ');
}

/** Bookshop stock this season: tomes up to the settlement's tier. */
export function bookshopStock(s: RunState): string[] {
  if (!has(s, 'library') && !has(s, 'academy')) return [];
  const maxR = Math.min(3, Math.max(0, (here(s)?.tier ?? 1) - 2) + 1);
  const pool = all('item').filter(i => i.kind === 'tome' && i.study && rarityIdx(i.rarity) <= maxR).map(i => i.id);
  return shuffle(fork({ rng: s.seed }, `books:${s.location}:${s.clock.turn}`), pool).slice(0, 5);
}
export const bookPrice = (s: RunState, id: string) => Math.round(modded(s, 'price:buy', (find('item', id)?.value ?? 0) * 1.3));

export function install() {
  installMerchants();
  registerOfferMod(specialtyMult);
  registerOfferMod(demandMult);
  registerOfferMod((s) => reputationMult(s));
  registerSaleHook((s, v) => { if (v.holder === 'core') recordSale(s, v.id); });

  registerAction<{ ref: string }>({
    id: 'haggle_sale', name: 'Haggle over a sale', category: 'trade', slots: 0, minutes: 2 * 60, fatigueKey: 'haggle',
    desc: 'Talk the price up. A good talker earns a better price; a bad one ends the conversation.',
    available: (s, p) => {
      if (!p?.ref) return allItems(s).some(v => canSellItem(s, v.ref) === true) ? 'Choose an item' : 'hidden';
      const v = itemByRef(s, p.ref); if (!v) return 'You do not have that';
      if (ts(s).refused[`${s.location}:${v.id}`] === s.clock.turn) return 'They will not hear another word about it this season';
      return canSellItem(s, p.ref);
    },
    run: (s, p) => {
      const v = itemByRef(s, p!.ref)!;
      const r = rollCheck(s, { dc: 12 + 2 * rarityIdx(v.rarity), label: 'haggle', using: [{ attr: 'charisma' }, { attr: 'intellect' }] });
      if (r.tier === 'fail') { ts(s).refused[`${s.location}:${v.id}`] = s.clock.turn; return { ok: true, msg: 'The merchant loses patience and waves you away.' }; }
      const mult = r.tier === 'crit' ? 1.25 : r.tier === 'success' ? 1.15 : 1;
      const res = sellItem(s, p!.ref, 1, 1, mult);
      return { ok: res.ok, msg: `${r.tier === 'partial' ? 'You get the asking price. ' : 'You talk them up. '}${res.msg}` };
    },
  });
  registerActionOptions<{ ref: string }>('haggle_sale', s => allItems(s).filter(v => canSellItem(s, v.ref) === true)
    .map(v => ({ label: v.name, params: { ref: v.ref }, hint: `offered ${merchantOffer(s, v, 1)} gold`, group: v.category })));

  registerAction<{ ref: string }>({
    id: 'donate_item', name: 'Donate an item', category: 'trade', slots: 0, minutes: 2 * 60,
    desc: 'Give an item to a library, temple or academy. It is remembered with your name on it.',
    available: (s, p) => {
      if (!has(s, 'library') && !has(s, 'temple') && !has(s, 'academy')) return 'hidden';
      if (!p?.ref) return 'Choose an item';
      const v = itemByRef(s, p.ref); if (!v) return 'You do not have that';
      if (v.made?.tpl?.startsWith('keepsake_')) return 'That was given to you';
      if (!v.uses.includes('donate') && v.category !== 'weapon' && v.category !== 'armor') return 'No one wants that';
      return v.equipped ? 'Unequip it first' : true;
    },
    run: (s, p) => {
      const v = itemByRef(s, p!.ref)!;
      const where = here(s)!;
      takeItem(s, v.ref, 1, { state: 'transferred', to: where.id });
      const prestige = Math.max(1, Math.round(v.value / 25)) + (v.unique ? 10 : 0);
      if (find('meter', 'prestige')) addMeter(s, 'prestige', prestige);
      const temple = services(s).find(x => x.startsWith('temple:'));
      if (temple && find('meter', 'piety')) addMeter(s, 'piety', Math.max(1, Math.round(prestige / 2)), temple.slice(7));
      const cat = v.category === 'tome' || v.category === 'manual' ? 'books' : v.unique || rarityIdx(v.rarity) >= 3 ? 'treasures' : 'goods';
      const T = ts(s); T.donated[cat] = (T.donated[cat] ?? 0) + 1;
      if (cat === 'books' && T.donated.books === 5) log(s, 'Your donated books fill a shelf with your name on it. Scholars remember you.', 'gold');
      if (cat === 'treasures' && T.donated.treasures === 3) log(s, 'Your donated treasures make a collection people travel to see.', 'gold');
      return { ok: true, msg: `You donate ${v.name} to ${where.name}${v.unique ? '. It will be kept, and its story with it' : ''}.` };
    },
  });
  registerActionOptions<{ ref: string }>('donate_item', s => allItems(s).filter(v => !v.equipped && !v.made?.tpl?.startsWith('keepsake_') && (v.uses.includes('donate') || v.category === 'weapon' || v.category === 'armor'))
    .map(v => ({ label: v.name, params: { ref: v.ref }, group: v.category })));
  registerModProvider('trade:collections', s => {
    const d = (s.sys[O] as TradeState | undefined)?.donated ?? {};
    const out: Modifier[] = [];
    if ((d.books ?? 0) >= 5) out.push({ target: 'xp:research', mul: 1.05 }, { target: 'check:arcana', add: 1 });
    if ((d.treasures ?? 0) >= 3) out.push({ target: 'meter:prestige', mul: 1.05 });
    return out;
  });

  registerAction<{ item: string }>({
    id: 'buy_book', name: 'Buy a book', category: 'trade', slots: 0, minutes: 60,
    desc: 'Booksellers keep what the town can afford to read: the bigger the city, the rarer the books.',
    available: (s, p) => {
      const stock = bookshopStock(s); if (!stock.length) return 'hidden';
      if (!p?.item) return 'Choose a book';
      if (!stock.includes(p.item)) return 'Not in stock';
      return s.gold >= bookPrice(s, p.item) ? true : `Costs ${bookPrice(s, p.item)} gold`;
    },
    run: (s, p) => {
      const d = get('item', p!.item);
      s.gold -= bookPrice(s, d.id);
      const st = s.inventory.find(i => i.id === d.id);
      const prov = { origin: 'bought', turn: s.clock.turn, place: s.location };
      if (st) { st.qty++; (st.prov ??= []).push(prov); } else s.inventory.push({ id: d.id, qty: 1, prov: [prov] });
      return { ok: true, msg: `You buy ${d.name}.` };
    },
  });
  registerActionOptions<{ item: string }>('buy_book', s => bookshopStock(s).map(id => ({ label: find('item', id)!.name, params: { item: id }, hint: `${find('item', id)!.rarity} · ${bookPrice(s, id)} gold` })));

  // NPCs know items: a previous owner sees what you took; famous pieces are recognised
  registerSeasonHook('trade:recognition', 560, s => {
    const npcsHere = Object.values(s.npcs).filter(n => n.alive && n.location === s.location);
    const T = ts(s);
    for (const v of allItems(s)) {
      for (const p of v.provenance) {
        const n = p.by ? s.npcs[p.by] : undefined;
        if (!n || !npcsHere.includes(n)) continue;
        if (p.origin === 'stolen' || p.origin === 'looted' || p.origin === 'taken') { addRel(s, n.id, -5); log(s, `${n.name} recognises ${v.name}. It was theirs.`, 'bad'); }
        else if (p.origin === 'gift') addRel(s, n.id, 1);
      }
      const famous = v.unique || rarityIdx(v.rarity) >= 4 || (v.category === 'weapon' && v.uses.includes('equip') && v.value >= 500);
      if (famous && v.equipped !== false && !T.recognised.includes(v.ref) && (here(s)?.kind === 'city' || here(s)?.kind === 'town')) {
        T.recognised.push(v.ref);
        if (find('meter', 'fame')) addMeter(s, 'fame', 2);
        log(s, `People in ${here(s)!.name} point at ${v.name}. They have heard of it.`, 'info');
      }
    }
    for (const k of Object.keys(T.refused)) if (T.refused[k] < s.clock.turn) delete T.refused[k];
  });
}

/** Record a sale for demand (called by the sale post-action). */
export function recordSale(s: RunState, id: string) { (ts(s).sold[`${s.location}:${id}`] ??= []).push(s.clock.turn); }
