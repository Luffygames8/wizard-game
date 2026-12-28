/**
 * Delve flow (§18): enter → reveal room → choose → close → … → floor end (extract or descend) → boss → cleared.
 * Rooms use their own pending mechanism in s.sys.dungeons.delve.pending (DungeonRoom choices have the same shape as
 * event choices and are resolved the same way). "event" rooms hand off to the core event engine (s.pending).
 */
import { fightOpen } from '../../core/commands';
import type { Capability, Choice, Cond, Effect, Outcome } from '../../data/schemas';
import {
  REG, all, afterChange, applyEffect, applyEffects, bump, canAfford, drawEvent, evalCond, find, log, newCtx, noteActivity,
  oddsView, relTierOf, relation, requirementOptions, rint, rollCheck, startEvent, tierIndex, weighted, fork, pick,
  type CapabilityOption, type CheckTier, type Ctx, type RunState,
} from '../../core';
import { notable, withActivity } from '../../core/activity';
import { generateFloors, roomDef } from './gen';
import { bank, describe, lootOp } from './loot';
import {
  PRICES, SUPPLIES, delveOf, ds, roomsPerFloor,
  type Delve, type DelveOutcome, type DungeonDef, type RoomDef, type RoomResult, type Supply,
} from './state';

// ---------------------------------------------------------------- availability
/** Whether a dungeon is on the map right now (ignores where the hero stands). */
export function dungeonAvailable(s: RunState, d: DungeonDef): boolean {
  if (s.flags[`collapsed:${d.id}`]) return false;
  if (d.cond && !evalCond(s, d.cond)) return false;
  if (d.discovery === 'always') return true;
  return !!s.flags[`dungeon:${d.id}`] || s.discovered.includes(d.id);
}
/** Dungeons you can enter at a location (default: where the hero is). */
export function dungeonsAt(s: RunState, loc = s.location): DungeonDef[] {
  return all('dungeon').filter(d => d.location === loc && dungeonAvailable(s, d));
}
/** NPCs who may join a delve: alive and Close Friend or better, or your own apprentice (mentor "hero"). */
export function eligibleCompanions(s: RunState): string[] {
  return Object.values(s.npcs).filter(n => n.alive
    && (n.mentor === 'hero' || tierIndex(relTierOf(relation(s, n.id).value)) >= tierIndex('close_friend'))).map(n => n.id);
}
/** Suggested supplies for a full clear (UI default). */
export function suggestedSupplies(d: DungeonDef): Record<Supply, number> {
  const rooms = d.floors * roomsPerFloor(d.tier);
  return {
    torches: rooms * (d.modifiers.includes('darkness') ? 2 : 1),
    food: d.modifiers.includes('cold') ? rooms : Math.ceil(rooms / 2),
    potions: 1 + Math.floor(d.tier / 2),
  };
}
export const supplyCost = (sup: Partial<Record<Supply, number>>, mult = 1) =>
  SUPPLIES.reduce((a, k) => a + Math.ceil((sup[k] ?? 0) * PRICES[k] * mult), 0);

// ---------------------------------------------------------------- capabilities used by modifiers
/** Any of the capabilities (via providers), or a fallback condition (e.g. an inventory item tag). */
export function hasAny(s: RunState, caps: Capability[], fallback?: Cond): boolean {
  if (requirementOptions(s, caps).length) return true;
  return fallback ? evalCond(s, fallback) : false;
}
export const LIGHT: Capability[] = [{ itemTag: 'light' }, { spellTag: 'light' }, { beastAbility: 'light' }];
const BREATH: Capability[] = [{ itemTag: 'breathing' }, { spellTag: 'purify' }, { beastAbility: 'purify' }, { potion: 'antidote' }];
const SWIM: Capability[] = [{ itemTag: 'swim' }, { spellTag: 'water_breathing' }, { beastAbility: 'swim' }];
const WARD_HEAT: Capability[] = [{ itemTag: 'fire_ward' }, { spellTag: 'cold' }, { beastAbility: 'frost' }];

// ---------------------------------------------------------------- start / end
/** Modifiers a repeatable lair can gain on a return visit. */
export const REPEAT_MODS: DungeonDef['modifiers'] = ['darkness', 'poison_air', 'beast_nest', 'cursed', 'cold', 'heat'];
/** Emptied for good: a `once` dungeon that has been cleared. */
export const exhausted = (s: RunState, d: DungeonDef) => d.reset === 'once' && (ds(s).clears[d.id] ?? 0) > 0;
export interface StartOpts { supplies?: Partial<Record<Supply, number>>; companions?: string[]; beasts?: string[]; scale?: number }
export function startDelve(s: RunState, d: DungeonDef, o: StartOpts = {}): Delve {
  const st = ds(s);
  const visit = st.visits[d.id] ?? 0;
  st.visits[d.id] = visit + 1;
  st.report = undefined;
  const floors = generateFloors(s, d, visit);
  // roadmap §6.14: a repeatable lair is never quite the same twice; each return adds one modifier (seeded per visit)
  const mods = [...d.modifiers];
  if (visit > 0 && d.reset === 'repeatable') {
    const extra = REPEAT_MODS.filter(m => !mods.includes(m));
    if (extra.length) mods.push(pick(fork({ rng: s.seed }, `${d.id}:repeat:${visit}`), extra));
  }
  const setFlags = ['in_dungeon', ...mods.map(m => `dungeon_mod:${m}`)];
  if (mods.includes('anti_magic')) setFlags.push('anti_magic');
  const mine = setFlags.filter(f => !s.flags[f]);
  for (const f of mine) s.flags[f] = true;
  s.flags[`dungeon:${d.id}`] = true;
  s.location = d.location;
  const delve: Delve = {
    dungeon: d.id, location: d.location, visit, floor: 0, room: 0, floors,
    carriedGold: 0, carried: [],
    supplies: { torches: o.supplies?.torches ?? 0, food: o.supplies?.food ?? 0, potions: o.supplies?.potions ?? 0 },
    party: { companions: [...(o.companions ?? [])], beasts: [...(o.beasts ?? [])] },
    modifiers: mods, setFlags: mine, lootN: {}, scale: o.scale ?? 1, startTurn: s.clock.turn, roomsSeen: 0,
    light: hasAny(s, LIGHT, { itemTag: 'light' }), seenKinds: floors.map(() => []),
  };
  st.delve = delve;
  st.deepest[d.id] = Math.max(st.deepest[d.id] ?? 0, 1);
  bump(s, 'delves');
  log(s, `You descend into ${d.name}.`, 'info');
  return delve;
}

/** Finish a delve: bank (all, part or nothing) of the carried loot, clear flags, record the report. */
export function endDelve(s: RunState, outcome: DelveOutcome, lose = 0, ctx: Ctx = newCtx({ source: 'dungeon' })) {
  const st = ds(s); const d = st.delve; if (!d) return;
  const def = find('dungeon', d.dungeon);
  const res = outcome === 'died' ? { banked: { gold: 0, bundles: 0 }, lost: { gold: d.carriedGold, bundles: d.carried.length } } : bank(s, d, lose, ctx);
  for (const f of d.setFlags) delete s.flags[f];
  st.delve = undefined;
  let firstClear: boolean | undefined;
  if (outcome === 'cleared' && def) {
    const prev = st.clears[def.id] ?? 0;
    st.clears[def.id] = prev + 1;
    bump(s, 'dungeonsCleared');
    if (prev === 0) {
      firstClear = true;
      s.stats.depth_legacy = (s.stats.depth_legacy ?? 0) + def.tier * 5;
      if (find('meter', 'fame')) applyEffect(s, { op: 'meter', id: 'fame', amount: def.tier * 4 }, ctx);
      if (def.firstClearFeat && REG.effects.has('feat')) applyEffect(s, { op: 'feat', id: def.firstClearFeat }, ctx);
      if (def.firstClear.length) applyEffects(s, def.firstClear, ctx);
      log(s, `First clear of ${def.name}!`, 'gold');
    }
  }
  if ((outcome === 'cleared' || outcome === 'extracted') && s.status === 'active')
    for (const c of d.party.companions) if (s.npcs[c]?.alive) applyEffect(s, { op: 'rel', npc: c, amount: 3 }, ctx);
  const name = def?.name ?? d.dungeon;
  const text = outcome === 'cleared' ? `You conquer ${name} and carry out your spoils.`
    : outcome === 'extracted' ? `You climb out of ${name} with what you carry.`
    : outcome === 'fled' ? `You flee ${name} in a panic, shedding loot as you run.`
    : `${name} claims you.`;
  st.report = { dungeon: d.dungeon, outcome, text, tone: outcome === 'fled' || outcome === 'died' ? 'bad' : 'good', ...res, firstClear, floorReached: d.floor + 1 };
  bump(s, `delve_${outcome}`);
  notable(s, 'battle', `${text} ${res.banked.gold} gold banked${res.banked.bundles ? `, ${res.banked.bundles} finds` : ''}${res.lost.gold || res.lost.bundles ? `; lost ${res.lost.gold} gold and ${res.lost.bundles} finds` : ''}${firstClear ? '. First clear!' : '.'}`, { tone: outcome === 'fled' || outcome === 'died' ? 'bad' : 'good' });
  if (s.status === 'active') log(s, `${text} (${res.banked.gold} gold banked${res.lost.gold || res.lost.bundles ? `, ${res.lost.gold} gold and ${res.lost.bundles} finds lost` : ''})`, st.report.tone);
}
/** Panic flight: lose 30–60% of carried loot and some sanity. */
export function panicFlight(s: RunState, ctx: Ctx, min = 30, max = 60) {
  applyEffect(s, { op: 'res', id: 'sanity', amount: -5 }, ctx);
  endDelve(s, 'fled', rint(s, min, max) / 100, ctx);
}
/** If the hero died, close the delve (all carried loot is lost). */
export function cleanupIfDead(s: RunState) { if (s.status === 'ended' && delveOf(s)) endDelve(s, 'died'); }
export function dismissReport(s: RunState) { if (!fightOpen(s)) ds(s).report = undefined; }

// ---------------------------------------------------------------- position helpers
export const atFloorEnd = (d: Delve) => !d.pending && d.room >= d.floors[d.floor].length;
export const isLastFloor = (d: Delve) => d.floor >= d.floors.length - 1;
/** Extraction is allowed at the entrance (before the first room) and between floors. */
export const canExtract = (d: Delve) => !d.pending && (atFloorEnd(d) || (d.floor === 0 && d.room === 0));

// ---------------------------------------------------------------- rooms
function roomUpkeep(s: RunState, d: Delve, ctx: Ctx) {
  const m = (x: string) => d.modifiers.includes(x);
  const res = (id: string, amount: number) => applyEffect(s, { op: 'res', id, amount }, ctx);
  const torchNeed = (m('darkness') ? 2 : 1) - (d.light ? 1 : 0);
  const foodNeed = m('cold') ? 1 : d.roomsSeen % 2 === 0 ? 1 : 0;
  if (torchNeed > 0) {
    if (d.supplies.torches >= torchNeed) d.supplies.torches -= torchNeed;
    else { d.supplies.torches = 0; ctx.notes.push('No light: you stumble through the dark.'); res('sanity', -5); res('health', -2); }
  }
  if (foodNeed > 0) {
    if (d.supplies.food >= foodNeed) d.supplies.food -= foodNeed;
    else { ctx.notes.push('No food: hunger gnaws at you.'); res('health', -5); res('sanity', -2); }
  }
  if (m('poison_air') && !hasAny(s, BREATH, { itemTag: 'breathing' })) { ctx.notes.push('The foul air burns your lungs.'); res('health', -3); }
  if (m('flooded') && !hasAny(s, SWIM, { itemTag: 'swim' })) { ctx.notes.push('You wade through freezing water.'); res('stamina', -4); }
  if (m('heat') && !hasAny(s, WARD_HEAT, { itemTag: 'fire_ward' })) { ctx.notes.push('The heat saps your strength.'); res('stamina', -3); }
  if (m('cursed')) { ctx.notes.push('A curse whispers at the edge of your mind.'); res('sanity', -2); }
}

/**
 * Monster ecology (roadmap §6.20): creatures that live in this kind of place are far likelier to be met here; those
 * with homes elsewhere rarely wander in. Rare variants carry a small `rarity` weight.
 */
export function habitatWeight(s: RunState, def: DungeonDef, e: { habitats: string[] }): number {
  if (!e.habitats.length) return 1;
  const here = [def.theme, ...def.roomTags, ...def.modifiers, find('location', def.location)?.region ?? ''];
  return e.habitats.some(h => here.includes(h)) ? 4 : 0.25;
}
/** Enemy for a combat room: boss = the dungeon's boss; else an Enemy near the tier/depth target level, by habitat. */
export function pickEnemy(s: RunState, def: DungeonDef, kind: string, floor: number): string | undefined {
  if (kind === 'boss') return def.boss;
  const frac = def.floors > 1 ? floor / (def.floors - 1) : 0;
  const target = def.tier * 3 - 2 + Math.round(frac * 2) + (kind === 'elite' ? 2 : 0);
  const pool = all('enemy').filter(e => e.roaming !== false && e.id !== def.boss && (kind === 'elite' || !e.named));
  if (!pool.length) return undefined;
  const dist = (l: number) => Math.abs(l - target);
  const near = pool.filter(e => dist(e.level) <= 2);
  const best = Math.min(...pool.map(e => dist(e.level)));
  const list = near.length ? near : pool.filter(e => dist(e.level) === best);
  return weighted(s, list, e => (kind === 'elite' && e.named ? 3 : 1) * habitatWeight(s, def, e) * e.rarity)?.id;
}
export function eventDecks(def: DungeonDef): string[] {
  return [`dungeon:${def.id}`, `dungeon:theme:${def.theme}`, ...def.roomTags.map(t => `dungeon:tag:${t}`)];
}

/** Reveal the next room on the current floor (descending first if at a floor end). Consumes supplies. */
export function advance(s: RunState): string {
  const d = delveOf(s); if (!d) throw new Error('not in a dungeon');
  if (d.pending) throw new Error('resolve the current room first');
  const def = find('dungeon', d.dungeon)!;
  if (atFloorEnd(d)) {
    if (isLastFloor(d)) throw new Error('dungeon already cleared');
    d.floor++; d.room = 0;
    const st = ds(s); st.deepest[def.id] = Math.max(st.deepest[def.id] ?? 0, d.floor + 1);
    s.stats.deepest_floor = Math.max(s.stats.deepest_floor ?? 0, d.floor + 1);
    log(s, `Floor ${d.floor + 1} of ${def.name}.`, 'info');
  }
  const id = d.floors[d.floor][d.room];
  d.room++;
  const ctx = newCtx({ source: `dungeon:${def.id}` });
  roomUpkeep(s, d, ctx);
  d.roomsSeen++;
  bump(s, 'dungeonRooms');
  const room = roomDef(id);
  const kind = room?.kind ?? 'combat';
  d.seenKinds[d.floor].push(kind);
  if (kind === 'event') {
    const ev = drawEvent(s, { only: eventDecks(def) });
    if (ev) { startEvent(s, ev); if (ctx.notes.length) log(s, ctx.notes.join(' '), 'bad'); return `event:${ev}`; }
  }
  d.pending = { room: id, kind, upkeep: ctx.notes };
  if (kind === 'combat' || kind === 'elite' || kind === 'boss') d.pending.enemy = pickEnemy(s, def, kind, d.floor);
  return id;
}

// ---------------------------------------------------------------- room view & choices
export interface RoomChoiceView {
  /** pass to chooseRoom: a content choice index (number) or a system choice id ("fight", "flee", "assign:<opt>", "buy:torches", "camp", "leave") */
  key: number | string; text: string; badge?: string; hint?: string; enabled: boolean; why?: string; system: boolean;
  odds?: ReturnType<typeof oddsView>; cost?: Choice['cost'];
}
export interface RoomView {
  id: string; kind: RoomDef['kind']; title: string; text: string; floor: number; floors: number;
  enemy?: { id: string; name: string; level: number };
  requirement?: { label: string; options: CapabilityOption[] };
  upkeep: string[]; choices: RoomChoiceView[]; result?: RoomResult;
}
const FIGHT_KINDS = new Set(['combat', 'elite', 'boss']);
const SKIPPABLE = new Set(['puzzle', 'treasure', 'shrine', 'secret', 'merchant', 'rest']);
const MERCHANT_MULT = 1.5;

function contentChoices(room: RoomDef) { return room.choices.map((c, i) => ({ c, i })).filter(x => !(x.c.id === 'solve' && room.requirement)); }

export function roomView(s: RunState): RoomView | undefined {
  cleanupIfDead(s);
  const d = delveOf(s); if (!d?.pending) return undefined;
  const p = d.pending;
  const room = roomDef(p.room)!;
  const def = find('dungeon', d.dungeon)!;
  const en = p.enemy ? find('enemy', p.enemy) : undefined;
  const ctx = newCtx();
  const v: RoomView = {
    id: room.id, kind: room.kind, title: room.title, text: room.text, floor: d.floor + 1, floors: d.floors.length,
    enemy: p.enemy ? { id: p.enemy, name: en?.name ?? p.enemy, level: en?.level ?? def.tier * 3 } : undefined,
    upkeep: p.upkeep, choices: [], result: p.result,
  };
  if (room.requirement) v.requirement = { label: room.requirement.label, options: requirementOptions(s, room.requirement.anyOf) };
  if (p.result) return v;
  const sysC = (key: string, text: string, enabled = true, why?: string, badge?: string) => v.choices.push({ key, text, enabled, why, badge, system: true });
  if (FIGHT_KINDS.has(room.kind)) {
    sysC('fight', `Fight ${v.enemy?.name ?? 'them'}`);
    sysC('flee', 'Flee in a panic (lose some carried loot)');
  }
  for (const { c, i } of contentChoices(room)) {
    if (c.show && !evalCond(s, c.show, ctx)) continue;
    let why: string | undefined;
    if (c.enable && !evalCond(s, c.enable, ctx)) why = c.hint ?? 'Requirements not met';
    else if (c.cost && !canAfford(s, c.cost, ctx)) why = 'Cannot afford';
    v.choices.push({ key: i, text: c.text, badge: c.badge, hint: c.hint, enabled: !why, why, odds: c.check ? oddsView(s, c.check) : undefined, cost: c.cost, system: false });
  }
  if (v.requirement) for (const o of v.requirement.options) sysC(`assign:${o.id}`, `Solve it with ${o.label}`, true, undefined, o.system);
  if (room.kind === 'merchant') for (const k of SUPPLIES) {
    const price = Math.ceil(PRICES[k] * MERCHANT_MULT);
    sysC(`buy:${k}`, `Buy 1 ${k === 'potions' ? 'potion' : k === 'torches' ? 'torch' : 'ration'} (${price} gold)`, s.gold >= price, s.gold >= price ? undefined : 'Cannot afford');
  }
  if (room.kind === 'rest') sysC('camp', 'Make camp (1 ration)', d.supplies.food >= 1, d.supplies.food >= 1 ? undefined : 'No food');
  if (SKIPPABLE.has(room.kind) || !v.choices.length) sysC('leave', 'Move on');
  return v;
}

function pickOutcome(s: RunState, list: Outcome[] | undefined, ctx: Ctx) {
  return weighted(s, (list ?? []).filter(o => evalCond(s, o.cond, ctx)), o => o.weight ?? 1);
}
/** Resolve a content choice exactly like the core event engine does. */
function resolveChoice(s: RunState, c: Choice, ctx: Ctx): RoomResult {
  if (c.fatigue) ctx.scale = noteActivity(s, c.fatigue);
  applyEffects(s, c.cost, ctx);
  let tier: CheckTier | undefined; let roll: RoomResult['roll']; let outcome: Outcome | undefined;
  if (Array.isArray(c.outcomes)) outcome = pickOutcome(s, c.outcomes, ctx);
  else {
    if (!c.check) throw new Error('tiered outcomes need a check');
    const r = rollCheck(s, c.check); tier = r.tier; roll = { die: r.die, bonus: r.bonus, dc: r.dc };
    const o = c.outcomes;
    const list = tier === 'crit' ? (o.crit ?? o.success) : tier === 'success' ? o.success : tier === 'partial' ? (o.partial ?? o.fail) : o.fail;
    outcome = pickOutcome(s, list, ctx) ?? pickOutcome(s, tier === 'crit' || tier === 'success' ? o.success : o.fail, ctx);
  }
  if (outcome) applyEffects(s, outcome.effects as Effect[], ctx);
  const good = tier ? tier === 'crit' || tier === 'success' : true;
  return { text: outcome?.text ?? '…', notes: ctx.notes, tone: tier ? (good ? 'good' : tier === 'partial' ? 'info' : 'bad') : 'info', tier, roll };
}

const FIGHT_FLAG = '_dg_fight';
const ROOM_LOOT: Record<string, number> = { combat: 1, elite: 2, boss: 3 };
/** Apply the fight's outcome once the combat op has reported it. */
function finishFight(s: RunState, d: Delve, outcome: string, ctx: Ctx): RoomResult {
  const p = d.pending!;
  const en = p.enemy ? find('enemy', p.enemy) : undefined;
  if (outcome === 'win') {
    lootOp(s, { table: '$dungeon', rolls: ROOM_LOOT[p.kind] ?? 1 }, ctx);
    // the enemy's own loot table is rolled by the combat system (via the `loot` op, so it is carried too)
    bump(s, 'dungeonFightsWon');
    return { text: `${en?.name ?? 'The foe'} falls.`, notes: ctx.notes, tone: 'good' };
  }
  if (outcome === 'fled' && s.status === 'active' && (s.res.health?.cur ?? 1) > 0) {
    const r: RoomResult = { text: `You break away from ${en?.name ?? 'the foe'} and run for the exit.`, notes: ctx.notes, tone: 'bad' };
    d.pending = { ...p, result: r };
    panicFlight(s, ctx, 30, 50);
    return r;
  }
  if ((s.res.health?.cur ?? 1) > 0 && s.status === 'active') {
    const r: RoomResult = { text: `Beaten by ${en?.name ?? 'the foe'}, you drag yourself out of the dungeon.`, notes: ctx.notes, tone: 'bad' };
    d.pending = { ...p, result: r };
    panicFlight(s, ctx, 40, 60);
    return r;
  }
  return { text: `${en?.name ?? 'The foe'} strikes you down.`, notes: ctx.notes, tone: 'bad' };
}
/** Fallback when no combat system is installed: a might/agility check against the enemy's level. */
function fallbackFight(s: RunState, d: Delve, ctx: Ctx): 'win' | 'lose' {
  const lvl = (d.pending?.enemy && find('enemy', d.pending.enemy)?.level) || 3;
  const r = rollCheck(s, { dc: 10 + lvl, using: [{ attr: 'might' }, { attr: 'agility' }] });
  if (r.tier === 'fail') applyEffect(s, { op: 'res', id: 'health', amount: -(4 + lvl) }, ctx);
  else if (r.tier === 'partial') applyEffect(s, { op: 'res', id: 'health', amount: -Math.ceil((4 + lvl) / 2) }, ctx);
  return r.tier === 'fail' ? 'lose' : 'win';
}

/** Choose a room option (see RoomChoiceView.key). Returns the result shown to the player. */
/** One room choice is one decision: the Activity Log reads what it changed (rewards, injuries, ranks), with the fight's own line attached. */
export function chooseRoom(s: RunState, key: number | string): RoomResult {
  if (fightOpen(s)) throw new Error('a fight is under way');
  return withActivity(s, { kind: 'room', id: 'delve' }, () => chooseRoomInner(s, key));
}
function chooseRoomInner(s: RunState, key: number | string): RoomResult {
  const d = delveOf(s); const p = d?.pending;
  if (!d || !p || p.result) throw new Error('no room awaiting a choice');
  const view = roomView(s)!;
  const cv = view.choices.find(c => c.key === key);
  if (!cv || !cv.enabled) throw new Error(`room choice ${key} is not available: ${cv?.why ?? 'hidden'}`);
  const room = roomDef(p.room)!;
  const def = find('dungeon', d.dungeon)!;
  const ctx = newCtx({ source: `dungeon:${def.id}` });
  let r: RoomResult | undefined;
  if (typeof key === 'number') r = resolveChoice(s, room.choices[key], ctx);
  else if (key === 'fight') {
    let outcome: string;
    if (REG.effects.has('combat')) {
      delete s.flags[FIGHT_FLAG];
      applyEffect(s, {
        op: 'combat', enemy: p.enemy ?? def.boss, context: `dungeon:${def.id}:${p.kind}`, deadly: p.kind !== 'combat',
        onWin: [{ op: 'flag', id: FIGHT_FLAG, value: 'win' }], onLose: [{ op: 'flag', id: FIGHT_FLAG, value: 'lose' }],
      }, ctx);
      const f = s.flags[FIGHT_FLAG]; delete s.flags[FIGHT_FLAG];
      // the combat op applies onWin / onLose; neither means the hero escaped ("fled")
      outcome = typeof f === 'string' ? f : 'fled';
    } else outcome = fallbackFight(s, d, ctx);
    r = finishFight(s, d, outcome, ctx);
  } else if (key === 'flee') {
    r = { text: 'You turn and run, dropping whatever slows you down.', notes: ctx.notes, tone: 'bad' };
    p.result = r;
    panicFlight(s, ctx);
  } else if (key.startsWith('assign:')) {
    const opt = key.slice(7);
    if (opt.startsWith('potion:') && REG.effects.has('potion')) applyEffect(s, { op: 'potion', id: opt.slice(7), qty: -1 }, ctx);
    const solve = room.choices.find(c => c.id === 'solve');
    if (solve) r = resolveChoice(s, solve, ctx);
    else { lootOp(s, { table: '$dungeon', rolls: 1 }, ctx); r = { text: 'The mechanism yields.', notes: ctx.notes, tone: 'good' }; }
    bump(s, 'puzzlesSolved');
  } else if (key.startsWith('buy:')) {
    const k = key.slice(4) as Supply;
    applyEffect(s, { op: 'gold', amount: -Math.ceil(PRICES[k] * MERCHANT_MULT) }, ctx);
    d.supplies[k]++;
    return { text: `Bought 1 ${k}.`, notes: ctx.notes, tone: 'info' }; // merchant room stays open
  } else if (key === 'camp') {
    d.supplies.food--;
    for (const [id, pct] of [['health', 0.25], ['stamina', 0.25]] as const) applyEffect(s, { op: 'res', id, amount: Math.round((s.res[id]?.max ?? 0) * pct) }, ctx);
    applyEffect(s, { op: 'res', id: 'sanity', amount: 8 }, ctx);
    r = { text: 'You rest by a small fire.', notes: ctx.notes, tone: 'good' };
  } else if (key === 'leave') r = { text: 'You move on.', notes: ctx.notes, tone: 'info' };
  r ??= { text: '…', notes: ctx.notes, tone: 'info' };
  const still = delveOf(s);
  if (still?.pending) { still.pending.result = r; bump(s, 'dungeonRoomsCleared'); }
  afterChange(s);
  cleanupIfDead(s);
  return r;
}

/** Dismiss the room result. Clears the dungeon if that was the boss room. */
export function closeRoom(s: RunState) {
  if (fightOpen(s)) return;
  const d = delveOf(s);
  if (!d?.pending?.result) return;
  d.pending = undefined;
  if (atFloorEnd(d) && isLastFloor(d)) endDelve(s, 'cleared');
}

// ---------------------------------------------------------------- supplies
export function useSupply(s: RunState, supply: Supply): string {
  const d = delveOf(s); if (!d) throw new Error('not in a dungeon');
  if (d.supplies[supply] <= 0) throw new Error(`no ${supply} left`);
  const ctx = newCtx({ source: 'dungeon' });
  if (supply === 'potions') applyEffect(s, { op: 'res', id: 'health', amount: Math.round((s.res.health?.max ?? 0) * 0.35) }, ctx);
  else if (supply === 'food') { applyEffect(s, { op: 'res', id: 'stamina', amount: Math.round((s.res.stamina?.max ?? 0) * 0.3) }, ctx); applyEffect(s, { op: 'res', id: 'sanity', amount: 4 }, ctx); }
  else throw new Error('torches are used automatically');
  d.supplies[supply]--;
  return ctx.notes.join(', ');
}

// ---------------------------------------------------------------- party
export function killCompanion(s: RunState, id: string) {
  const n = s.npcs[id]; const d = delveOf(s);
  if (n) n.alive = false;
  if (d) d.party.companions = d.party.companions.filter(c => c !== id);
  bump(s, 'companionsLost');
  log(s, `${n?.name ?? id} falls in the depths and does not rise.`, 'bad');
}

// ---------------------------------------------------------------- UI summary
export function delveView(s: RunState) {
  cleanupIfDead(s);
  const d = delveOf(s); if (!d) return undefined;
  const def = find('dungeon', d.dungeon)!;
  return {
    dungeon: { id: def.id, name: def.name, desc: def.desc, tier: def.tier, theme: def.theme, category: def.category, reset: def.reset, modifiers: d.modifiers },
    floor: d.floor + 1, floors: d.floors.length, room: d.room, roomsOnFloor: d.floors[d.floor].length,
    map: d.floors[d.floor].map((_, i) => d.seenKinds[d.floor][i] ?? '?'),
    carried: { gold: d.carriedGold, items: d.carried.map(describe) },
    supplies: { ...d.supplies }, light: d.light,
    party: d.party.companions.map(id => ({ id, name: s.npcs[id]?.name ?? id, alive: !!s.npcs[id]?.alive })), beasts: d.party.beasts,
    canExtract: canExtract(d), atFloorEnd: atFloorEnd(d), lastFloor: isLastFloor(d), roomPending: !!d.pending,
    clears: ds(s).clears[def.id] ?? 0,
  };
}
