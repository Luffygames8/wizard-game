import type { GameState, StatId, Contract, NpcState } from './types';
import { LOC } from '../data/locations';
import { ENEMY } from '../data/enemies';
import { ITEM, SHOP_STOCK } from '../data/items';
import { BUSINESS, BUSINESSES, LICENSE_TIER_MULT, PRESTIGE_TIER_MULT, TITLES, TITLE } from '../data/economy';
import { AFF } from '../data/affinities';
import { CREATURE } from '../data/creatures';
import { rand, rint, pick, chance } from './rng';
import {
  log, loc, stat, maxHp, maxMana, clampVitals, attitude, hasTrait, hasSpecial, affLevel, strongestAff, affStatus, practice,
  addItem, removeItem, itemCount, cargoUsed, cargoCap, goodPrice, rollLoot, genNpc, changeRel, rankIndex, hasHousing,
  ownsBusiness, age, gainXp, talent,
} from './core';
import { passDays, endGame } from './world';
import { startCombat } from './combat';
import { startRandomEvent } from './effects';
import { isDungeonMode } from './foundations';
import { addGuildProgress, changeFactionReputation } from './guild';
import { enterDungeon } from './dungeons';

type Result = { ok: boolean; msg: string };
const fail = (msg: string): Result => ({ ok: false, msg });
const okr = (msg: string): Result => ({ ok: true, msg });

// ---------------- travel ----------------
export function travelCheck(s: GameState, dest: string): Result {
  if (isDungeonMode(s)) return fail('You cannot travel while inside a dungeon or combat.');
  const here = loc(s), to = LOC[dest];
  if (!here.connections[dest]) return fail('No direct route.');
  if (s.player.race === 'undead' && to.realm === 'surface') return fail('The undead cannot leave the Underworld. The Black Gate will not let you pass.');
  if (to.realm === 'underworld' && here.realm === 'surface' && s.player.level < 3) return fail('The Black Gate\'s cold would kill you. Reach level 3 first.');
  if (to.minLevel && s.player.level < to.minLevel) return fail(`Too dangerous. Recommended level ${to.minLevel}.`);
  return okr(`${here.connections[dest]} days`);
}
export function travel(s: GameState, dest: string): Result {
  const c = travelCheck(s, dest); if (!c.ok) return c;
  const days = loc(s).connections[dest];
  const from = loc(s).name;
  passDays(s, days);
  if (s.phase !== 'adventure') return okr('');
  s.location = dest;
  for (const id of s.apprentices) if (s.npcs[id]) s.npcs[id].location = dest;
  log(s, `Traveled from ${from} to ${LOC[dest].name} (${days} days).`);
  const r = rand(s);
  if (r < 0.15) startCombat(s, pick(s, LOC[dest].enemies), 'encounter');
  else if (r < 0.4) startRandomEvent(s, 'adventure', 'road');
  return okr(`Arrived at ${LOC[dest].name}.`);
}

// ---------------- explore ----------------
export function explore(s: GameState): Result {
  const L = loc(s);
  const wild = L.kind === 'wild';
  passDays(s, wild ? 2 : 1);
  if (s.phase !== 'adventure') return okr('');
  s.stats.explored++;
  const p = s.player;
  if (p.titles.includes('dark_lord') && chance(s, 0.15)) { startCombat(s, 'paladin_order', 'encounter'); return okr('Paladins have come for the Dark Lord!'); }
  if (!wild && L.tier >= 3 && p.infamy > 50 && chance(s, Math.min(0.4, p.infamy / 300))) {
    startCombat(s, 'witch_hunter', 'encounter'); return okr('The city watch recognizes your wanted face!');
  }
  const r = rand(s);
  if (r < (wild ? 0.35 : 0.12)) { startCombat(s, pick(s, L.enemies), 'encounter'); return okr('Something attacks!'); }
  if (r < (wild ? 0.65 : 0.6) && startRandomEvent(s, 'adventure', wild ? 'wild' : 'city')) return okr('');
  if (r < (wild ? 0.85 : 0.75)) {
    const table = s.location === 'ruins' ? 'ruins' : L.realm === 'underworld' && wild ? 'undead' : 'explore';
    const got = rollLoot(s, table);
    const msg = `You search ${L.name} and find: ${got.join(', ') || 'nothing much'}.`;
    log(s, msg, 'good'); return okr(msg);
  }
  if (wild && L.produces.length) {
    const g = pick(s, L.produces); const q = rint(s, 1, 3);
    if (cargoUsed(s) + q <= cargoCap(s)) addItem(s, g, q);
    const pr = practice(s, 'nature', 1);
    const msg = `You gather ${q} ${ITEM[g].name}.${pr ? ' (+nature)' : ''}`;
    log(s, msg); return okr(msg);
  }
  const n = genNpc(s, 'local', s.location); changeRel(s, n.id, 5);
  const msg = `You meet ${n.name}, a local ${n.race}. (See People)`;
  log(s, msg); return okr(msg);
}

// ---------------- jobs ----------------
export interface Job { id: string; name: string; desc: string; days: number; pay: number }
export function jobs(s: GameState): Job[] {
  const L = loc(s);
  const m = (1 + L.tier * 0.25) * (1 + attitude(s) * 0.1) * (hasTrait(s, 'Hard worker') ? 1.25 : 1);
  const best = strongestAff(s);
  if (L.kind === 'wild') {
    return [{ id: 'hunt', name: 'Hunt & forage', desc: 'Gather goods to sell', days: 2, pay: 0 }];
  }
  const list: Job[] = [
    { id: 'labor', name: L.realm === 'underworld' ? 'Bone-carving' : 'Dock & field labor', desc: 'Might', days: 3, pay: Math.round((6 + stat(s, 'might') * 1.5) * m * 3) },
    { id: 'scribe', name: 'Scribe & tutor', desc: 'Intellect', days: 3, pay: Math.round((5 + stat(s, 'intellect') * 1.8) * m * 3) },
    { id: 'perform', name: 'Street performer', desc: 'Charisma', days: 2, pay: Math.round((4 + stat(s, 'charisma') * 1.8) * m * 2) },
    { id: 'magic', name: `${AFF[best].archetype} for hire`, desc: `${AFF[best].name} affinity`, days: 3, pay: Math.round((8 + affLevel(s, best) * 0.9) * m * 3) },
  ];
  if (s.player.morality < 0 || hasTrait(s, 'Streetwise') || hasTrait(s, 'Underworld contacts')) {
    list.push({ id: 'shady', name: 'Shady errands', desc: 'Agility · -morality', days: 2, pay: Math.round((10 + stat(s, 'agility') * 2.5) * m * 2) });
  }
  return list;
}
export function work(s: GameState, id: string): Result {
  const j = jobs(s).find(x => x.id === id); if (!j) return fail('No such job');
  passDays(s, j.days);
  if (s.phase !== 'adventure') return okr('');
  if (id === 'hunt') {
    const L = loc(s); const g = L.produces.length ? pick(s, L.produces) : 'herbs'; const q = rint(s, 2, 5);
    const room = Math.max(0, cargoCap(s) - cargoUsed(s)); addItem(s, g, Math.min(q, room));
    gainXp(s, 5);
    const msg = `You gathered ${Math.min(q, room)} ${ITEM[g].name}.`; log(s, msg); return okr(msg);
  }
  const pay = Math.round(j.pay * (0.85 + rand(s) * 0.3));
  s.player.gold += pay; s.stats.earned += pay; gainXp(s, 4);
  if (id === 'magic') practice(s, strongestAff(s), 3);
  if (id === 'scribe') practice(s, 'arcane', 1);
  if (id === 'shady') { s.player.morality = Math.max(-100, s.player.morality - 3); s.player.infamy += 1; }
  const msg = `${j.name}: earned ${pay} gold.`;
  log(s, msg, 'gold'); return okr(msg);
}

// ---------------- mercenary contracts ----------------
export function contracts(s: GameState): Contract[] {
  const L = loc(s);
  if (s.contracts && s.contracts.loc === s.location && s.day - s.contracts.day < 7) return s.contracts.list;
  const pool = [...L.enemies, ...Object.keys(L.connections).flatMap(c => LOC[c].kind === 'wild' ? LOC[c].enemies : [])];
  const list: Contract[] = [];
  for (let i = 0; i < 3; i++) {
    const eid = pick(s, pool); const e = ENEMY[eid];
    list.push({ id: `k${s.nextId++}`, title: `Slay the ${e.name}`, enemy: eid, days: 2,
      pay: Math.round(e.xp * 1.6 * (1 + L.tier * 0.2)), desc: `A bounty posted on the ${L.realm === 'underworld' ? 'bone' : 'guild'} board. Level ${e.level} threat.`, morality: 0 });
  }
  if (s.player.morality < 30 || chance(s, 0.4)) {
    const eid = pick(s, ['witch_hunter', 'rogue_mage', 'bandit']); const e = ENEMY[eid];
    list.push({ id: `k${s.nextId++}`, title: 'A quiet removal', enemy: eid, days: 2, evil: true,
      pay: Math.round(e.xp * 3.5 * (1 + L.tier * 0.2)), desc: 'A hooded client wants an honest rival "gone". No questions.', morality: -10 });
  }
  if (L.kind === 'city') {
    const eid = pick(s, L.enemies); const e = ENEMY[eid];
    list.push({ id: `k${s.nextId++}`, title: 'Escort a caravan', enemy: eid, days: 4, pay: Math.round(e.xp * 2.2 * (1 + L.tier * 0.2)), desc: 'Guard merchants on the road. Ambush expected.', morality: 1 });
  }
  s.contracts = { loc: s.location, day: s.day, list };
  return list;
}
export function acceptContract(s: GameState, id: string): Result {
  const k = s.contracts?.list.find(x => x.id === id); if (!k) return fail('Contract gone');
  s.contracts!.list = s.contracts!.list.filter(x => x !== k);
  passDays(s, k.days);
  addGuildProgress(s, { reputation: k.pay ? Math.ceil(k.pay / 250) : 1, contract: true });
  changeFactionReputation(s, k.evil ? 'shadow_network' : 'adventurers_guild', k.evil ? 2 : 4);
  if (s.phase !== 'adventure') return okr('');
  startCombat(s, k.enemy, 'contract', k.pay, k.morality || undefined);
  return okr(`Contract accepted: ${k.title}`);
}

// ---------------- rest & training ----------------
export function restCost(s: GameState) {
  if (hasHousing(s, s.location)) return 0;
  const L = loc(s); if (L.kind === 'wild') return 0;
  return Math.round(L.tier * 4 * (s.player.race === 'undead' ? 0.5 : 1) * (1 - attitude(s) * 0.1));
}
export function rest(s: GameState): Result {
  const L = loc(s), cost = restCost(s);
  if (cost > s.player.gold) return fail('You can\'t afford a room.');
  s.player.gold -= cost;
  passDays(s, 1);
  if (s.phase !== 'adventure') return okr('');
  if (L.kind === 'wild' && !hasHousing(s, s.location)) {
    s.player.hp += Math.round(maxHp(s) * 0.6); s.player.mana += Math.round(maxMana(s) * 0.6); clampVitals(s);
    if (chance(s, 0.2)) { startCombat(s, pick(s, L.enemies), 'encounter'); return okr('Ambushed at camp!'); }
    return okr('You camp under the open sky.');
  }
  s.player.hp = maxHp(s); s.player.mana = maxMana(s);
  const msg = cost ? `You rest at an inn (${cost} gold).` : 'You rest in your own home.';
  log(s, msg); return okr(msg);
}
export function trainCost(s: GameState) {
  if (hasHousing(s, s.location) || s.properties.some(p => p.location === s.location && p.business === 'academy')) return 0;
  return loc(s).tier * 10;
}
export function mentorsHere(s: GameState, aff: string): NpcState[] {
  return Object.values(s.npcs).filter(n => n.location === s.location && n.affinity === aff && n.rel >= 30 && !n.generated);
}
export function train(s: GameState, aff: string): Result {
  if (affStatus(s, aff) === 'locked') return fail(`${AFF[aff].name} is locked. Raise a neighbouring main affinity to 15+ to branch into it.`);
  const cost = trainCost(s);
  if (cost > s.player.gold) return fail('Not enough gold for the library fee.');
  s.player.gold -= cost;
  let pts = 10 + stat(s, 'intellect') / 2;
  if (hasSpecial(s, 'study')) pts *= 1.3;
  if (hasTrait(s, 'Night sight') || hasTrait(s, 'Bookworm')) pts *= 1.15;
  const mentor = mentorsHere(s, aff)[0];
  if (mentor) { pts *= 1.6; changeRel(s, mentor.id, 2); }
  passDays(s, 7);
  const g = practice(s, aff, pts);
  gainXp(s, 10);
  const msg = `A week of study: +${g.toFixed(1)} ${AFF[aff].name}${mentor ? ` (taught by ${mentor.name})` : ''}.`;
  log(s, msg, 'good'); return okr(msg);
}
export function spendStat(s: GameState, id: StatId) {
  if (s.player.statPoints <= 0) return;
  s.player.statPoints--; s.player.stats[id]++;
}

// ---------------- items ----------------
export function useItem(s: GameState, id: string): Result {
  const it = ITEM[id]; if (!it || it.kind !== 'consumable') return fail('Cannot use');
  if (!removeItem(s, id)) return fail('None left');
  if (it.heal) s.player.hp += it.heal; if (it.restore) s.player.mana += it.restore;
  clampVitals(s); return okr(`Used ${it.name}.`);
}
export function equip(s: GameState, id: string) {
  const it = ITEM[id]; if (!it || !itemCount(s, id)) return;
  if (it.kind === 'staff' || it.kind === 'robe' || it.kind === 'hat' || it.kind === 'trinket') {
    const slot = it.slot ?? it.kind;
    if (slot === 'staff' || slot === 'robe' || slot === 'hat' || slot === 'trinket') {
      s.player.equipment[slot] = s.player.equipment[slot] === id ? undefined : id;
    }
    clampVitals(s);
  }
}
export function shopStock(s: GameState) {
  const L = loc(s); if (L.kind === 'wild') return [];
  return SHOP_STOCK.filter(x => x.minTier <= L.tier && (!x.realm || x.realm === L.realm)).map(x => ITEM[x.item]);
}
export function shopPrice(s: GameState, id: string) {
  let v = ITEM[id].value * (1 - attitude(s) * 0.06);
  if (hasTrait(s, 'Herbalist') && ITEM[id].kind === 'consumable') v *= 0.7;
  return Math.max(1, Math.round(v));
}
export function buyItem(s: GameState, id: string): Result {
  const price = shopPrice(s, id); if (s.player.gold < price) return fail('Not enough gold');
  s.player.gold -= price; addItem(s, id); return okr(`Bought ${ITEM[id].name}.`);
}
export function sellItem(s: GameState, id: string): Result {
  const it = ITEM[id]; if (!it) return fail('?');
  const equipped = Object.values(s.player.equipment).includes(id);
  if (equipped && itemCount(s, id) <= 1) return fail('Unequip it first.');
  const price = it.kind === 'good' ? goodPrice(s, id, s.location, true) : Math.round(it.value * 0.5);
  if (!removeItem(s, id)) return fail('None');
  s.player.gold += price; return okr(`Sold ${it.name} for ${price}.`);
}
export function buyGood(s: GameState, id: string, qty: number): Result {
  const price = goodPrice(s, id);
  qty = Math.min(qty, Math.floor(s.player.gold / price), cargoCap(s) - cargoUsed(s));
  if (qty <= 0) return fail(cargoUsed(s) >= cargoCap(s) ? 'Your cargo is full. Buy a wagon!' : 'Not enough gold');
  s.player.gold -= price * qty; addItem(s, id, qty);
  s.market[s.location][id] = Math.min(1.7, s.market[s.location][id] + qty * 0.004);
  return okr(`Bought ${qty} ${ITEM[id].name} for ${price * qty}.`);
}
export function sellGood(s: GameState, id: string, qty: number): Result {
  qty = Math.min(qty, itemCount(s, id)); if (qty <= 0) return fail('None to sell');
  const price = goodPrice(s, id, s.location, true);
  removeItem(s, id, qty); s.player.gold += price * qty; s.stats.earned += price * qty;
  s.market[s.location][id] = Math.max(0.55, s.market[s.location][id] - qty * 0.004);
  return okr(`Sold ${qty} ${ITEM[id].name} for ${price * qty}.`);
}

// ---------------- licenses & property ----------------
export function licenseKey(locId: string, biz: string) { return `${locId}:${biz}`; }
export function licenseTerms(s: GameState, biz: string, locId = s.location) {
  const b = BUSINESS[biz], L = LOC[locId];
  const cost = Math.round(b.license * LICENSE_TIER_MULT[L.tier] * (1 - attitude(s, locId) * 0.08));
  const prestige = Math.round(b.prestigeReq * PRESTIGE_TIER_MULT[L.tier]);
  let minRank = L.tier >= 5 ? 3 : 0;
  if (biz === 'academy') minRank = L.tier >= 5 ? 5 : L.tier >= 3 ? 4 : 3;
  return { cost, prestige, minRank };
}
export function hasLicense(s: GameState, biz: string, locId = s.location) {
  const b = BUSINESS[biz];
  return b.illegal || b.license === 0 || s.licenses.includes(licenseKey(locId, biz));
}
export function buyLicense(s: GameState, biz: string): Result {
  const L = loc(s), t = licenseTerms(s, biz);
  if (hasLicense(s, biz)) return fail('Already licensed.');
  if (s.player.prestige < t.prestige) return fail(`Requires ${t.prestige} prestige.`);
  if (rankIndex(s) < t.minRank) return fail('Your social rank is too low for this city.');
  if (s.player.morality <= -60 && L.tier >= 3) return fail('The authorities refuse to deal with someone of your reputation.');
  if (s.player.gold < t.cost) return fail(`Costs ${t.cost} gold.`);
  s.player.gold -= t.cost; s.licenses.push(licenseKey(s.location, biz));
  const msg = `Obtained a ${BUSINESS[biz].name} license in ${L.name}.`;
  log(s, msg, 'good'); return okr(msg);
}
export function landPrice(s: GameState) { return Math.round(loc(s).landPrice * (1 - attitude(s) * 0.05)); }
export function buyLand(s: GameState): Result {
  const price = landPrice(s); if (s.player.gold < price) return fail(`Land costs ${price} gold.`);
  if (rankIndex(s) < 2 && loc(s).tier >= 4) return fail('Only Commoners and above may own land here.');
  s.player.gold -= price;
  s.properties.push({ id: `p${s.nextId++}`, location: s.location, kind: 'land', level: 1, name: `Plot in ${loc(s).name}`, earned: 0 });
  s.player.prestige += 2;
  const msg = `Bought a plot of land in ${loc(s).name}.`; log(s, msg, 'good'); return okr(msg);
}
export function buildCheck(s: GameState, biz: string): Result {
  const b = BUSINESS[biz], L = loc(s);
  if (L.tier < b.minTier) return fail(`Needs a location of tier ${b.minTier}+.`);
  if (b.maxTier && L.tier > b.maxTier) return fail('Not suited to such a grand place.');
  if (b.requiresKind && b.requiresKind !== L.kind) return fail(b.requiresKind === 'city' ? 'Must be in a city.' : 'Must be in the wilds.');
  if (b.locations && !b.locations.includes(L.id)) return fail('No suitable site here.');
  if (b.needsAffinity && affLevel(s, strongestAff(s)) < b.needsAffinity) return fail(`Needs an affinity of ${b.needsAffinity}+.`);
  if (biz === 'academy') {
    if (age(s) < 25) return fail('You must be at least 25 and a seasoned adventurer.');
    if (s.properties.some(p => p.location === L.id && p.business === 'academy')) return fail('You already run an academy here.');
  }
  if (biz === 'dark_citadel' && s.player.morality > -40) return fail('Only the truly wicked build a Dark Citadel (morality -40 or lower).');
  if (!hasLicense(s, biz)) return fail('You need a license first.');
  if (s.player.gold < b.cost) return fail(`Costs ${b.cost} gold.`);
  return okr('');
}
export function build(s: GameState, landId: string, biz: string): Result {
  const land = s.properties.find(p => p.id === landId && p.kind === 'land' && p.location === s.location);
  if (!land) return fail('You need an empty plot here.');
  const c = buildCheck(s, biz); if (!c.ok) return c;
  const b = BUSINESS[biz];
  s.player.gold -= b.cost;
  land.kind = 'business'; land.business = biz; land.level = 1; land.name = `${s.player.name.split(' ')[0]}'s ${b.name}`;
  s.player.prestige += Math.round(b.prestigePerWeek * 5 + 3);
  if (b.illegal) { s.player.morality = Math.max(-100, s.player.morality - 5); s.player.infamy += 10; }
  const msg = `Built ${b.name} in ${loc(s).name}!`; log(s, msg, 'good'); return okr(msg);
}
export function upgradeCost(s: GameState, propId: string) {
  const p = s.properties.find(x => x.id === propId); if (!p?.business) return 0;
  return Math.round(BUSINESS[p.business].cost * 0.6 * p.level);
}
export function upgrade(s: GameState, propId: string): Result {
  const p = s.properties.find(x => x.id === propId); if (!p?.business) return fail('?');
  const b = BUSINESS[p.business]; if (p.level >= b.maxLevel) return fail('Fully upgraded.');
  const cost = upgradeCost(s, propId); if (s.player.gold < cost) return fail(`Costs ${cost} gold.`);
  s.player.gold -= cost; p.level++; s.player.prestige += 3;
  return okr(`${p.name} upgraded to level ${p.level}.`);
}
export function sellProperty(s: GameState, propId: string): Result {
  const p = s.properties.find(x => x.id === propId); if (!p) return fail('?');
  let v = LOC[p.location].landPrice * 0.7;
  if (p.business) v += BUSINESS[p.business].cost * 0.5 * p.level;
  v = Math.round(v);
  s.properties = s.properties.filter(x => x !== p); s.player.gold += v;
  return okr(`Sold ${p.name} for ${v} gold.`);
}
export const buildable = () => BUSINESSES;

// ---------------- titles, the crown, villainy ----------------
export function titleOptions(s: GameState) {
  const L = loc(s);
  return TITLES.filter(t => t.court === L.id && !s.player.titles.includes(t.id)).map(t => {
    const p = s.player;
    let reason = '';
    if (t.requiresTitle && !p.titles.includes(t.requiresTitle)) reason = `Requires ${TITLE[t.requiresTitle].name}`;
    else if (p.prestige < t.prestige) reason = `Requires ${t.prestige} prestige`;
    else if (t.minMorality !== undefined && p.morality < t.minMorality) reason = 'Your reputation is too dark';
    else if (t.needsProperty && s.properties.filter(x => x.kind === 'business').length < t.needsProperty) reason = `Requires ${t.needsProperty} buildings`;
    else if (p.gold < t.gold) reason = `Costs ${t.gold} gold`;
    return { t, ok: !reason, reason };
  });
}
export function buyTitle(s: GameState, id: string): Result {
  const o = titleOptions(s).find(x => x.t.id === id); if (!o || !o.ok) return fail(o?.reason ?? '?');
  s.player.gold -= o.t.gold; s.player.titles.push(id); s.player.prestige += 25;
  const msg = `You are now ${o.t.name}!`; log(s, msg, 'good'); return okr(msg);
}
export function crownOptions(s: GameState) {
  const L = loc(s), p = s.player;
  if (!L.court || p.titles.includes('monarch') || p.titles.includes('sovereign')) return [];
  const under = L.realm === 'underworld';
  const ruler = under ? 'lich_sovereign' : 'king_aldric';
  const duke = under ? 'duke_ash' : 'duke';
  const favor = under ? 'lich_favor' : 'king_favor';
  const heirReasons: string[] = [];
  if (!p.titles.includes(duke)) heirReasons.push(`be ${TITLE[duke].name}`);
  if (!s.flags[favor]) heirReasons.push('earn an audience (400+ prestige, explore the capital)');
  if ((s.npcs[ruler]?.rel ?? 0) < 60) heirReasons.push(`${s.npcs[ruler].name} relationship 60+`);
  if (p.prestige < 1800) heirReasons.push('1800 prestige');
  if (p.morality < 20) heirReasons.push('morality 20+');
  const coupReasons: string[] = [];
  if (p.morality > -40) coupReasons.push('morality -40 or lower');
  if (p.prestige + p.infamy < 600) coupReasons.push('prestige + infamy 600+');
  if (p.gold < 15000) coupReasons.push('15000 gold to buy the guards');
  return [
    { id: 'heir', name: under ? 'Receive the Bone Crown' : 'Be named heir to the throne', desc: under ? 'The weary Sovereign passes the crown to a worthy successor.' : 'The childless king names you his heir.', reasons: heirReasons },
    { id: 'coup', name: under ? 'Usurp the Sovereign' : 'Seize the throne', desc: `Bribe the guards and defeat the ${under ? 'Deathless Praetorian' : 'Royal Champion'}.`, reasons: coupReasons },
  ];
}
export function claimCrown(s: GameState, method: 'heir' | 'coup'): Result {
  const o = crownOptions(s).find(x => x.id === method); if (!o || o.reasons.length) return fail('Requirements not met.');
  const under = loc(s).realm === 'underworld';
  if (method === 'heir') return okr(onWinHook(s, under ? 'crown_under_peace' : 'crown_peace'));
  s.player.gold -= 15000;
  startCombat(s, under ? 'deathless_guard' : 'royal_champion', 'event');
  s.combat!.onWin = under ? 'crown_under_coup' : 'crown_coup';
  return okr('The coup begins!');
}
export function onWinHook(s: GameState, key: string): string {
  const p = s.player;
  const crown = (title: string, msg: string) => {
    if (!p.titles.includes(title)) p.titles.push(title);
    p.prestige += 300; log(s, msg, 'good'); return msg;
  };
  switch (key) {
    case 'crown_peace': changeRel(s, 'king_aldric', 10); return crown('monarch', `King Aldric places the crown upon your head. Long live ${p.name}!`);
    case 'crown_under_peace': return crown('sovereign', 'The Lich Sovereign bows and fades into peaceful rest. You wear the Bone Crown.');
    case 'crown_coup': p.morality = Math.max(-100, p.morality - 20); p.infamy += 50; changeRel(s, 'king_aldric', -100); return crown('monarch', `The champion falls. You seize the throne of Aurelion by force.`);
    case 'crown_under_coup': p.morality = Math.max(-100, p.morality - 15); changeRel(s, 'lich_sovereign', -100); return crown('sovereign', 'The Praetorian shatters. The Bone Crown is yours.');
  }
  return '';
}
export function darkLordCheck(s: GameState): string[] {
  const p = s.player, r: string[] = [];
  if (p.titles.includes('dark_lord')) return ['already'];
  if (p.morality > -60) r.push('morality -60 or lower');
  if (p.infamy < 150) r.push('150 infamy');
  if (!ownsBusiness(s, 'dark_citadel')) r.push('own a Dark Citadel');
  return r;
}
export function proclaimDarkLord(s: GameState): Result {
  if (darkLordCheck(s).length) return fail('Not yet.');
  s.player.titles.push('dark_lord'); s.player.infamy += 100;
  const msg = `${s.player.name} proclaims themself the Dark Lord. The realm trembles.`;
  log(s, msg, 'bad'); return okr(msg);
}

// ---------------- social & apprentices ----------------
export function npcsHere(s: GameState) {
  return Object.values(s.npcs).filter(n => n.location === s.location && n.dynamic !== 'apprentice' && (n.met || !n.generated))
    .sort((a, b) => b.rel - a.rel);
}
export function talk(s: GameState, id: string): Result {
  const n = s.npcs[id]; if (!n) return fail('?');
  if (n.lastTalk === s.day) return fail(`${n.name} has had enough chatting for today.`);
  n.lastTalk = s.day;
  const aligned = Math.sign(n.morality) === Math.sign(s.player.morality) || Math.abs(s.player.morality) < 20;
  const raceAtt = n.race === s.player.race ? 2 : 0;
  const d = Math.round(2 + stat(s, 'charisma') / 3 + attitude(s) * 2 + (aligned ? 2 : -2) + raceAtt + rand(s) * 3);
  changeRel(s, id, d);
  if (n.id === 'king_aldric' || n.id === 'lich_sovereign') { if (rankIndex(s) < 4) { changeRel(s, id, -d); return fail('The guards won\'t let a commoner near the throne.'); } }
  passDays(s, 0);
  return okr(`You talk with ${n.name}. (${d >= 0 ? '+' : ''}${d})`);
}
export function gift(s: GameState, id: string, item: string): Result {
  const n = s.npcs[id]; if (!n || !removeItem(s, item)) return fail('?');
  const liked = n.likes.includes(item);
  const d = liked ? 15 + Math.round(ITEM[item].value / 30) : 4 + Math.round(ITEM[item].value / 60);
  changeRel(s, id, Math.min(30, d));
  return okr(`${n.name} ${liked ? 'loves' : 'accepts'} the ${ITEM[item].name}. (+${Math.min(30, d)})`);
}
export function spar(s: GameState, id: string): Result {
  const n = s.npcs[id]; if (!n) return fail('?');
  changeRel(s, id, 5);
  startCombat(s, 'rival_duelist', 'duel');
  s.combat!.name = `${n.name} (spar)`;
  return okr('');
}
export function maxApprentices(s: GameState) {
  const academies = s.properties.filter(p => p.business === 'academy').reduce((a, p) => a + p.level, 0);
  return 1 + Math.floor(rankIndex(s) / 2) + academies * 2;
}
export function apprenticeCheck(s: GameState): string[] {
  const r: string[] = [];
  if (!hasHousing(s) && !ownsBusiness(s, 'academy')) r.push('own a house, manor or academy');
  if (s.player.prestige < 80) r.push('80 prestige');
  if (affLevel(s, strongestAff(s)) < 35) r.push('an affinity of 35+');
  if (s.apprentices.length >= maxApprentices(s)) r.push(`room for more (max ${maxApprentices(s)})`);
  return r;
}
export function recruitApprentice(s: GameState): string {
  if (apprenticeCheck(s).length) return 'You are not yet ready to take an apprentice.';
  const n = genNpc(s, 'apprentice', s.location, undefined, 'apprentice');
  const mains = Object.entries(s.player.affinities).filter(([, v]) => v.main).map(([k]) => k);
  n.affinity = mains.length ? pick(s, mains) : strongestAff(s);
  n.skill = rint(s, 5, 15) + talent(s).tier;
  n.rel = 25;
  s.apprentices.push(n.id);
  const msg = `${n.name} becomes your apprentice in ${AFF[n.affinity].name} magic.`;
  log(s, msg, 'good'); return msg;
}
export function teach(s: GameState, id: string): Result {
  const n = s.npcs[id]; if (!n || !s.apprentices.includes(id)) return fail('?');
  passDays(s, 7);
  const g = 5 + affLevel(s, n.affinity!) / 12;
  n.skill = Math.min(100, (n.skill ?? 0) + g); changeRel(s, id, 6);
  practice(s, n.affinity!, 3); s.player.prestige += 2;
  return okr(`A week teaching ${n.name}: their skill is now ${Math.floor(n.skill)}.`);
}
export function graduateApprentice(s: GameState, id: string): Result {
  const n = s.npcs[id]; if (!n || (n.skill ?? 0) < 60) return fail('Not ready yet (skill 60).');
  s.apprentices = s.apprentices.filter(x => x !== id);
  n.dynamic = 'graduate'; changeRel(s, id, 25);
  s.player.prestige += 30 + Math.round(n.skill! / 4);
  const msg = `${n.name} graduates as a full mage! Your reputation as a teacher grows.`;
  log(s, msg, 'good'); return okr(msg);
}
export function dismissApprentice(s: GameState, id: string) {
  s.apprentices = s.apprentices.filter(x => x !== id);
  if (s.npcs[id]) { s.npcs[id].dynamic = undefined; changeRel(s, id, -30); }
}

// ---------------- creatures ----------------
export function playWith(s: GameState, id: string): Result {
  const c = s.creatures.find(x => x.id === id); if (!c) return fail('?');
  passDays(s, 1);
  c.bond = Math.min(100, c.bond + 5);
  return okr(`You spend the day with ${c.name}. Bond ${Math.floor(c.bond)}.`);
}
export function creatureLabel(id: string, stage: number) { return CREATURE[id].stages[stage]; }

export function retire(s: GameState) {
  endGame(s, `${s.player.name} retired from adventuring at age ${age(s)} to write their memoirs.`);
}
