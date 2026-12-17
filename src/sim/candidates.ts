/**
 * Enumerates concrete (action, params) pairs the hero could take right now, using only public engine views and
 * content lookups. Every candidate is checked with `actionView` so bots never try an unavailable action.
 */
import { REG } from '../core/registry';
import { actionView } from '../core/actions';
import { all, find } from '../core/db';
import type { RunState } from '../core/state';
import { cardView } from '../systems/arena';
import { board, contractView } from '../systems/institutions';
import { serviceList } from '../systems/institutions/guilds';
import { dungeonsAt } from '../systems/dungeons';
import { lore, combinable } from '../systems/lore';
import { bs } from '../systems/business';
import { knownSchools, canStartSchool, spellUsable } from '../systems/magic';

export interface Cand { id: string; params?: any; slots: number; category: string }

type Gen = (s: RunState) => any[];
let _heal: ReturnType<typeof all<'spell'>> | undefined;
const healSpells = () => (_heal ??= all('spell').filter(sp => sp.kind === 'heal'));
const boardMemo = new WeakMap<RunState, { key: string; ids: string[] }>();
/** board() filters ~100 contracts; memoise per place/season/jobs done. */
export function boardCached(s: RunState): string[] {
  const done = ((s.sys.institutions as { doneThisSeason?: string[] } | undefined)?.doneThisSeason ?? []).length;
  const key = `${s.location}:${s.clock.turn}:${done}:${s.gold > 0}:${JSON.stringify(s.meters.guild_rank ?? '')}`;
  const m = boardMemo.get(s);
  if (m && m.key === key) return m.ids;
  const ids = board(s);
  boardMemo.set(s, { key, ids });
  return ids;
}
const one = [undefined];

const npcsHere = (s: RunState) => Object.values(s.npcs).filter(n => n.alive && n.location === s.location).map(n => n.id);
const knownNpcsHere = (s: RunState) => npcsHere(s).filter(id => s.relations[id]);
const apprentices = (s: RunState) => Object.values(s.npcs).filter(n => n.alive && n.mentor === 'hero').map(n => n.id);
const alc = (s: RunState) => (s.sys.alchemy ?? { ingredients: {}, potions: {}, recipes: [] }) as { ingredients: Record<string, number>; potions: Record<string, number>; recipes: string[] };
const smi = (s: RunState) => (s.sys.smithing ?? { gear: [], materials: {} }) as { gear: { uid: string; kind: string; tpl: string; grade: string }[]; materials: Record<string, number>; equipped: Record<string, string> };
const party = (s: RunState) => ((s.sys.beasts as { party?: { uid: string }[] } | undefined)?.party ?? []).map(b => b.uid);
const schools = (s: RunState) => knownSchools(s).map(k => k.id);
const tagged = (s: RunState, prefix: string) => s.inventory.filter(i => i.qty > 0 && find('item', i.id)?.tags.some(t => t === prefix || t.startsWith(prefix))).map(i => i.id);

/** Parameter generators. Actions not listed take no params. */
export const GENERATORS: Record<string, Gen> = {
  travel: s => Object.keys(find('location', s.location)?.connections ?? {}).map(to => ({ to })),
  fly_travel: s => Object.keys(find('location', s.location)?.connections ?? {}).map(to => ({ to })),
  use_item: s => s.inventory.filter(i => i.qty > 0 && find('item', i.id)?.effects.length).map(i => ({ item: i.id })),
  study_tome: s => s.inventory.filter(i => i.qty > 0 && find('item', i.id)?.study).map(i => ({ item: i.id })),
  buy_book: s => all('item').filter(i => i.kind === 'tome' && i.study).map(i => ({ item: i.id })),
  smith_study_pattern: s => smi(s).gear.map(g => ({ uid: g.uid })),
  investigate_folktale: s => lore(s).heard.map(tale => ({ tale })),
  combine_ancient: s => combinable(s).map(c => ({ combo: c.id })),
  take_advanced_class: () => all('advancedClass').map(c => ({ cls: c.id })),
  path_seek_mentor: () => all('path').map(x => ({ path: x.id })),
  path_trial: () => all('path').map(x => ({ path: x.id })),
  found_business: () => all('businessType').filter(b => !b.legacy).map(b => ({ type: b.id })),
  upgrade_business: s => bs(s).list.flatMap(b => (find('businessType', b.type)?.upgrades ?? []).filter(u => !b.upgrades.includes(u.id)).map(u => ({ id: b.id, upgrade: u.id }))),
  repay_debt: () => [{}],
  treat_injury: s => s.injuries.map(injury => ({ injury })),
  alchemy_gather: () => [{}, { season: true }],
  alchemy_buy: () => [],
  alchemy_sell: s => [
    ...Object.entries(alc(s).potions).filter(([, q]) => q > 0).map(([id, q]) => ({ kind: 'potion', id, qty: Math.min(q, 3) })),
    ...Object.entries(alc(s).ingredients).filter(([, q]) => q > 2).map(([id, q]) => ({ kind: 'ingredient', id, qty: q - 2 })),
  ],
  alchemy_brew: s => alc(s).recipes.map(recipe => ({ recipe })),
  alchemy_experiment: s => {
    const ing = Object.entries(alc(s).ingredients).filter(([, q]) => q > 0).map(([id]) => id);
    if (ing.length < 2) return [];
    const out: any[] = [];
    for (let i = 0; i < ing.length && out.length < 6; i++) for (let j = i + 1; j < ing.length && out.length < 6; j++) out.push({ ingredients: [ing[i], ing[j]] });
    if (ing.length >= 3) out.push({ ingredients: ing.slice(0, 3) });
    return out;
  },
  alchemy_drink: s => Object.entries(alc(s).potions).filter(([, q]) => q > 0).map(([potion]) => ({ potion })),
  alchemy_transmute: () => [{}],
  alchemy_breakthrough: () => [{}],
  alchemy_stock_shop: s => Object.entries(alc(s).potions).filter(([, q]) => q > 0).map(([potion, q]) => ({ potion, qty: q })),
  arena_bet: () => [], // bets are built by bots that want them (need a stake)
  arena_scout: s => (cardView(s)?.bouts ?? []).flatMap(b => [{ bout: b.i, side: 'a' }, { bout: b.i, side: 'b' }]),
  arena_fix: () => [],
  arena_loan: () => [],
  arena_fight: () => ['duel', 'pit', 'team', 'exhibition', 'death', 'champion'].flatMap(type => [{ type, style: 'efficient' }, { type, style: 'showy' }]),
  arena_spare: () => [{ spare: true }, { spare: false }],
  arena_tournament: () => [{ style: 'efficient' }],
  train_beast: s => party(s).map(beast => ({ beast })),
  tame_beast: () => [{}],
  release_beast: () => [],
  beast_accept: () => [{}],
  beast_refuse: () => [{}],
  breed_beasts: () => [{}],
  dungeon_enter: s => dungeonsAt(s).map(d => ({ dungeon: d.id })),
  dungeon_use: () => [{ supply: 'potions' }, { supply: 'food' }],
  academy_apply: s => all('academy').map(a => ({ academy: a.id })),
  academy_enroll: s => all('academy').map(a => ({ academy: a.id })),
  academy_course: s => all('academy').flatMap(a => a.courses.map(c => ({ course: c.id }))),
  academy_join_club: s => all('academy').flatMap(a => a.clubs.map(club => ({ club }))),
  academy_leave_club: () => [],
  academy_drop_out: () => [],
  guild_join: s => all('guild').map(g => ({ guild: g.id })),
  guild_leave: () => [],
  guild_train: s => serviceList(s).filter(x => x.usable && x.body.startsWith('trainer:')).map(x => ({ service: x.id })),
  guild_buy: s => serviceList(s).filter(x => x.usable && x.body.startsWith('shop:')).map(x => ({ service: x.id, qty: 1 })),
  guild_seize: () => [],
  contract_board: () => [],
  contract_take: s => boardCached(s).map(id => { const v = contractView(s, id); return v.valid === true ? { contract: id, assignments: v.assignments } : undefined; }).filter(Boolean),
  contract_accept: () => [],
  contract_work: () => [{}],
  contract_abandon: () => [],
  magic_study: s => schools(s).map(school => ({ school })),
  magic_practice: s => schools(s).map(school => ({ school })),
  magic_meditate: s => schools(s).map(school => ({ school })),
  magic_begin: s => all('school').filter(sc => !s.sys.progress || !(s.sys.progress as Record<string, unknown>)[`school:${sc.id}`]).filter(sc => canStartSchool(s, sc.id) === true).map(sc => ({ school: sc.id })),
  magic_mentor: s => schools(s).map(school => ({ school })),
  magic_read_tome: s => tagged(s, 'tome:').map(item => ({ item })),
  magic_breakthrough: s => schools(s).flatMap(school => [{ school, via: 'teacher' }, { school, via: 'text' }, { school, via: 'item' }, { school, via: 'gold' }, { school }]),
  magic_cast: s => (knownSchools(s).length ? healSpells().filter(sp => spellUsable(s, sp)).map(sp => ({ spell: sp.id })) : []),
  martial_drill: () => [{}],
  martial_spar: s => [{}, ...knownNpcsHere(s).map(npc => ({ npc }))],
  martial_master: s => npcsHere(s).filter(id => (s.npcs[id].skills.martial ?? 0) > 0).map(npc => ({ npc })),
  martial_season: () => [{}],
  martial_trial: () => [{ kind: 'duel' }, { kind: 'dungeon' }, { kind: 'vision' }],
  martial_manual: s => tagged(s, 'martial_manual').map(item => ({ item })),
  smith_buy_material: s => all('material').map(m => ({ id: m.id, qty: 3 })),
  smith_forge: s => {
    const mats = Object.entries(smi(s).materials).filter(([, q]) => q >= 2).map(([m]) => m);
    if (!mats.length) return [];
    const pats = all('weapon').filter(w => !w.ancient && ['common', 'fine', 'masterwork'].includes(w.grade)).map(w => w.id);
    return mats.flatMap(material => pats.map(template => ({ kind: 'weapon', template, material })));
  },
  smith_start_unique: s => {
    const mats = Object.entries(smi(s).materials).filter(([, q]) => q >= 3).map(([m]) => m);
    const bases = all('weapon').filter(w => !w.ancient && w.grade === 'masterwork').map(w => w.id).slice(0, 4);
    return mats.flatMap(material => bases.map(base => ({ base, material })));
  },
  smith_work: () => [{ slots: 4 }, { slots: 1 }],
  smith_sell: s => smi(s).gear.filter(g => !Object.values(smi(s).equipped ?? {}).includes(g.uid)).map(g => ({ uid: g.uid })),
  smith_masterpiece: s => smi(s).gear.map(g => ({ uid: g.uid })),
  smith_reforge_legendary: s => smi(s).gear.map(g => ({ uid: g.uid })),
  smith_awaken: s => smi(s).gear.map(g => ({ uid: g.uid })),
  smith_equip: s => smi(s).gear.filter(g => !Object.values(smi(s).equipped ?? {}).includes(g.uid)).map(g => ({ uid: g.uid })),
  smith_unequip: () => [],
  smith_commission: () => [],
  smith_give_weapon: () => [],
  social_visit: s => npcsHere(s).map(npc => ({ npc })),
  social_gift: s => knownNpcsHere(s).map(npc => ({ npc, gold: 15 })),
  social_trade: () => [],
  social_rumors: s => knownNpcsHere(s).map(npc => ({ npc })),
  social_spar: s => knownNpcsHere(s).map(npc => ({ npc })),
  social_borrow: s => knownNpcsHere(s).map(npc => ({ npc })),
  social_repay: s => Object.keys((s.sys.social as { debts?: Record<string, unknown> } | undefined)?.debts ?? {}).map(npc => ({ npc })),
  social_companion: s => knownNpcsHere(s).map(npc => ({ npc })),
  social_dismiss: () => [],
  social_introduce: s => knownNpcsHere(s).map(npc => ({ npc })),
  social_vouch: s => knownNpcsHere(s).map(npc => ({ npc })),
  social_learn: s => knownNpcsHere(s).map(npc => ({ npc })),
  social_shelter: s => knownNpcsHere(s).map(npc => ({ npc })),
  social_secrets: s => knownNpcsHere(s).map(npc => ({ npc })),
  social_custodian: s => Object.keys(s.relations).filter(id => s.npcs[id]?.alive).map(npc => ({ npc })),
  social_lend_influence: s => knownNpcsHere(s).map(npc => ({ npc })),
  social_duel: s => (typeof s.flags.duel_challenge === 'string' ? [{ npc: s.flags.duel_challenge, accept: true }, { npc: s.flags.duel_challenge, accept: false }] : []),
  appr_take: s => [{}, ...knownNpcsHere(s).map(npc => ({ npc }))],
  appr_teach: s => apprentices(s).flatMap(npc => [{ npc }, { npc, season: true }]),
  appr_contract: s => apprentices(s).map(npc => ({ npc })),
  appr_guild: s => apprentices(s).map(npc => ({ npc })),
  appr_court: s => apprentices(s).map(npc => ({ npc })),
  appr_arena: s => apprentices(s).map(npc => ({ npc })),
  appr_recall: s => apprentices(s).map(npc => ({ npc })),
  appr_answer: s => apprentices(s).map(npc => ({ npc })),
  social_found: () => ['academy', 'dojo', 'college', 'smithy_school', 'order'].map(kind => ({ kind })),
  'standing:pass_decree': s => all('decree').map(d => ({ decree: d.id })),
  'standing:repeal_decree': () => [],
  'standing:declare_war': () => [],
  'standing:rule_as_tyrant': () => [],
  'standing:favor': () => ['gold', 'prestige', 'reputation'].map(kind => ({ kind })),
  'standing:lifestyle': () => [{ dir: 'down' }, { dir: 'up' }],
  'standing:offering': () => [{}],
  'standing:temple_service': () => [{}],
  'standing:temple_healing': () => [{}],
};

/** Every currently available (action, params) pair. `filter` narrows by action id before the (costlier) checks. */
export function candidates(s: RunState, filter?: (id: string) => boolean): Cand[] {
  const out: Cand[] = [];
  for (const [id, a] of REG.actions) {
    if (id === 'end_season' || id === 'contract_board') continue;
    if (filter && !filter(id)) continue;
    const gen = GENERATORS[id] as Gen | undefined;
    if (gen) { try { if (actionView(s, id, undefined).why === 'hidden') continue; } catch { /* needs params */ } }
    const params = gen ? gen(s) : one;
    for (const p of params) {
      let v;
      try { v = actionView(s, id, p); } catch { continue; }
      if (v.ok) out.push({ id, params: p, slots: v.slots, category: a.category });
    }
  }
  return out;
}
/** Available candidates of one action id. */
export function candidatesFor(s: RunState, id: string): Cand[] { return candidates(s, x => x === id); }
export function can(s: RunState, id: string, params?: any): boolean {
  try { return actionView(s, id, params).ok; } catch { return false; }
}
