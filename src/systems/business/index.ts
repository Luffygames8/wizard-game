/**
 * Businesses and player institutions (roadmap §6.18) and NPC careers (§6.20).
 *  - A business has a type, location, quality, reputation, staff, upgrades and a price policy. Its season result
 *    depends on the owner's skill and involvement: a business the owner manages this season earns its full rate;
 *    one left alone earns much less and slowly loses quality.
 *  - The old apothecary and founded institution are businesses too (legacy types): their own systems still run the
 *    shelves and the lineage, and the business record adds management, staff and upgrades.
 *  - NPCs open rival businesses, change jobs, join factions and retire; competition lowers local demand.
 */
import { z } from 'zod';
import {
  all, applyEffects, chance, find, log, modded, pick, rankOf, registerAction, registerActionOptions, registerModProvider,
  registerPostAction, registerSeasonHook, rint, rollCheck, sys, tracks, withDerivedRng, npcAge, type RunState,
} from '../../core';
import type { ContentOf } from '../../data/schemas';
import { DAY } from '../../core/clock';
import { installAcademy, academyOptions, academyForecast, academyYear, book, isAcademy } from './academy';
export * from './academy';

const O = 'business';
type BT = ContentOf<'businessType'>;
export interface Staff { name: string; skill: number; wage: number }
export interface Business {
  id: string; type: string; name: string; location: string; founded: number;
  quality: number; reputation: number; staff: Staff[]; upgrades: string[]; price: 'low' | 'normal' | 'high';
  /** the turn the owner last managed it in person */
  managed: number; unpaid: number;
  last?: { income: number; costs: number; attended: boolean };
}
export interface NpcBusiness { npc: string; type: string; location: string }
export interface BusinessState { list: Business[]; npc: NpcBusiness[]; next: number }
export const bs = (s: RunState) => sys<BusinessState>(s, O, () => ({ list: [], npc: [], next: 1 }));
export const businessesAt = (s: RunState, loc = s.location) => bs(s).list.filter(b => b.location === loc);
const loc = (id: string) => find('location', id);

/** The owner's skill for a business type: the best rank in any of its skills (by track key or system). */
export function ownerSkill(s: RunState, bt: BT): number {
  if (!bt.skills.length) return Math.floor((s.hero.char?.level ?? 1) / 3);
  let best = 0;
  for (const [key, t] of Object.entries(tracks(s))) if (bt.skills.includes(key) || bt.skills.includes(t.system)) best = Math.max(best, t.rank);
  return best;
}
const anyRank = (s: RunState) => Math.max(0, ...Object.values(tracks(s)).map(t => t.rank));
/** Owner involvement: managed in person this season = full; last season = most; otherwise a fraction. */
export const ATTENDED = 1, LAPSED = 0.85, UNATTENDED = 0.55;
export const attendance = (s: RunState, b: Business) => (s.clock.turn - b.managed <= 0 ? ATTENDED : s.clock.turn - b.managed === 1 ? LAPSED : UNATTENDED);
export const staffFactor = (b: Business) => 1 + b.staff.reduce((a, x) => a + x.skill, 0) / 20;
export const staffCap = (b: Business) => (find('businessType', b.type)?.staffMax ?? 0) + upgradesOf(b).reduce((a, u) => a + u.staff, 0);
const upgradesOf = (b: Business) => b.upgrades.map(id => find('businessType', b.type)?.upgrades.find(u => u.id === id)).filter(u => !!u);
export const upgradeMult = (b: Business) => upgradesOf(b).reduce((a, u) => a * u.income, 1);
/** Pricing: low prices cost margin but win reputation; high prices pay only when the work is good enough to bear them. */
export const priceFactor = (b: Business) => (b.price === 'low' ? 0.9 : b.price === 'high' ? 0.7 + b.quality / 200 : 1);
/** Local demand: settlement size and wealth, less any rival businesses of the same kind run by NPCs. */
export function demand(s: RunState, b: Business) {
  const l = loc(b.location); const region = l ? find('region', l.region) : undefined;
  const rivals = bs(s).npc.filter(n => n.type === b.type && n.location === b.location).length;
  return (0.6 + 0.2 * (l?.tier ?? 1)) * (0.8 + 0.2 * ((region as { wealth?: number } | undefined)?.wealth ?? 1)) / (1 + 0.3 * rivals);
}
/** The season result if it ended now (without changing anything). */
export function forecast(s: RunState, b: Business) {
  const bt = find('businessType', b.type)!;
  // an academy under active management (Phase 13, §6.10) lives on tuition, salaries and department upkeep
  if (isAcademy(b) && (b as { academy?: unknown }).academy) { const f = academyForecast(book(b), attendance(s, b)); return { income: Math.round(f.income * upgradeMult(b)), costs: f.costs, attended: attendance(s, b) === ATTENDED }; }
  const income = Math.round(bt.base * demand(s, b) * (0.5 + b.quality / 100) * (1 + b.reputation / 200) * staffFactor(b) * upgradeMult(b) * priceFactor(b) * attendance(s, b));
  const costs = Math.round(bt.upkeep * (0.6 + 0.2 * (loc(b.location)?.tier ?? 1)) + b.staff.reduce((a, x) => a + x.wage, 0));
  return { income, costs, attended: attendance(s, b) === ATTENDED };
}
/** The multiplier a legacy business applies to its own system's income (apothecary walk-in trade). */
export function legacyMult(s: RunState, b: Business) {
  return (0.5 + b.quality / 100) * (1 + b.reputation / 200) * staffFactor(b) * upgradeMult(b) * priceFactor(b) * (attendance(s, b) === UNATTENDED ? 0.85 : 1.1);
}
function newBusiness(s: RunState, type: string, location: string, o: Partial<Business> = {}): Business {
  const st = bs(s); const bt = find('businessType', type)!;
  const b: Business = { id: `b${st.next++}`, type, name: `${loc(location)?.name ?? location} ${bt.name}`, location, founded: s.clock.turn,
    quality: 40, reputation: 20, staff: [], upgrades: [], price: 'normal', managed: s.clock.turn, unpaid: 0, ...o };
  st.list.push(b);
  return b;
}
/** Keep legacy records in step with the systems that own them (opened, closed, or carried over from an old save). */
export function syncLegacy(s: RunState) {
  const st = bs(s);
  const ap = (s.sys.alchemy as { apothecary?: { location: string } } | undefined)?.apothecary;
  const inst = (s.sys.social as { institution?: { name: string; location: string; founded: number } } | undefined)?.institution;
  const want: Record<string, { location: string; name?: string; founded?: number } | undefined> = { apothecary: ap, private_academy: inst };
  for (const [type, src] of Object.entries(want)) {
    const cur = st.list.find(b => b.type === type);
    if (src && !cur) newBusiness(s, type, src.location, { name: src.name ?? `${loc(src.location)?.name ?? src.location} Apothecary`, founded: src.founded ?? s.clock.turn });
    if (!src && cur) st.list = st.list.filter(b => b !== cur);
  }
}
const at = (s: RunState, id?: string) => bs(s).list.find(b => b.id === id);
const mine = (s: RunState, p?: { id: string }): Business | string => {
  const b = at(s, p?.id);
  if (!b) return bs(s).list.length ? 'Choose a business' : 'hidden';
  return b.location === s.location ? b : `You must be at ${b.name}`;
};
const STAFF_NAMES = ['Ada', 'Bram', 'Cora', 'Dunstan', 'Elsa', 'Finn', 'Greta', 'Hob', 'Ilse', 'Jory', 'Kett', 'Lina', 'Moss', 'Nell', 'Orrin', 'Pell'];

export function install() {
  installAcademy(at, (s, b) => (b.location === s.location ? true : `You must be at ${b.name}`));
  academyOptions(s => businessesAt(s));
  registerAction<{ type: string }>({
    id: 'found_business', name: 'Found a business', category: 'business', slots: 2,
    desc: 'Buy premises, a licence and stock. A business earns what its owner puts into it.',
    available: (s, p) => {
      const l = loc(s.location);
      if (!l || (l.kind !== 'city' && l.kind !== 'town')) return 'hidden';
      if (!p?.type) return 'Choose a kind of business';
      const bt = find('businessType', p.type);
      if (!bt || bt.legacy) return 'Opened another way';
      if (!bt.kinds.includes(l.kind as 'city' | 'town')) return `Only in a ${bt.kinds.join(' or ')}`;
      if (businessesAt(s).some(b => b.type === bt.id)) return 'You already run one here';
      if (ownerSkill(s, bt) < bt.minRank) return `Needs rank ${bt.minRank} in ${bt.skills.join(' or ')}`;
      const cost = Math.round(bt.cost * (0.6 + 0.2 * l.tier));
      return s.gold >= cost ? true : `Costs ${cost} gold`;
    },
    run: (s, p, ctx) => {
      const bt = find('businessType', p!.type)!; const cost = Math.round(bt.cost * (0.6 + 0.2 * (loc(s.location)?.tier ?? 1)));
      applyEffects(s, [{ op: 'gold', amount: -cost }], ctx);
      const b = newBusiness(s, bt.id, s.location, { quality: 30 + 5 * ownerSkill(s, bt) });
      log(s, `You open ${b.name}.`, 'gold');
      return { ok: true, msg: `${b.name} opens for business.` };
    },
  });
  registerActionOptions<{ type: string }>('found_business', s => all('businessType').filter(bt => !bt.legacy).map(bt => ({ params: { type: bt.id }, label: bt.name })));

  registerAction({
    id: 'buy_academy', name: 'Buy an academy', category: 'business', slots: 4,
    desc: 'Buy a small private academy, with its teachers and its debts. It becomes your institution.',
    available: s => {
      const l = loc(s.location);
      if (!l?.services.some(x => x.startsWith('academy'))) return 'hidden';
      if ((s.sys.social as { institution?: unknown } | undefined)?.institution) return 'You already run an institution';
      if (anyRank(s) < 4) return 'Only an Expert could hold the teachers';
      return s.gold >= academyPrice(s) ? true : `Costs ${academyPrice(s)} gold`;
    },
    run: (s, _p, ctx) => {
      const l = loc(s.location)!; const price = academyPrice(s);
      applyEffects(s, [{ op: 'gold', amount: -price }], ctx);
      const soc = s.sys.social as { institution?: unknown };
      const name = `${l.name} Private Academy`;
      soc.institution = { name, kind: 'academy', location: l.id, founded: s.clock.turn, unpaid: 0 };
      s.flags.founded = name;
      syncLegacy(s);
      const b = bs(s).list.find(x => x.type === 'private_academy')!;
      b.quality = 55; b.reputation = 35;
      for (let i = 0; i < 2; i++) b.staff.push({ name: pick(s, STAFF_NAMES), skill: rint(s, 3, 6), wage: 18 });
      return { ok: true, msg: `You buy ${name}, its two teachers and its leaking roof.` };
    },
  });

  registerAction<{ id: string; focus: 'quality' | 'customers' | 'staff' }>({
    id: 'manage_business', name: 'Manage a business', category: 'business', slots: 1, minutes: 3 * DAY,
    fatigueKey: (_s, p) => `manage:${p?.id}`,
    desc: 'Spend days on the floor: the work, the customers or the staff. Only the owner’s attention keeps it at its best.',
    available: (s, p) => { const b = mine(s, p); if (typeof b === 'string') return b; return p?.focus ? true : 'Choose what to work on'; },
    run: (s, p, ctx) => {
      const b = at(s, p!.id)!; const bt = find('businessType', b.type)!; const sk = ownerSkill(s, bt);
      b.managed = s.clock.turn;
      const r = rollCheck(s, { dc: 12, label: 'manage', using: [{ attr: 'intellect' }, { attr: 'charisma' }] } as never);
      const good = r.tier !== 'fail' ? 1 : 0.5;
      const sc = ctx.scale;
      if (p!.focus === 'quality') b.quality = Math.min(100, b.quality + Math.round((3 + 2 * sk) * good * sc));
      if (p!.focus === 'customers') b.reputation = Math.min(100, b.reputation + Math.round((4 + sk) * good * sc));
      if (p!.focus === 'staff') for (const x of b.staff) if (x.skill < 10 && chance(s, 0.4 * good)) x.skill++;
      return { ok: true, msg: `You spend the days at ${b.name}${r.tier === 'fail' ? ', and little goes right' : ''}.` };
    },
  });
  registerActionOptions<{ id: string; focus: 'quality' | 'customers' | 'staff' }>('manage_business', s => businessesAt(s).flatMap(b => (['quality', 'customers', 'staff'] as const).map(focus => ({ params: { id: b.id, focus }, label: `${b.name}: ${focus}` }))));

  registerAction<{ id: string }>({
    id: 'hire_staff', name: 'Hire staff', category: 'business', slots: 0, minutes: DAY,
    desc: 'Take on someone to work the counter, the forge or the classroom. Better hands cost more.',
    available: (s, p) => { const b = mine(s, p); if (typeof b === 'string') return b; if (b.staff.length >= staffCap(b)) return 'No room for more staff'; return s.gold >= 20 ? true : 'Costs 20 gold to hire'; },
    run: (s, p, ctx) => {
      const b = at(s, p!.id)!; const bt = find('businessType', b.type)!;
      const skill = rint(s, 1, 2 + (loc(b.location)?.tier ?? 1));
      const x = { name: pick(s, STAFF_NAMES), skill, wage: Math.round(bt.wage * (1 + skill / 5)) };
      applyEffects(s, [{ op: 'gold', amount: -20 }], ctx);
      b.staff.push(x);
      return { ok: true, msg: `You hire ${x.name} (skill ${x.skill}, ${x.wage} gold a season).` };
    },
  });
  registerAction<{ id: string }>({
    id: 'train_staff', name: 'Train your staff', category: 'business', slots: 1, minutes: 2 * DAY,
    desc: 'Pay for lessons and teach them yourself. Skilled staff earn their wages back and more.',
    available: (s, p) => { const b = mine(s, p); if (typeof b === 'string') return b; if (!b.staff.some(x => x.skill < 10)) return 'No one to train'; return s.gold >= trainCost(b) ? true : `Costs ${trainCost(b)} gold`; },
    run: (s, p, ctx) => {
      const b = at(s, p!.id)!; applyEffects(s, [{ op: 'gold', amount: -trainCost(b) }], ctx);
      const x = [...b.staff].sort((a, c) => a.skill - c.skill)[0]; x.skill++; x.wage += 1;
      return { ok: true, msg: `${x.name} improves (skill ${x.skill}).` };
    },
  });
  registerAction<{ id: string; upgrade: string }>({
    id: 'upgrade_business', name: 'Improve a business', category: 'business', slots: 1,
    desc: 'Build, equip or expand. Each improvement changes what the business can do.',
    available: (s, p) => {
      const b = mine(s, p); if (typeof b === 'string') return b;
      const u = find('businessType', b.type)!.upgrades.find(x => x.id === p?.upgrade);
      if (!u) return 'Choose an improvement';
      if (b.upgrades.includes(u.id)) return 'Already done';
      return s.gold >= u.cost ? true : `Costs ${u.cost} gold`;
    },
    run: (s, p, ctx) => {
      const b = at(s, p!.id)!; const u = find('businessType', b.type)!.upgrades.find(x => x.id === p!.upgrade)!;
      applyEffects(s, [{ op: 'gold', amount: -u.cost }], ctx);
      b.upgrades.push(u.id); b.quality = Math.min(100, b.quality + u.quality);
      return { ok: true, msg: `${b.name}: ${u.name} is finished.` };
    },
  });
  registerActionOptions<{ id: string; upgrade: string }>('upgrade_business', s => businessesAt(s).flatMap(b => find('businessType', b.type)!.upgrades.filter(u => !b.upgrades.includes(u.id)).map(u => ({ params: { id: b.id, upgrade: u.id }, label: `${b.name}: ${u.name} (${u.cost} gold)` }))));
  registerAction<{ id: string; price: Business['price'] }>({
    id: 'set_prices', name: 'Set prices', category: 'business', slots: 0,
    desc: 'Cheap brings customers, dear brings margin, and a poor shop cannot charge much for long.',
    available: (s, p) => { const b = mine(s, p); if (typeof b === 'string') return b; return p?.price && p.price !== b.price ? true : 'Choose a price level'; },
    run: (s, p) => { const b = at(s, p!.id)!; b.price = p!.price; return { ok: true, msg: `${b.name} now charges ${p!.price} prices.` }; },
  });
  registerAction<{ id: string }>({
    id: 'close_business', name: 'Close a business', category: 'business', slots: 0,
    available: (s, p) => { const b = mine(s, p); if (typeof b === 'string') return b; return find('businessType', b.type)?.legacy ? 'Close it through its own work' : true; },
    run: (s, p) => { const st = bs(s); const b = at(s, p!.id)!; st.list = st.list.filter(x => x !== b); return { ok: true, msg: `You close ${b.name}.` }; },
  });
  for (const id of ['hire_staff', 'train_staff', 'close_business'])
    registerActionOptions<{ id: string }>(id, s => businessesAt(s).map(b => ({ params: { id: b.id }, label: b.name })));
  registerActionOptions<{ id: string; price: Business['price'] }>('set_prices', s => businessesAt(s).flatMap(b => (['low', 'normal', 'high'] as const).filter(x => x !== b.price).map(price => ({ params: { id: b.id, price }, label: `${b.name}: ${price}` }))));

  // legacy apothecary: its walk-in income is scaled by how well the business is run
  registerModProvider('business:legacy', s => {
    const b = s.sys[O] ? bs(s).list.find(x => x.type === 'apothecary') : undefined;
    return b ? [{ target: 'business:apothecary', mul: legacyMult(s, b), source: b.name }] : [];
  });
  registerPostAction('business:sync', s => { if (s.sys.alchemy || s.sys.social || s.sys[O]) syncLegacy(s); });
  registerSeasonHook('business:season', 565, season);
  registerSeasonHook('business:npc_careers', 950, npcCareers);
  void z; void modded;
}
const trainCost = (b: Business) => 25 + 10 * Math.min(...b.staff.map(x => x.skill));
const academyPrice = (s: RunState) => Math.round(1500 * (0.6 + 0.2 * (loc(s.location)?.tier ?? 1)));

/** Season: every business earns and pays; unattended ones drift down; unpaid costs close it after a year. */
export function season(s: RunState) {
  if (!s.sys[O] && !s.sys.alchemy && !s.sys.social) return;
  syncLegacy(s);
  const st = bs(s);
  for (const b of [...st.list]) {
    const bt = find('businessType', b.type); if (!bt) continue;
    const f = forecast(s, b);
    const ctx = { scale: 1, notes: [] as string[], source: 'business' };
    if (f.income > 0) applyEffects(s, [{ op: 'gold', amount: f.income }], ctx as never);
    if (f.costs > 0) {
      if (s.gold >= f.costs) { s.gold -= f.costs; b.unpaid = 0; }
      else { b.unpaid++; b.reputation = Math.max(0, b.reputation - 5); log(s, `${b.name} cannot meet its costs this season.`, 'bad'); }
    }
    // quality follows attention and staff; high prices on a poor shop cost reputation
    const floor = b.staff.length ? 6 * b.staff.reduce((a, x) => a + x.skill, 0) / b.staff.length : 0;
    if (!f.attended) b.quality = Math.max(Math.min(b.quality, floor), b.quality - 3);
    if (b.price === 'high' && b.quality < 60) b.reputation = Math.max(0, b.reputation - 2);
    else if (f.attended || b.price === 'low') b.reputation = Math.min(100, b.reputation + (b.price === 'low' ? 2 : 1));
    b.last = f;
    if (isAcademy(b) && (b as { academy?: unknown }).academy && s.clock.turn % 4 === 3) academyYear(s, b, attendance(s, b));
    if (b.unpaid >= 4 && !bt.legacy) { st.list = st.list.filter(x => x !== b); log(s, `${b.name} closes its doors.`, 'bad'); }
  }
}

/** NPC careers (roadmap §6.20): important NPCs every season, everyone else once a year. */
const JOBS = ['merchant', 'smith', 'alchemist', 'scholar', 'guard', 'adventurer', 'farmer', 'innkeeper'];
const JOB_BUSINESS: Record<string, string> = { merchant: 'general_store', smith: 'smithy', alchemist: 'apothecary', scholar: 'bookshop', innkeeper: 'general_store' };
export function npcCareers(s: RunState) {
  const st = bs(s);
  const factions = all('faction');
  for (const n of Object.values(s.npcs)) {
    if (!n.alive || n.young || n.role === 'student') continue;
    const rel = Math.abs(s.relations[n.id]?.value ?? 0);
    const important = !n.generated || rel >= 15;
    if (!important && s.clock.turn % 4 !== 0) continue;
    const p = important ? 0.25 : 1; // per-season chances for the important, yearly for the rest
    withDerivedRng(s, `career:${n.id}:${s.clock.turn}`, () => {
      const age = npcAge(s, n);
      const say = (text: string) => { if (rel >= 15) log(s, text, 'info'); };
      if (age >= 62 && n.role !== 'retired' && chance(s, 0.2 * p)) {
        n.role = 'retired'; st.npc = st.npc.filter(x => x.npc !== n.id); say(`${n.name} retires.`); return;
      }
      if (n.role === 'retired') return;
      if (chance(s, 0.04 * p)) { const job = pick(s, JOBS.filter(j => j !== n.role)); say(`${n.name} gives up being a ${n.role} and becomes a ${job}.`); n.role = job; }
      const kind = loc(n.location)?.kind;
      const bt = JOB_BUSINESS[n.role];
      if (bt && (kind === 'city' || kind === 'town') && !st.npc.some(x => x.npc === n.id) && chance(s, 0.03 * p)) {
        st.npc.push({ npc: n.id, type: bt, location: n.location }); say(`${n.name} opens a ${find('businessType', bt)?.name.toLowerCase()} in ${loc(n.location)?.name}.`);
      }
      if (!n.faction && factions.length && chance(s, 0.02 * p)) { n.faction = pick(s, factions).id; say(`${n.name} joins ${find('faction', n.faction)?.name}.`); }
      const r = s.relations[n.id];
      if (r && r.value < -10 && !r.tags.includes('rival') && Math.max(0, ...Object.values(n.skills)) >= anyRank(s) && chance(s, 0.1 * p)) {
        r.tags.push('rival'); log(s, `${n.name} has made you their rival.`, 'bad');
      }
      if (age >= 45 && n.role !== 'mentor' && Math.max(0, ...Object.values(n.skills)) >= 6 && chance(s, 0.03 * p)) { n.role = 'mentor'; say(`${n.name} takes up teaching.`); }
    });
  }
  // rival businesses close when their owners die or retire
  st.npc = st.npc.filter(x => s.npcs[x.npc]?.alive && s.npcs[x.npc]?.role !== 'retired');
}
