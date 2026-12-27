/**
 * Beasts (§9, §2.5): private run state, shared helpers (party cap, bond, Tamer XP, stats, evolution).
 * Everything stored in s.sys.beasts is plain JSON.
 */
import { deed } from '../../core/deeds';
import { BEAST_RARITIES, type ContentOf } from '../../data/schemas';
import {
  find, all, sys, log, bump, newId, modded, capped, evalCond, openTrack, track, rankOf, gainXp, addMeter,
  type RunState,
} from '../../core';
import { individualise, variantMult, needsMet, missingFor, countExperience, type Experience } from './bonding';

export type BeastDef = ContentOf<'beast'>;
export type EggDef = ContentOf<'egg'>;
export type Need = EggDef['incubation']['needs'][number];

export const SYS = 'beasts';
export const TAMER_TRACK = 'tamer';
export const BOND_SYSTEM = 'bond';
export const MAX_BOND = 5;
/** bond XP needed to go from bond b to b+1 (index = current bond) */
export const BOND_XP = [0, 20, 35, 55, 80];
/** per-beast, per-season caps on bond XP by source (anti-grind §1) */
export const BOND_CAPS: Record<string, number> = { train: 20, care: 6, combat: 15, scout: 8, season: 30, event: 40 };
/** fallback per-season caps for Tamer XP when the 'bond' power system does not list the source */
export const TAMER_CAPS: Record<string, number> = { tame: 60, train: 25, care: 8, hatch: 40, combat: 25, breed: 40, scout: 12, evolve: 50 };
/** extra tame DC by rarity */
export const RARITY_DC = [0, 2, 4, 6, 9, 12, 15];
/** weights for rolling an egg from a region pool */
export const EGG_WEIGHT = [50, 25, 12, 6, 3, 1.5, 0.5];
export const MAX_EGGS = 3;
export const BREED_MIN_RANK = 4;
export const BEAST_SENSE_RANK = 3;
export const TRAITS = ['mighty', 'swift', 'hardy', 'gentle', 'stunted'] as const;

export interface BeastInst {
  uid: string; def: string; name: string;
  bond: number; bondXp: number;
  /** 0..100: drops when hurt or mistreated; 0 = leaves you. (No beast ever needs food: roadmap Phase 6.) */
  loyalty: number;
  /** shared experiences by kind (bonding.ts) */
  exp?: Record<string, number>;
  personality?: string;
  /** elemental affinities of this individual (species + origin) */
  affinities?: Record<string, number>;
  /** region it came from */
  origin?: string;
  /** rare variant id */
  variant?: string;
  /** seasons until recovered from being downed (0 = healthy) */
  injured: number;
  traits: string[];
  /** extra element from a cross-element parent */
  element2?: string;
  gotTurn: number; lastBred?: number;
  /** snapshot for other systems (arena pits, UI): recomputed on every change */
  stats: { hp: number; atk: number; def: number; spd: number };
  history: string[];
}
export interface EggInst {
  uid: string; def: string; gotTurn: number;
  progress: number; neglect: number;
  /** needs met so far this season */
  met: Need[];
  traits: string[]; parents?: string[]; element2?: string;
}
export interface LostRecord { def: string; name: string; bond: number; turn: number; how: 'released' | 'fled' | 'feral' | 'died' | 'confiscated' }
export interface BeastsState {
  party: BeastInst[];
  /** beasts that arrived with no room: accept (after releasing one) or refuse before the season ends */
  waiting: BeastInst[];
  eggs: EggInst[];
  /** every beast that left you, keyed by def id (latest wins) — wild encounters remember you */
  lost: Record<string, LostRecord>;
  /** def id -> turn the beast was angered by a failed taming */
  angered: Record<string, number>;
  /** def id -> DC reduction earned by partial taming successes ("trust") */
  trust: Record<string, number>;
  /** turn the party went over its cap (grace until the season ends), or -1 */
  overCap: number;
  /** exploration and travel counters last seen (habitat and travel experiences) */
  seen?: { explores: number; travels: number };
}
export const st = (s: RunState) => sys<BeastsState>(s, SYS, () => ({
  party: [], waiting: [], eggs: [], lost: {}, angered: {}, trust: {}, overCap: -1,
}));

export const rarityIdx = (r: string | undefined) => Math.max(0, BEAST_RARITIES.indexOf((r ?? 'common') as typeof BEAST_RARITIES[number]));
export const beastDef = (id: string) => find('beast', id);
export const eggDef = (id: string) => find('egg', id);

/** A tamer by profession, or by earned mastery (rank 3+). */
export function isTamerClass(s: RunState) { return find('class', s.hero.class)?.powerSystem === BOND_SYSTEM || (track(s, TAMER_TRACK)?.rank ?? 0) >= 3; }
/** Open the Tamer rank track lazily (only when the 'bond' power system exists). */
export function tamerTrack(s: RunState) {
  if (!find('powerSystem', BOND_SYSTEM)) return undefined;
  return track(s, TAMER_TRACK) ?? openTrack(s, TAMER_TRACK, BOND_SYSTEM);
}
export function tamerRank(s: RunState) { tamerTrack(s); return rankOf(s, TAMER_TRACK); }
/** Tamer XP through the shared framework; sources the power system does not list fall back to TAMER_CAPS. */
export function tamerXp(s: RunState, amount: number, source: string, scale = 1): number {
  if (!tamerTrack(s) || amount <= 0) return 0;
  const listed = find('powerSystem', BOND_SYSTEM)!.sources.some(x => x.id === source);
  if (listed) return gainXp(s, TAMER_TRACK, amount, source, scale).gained;
  const amt = capped(s, `${TAMER_TRACK}:${source}`, amount * scale, TAMER_CAPS[source] ?? 20);
  return gainXp(s, TAMER_TRACK, amt, `_${source}`, 1).gained;
}

/** Party cap (§2.5): hero.beastSlots + 'beastSlots' modifiers (A's slotsMod, guild ranks, feats, keystones), hard cap 6. */
export function slotCap(s: RunState) { return Math.max(0, Math.min(6, Math.round(modded(s, 'beastSlots', s.hero.beastSlots)))); }
export function keystoneCount(s: RunState) {
  return (s.sys[SYS] as BeastsState | undefined)?.party.filter(b => beastDef(b.def)?.keystone).length ?? 0;
}
export function hasRoom(s: RunState) { return st(s).party.length < slotCap(s); }
/** Highest bond a beast can reach: Tamers 5; others 3 + half their (cross-trained) Tamer rank. */
export function maxBond(s: RunState) { return isTamerClass(s) ? MAX_BOND : Math.min(MAX_BOND, 3 + Math.floor(tamerRank(s) / 2)); }

export function computeStats(inst: Pick<BeastInst, 'def' | 'bond' | 'traits' | 'loyalty' | 'variant'>) {
  const d = beastDef(inst.def);
  const base = d?.stats ?? { hp: 10, atk: 3, def: 3, spd: 3 };
  const k = 0.6 + 0.2 * inst.bond;
  const t = (x: string) => inst.traits.includes(x);
  const all = t('stunted') ? 0.8 : 1;
  const low = inst.loyalty < 25 ? 0.8 : 1;
  const vm = variantMult(inst);
  const r = (v: number, m = 1) => Math.max(1, Math.round(v * k * all * low * vm * m));
  return { hp: r(base.hp, t('hardy') ? 1.15 : 1), atk: r(base.atk, t('mighty') ? 1.15 : 1), def: r(base.def, t('hardy') ? 1.15 : 1), spd: r(base.spd, t('swift') ? 1.15 : 1) };
}
export function refresh(inst: BeastInst) { inst.stats = computeStats(inst); }

export function makeBeast(s: RunState, defId: string, o: { bond?: number; loyalty?: number; traits?: string[]; element2?: string; origin?: string } = {}): BeastInst {
  const d = beastDef(defId)!;
  const bond = Math.max(1, Math.min(MAX_BOND, o.bond ?? 1));
  const inst: BeastInst = {
    uid: newId(s, 'bst'), def: defId, name: d.name, bond, bondXp: 0, loyalty: o.loyalty ?? Math.min(100, 50 + 10 * (bond - 1)),
    injured: 0, traits: o.traits ?? [], element2: o.element2, gotTurn: s.clock.turn, stats: { hp: 0, atk: 0, def: 0, spd: 0 }, history: [defId], exp: {},
  };
  individualise(s, inst, o.origin);
  refresh(inst);
  return inst;
}

/** Add a beast to the party if there is room, else it waits (accept/refuse before season end). Returns true if it joined. */
export function addToParty(s: RunState, inst: BeastInst, notes?: string[]): boolean {
  const b = st(s);
  if (b.party.length < slotCap(s)) {
    b.seen ??= { explores: s.stats.explores ?? 0, travels: s.stats.travels ?? 0 };
    b.party.push(inst);
    s.flags[`tamed:${inst.def}`] = true;
    if (s.flags[`released:${inst.def}`] !== undefined) delete s.flags[`released:${inst.def}`];
    bump(s, 'beastsGained');
    if (rarityIdx(beastDef(inst.def)?.rarity) === 6) s.flags.tamed_primordial = true;
    notes?.push(`${inst.name} joins you`);
    log(s, `${inst.name} joins your party.`, 'good');
    tryEvolve(s, inst, notes);
    return true;
  }
  b.waiting.push(inst);
  notes?.push(`${inst.name} has no room in your party — release a beast or refuse it`);
  log(s, `${inst.name} would follow you, but your party is full (${slotCap(s)}). Release a beast to make room or let it go before the season ends.`, 'info');
  return false;
}

/** Remove a beast from the party (released, fled, feral, died, confiscated). Records it so it can remember you. */
export function removeBeast(s: RunState, uid: string, how: LostRecord['how'], notes?: string[]): BeastInst | undefined {
  const b = st(s);
  const i = b.party.findIndex(x => x.uid === uid);
  if (i < 0) return undefined;
  const [inst] = b.party.splice(i, 1);
  b.lost[inst.def] = { def: inst.def, name: inst.name, bond: inst.bond, turn: s.clock.turn, how };
  if (how === 'released') s.flags[`released:${inst.def}`] = inst.bond;
  if (how === 'feral') s.flags[`feral:${inst.def}`] = true;
  bump(s, how === 'released' ? 'beastsReleased' : 'beastsLost');
  const verb = { released: 'is released into the wild', fled: 'runs away', feral: 'turns feral and flees', died: 'dies', confiscated: 'is seized by the guards' }[how];
  notes?.push(`${inst.name} ${verb}`);
  log(s, `${inst.name} ${verb}.`, how === 'released' ? 'info' : 'bad');
  checkCap(s, notes);
  return inst;
}

/** After the party or cap changes: if over the cap, warn; excess beasts flee at season end unless released first. */
export function checkCap(s: RunState, notes?: string[]) {
  const b = st(s);
  const cap = slotCap(s);
  if (b.party.length > cap) {
    if (b.overCap < 0) {
      b.overCap = s.clock.turn;
      s.flags.beasts_over_cap = true;
      notes?.push(`Your party is over its cap (${b.party.length}/${cap})`);
      log(s, `Without the keystone's presence your party is too large (${b.party.length}/${cap}). Release a beast before the season ends or the excess will flee.`, 'bad');
    }
  } else if (b.overCap >= 0) { b.overCap = -1; delete s.flags.beasts_over_cap; }
}
/** Season end: excess beasts flee (lowest loyalty first, keystones last). */
export function enforceCap(s: RunState) {
  const b = st(s);
  let guard = 10;
  while (b.party.length > slotCap(s) && guard-- > 0) {
    const order = [...b.party].sort((x, y) => (beastDef(x.def)?.keystone ? 1 : 0) - (beastDef(y.def)?.keystone ? 1 : 0) || x.loyalty - y.loyalty);
    removeBeast(s, order[0].uid, 'fled');
  }
  checkCap(s);
}

export function findBeast(s: RunState, ref: string | undefined): BeastInst | undefined {
  const p = st(s).party;
  if (!ref) return p[0];
  return p.find(b => b.uid === ref) ?? p.find(b => b.def === ref);
}

/** A beast with full bond XP deepens as soon as its experiences allow. */
export function tryBondUp(s: RunState, inst: BeastInst, notes?: string[]) {
  if (inst.bond < maxBond(s) && inst.bondXp >= BOND_XP[inst.bond] && needsMet(inst, inst.bond + 1)) {
    inst.bondXp = BOND_XP[inst.bond] - 1;
    addBondXp(s, inst, 1, '_gate', 1, notes);
  }
}
/** Record a shared experience: counts toward the species' bond path and grows the bond. Returns bond XP gained. */
export function shareExperience(s: RunState, inst: BeastInst, kind: Experience, notes?: string[], element?: string): number {
  individualise(s, inst);
  const xp = countExperience(s, inst, kind, element);
  if (!xp) return 0;
  const g = addBondXp(s, inst, xp, `exp:${kind}`, 1, notes);
  tryBondUp(s, inst, notes);
  return g;
}
/** Bond XP for one beast. Capped per beast, per source, per season. Returns XP actually gained. */
export function addBondXp(s: RunState, inst: BeastInst, amount: number, source: string, scale = 1, notes?: string[]): number {
  let amt = amount * scale * (inst.traits.includes('gentle') ? 1.25 : 1);
  if (amt < 0) {
    inst.bondXp += Math.round(amt);
    while (inst.bondXp < 0 && inst.bond > 1) { inst.bond--; inst.bondXp += BOND_XP[inst.bond]; }
    inst.bondXp = Math.max(0, inst.bondXp);
    refresh(inst);
    return Math.round(amt);
  }
  const cap = BOND_CAPS[source];
  if (cap !== undefined) amt = capped(s, `bond:${inst.uid}:${source}`, amt, cap);
  amt = Math.round(amt);
  if (amt <= 0) return 0;
  const top = maxBond(s);
  let gained = 0;
  while (amt > 0 && inst.bond < top) {
    const need = BOND_XP[inst.bond] - inst.bondXp;
    const take = Math.min(need, amt);
    inst.bondXp += take; amt -= take; gained += take;
    if (inst.bondXp >= BOND_XP[inst.bond] && !needsMet(inst, inst.bond + 1)) {
      // the bond is ready to deepen, but only shared experience of the right kind can take it further
      if (capped(s, `bondgate:${inst.uid}`, 1, 1) > 0) notes?.push(`${inst.name} needs more shared experience (${missingFor(inst, inst.bond + 1).join(', ')})`);
      break;
    }
    if (inst.bondXp >= BOND_XP[inst.bond]) {
      inst.bond++; inst.bondXp = 0;
      notes?.push(`${inst.name}: bond ${inst.bond}`);
      log(s, `Your bond with ${inst.name} deepens (Bond ${inst.bond}).`, 'good');
      bump(s, 'bondUps');
      // S17.1: a companion brought to the deepest trust is something shown, once for each kind of creature
      if (inst.bond === 5 && !s.flags[`bonded:${inst.def}`]) { s.flags[`bonded:${inst.def}`] = true; deed(s, { craft: 'beasts', kind: 'bond', diff: 4 }); }
    }
  }
  refresh(inst);
  tryEvolve(s, inst, notes);
  return gained;
}
export function addLoyalty(inst: BeastInst, n: number) { inst.loyalty = Math.max(0, Math.min(100, Math.round(inst.loyalty + n))); refresh(inst); }

/** Evolve when bond and the evolution's condition (e.g. Morality branches) allow. The first passing branch wins. */
export function tryEvolve(s: RunState, inst: BeastInst, notes?: string[]): boolean {
  let evolved = false;
  for (let guard = 0; guard < 4; guard++) {
    const d = beastDef(inst.def);
    const evo = d?.evolutions.find(e => inst.bond >= e.bond && !!beastDef(e.to) && evalCond(s, e.cond));
    if (!evo) break;
    const from = inst.name;
    const to = beastDef(evo.to)!;
    inst.def = to.id; inst.name = to.name; inst.history.push(to.id);
    s.flags[`tamed:${to.id}`] = true;
    refresh(inst);
    evolved = true;
    bump(s, 'beastsEvolved');
    notes?.push(`${from} evolves into ${to.name}`);
    log(s, `${from} evolves into ${to.name}!`, 'gold');
    tamerXp(s, 20 + 10 * rarityIdx(to.rarity), 'evolve');
    deed(s, { craft: 'beasts', kind: 'evolve', diff: rarityIdx(to.rarity) + 1 });
    if (rarityIdx(to.rarity) === 6) s.flags.tamed_primordial = true;
  }
  return evolved;
}

/** Base (unevolved) form of a beast, for breeding. */
export function baseForm(defId: string): string {
  let cur = defId;
  for (let guard = 0; guard < 6; guard++) {
    const parent = all('beast').find(b => b.evolutions.some(e => e.to === cur));
    if (!parent) break;
    cur = parent.id;
  }
  return cur;
}
export function elementsOf(inst: BeastInst): string[] {
  const d = beastDef(inst.def);
  return [d?.element ?? 'none', ...(inst.element2 ? [inst.element2] : [])];
}
export function abilitiesOf(inst: BeastInst): { id: string; utility?: string; combat: boolean }[] {
  return beastDef(inst.def)?.abilities ?? [];
}
export function hasAbility(inst: BeastInst, tag: string) { return abilitiesOf(inst).some(a => a.id === tag || a.utility === tag); }

export function meterIf(s: RunState, id: string, amount: number, key?: string) { if (find('meter', id)) addMeter(s, id, amount, key); }
export function curRegion(s: RunState) { return find('region', find('location', s.location)?.region ?? ''); }
/** Region law (Region.laws.illegalBeasts entries match beast id, element or "rarity:<r>") or Beast.illegalIn. */
export function illegalHere(s: RunState, inst: BeastInst) {
  const region = curRegion(s);
  const d = beastDef(inst.def);
  if (!region || !d) return false;
  if (d.illegalIn.includes(region.id)) return true;
  const laws = region.laws?.illegalBeasts ?? [];
  return laws.includes(d.id) || laws.includes(d.element) || laws.includes(`rarity:${d.rarity}`);
}
