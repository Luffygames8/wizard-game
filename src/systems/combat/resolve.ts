/**
 * Combat resolver (§3): hero stats, tactical options, plans, the `combat` op's resolution and its aftermath
 * (persisted damage, injuries, death, loot, Fame, provider hooks, combat log).
 */
import type { ContentOf, Effect } from '../../data/schemas';
export type EnemyDef = ContentOf<'enemy'>;
import { COMBAT, type CombatAlly, type CombatContext, type CombatOption, type CombatResult, type CombatStats } from '../../core/combat';
import { all, find, get } from '../../core/db';
import { REG, type Ctx } from '../../core/registry';
import { applyEffects, canAfford, newCtx } from '../../core/effects';
import { attr, modded, moddedExact, resMax } from '../../core/mods';
import { chance, fork, seedFromString, weighted } from '../../core/rng';
import { band } from '../../core/checks';
import { tracks } from '../../core/progress';
import { endRun } from '../../core/run';
import { notable } from '../../core/activity';
import { bump, log, sys, type RunState } from '../../core/state';
import { elementMult, fighter, hit, simulate, type Fighter, type SimEnemy, type SimInput, type SimOption } from './engine';
import * as B from './balance';
import { reportSettled } from '../../core/commands';
import { runFight, type FightOutcome } from './command/fight';

/** What a practice bout may still do to the story: marks and words. Anything that could be farmed is left out, inside branches too. */
const PRACTICE = ['flag', 'unflag', 'chain', 'log', 'rel'];
export function practiceOnly(effects: Effect[] | undefined): Effect[] | undefined {
  return effects?.flatMap((x): Effect[] => {
    const e = x as unknown as { op: string; then?: Effect[]; else?: Effect[]; options?: { effects: Effect[] }[] };
    if (e.op === 'if') return [{ ...e, then: practiceOnly(e.then) ?? [], else: practiceOnly(e.else) } as unknown as Effect];
    if (e.op === 'random') return [{ ...e, options: e.options!.map(o => ({ ...o, effects: practiceOnly(o.effects)! })) } as unknown as Effect];
    return PRACTICE.includes(e.op) && !(e.op === 'rel' && (x as { amount?: number }).amount! > 0) ? [x] : [];
  });
}
const BRACKET_LEVEL: Record<string, number> = { bronze: 2, silver: 4, gold: 6, champion: 8 };
const RARITY_LEVEL: Record<string, number> = { common: 1, uncommon: 2, rare: 4, epic: 6, mythic: 8, legendary: 9, primordial: 10 };
/**
 * Resolve any opponent id: an Enemy, or (fallback) an ArenaFighter or a Beast, so arena bouts and
 * beast pits can use the real resolver without duplicate enemy entries.
 */
export function enemyDef(id: string): EnemyDef {
  const e = find('enemy', id);
  if (e) return e;
  const f = find('arenaFighter', id);
  if (f) return { id: f.id, name: f.name, desc: f.desc, level: BRACKET_LEVEL[f.bracket] ?? 3, element: 'none', stats: f.stats, weak: [], resist: [], named: true, evil: f.honor < -30, habitats: [], behaviour: 'solitary', rarity: 1, roaming: false } as EnemyDef;
  const b = find('beast', id);
  if (b) return { id: b.id, name: b.name, desc: b.desc, level: RARITY_LEVEL[b.rarity] ?? 3, element: b.element, stats: b.stats, weak: [], resist: [], named: false, evil: false, habitats: [], behaviour: 'solitary', rarity: 1, roaming: false } as EnemyDef;
  return get('enemy', id); // throws a clear "missing enemy" error
}

// ---------------------------------------------------------------- private state
export interface CombatPlan { enemy: string; context?: string; chosen: string[]; autoFlee: boolean; turn: number }
export interface LastFight extends CombatResult {
  enemyName: string; turn: number; log: string[]; healthBefore: number; healthAfter: number;
  injury?: string; died?: boolean; swornAlly?: string; companions?: string[]; outcome: 'won' | 'lost' | 'fled';
}
export interface CombatSys { plan?: CombatPlan; last?: LastFight; history: { turn: number; enemy: string; outcome: 'won' | 'lost' | 'fled'; context?: string }[] }
export const csys = (s: RunState) => sys<CombatSys>(s, 'combat', () => ({ history: [] }));

// ---------------------------------------------------------------- hero stats
export interface HeroStats extends CombatStats { maxHp: number; ward: number; crit: number }
export function heroStats(s: RunState): HeroStats {
  const prov = { hp: 0, atk: 0, def: 0, spd: 0 };
  for (const p of COMBAT) {
    const st = p.stats?.(s);
    if (!st) continue;
    for (const k of ['hp', 'atk', 'def', 'spd'] as const) prov[k] += st[k] ?? 0;
  }
  const might = attr(s, 'might'), agi = attr(s, 'agility'), wil = attr(s, 'willpower'), luck = attr(s, 'luck');
  let atk = modded(s, 'combat:atk', B.HERO_ATK_BASE + might * B.HERO_ATK_PER_MIGHT + agi * B.HERO_ATK_PER_AGILITY + prov.atk);
  if ((s.res.stamina?.cur ?? 1) <= 0) atk *= B.EXHAUSTED_ATK_MULT;
  const def = modded(s, 'combat:def', B.HERO_DEF_BASE + might * B.HERO_DEF_PER_MIGHT + wil * B.HERO_DEF_PER_WILLPOWER + prov.def);
  const spd = modded(s, 'combat:spd', agi * B.HERO_SPD_PER_AGILITY + luck * B.HERO_SPD_PER_LUCK + prov.spd);
  const ward = Math.max(0, Math.round(modded(s, 'combat:hp', prov.hp)));
  const cur = s.res.health?.cur ?? 0;
  return {
    hp: cur + ward, maxHp: resMax(s, 'health') + ward, ward,
    atk: Math.max(1, round1(atk)), def: Math.max(0, round1(def)), spd: Math.max(0, round1(spd)),
    crit: B.HERO_CRIT_BASE + luck * B.HERO_CRIT_PER_LUCK,
  };
}
const round1 = (n: number) => Math.round(n * 10) / 10;

export function enemyStats(s: RunState, e: EnemyDef): CombatStats {
  const m = 1 + B.ASCENSION_ENEMY_MULT * (s.ascension ?? 0);
  return { hp: Math.round(e.stats.hp * m), atk: e.stats.atk * m, def: e.stats.def * m, spd: e.stats.spd };
}

/**
 * The hero's combat level: the highest enemy level (by the reference curve in balance.ts) the hero is
 * expected to beat at full health without options or allies.
 */
export function heroLevel(s: RunState, st: HeroStats = heroStats(s)): number {
  const avg = (a: number, d: number) => (a * a) / (a + d);
  let lvl = 0;
  for (let L = 1; L <= 60; L++) {
    const e = B.enemyStatsForLevel(L);
    const toKill = e.hp / avg(st.atk, e.def), toDie = st.maxHp / avg(e.atk, st.def);
    if (toKill <= toDie) lvl = L; else break;
  }
  return lvl;
}
export const tierOf = (level: number) => Math.max(1, Math.ceil(level / B.TIER_LEVELS));

// ---------------------------------------------------------------- options & allies
export interface OptionView extends CombatOption { eff: number; available: boolean; why?: string; provider: string }
function powerMult(s: RunState, o: CombatOption): number {
  let m = moddedExact(s, `combat:kind:${o.kind}`, 1) * moddedExact(s, `combat:system:${o.system}`, 1);
  for (const t of o.tags ?? []) m *= moddedExact(s, `combat:tag:${t}`, 1);
  return Math.max(0, m);
}
export function gatherOptions(s: RunState, c: CombatContext): OptionView[] {
  const seen = new Set<string>();
  const out: OptionView[] = [];
  for (const p of COMBAT) {
    for (const o of p.options?.(s, c) ?? []) {
      if (seen.has(o.id)) continue;
      seen.add(o.id);
      const eff = round1(o.power * powerMult(s, o));
      let why: string | undefined;
      if (eff <= 0) why = 'Your injuries make this impossible';
      else if (o.cost && !canAfford(s, o.cost)) why = 'Cannot afford';
      out.push({ ...o, eff, available: !why, why, provider: p.id });
    }
  }
  return out;
}
export function gatherAllies(s: RunState, c: CombatContext): CombatAlly[] {
  const seen = new Set<string>();
  const out: CombatAlly[] = [];
  for (const p of COMBAT) for (const a of p.allies?.(s, c) ?? []) if (!seen.has(a.id)) { seen.add(a.id); out.push(a); }
  return out;
}

/** Sworn Allies (relation ≥ SWORN_ALLY_MIN_REL) who are with you: relation tagged "present" or NPC at your location. */
export function presentSwornAllies(s: RunState): string[] {
  return Object.keys(s.relations).sort().filter(id => {
    const r = s.relations[id], n = s.npcs[id];
    return r.value >= B.SWORN_ALLY_MIN_REL && (!n || n.alive) && (r.tags.includes('present') || n?.location === s.location);
  });
}
export function npcAlly(s: RunState, id: string): CombatAlly {
  const n = s.npcs[id];
  const sk = Math.max(1, ...Object.values(n?.skills ?? {}).map(v => Number(v) || 0));
  const e = B.enemyStatsForLevel(sk);
  return { id: `npc:${id}`, name: n?.name ?? id, kind: 'companion', system: 'combat', stats: e, abilities: ['guard'] };
}

export function maxPicks(s: RunState): number {
  const best = Math.max(0, ...Object.values(tracks(s)).map(t => t.rank));
  const base = Math.min(B.PLAN_MAX_PICKS, B.PLAN_BASE_PICKS + Math.floor(best / B.PLAN_RANKS_PER_PICK));
  return Math.max(1, Math.round(moddedExact(s, 'combat:picks', base)));
}

/** Sensible picks: a heal, the best attack (counting weaknesses), a control, a buff, then the rest. Never flee. */
export function autoPlan(options: OptionView[], enemy: { weak: string[]; resist: string[] }, n: number): string[] {
  const avail = options.filter(o => o.available);
  const best = (kind: CombatOption['kind']) => avail.filter(o => o.kind === kind)
    .sort((a, b) => b.eff * (kind === 'attack' ? elementMult(enemy, b.element, b.tags) : 1) - a.eff * (kind === 'attack' ? elementMult(enemy, a.element, a.tags) : 1) || a.id.localeCompare(b.id));
  const order = ['heal', 'attack', 'control', 'buff', 'defend', 'debuff', 'summon', 'attack', 'utility'] as const;
  const picked: string[] = [];
  for (const k of order) {
    if (picked.length >= n) break;
    const o = best(k).find(x => !picked.includes(x.id));
    if (o) picked.push(o.id);
  }
  return picked;
}

// ---------------------------------------------------------------- building a fight
interface Built { input: SimInput; options: OptionView[]; hero: HeroStats; enemy: EnemyDef }
function build(s: RunState, enemyDef: EnemyDef, c: CombatContext, chosen: string[], autoFlee: boolean, extraAllies: CombatAlly[] = []): Built {
  const hero = heroStats(s);
  const options = gatherOptions(s, c);
  const es = enemyStats(s, enemyDef);
  const enemy: SimEnemy = {
    ...fighter({ id: enemyDef.id, name: enemyDef.name, side: 'enemy', hp: es.hp, atk: es.atk, def: es.def, spd: es.spd, element: enemyDef.element }),
    level: enemyDef.level, weak: enemyDef.weak, resist: enemyDef.resist,
  };
  const allies: Fighter[] = [...gatherAllies(s, c), ...extraAllies].map(a => fighter({
    id: a.id, name: a.name, side: 'ally', hp: a.stats.hp, atk: a.stats.atk, def: a.stats.def, spd: a.stats.spd, element: a.element, abilities: a.abilities, system: a.system,
  }));
  const simOpts: SimOption[] = options.filter(o => o.available && chosen.includes(o.id)).map(o => ({ ...o, left: o.uses ?? 1 }));
  const input: SimInput = {
    hero: { ...fighter({ id: 'hero', name: s.hero.name, side: 'hero', hp: hero.hp, atk: hero.atk, def: hero.def, spd: hero.spd }), maxHp: hero.maxHp, crit: hero.crit },
    allies, enemy, options: simOpts, deadly: !!c.deadly, autoFlee,
    takenMult: el => (el && el !== 'none' ? Math.max(0, moddedExact(s, `combat:taken:${el}`, 1)) : 1),
  };
  return { input, options, hero, enemy: enemyDef };
}
function clone(i: SimInput): SimInput {
  return { ...i, hero: { ...i.hero }, enemy: { ...i.enemy }, allies: i.allies.map(a => ({ ...a })), options: i.options.map(o => ({ ...o })) };
}

// ---------------------------------------------------------------- estimate & prepared view (pure)
export interface Estimate { pWin: number; band: string; exact: boolean; text: string }
export function estimate(s: RunState, enemyId: string, chosen: string[], context?: string, deadly = false, autoFlee = true): Estimate {
  const c: CombatContext = { enemy: enemyId, context, deadly, chosen };
  const b = build(s, enemyDef(enemyId), c, chosen, autoFlee);
  let wins = 0;
  for (let i = 0; i < B.ESTIMATE_SAMPLES; i++) {
    const out = simulate(fork(s, `combat:est:${enemyId}:${i}`), clone(b.input), { tryUse: () => true });
    if (out.won) wins++;
  }
  const pWin = wins / B.ESTIMATE_SAMPLES;
  const exact = REG.oddsRevealers.some(r => r(s, { dc: 0, using: [{ attr: 'luck' }], label: 'combat' }) === 'exact');
  const bd = band(pWin);
  return { pWin, band: bd, exact, text: exact ? `${Math.round(pWin * 100)}%` : bd };
}

export interface CombatView {
  enemy: { id: string; name: string; desc: string; level: number; tier: number; element: string; weak: string[]; resist: string[]; named: boolean; evil: boolean; stats: CombatStats };
  hero: HeroStats & { level: number; tier: number };
  options: OptionView[]; allies: CombatAlly[]; maxPicks: number; autoPlan: string[];
  deadly: boolean; context?: string; estimate: Estimate; injuries: string[];
}
/** UI entry point (pure: never advances the run RNG or changes state other than lazily creating s.sys.combat). */
export function prepareCombat(s: RunState, enemyId: string, context?: string, deadly = false): CombatView {
  const e = enemyDef(enemyId);
  const c: CombatContext = { enemy: enemyId, context, deadly, chosen: [] };
  const options = gatherOptions(s, c);
  const n = maxPicks(s);
  const plan = autoPlan(options, e, n);
  const hero = heroStats(s);
  const lvl = heroLevel(s, hero);
  return {
    enemy: { id: e.id, name: e.name, desc: e.desc, level: e.level, tier: tierOf(e.level), element: e.element, weak: e.weak, resist: e.resist, named: e.named, evil: e.evil, stats: enemyStats(s, e) },
    hero: { ...hero, level: lvl, tier: tierOf(lvl) },
    options, allies: gatherAllies(s, c), maxPicks: n, autoPlan: plan, deadly, context,
    estimate: estimate(s, enemyId, plan, context, deadly), injuries: [...s.injuries],
  };
}

/** Store the player's tactical picks for the next `combat` against this enemy/context this season. */
export function setPlan(s: RunState, enemyId: string, chosen: string[], opts: { context?: string; autoFlee?: boolean; deadly?: boolean } = {}): { ok: boolean; why?: string } {
  try { enemyDef(enemyId); } catch { return { ok: false, why: `unknown enemy ${enemyId}` }; }
  const uniq = [...new Set(chosen)];
  const n = maxPicks(s);
  if (uniq.length > n) return { ok: false, why: `You can prepare at most ${n} tactics` };
  const opts2 = gatherOptions(s, { enemy: enemyId, context: opts.context, deadly: opts.deadly, chosen: uniq });
  for (const id of uniq) {
    const o = opts2.find(x => x.id === id);
    if (!o) return { ok: false, why: `unknown option ${id}` };
    if (!o.available) return { ok: false, why: `${o.name}: ${o.why}` };
  }
  csys(s).plan = { enemy: enemyId, context: opts.context, chosen: uniq, autoFlee: opts.autoFlee ?? true, turn: s.clock.turn };
  return { ok: true };
}
export function clearPlan(s: RunState) { delete csys(s).plan; }

// ---------------------------------------------------------------- injuries
/** Which injuries a fight tends to leave, by enemy element. Ids missing from content are skipped. */
export const INJURY_WEIGHTS: Record<string, Record<string, number>> = {
  physical: { broken_leg: 3, cracked_ribs: 4, lost_eye: 1, shattered_hand: 2, torn_shoulder: 3, deep_scar: 3, lost_fingers: 1, concussion: 2 },
  fire: { burn_scars: 6 }, lightning: { burn_scars: 3, nightmares: 1 }, ice: { frostbitten_fingers: 6 }, water: { ruined_lungs: 2 },
  air: { ruined_lungs: 3 }, nature: { poisoned_blood: 4 }, blood: { poisoned_blood: 3, cursed_arm: 1 },
  shadow: { spirit_scar: 3, nightmares: 3 }, void: { spirit_scar: 4, nightmares: 2 }, death: { withered_arm: 4, spirit_scar: 2 },
  mind: { nightmares: 5, concussion: 2 }, spirit: { spirit_scar: 4 }, evil: { cursed_arm: 3, nightmares: 1 },
};
export function rollInjury(s: RunState, e: EnemyDef): string | undefined {
  const w: Record<string, number> = { ...INJURY_WEIGHTS.physical };
  const add = (m?: Record<string, number>) => { for (const [k, v] of Object.entries(m ?? {})) w[k] = (w[k] ?? 0) + v; };
  add(INJURY_WEIGHTS[e.element]);
  if (e.evil) add(INJURY_WEIGHTS.evil);
  let pool = Object.keys(w).filter(id => find('injury', id) && !s.injuries.includes(id));
  if (!pool.length) { pool = all('injury').map(i => i.id).filter(id => !s.injuries.includes(id)).sort(); for (const id of pool) w[id] ??= 1; }
  return weighted(s, pool, id => w[id]);
}

// ---------------------------------------------------------------- the `combat` op
export interface CombatEffect { op: 'combat'; enemy: string; context?: string; onWin?: Effect[]; onLose?: Effect[]; deadly?: boolean }

export function runCombat(s: RunState, eff: CombatEffect, ctx: Ctx): LastFight {
  const e = enemyDef(eff.enemy);
  const st = csys(s);
  let deadly = !!eff.deadly;
  const lines: string[] = [];
  const extra: CombatAlly[] = [];
  let swornAlly: string | undefined;

  // assassination: a present Sworn Ally fights beside you and may turn the ambush survivable
  if (eff.context === 'assassination') {
    const sworn = presentSwornAllies(s)[0];
    if (sworn) {
      swornAlly = sworn;
      extra.push(npcAlly(s, sworn));
      lines.push(`${s.npcs[sworn]?.name ?? sworn} is at your side when the blades come out.`);
      if (deadly && chance(s, B.SWORN_SAVE_CHANCE)) { deadly = false; lines.push('They shout a warning in time: this will not be a quiet killing.'); }
    }
  }

  // lives made for command combat fight round by round; older lives keep the resolver they were made with
  const command = !!s.flags['combat:command'];
  const training = command && s.hero.ageSeasons < 64;
  if (training) deadly = false;   // no child dies in a fight

  // tactical plan: the stored one if it matches, else an auto plan
  const plan = st.plan;
  const c0: CombatContext = { enemy: e.id, context: eff.context, deadly, chosen: [], all: command };
  const opts0 = gatherOptions(s, c0);
  let chosen: string[]; let autoFlee = true;
  if (command) chosen = [];
  else if (plan && plan.enemy === e.id && (plan.context ?? undefined) === (eff.context ?? undefined) && plan.turn === s.clock.turn) {
    chosen = plan.chosen.filter(id => opts0.some(o => o.id === id && o.available)); autoFlee = plan.autoFlee;
    lines.push('You fight as you planned.');
  } else chosen = autoPlan(opts0, e, maxPicks(s));
  delete st.plan;

  const c: CombatContext = { ...c0, chosen };
  const b = build(s, e, c, chosen, autoFlee, extra);
  const healthBefore = s.res.health?.cur ?? 0;
  const startHp = b.input.hero.hp;
  lines.push(`${e.name} (level ${e.level}) stands against you${deadly ? ' — this is to the death' : ''}.`);

  const tryUse = (o: SimOption) => {
    if (s.status !== 'active') return false;
    if (o.cost && !canAfford(s, o.cost, ctx)) return false;
    applyEffects(s, o.cost, ctx);
    const prov = b.options.find(x => x.id === o.id)?.provider;
    COMBAT.find(p => p.id === prov)?.onUse?.(s, o.id, ctx);
    if (o.tags?.includes('dark') && s.res.corruption) {
      applyEffects(s, [{ op: 'res', id: 'corruption', amount: B.CORRUPTION_DARK_USE + (e.evil ? B.CORRUPTION_DARK_VS_EVIL : 0) }], ctx);
    }
    return true;
  };
  const es = b.input.enemy;
  const fought: FightOutcome | undefined = command ? runFight({
    s, enemy: e, context: c, hero: b.hero, foe: { hp: es.hp, atk: es.atk, def: es.def, spd: es.spd }, allies: [...gatherAllies(s, c), ...extra],
    options: b.options, training, ambush: eff.context === 'assassination' && !swornAlly, intro: lines,
  }) : undefined;
  const out = fought ?? simulate(s, b.input, { tryUse });
  // however the fight was played, the life's own stream is where it was: what follows draws from a stream of this fight's own
  const streamAt = s.rng;
  if (fought) {
    s.rng = seedFromString(`${s.seed}:settle:${s.stats.fights ?? 0}:${e.id}`);
    lines.length = 0; lines.push(...fought.log);
    for (const id of ['mana', 'vigor'] as const) { const r = s.res[id]; if (r && fought.pool[id]) r.cur = Math.max(0, Math.min(resMax(s, id), r.cur + fought.pool[id])); }
    const practised = new Set<string>();
    for (const u of fought.uses) {
      if (u.p.extra.length) applyEffects(s, u.p.extra, ctx);
      // practice bouts teach nothing that could be farmed
      if (!training && u.p.provider) COMBAT.find(x => x.id === u.p.provider)?.onUse?.(s, u.p.id, ctx, u.nth);
      if (!training && u.p.source === 'catalogue') {
        const craft = `${u.p.move.discipline}:${u.p.move.school ?? ''}`;
        if (!practised.has(craft)) { practised.add(craft); for (const x of COMBAT) x.practise?.(s, { discipline: u.p.move.discipline, school: u.p.move.school }, ctx); }
      }
      if (u.p.dark && s.res.corruption) applyEffects(s, [{ op: 'res', id: 'corruption', amount: B.CORRUPTION_DARK_USE + (e.evil ? B.CORRUPTION_DARK_VS_EVIL : 0) }], ctx);
    }
  } else lines.push(...out.log);

  // ---- aftermath: persist damage (ward absorbs first), drains
  const ward = b.hero.ward;
  let delta = out.heroHp - startHp;
  if (delta < 0) delta = Math.min(0, delta + ward);
  const hRes = s.res.health;
  if (hRes) hRes.cur = Math.max(0, Math.min(resMax(s, 'health'), hRes.cur + delta));
  const drain: Effect[] = [{ op: 'res', id: 'stamina', amount: -Math.min(B.STAMINA_MAX_DRAIN, out.rounds * B.STAMINA_PER_ROUND) }];
  if (e.evil) drain.push({ op: 'res', id: 'sanity', amount: -B.SANITY_EVIL });
  for (const d of drain) if (s.res[(d as { id: string }).id]) {
    const r = s.res[(d as { id: string }).id];
    r.cur = Math.max(0, r.cur + (d as { amount: number }).amount);
  }

  const outcome: LastFight['outcome'] = out.won ? 'won' : out.fled ? 'fled' : 'lost';
  let injury: string | undefined; let died = false;
  const pctLeft = (hRes?.cur ?? 0) / Math.max(1, resMax(s, 'health'));
  let injuryChance = 0;
  if (outcome === 'lost') {
    if (deadly && out.koed) {
      const ward2 = s.flags.death_ward;
      if (ward2) {
        if (typeof ward2 === 'number' && ward2 > 1) s.flags.death_ward = ward2 - 1; else delete s.flags.death_ward;
        if (hRes) hRes.cur = 1;
        lines.push('Something holds your soul to your body. You live, barely.');
        injuryChance = B.INJURY_CHANCE_DEADLY_SURVIVE;
      } else died = true;
    } else {
      if (hRes && (out.koed || hRes.cur <= 0)) hRes.cur = Math.max(1, Math.round(resMax(s, 'health') * B.LOSS_HEALTH_PCT), hRes.cur);
      injuryChance = out.koed ? B.INJURY_CHANCE_KO : B.INJURY_CHANCE_LOSS;
      if (out.koed) lines.push('You wake later, battered, your foe long gone.');
    }
  } else if (pctLeft < 0.2) injuryChance = B.INJURY_CHANCE_CLOSE_WIN;
  if (eff.context === 'spar') injuryChance = 0;   // padded sticks, and someone watching
  if (!died && injuryChance > 0 && chance(s, injuryChance)) {
    injury = rollInjury(s, e);
    if (injury) { applyEffects(s, [{ op: 'injury', id: injury }], ctx); lines.push(`You carry a lasting wound: ${find('injury', injury)?.name ?? injury}.`); }
  }

  // ---- stats & flags
  bump(s, 'fights');
  if (training) { /* counted as a bout and nothing more */ }
  else if (outcome === 'won') { bump(s, 'combat_wins'); bump(s, 'kills'); if (e.named) bump(s, 'named_kills'); }
  else if (outcome === 'fled') bump(s, 'combat_flees');
  else bump(s, 'combat_losses');
  if (deadly) bump(s, 'deadly_fights');
  if (!training) { s.flags['combat:last'] = outcome; s.flags['combat:last_enemy'] = e.id; }

  const damageTaken = Math.max(0, healthBefore - (hRes?.cur ?? 0));
  const result: CombatResult = {
    won: out.won, fled: out.fled, rounds: out.rounds, context: eff.context, enemy: e.id,
    usedOptions: out.used, alliesDown: out.alliesDown.filter(id => !id.startsWith('summon:')), damageTaken, deadly,
  };
  const last: LastFight = {
    ...result, enemyName: e.name, turn: s.clock.turn, log: lines, healthBefore, healthAfter: died ? 0 : hRes?.cur ?? 0,
    injury, died, swornAlly, outcome,
  };
  st.last = last;
  st.history.unshift({ turn: s.clock.turn, enemy: e.id, outcome, context: eff.context });
  if (st.history.length > 20) st.history.length = 20;

  // ---- provider hooks, rewards, consequences
  const before = ctx.notes.length;
  if (!training) for (const p of COMBAT) p.after?.(s, result, ctx);
  // what became of a companion is part of the result the player reads
  if (command && result.alliesDown.length) {
    // said from what is true now, whichever system kept the companion: the dead are never reported as recovering
    const dead = result.alliesDown.map(a => s.npcs[a.slice(a.indexOf(':') + 1)]).filter(n => n && !n.alive).map(n => `${n.name} has died.`);
    const said = [...dead, ...ctx.notes.slice(before).filter(n => / is hurt| dies| died/.test(n))];
    last.companions = said.length ? said : ['Your companion went down, and will recover.'];
  }
  if (outcome === 'won') {
    if (!training && e.loot && REG.effects.has('loot')) applyEffects(s, [{ op: 'loot', table: e.loot }], ctx);
    if (!training && e.named && find('meter', 'fame')) applyEffects(s, [{ op: 'meter', id: 'fame', amount: B.FAME_NAMED_BASE + B.FAME_NAMED_PER_LEVEL * e.level }], ctx);
    applyEffects(s, training ? practiceOnly(eff.onWin) : eff.onWin, ctx);
    ctx.notes.push(`Defeated ${e.name}`);
    notable(s, 'battle', `Defeated ${e.name}.`, { tone: 'good', imp: 1, attach: true });
  } else if (outcome === 'lost') {
    applyEffects(s, eff.onLose, ctx);
    // a non-deadly defeat never kills: content often adds "hurt" on top of the defeat, which already left you at 10%
    if (!deadly && hRes && hRes.cur <= 0) hRes.cur = 1;
    ctx.notes.push(`Lost to ${e.name}`);
    notable(s, 'battle', `Lost to ${e.name}.`, { tone: 'bad', attach: true });
  } else { ctx.notes.push(`Escaped from ${e.name}`); notable(s, 'battle', `Escaped from ${e.name}.`, { tone: 'info', imp: 1, attach: true }); }
  if (died) {
    if (hRes) hRes.cur = 0;
    endRun(s, 'loss', 'death', `${s.hero.name} was slain by ${e.name}${eff.context === 'assassination' ? ' in an assassin\'s ambush' : ''}.`);
  }
  log(s, outcome === 'won' ? `You defeated ${e.name}.` : outcome === 'fled' ? `You escaped from ${e.name}.` : died ? `${e.name} killed you.` : `${e.name} beat you.`, outcome === 'won' ? 'good' : 'bad');
  if (command) { s.rng = streamAt; reportSettled(s, last); }
  return last;
}

// ---------------------------------------------------------------- assassination helper
/** Effect pattern for an assassination attempt: a deadly ambush in which present Sworn Allies may intervene. */
export function assassinationEffect(enemy: string, opts: { onWin?: Effect[]; onLose?: Effect[] } = {}): Effect {
  return { op: 'combat', enemy, context: 'assassination', deadly: true, ...opts } as Effect;
}
export function assassinate(s: RunState, enemy: string, ctx: Ctx = newCtx({ source: 'assassination' })) {
  applyEffects(s, [assassinationEffect(enemy)], ctx);
  return csys(s).last;
}

// ---------------------------------------------------------------- injuries: treatment
/**
 * Injury.cure syntax: ";"-separated requirements, all needed.
 *   service:<id>  current location offers it      gold:<n>   pay n gold
 *   item:<id>     consume one item                 itemTag:<tag>  consume one item with that tag
 *   flag:<id>     a run flag is set
 */
export interface CureReq { kind: 'service' | 'gold' | 'item' | 'itemTag' | 'flag'; value: string }
export function parseCure(cure: string | undefined): CureReq[] | null {
  if (!cure) return null;
  const out: CureReq[] = [];
  for (const part of cure.split(';').map(x => x.trim()).filter(Boolean)) {
    const i = part.indexOf(':');
    const kind = part.slice(0, i) as CureReq['kind'];
    if (i < 0 || !['service', 'gold', 'item', 'itemTag', 'flag'].includes(kind)) return null;
    out.push({ kind, value: part.slice(i + 1) });
  }
  return out;
}
function tagItem(s: RunState, tag: string) {
  return s.inventory.find(st => st.qty > 0 && find('item', st.id)?.tags.includes(tag));
}
export function canTreat(s: RunState, injuryId: string): true | string {
  if (!s.injuries.includes(injuryId)) return 'You do not have that injury';
  const def = find('injury', injuryId);
  const reqs = parseCure(def?.cure);
  if (!reqs) return 'No known cure';
  const loc = find('location', s.location);
  for (const r of reqs) {
    if (r.kind === 'service' && !loc?.services.some(x => x === r.value || x.startsWith(`${r.value}:`))) return `Needs a ${r.value}`;
    if (r.kind === 'gold' && s.gold < Number(r.value)) return `Needs ${r.value} gold`;
    if (r.kind === 'item' && !s.inventory.some(i => i.id === r.value && i.qty > 0)) return `Needs ${find('item', r.value)?.name ?? r.value}`;
    if (r.kind === 'itemTag' && !tagItem(s, r.value)) return `Needs something with ${r.value}`;
    if (r.kind === 'flag' && !s.flags[r.value]) return 'Not available yet';
  }
  return true;
}
export function treatInjury(s: RunState, injuryId: string, ctx: Ctx): boolean {
  if (canTreat(s, injuryId) !== true) return false;
  for (const r of parseCure(find('injury', injuryId)?.cure)!) {
    if (r.kind === 'gold') applyEffects(s, [{ op: 'gold', amount: -Number(r.value) }], ctx);
    if (r.kind === 'item') applyEffects(s, [{ op: 'item', id: r.value, qty: -1 }], ctx);
    if (r.kind === 'itemTag') applyEffects(s, [{ op: 'item', id: tagItem(s, r.value)!.id, qty: -1 }], ctx);
  }
  applyEffects(s, [{ op: 'cure', id: injuryId }], ctx);
  bump(s, 'injuries_treated');
  return true;
}
