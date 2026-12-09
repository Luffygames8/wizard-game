import type { Cond, GameState, StatId, NpcState, LogEntry, Lineage } from './types';
import { STATS } from './types';
import { rand, rint, pick, weighted, chance } from './rng';
import { RACE } from '../data/races';
import { BG, TALENT } from '../data/backgrounds';
import { LOC } from '../data/locations';
import { AFF, AFFINITIES } from '../data/affinities';
import { ITEM, LOOTT, ARTIFACT, ARTIFACTS } from '../data/items';
import { CREATURES, CREATURE } from '../data/creatures';
import { RANKS, RANK_PRESTIGE, TITLE, BUSINESS } from '../data/economy';
import { FIRST_NAMES, SURNAMES, NPCS } from '../data/npcs';
import { GOODS } from '../data/items';

export const DAYS_PER_YEAR = 365;

// ---------------- basic lookups ----------------
export const race = (s: GameState) => RACE[s.player.race];
export const lineage = (s: GameState): Lineage | undefined => race(s).lineages?.find(l => l.id === s.player.lineage);
export const bg = (s: GameState) => BG[s.player.background];
export const talent = (s: GameState) => TALENT[s.player.talent];
export const loc = (s: GameState) => LOC[s.location];
export const age = (s: GameState) => Math.floor(s.ageDays / DAYS_PER_YEAR);
export const hasTrait = (s: GameState, key: string) =>
  [...race(s).traits, ...(lineage(s)?.traits ?? []), ...bg(s).traits].some(t => t.toLowerCase().startsWith(key.toLowerCase()));
export const hasSpecial = (s: GameState, sp: string) => s.player.artifacts.some(a => ARTIFACT[a]?.special === sp);

export function lifespan(s: GameState) {
  return race(s).lifespan + (hasSpecial(s, 'longevity') ? 100 : 0);
}

export function log(s: GameState, text: string, tone?: LogEntry['tone']) {
  s.log.unshift({ day: s.day, text, tone });
  if (s.log.length > 80) s.log.length = 80;
}

// ---------------- stats ----------------
export function stat(s: GameState, id: StatId): number {
  const p = s.player;
  let v = p.stats[id];
  for (const slot of Object.values(p.equipment)) if (slot) v += ITEM[slot]?.stats?.[id] ?? 0;
  for (const a of p.artifacts) v += ARTIFACT[a]?.stats?.[id] ?? 0;
  return Math.max(1, v);
}
export function maxHp(s: GameState) {
  let hp = 40 + stat(s, 'might') * 5 + stat(s, 'willpower') * 2 + s.player.level * 6;
  if (s.player.race === 'dwarf') hp += 15;
  if (s.player.lineage === 'bear') hp += 20;
  return hp;
}
export function maxMana(s: GameState) {
  let m = 20 + stat(s, 'intellect') * 3 + stat(s, 'willpower') * 3 + s.player.level * 3;
  if (hasSpecial(s, 'mana')) m += 20;
  return m;
}
export const xpToNext = (lvl: number) => Math.round(50 * Math.pow(lvl, 1.5));
export function gainXp(s: GameState, xp: number) {
  const p = s.player;
  if (hasTrait(s, 'Battle-hardened')) xp = Math.round(xp * 1.2);
  p.xp += xp;
  while (p.xp >= xpToNext(p.level)) {
    p.xp -= xpToNext(p.level);
    p.level++;
    p.statPoints += 2;
    p.hp = maxHp(s); p.mana = maxMana(s);
    log(s, `Level up! You are now level ${p.level}. (+2 stat points)`, 'good');
  }
}
export function clampVitals(s: GameState) {
  s.player.hp = Math.max(0, Math.min(maxHp(s), s.player.hp));
  s.player.mana = Math.max(0, Math.min(maxMana(s), s.player.mana));
}

// ---------------- affinities ----------------
export type AffStatus = 'main' | 'branch' | 'locked' | 'open';
export function affStatus(s: GameState, id: string): AffStatus {
  const a = s.player.affinities;
  if (a[id]?.main) return 'main';
  if (s.phase === 'childhood' || (s.phase === 'academy' && s.academy?.step === 'choose') || (s.phase === 'academy' && s.academy?.step === 'affinity')) return 'open';
  const def = AFF[id];
  if (def.adjacent.some(n => a[n]?.main && a[n].lvl >= 15)) return 'branch';
  return 'locked';
}
export function affLevel(s: GameState, id: string) { return s.player.affinities[id]?.lvl ?? 0; }
export function strongestAff(s: GameState, mainOnly = false): string {
  let best = 'arcane', v = -1;
  for (const a of AFFINITIES) {
    const st = s.player.affinities[a.id];
    if (!st) continue;
    if (mainOnly && !st.main) continue;
    if (st.lvl > v) { v = st.lvl; best = a.id; }
  }
  return best;
}
export function learnable(s: GameState): string[] {
  return AFFINITIES.map(a => a.id).filter(id => affStatus(s, id) !== 'locked');
}
/** Add practice points to an affinity. Rates depend on main/branch, talent, race and current level. */
export function practice(s: GameState, id: string, pts: number): number {
  if (id === '*') id = strongestAff(s, s.phase !== 'childhood');
  if (id === '?') { const l = learnable(s); id = l.length ? pick(s, l) : strongestAff(s); }
  const st = s.player.affinities[id] ?? (s.player.affinities[id] = { lvl: 0, main: false });
  if (pts < 0) { st.lvl = Math.max(0, st.lvl + pts * 0.4); return pts; }
  const status = affStatus(s, id);
  let rate = status === 'main' ? 1 : status === 'branch' ? 0.5 : status === 'open' ? 0.8 : 0;
  if (rate === 0) return 0;
  rate *= talent(s).learn;
  const rmod = (race(s).affinity[id] ?? 0) + (lineage(s)?.affinity[id] ?? 0);
  rate *= Math.max(0.3, 1 + rmod / 40);
  if (s.player.race === 'human') rate *= 1.1;
  if (hasTrait(s, 'Blank slate')) rate *= 1.05;
  if (id === 'light' && hasTrait(s, 'Blessed')) rate *= 1.2;
  rate *= Math.max(0.08, 1 - st.lvl / 130);
  const gain = pts * rate * 0.6;
  st.lvl = Math.min(100, st.lvl + gain);
  return gain;
}
export function affBonusPct(s: GameState, id: string): number {
  let b = 0;
  for (const slot of Object.values(s.player.equipment)) if (slot) b += ITEM[slot]?.aff?.[id] ?? 0;
  for (const a of s.player.artifacts) b += ARTIFACT[a]?.aff?.[id] ?? 0;
  return b;
}

// ---------------- society ----------------
export function rankIndex(s: GameState): number {
  const p = s.player;
  if (p.titles.includes('monarch') || p.titles.includes('sovereign')) return 7;
  let r = 1;
  for (let i = 1; i <= 4; i++) if (p.prestige >= RANK_PRESTIGE[i]) r = i;
  if (p.prestige < 0) r = 0;
  for (const t of p.titles) if (TITLE[t]) r = Math.max(r, TITLE[t].rank);
  if (s.flags.noble_blood) r = Math.max(r, 4);
  return r;
}
export function rankName(s: GameState) {
  const r = rankIndex(s);
  if (r === 7) return s.player.titles.includes('sovereign') ? 'Sovereign of the Dead' : (s.player.morality < -40 ? 'Tyrant Monarch' : 'Monarch');
  return RANKS[r];
}
export function moralityLabel(m: number) {
  return m >= 60 ? 'Saintly' : m >= 25 ? 'Good' : m > -25 ? 'Neutral' : m > -60 ? 'Shady' : 'Villainous';
}
export function relLabel(r: number) {
  return r <= -60 ? 'Nemesis' : r <= -20 ? 'Hostile' : r < 10 ? 'Stranger' : r < 30 ? 'Acquaintance' : r < 60 ? 'Friend' : r < 85 ? 'Close Friend' : 'Sworn Companion';
}
export function attitude(s: GameState, locId = s.location) {
  return LOC[locId]?.attitudes[s.player.race] ?? 0;
}

// ---------------- conditions ----------------
export function econ(s: GameState) { return bg(s).econ; }
export function checkCond(s: GameState, c?: Cond): boolean {
  if (!c) return true;
  const p = s.player, a = age(s), L = loc(s);
  if (c.minAge !== undefined && a < c.minAge) return false;
  if (c.maxAge !== undefined && a > c.maxAge) return false;
  if (c.race && !c.race.includes(p.race)) return false;
  if (c.notRace && c.notRace.includes(p.race)) return false;
  if (c.background && !c.background.includes(p.background)) return false;
  if (c.econ && !c.econ.includes(econ(s))) return false;
  if (c.realm && L.realm !== c.realm) return false;
  if (c.location && !c.location.includes(s.location)) return false;
  if (c.locationKind && !c.locationKind.includes(L.kind)) return false;
  if (c.flag && !s.flags[c.flag]) return false;
  if (c.notFlag && s.flags[c.notFlag]) return false;
  if (c.minMorality !== undefined && p.morality < c.minMorality) return false;
  if (c.maxMorality !== undefined && p.morality > c.maxMorality) return false;
  if (c.minGold !== undefined && p.gold < c.minGold) return false;
  if (c.minPrestige !== undefined && p.prestige < c.minPrestige) return false;
  if (c.minTalent !== undefined && talent(s).tier < c.minTalent) return false;
  if (c.affinity && affLevel(s, c.affinity.id) < c.affinity.min) return false;
  if (c.anyAffinity !== undefined && affLevel(s, strongestAff(s)) < c.anyAffinity) return false;
  if (c.minTier !== undefined && L.tier < c.minTier) return false;
  if (c.maxTier !== undefined && L.tier > c.maxTier) return false;
  if (c.hasEgg && !s.eggs.length) return false;
  if (c.minLevel !== undefined && p.level < c.minLevel) return false;
  return true;
}

// ---------------- inventory ----------------
export function itemCount(s: GameState, id: string) { return s.player.inventory.find(x => x.id === id)?.qty ?? 0; }
export function addItem(s: GameState, id: string, qty = 1) {
  const st = s.player.inventory.find(x => x.id === id);
  if (st) st.qty += qty; else s.player.inventory.push({ id, qty });
  s.player.itemInstances ??= [];
  const def = ITEM[id];
  const existing = s.player.itemInstances.find(x => x.itemId === id);
  if (existing) existing.qty += qty;
  else s.player.itemInstances.push({
    instanceId: `item-${s.nextId++}-${id}`,
    itemId: id,
    qty,
    provenance: 'acquired',
    acquiredAt: s.day,
    uniqueScope: def?.rarity === 'legendary' ? 'life' : undefined,
  });
}
export function removeItem(s: GameState, id: string, qty = 1): boolean {
  const st = s.player.inventory.find(x => x.id === id);
  if (!st || st.qty < qty) return false;
  st.qty -= qty;
  if (st.qty <= 0) s.player.inventory = s.player.inventory.filter(x => x !== st);
  s.player.itemInstances ??= [];
  const instance = s.player.itemInstances.find(x => x.itemId === id);
  if (instance) {
    instance.qty = Math.max(0, instance.qty - qty);
    if (instance.qty === 0) s.player.itemInstances = s.player.itemInstances.filter(x => x !== instance);
  }
  return true;
}
export function cargoUsed(s: GameState) {
  return s.player.inventory.filter(x => ITEM[x.id]?.kind === 'good').reduce((a, x) => a + x.qty, 0);
}
export function cargoCap(s: GameState) {
  let c = 20;
  for (const it of s.player.inventory) if (ITEM[it.id]?.capacity) c += ITEM[it.id].capacity! * it.qty;
  return c;
}

// ---------------- eggs, artifacts, loot ----------------
export function giveEgg(s: GameState, id?: string): string {
  const realm = loc(s).realm;
  let cid = id;
  if (!cid) {
    const pool = CREATURES.filter(c => !c.realm || c.realm === realm);
    cid = weighted(s, pool, c => c.rarity)!.id;
  }
  s.eggs.push({ id: `egg${s.nextId++}`, creature: cid, progress: 0 });
  const msg = `You obtained a ${CREATURE[cid].name} egg!`;
  log(s, msg, 'good');
  return msg;
}
export function giveArtifact(s: GameState, id?: string): string {
  const realm = loc(s).realm;
  let aid = id;
  if (!aid) {
    const pool = ARTIFACTS.filter(a => !s.player.artifacts.includes(a.id) && (!a.realm || a.realm === realm));
    if (!pool.length) { s.player.gold += 500; return 'You find a cache of ancient coins worth 500 gold.'; }
    aid = pick(s, pool).id;
  }
  if (s.player.artifacts.includes(aid)) return '';
  s.player.artifacts.push(aid);
  const art = ARTIFACT[aid];
  if (art.special === 'prestige') s.player.prestige += 100;
  const msg = `ANCIENT ARTIFACT: ${art.name}! ${art.desc}`;
  log(s, msg, 'good');
  return msg;
}
export function rollLoot(s: GameState, table: string): string[] {
  const t = LOOTT[table];
  if (!t) return [];
  const out: string[] = [];
  const luck = stat(s, 'luck');
  const rolls = 1 + (chance(s, 0.15 + luck * 0.01 + (hasTrait(s, 'Keen senses') ? 0.15 : 0)) ? 1 : 0);
  for (let i = 0; i < rolls; i++) {
    const e = weighted(s, t.entries, x => x.w + ((x.artifact || x.egg) ? luck * 0.05 : 0))!;
    if (e.gold) {
      let g = rint(s, e.gold[0], e.gold[1]);
      if (hasTrait(s, 'Lucky foot')) g = Math.round(g * 1.3);
      s.player.gold += g; out.push(`${g} gold`);
    } else if (e.item) { addItem(s, e.item); out.push(ITEM[e.item].name); }
    else if (e.egg) { out.push(giveEgg(s, typeof e.egg === 'string' ? e.egg : undefined)); }
    else if (e.artifact) { const m = giveArtifact(s); if (m) out.push(m); }
  }
  return out;
}

// ---------------- NPCs ----------------
export function genNpc(s: GameState, role: string, location: string, raceId?: string, dynamic?: NpcState['dynamic']): NpcState {
  const realm = LOC[location].realm;
  const races = realm === 'underworld' ? ['undead', 'undead', 'vampire'] : ['human', 'human', 'elf', 'dwarf', 'beastfolk', 'dragonkin', 'vampire'];
  const r = raceId ?? (chance(s, 0.4) ? (LOC[location].culture !== 'none' ? LOC[location].culture : pick(s, races)) : pick(s, races));
  const name = `${pick(s, FIRST_NAMES[r] ?? FIRST_NAMES.human)} ${pick(s, SURNAMES)}`;
  const npc: NpcState = {
    id: `n${s.nextId++}`, name, race: r, location, role, rel: 0, met: true, dynamic, generated: true,
    affinity: pick(s, AFFINITIES).id, skill: rint(s, 5, 25), seed: Math.floor(rand(s) * 1e9),
    morality: rint(s, -30, 40), likes: [pick(s, GOODS).id, pick(s, GOODS).id],
  };
  s.npcs[npc.id] = npc;
  return npc;
}
export function initNpcs(s: GameState) {
  for (const n of NPCS) {
    s.npcs[n.id] = { id: n.id, name: n.name, race: n.race, location: n.location, role: n.role, rel: 0, met: false,
      seed: rint(s, 1, 1e9), morality: n.morality, likes: n.likes, affinity: n.trainer };
  }
}
export function changeRel(s: GameState, id: string, delta: number) {
  const n = s.npcs[id];
  if (!n) return;
  n.met = true;
  n.rel = Math.max(-100, Math.min(100, n.rel + delta));
  if (n.rel <= -60 && n.dynamic !== 'apprentice') n.dynamic = 'nemesis';
  else if (n.rel <= -20 && !n.dynamic) n.dynamic = 'rival';
  else if (n.rel >= 60 && (n.dynamic === 'rival' || n.dynamic === 'classmate' || !n.dynamic)) n.dynamic = 'ally';
}

// ---------------- markets ----------------
export function initMarkets(s: GameState) {
  for (const l of Object.values(LOC)) {
    s.market[l.id] = {};
    for (const g of GOODS) s.market[l.id][g.id] = 0.85 + rand(s) * 0.3;
  }
}
export function goodPrice(s: GameState, good: string, locId = s.location, selling = false): number {
  const L = LOC[locId];
  let p = ITEM[good].value * (s.market[locId]?.[good] ?? 1);
  if (L.produces.includes(good)) p *= 0.6;
  if (L.demands.includes(good)) p *= 1.5;
  if (ITEM[good].realm && ITEM[good].realm !== L.realm) p *= 1.4;
  if (good === 'bone_dust' || good === 'soul_ember') p *= L.realm === 'surface' ? 1.5 : 1;
  const trader = hasTrait(s, 'Trader') || hasTrait(s, 'Silver tongue');
  const att = attitude(s, locId);
  const spread = selling ? 0.92 + (trader ? 0.05 : 0) + att * 0.01 : 1.08 - (trader ? 0.05 : 0) - att * 0.01;
  if (s.player.race === 'dwarf' && (good === 'ore' || good === 'gems') && !selling) p *= 0.85;
  return Math.max(1, Math.round(p * spread));
}

export function businessName(id: string) { return BUSINESS[id]?.name ?? id; }
export function propertiesAt(s: GameState, locId: string) { return s.properties.filter(p => p.location === locId); }
export function hasHousing(s: GameState, locId?: string) {
  return s.properties.some(p => p.kind === 'business' && BUSINESS[p.business!]?.housing && (!locId || p.location === locId));
}
export function ownsBusiness(s: GameState, biz: string) { return s.properties.some(p => p.business === biz); }

export function statLabel(id: StatId) { return id[0].toUpperCase() + id.slice(1); }
export { STATS };
