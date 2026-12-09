/**
 * Pure round-based auto-battle. No RunState access: the caller supplies the fighters, the options (already
 * power-modified) and a `tryUse` hook (real fights pay costs / call providers there; estimates just say yes).
 */
import type { CombatOption } from '../../core/combat';
import { rand, type RngHolder } from '../../core/rng';
import * as B from './balance';

export interface Fighter {
  id: string; name: string; side: 'hero' | 'ally' | 'enemy';
  hp: number; maxHp: number; atk: number; def: number; spd: number;
  element?: string; abilities: string[]; system?: string;
  down: boolean; stun: number; shield: number; healCd: number;
}
export interface SimEnemy extends Fighter { level: number; weak: string[]; resist: string[] }
export interface SimOption extends CombatOption { eff: number; left: number }
export interface SimInput {
  hero: Fighter & { crit: number };
  allies: Fighter[];
  enemy: SimEnemy;
  options: SimOption[];
  deadly: boolean;
  autoFlee: boolean;
  /** damage multiplier for an incoming element (hero resistances via modifiers) */
  takenMult: (element: string | undefined) => number;
}
export interface SimHooks { tryUse: (o: SimOption) => boolean }
export interface SimOutcome {
  won: boolean; fled: boolean; rounds: number; used: string[]; alliesDown: string[];
  heroHp: number; enemyHp: number; koed: boolean; log: string[];
}

export function fighter(p: Partial<Fighter> & Pick<Fighter, 'id' | 'name' | 'side' | 'hp' | 'atk' | 'def' | 'spd'>): Fighter {
  return { maxHp: p.hp, abilities: [], down: false, stun: 0, shield: 0, healCd: 0, ...p };
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export function hit(r: RngHolder, atk: number, def: number): number {
  const a = Math.max(1, atk), d = Math.max(0, def);
  const v = (a * a) / (a + d) * (1 - B.DAMAGE_VARIANCE / 2 + rand(r) * B.DAMAGE_VARIANCE);
  return Math.max(1, v);
}
export function elementMult(enemy: { weak: string[]; resist: string[] }, element?: string, tags: string[] = []): number {
  const keys = [element, ...tags].filter((k): k is string => !!k && k !== 'none');
  if (keys.some(k => enemy.weak.includes(k))) return B.WEAK_MULT;
  if (keys.some(k => enemy.resist.includes(k))) return B.RESIST_MULT;
  return 1;
}
export function fleeChance(heroSpd: number, enemySpd: number, power: number, deadly: boolean): number {
  const p = clamp(B.FLEE_BASE + (heroSpd - enemySpd) / B.FLEE_SPD_SPREAD + power / 50, B.FLEE_MIN, B.FLEE_MAX);
  return deadly ? p * B.FLEE_DEADLY_MULT : p;
}
export function controlChance(power: number, enemyLevel: number): number {
  return clamp(B.CONTROL_BASE + (power - enemyLevel * 2) / B.CONTROL_SPREAD, B.CONTROL_MIN, B.CONTROL_MAX);
}

/** Damage that goes through a fighter's shield first. Returns damage actually taken by hp. */
function damage(f: Fighter, amount: number): number {
  let a = Math.round(amount);
  if (f.shield > 0) { const absorbed = Math.min(f.shield, a); f.shield -= absorbed; a -= absorbed; }
  f.hp = Math.max(0, f.hp - a);
  return a;
}

export function simulate(r: RngHolder, input: SimInput, hooks: SimHooks): SimOutcome {
  const { hero, enemy, allies, options } = input;
  const log: string[] = [];
  const used: string[] = [];
  const alliesDown: string[] = [];
  let fled = false, rounds = 0;
  const pct = () => hero.hp / Math.max(1, hero.maxHp);
  const ended = () => fled || hero.hp <= 0 || enemy.hp <= 0;
  const liveAllies = () => allies.filter(a => !a.down);

  const use = (o: SimOption): boolean => {
    if (o.left <= 0) return false;
    if (!hooks.tryUse(o)) { o.left = 0; return false; }
    o.left--; used.push(o.id);
    return true;
  };
  const bestOf = (kind: CombatOption['kind'], score: (o: SimOption) => number = o => o.eff) =>
    options.filter(o => o.kind === kind && o.left > 0).sort((a, b) => score(b) - score(a) || a.id.localeCompare(b.id));
  const tryKinds = (kind: CombatOption['kind'], score?: (o: SimOption) => number): SimOption | undefined => {
    for (const o of bestOf(kind, score)) if (use(o)) return o;
    return undefined;
  };

  const basicAttack = () => {
    let dmg = hit(r, hero.atk, enemy.def);
    const crit = rand(r) < hero.crit;
    if (crit) dmg *= B.CRIT_MULT;
    const d = damage(enemy, dmg);
    log.push(`${crit ? 'A critical blow! ' : ''}You strike ${enemy.name} for ${d}.`);
  };
  const attemptFlee = (power: number, name?: string) => {
    const p = fleeChance(hero.spd, enemy.spd, power, input.deadly);
    if (rand(r) < p) { fled = true; log.push(name ? `${name}: you break away and escape.` : 'You break away and escape.'); }
    else log.push(name ? `${name}: you try to escape, but ${enemy.name} cuts you off.` : `You try to escape, but ${enemy.name} cuts you off.`);
  };

  const heroTurn = (round: number) => {
    if (hero.stun > 0) { hero.stun--; log.push('You are reeling and lose your turn.'); return; }
    // 1. heal when low
    if (pct() < B.HEAL_BELOW_PCT) {
      const o = tryKinds('heal');
      if (o) { const before = hero.hp; hero.hp = Math.min(hero.maxHp, hero.hp + Math.round(o.eff * B.HEAL_PER_POWER)); log.push(`${o.name}: you recover ${hero.hp - before}.`); return; }
    }
    // 2. flee when losing
    if (pct() < B.AUTO_FLEE_BELOW_PCT) {
      const o = tryKinds('flee');
      if (o) { attemptFlee(o.eff, o.name); return; }
      if (input.autoFlee && !input.deadly) { attemptFlee(0); return; }
    }
    // 3. defend when hurt
    if (pct() < B.DEFEND_BELOW_PCT) {
      const o = tryKinds('defend');
      if (o) { hero.shield += Math.round(o.eff * B.SHIELD_PER_POWER); log.push(`${o.name}: you brace behind a ward of ${Math.round(o.eff * B.SHIELD_PER_POWER)}.`); return; }
    }
    // 4. buffs / summons / utility first
    for (const kind of ['buff', 'summon', 'utility'] as const) {
      const o = tryKinds(kind);
      if (!o) continue;
      if (kind === 'buff') { hero.atk += o.eff * B.BUFF_ATK_PER_POWER; hero.def += o.eff * B.BUFF_DEF_PER_POWER; log.push(`${o.name}: your power surges.`); }
      else if (kind === 'utility') { hero.atk += o.eff * B.UTILITY_ATK_PER_POWER; log.push(`${o.name}: you gain an edge.`); }
      else {
        const sm = fighter({ id: `summon:${o.id}:${round}`, name: o.name, side: 'ally', hp: Math.round(o.eff * B.SUMMON_HP_PER_POWER), atk: o.eff, def: o.eff / 3, spd: o.eff / 2, element: o.element, system: o.system });
        allies.push(sm); log.push(`${o.name}: a summoned ally joins the fight.`);
      }
      return;
    }
    // 5. control early (only while the enemy is free), then debuffs
    if (enemy.stun <= 0) {
      const o = tryKinds('control');
      if (o) {
        if (rand(r) < controlChance(o.eff, enemy.level)) { enemy.stun = Math.min(3, 1 + Math.floor(o.eff / 10)); log.push(`${o.name}: ${enemy.name} is held for ${enemy.stun} round(s).`); }
        else log.push(`${o.name}: ${enemy.name} shrugs it off.`);
        return;
      }
    }
    {
      const o = tryKinds('debuff');
      if (o) {
        enemy.atk = Math.max(1, enemy.atk - o.eff * B.DEBUFF_ATK_PER_POWER); enemy.def = Math.max(0, enemy.def - o.eff * B.DEBUFF_DEF_PER_POWER);
        log.push(`${o.name}: ${enemy.name} is weakened.`); return;
      }
    }
    // 6. attack options (best expected damage), else a basic attack
    const o = tryKinds('attack', x => x.eff * elementMult(enemy, x.element, x.tags));
    if (o) {
      const m = elementMult(enemy, o.element, o.tags);
      // ancient-and-modern combinations (roadmap §6.13) carry a mechanic no ordinary option has
      const mech = o.tags?.find(x => x.startsWith('mech:'))?.slice(5);
      let dmg = hit(r, hero.atk + o.eff, mech === 'pierce' ? 0 : enemy.def) * m;
      if (rand(r) < hero.crit) dmg *= B.CRIT_MULT;
      const d = damage(enemy, dmg);
      log.push(`${o.name} hits ${enemy.name} for ${d}${m > 1 ? ' (weak!)' : m < 1 ? ' (resisted)' : ''}${mech === 'pierce' ? ', through every guard' : ''}.`);
      if (mech === 'drain') { const g = Math.min(hero.maxHp - hero.hp, Math.round(d / 2)); hero.hp += g; log.push(`${o.name}: you drink ${g} of it back.`); }
      if (mech === 'echo' && enemy.hp > 0) log.push(`${o.name} strikes again, an echo of itself, for ${damage(enemy, d / 2)}.`);
      if (mech === 'bind' && enemy.stun <= 0) { enemy.stun = 1; log.push(`${o.name}: ${enemy.name} is bound in place.`); }
      if (mech === 'surge') { hero.atk += o.eff * B.BUFF_ATK_PER_POWER; log.push(`${o.name}: the power stays in your hands.`); }
      if (mech === 'ward') { hero.shield += Math.round(o.eff * B.SHIELD_PER_POWER / 2); log.push(`${o.name}: a ward forms behind the blow.`); }
      return;
    }
    basicAttack();
  };

  const allyTurn = (a: Fighter, round: number) => {
    if (a.stun > 0) { a.stun--; return; }
    if (a.abilities.includes('heal') && a.healCd <= 0 && pct() < 0.5) {
      const amt = Math.round(hero.maxHp * B.ALLY_HEAL_PCT);
      hero.hp = Math.min(hero.maxHp, hero.hp + amt); a.healCd = 3;
      log.push(`${a.name} tends your wounds (+${amt}).`); return;
    }
    a.healCd--;
    const m = elementMult(enemy, a.element);
    const d = damage(enemy, hit(r, a.atk, enemy.def) * m);
    log.push(`${a.name} hits ${enemy.name} for ${d}.`);
    if (a.abilities.includes('stun') && enemy.stun <= 0 && rand(r) < B.ALLY_STUN_CHANCE) { enemy.stun = 1; log.push(`${a.name} staggers ${enemy.name}.`); }
    void round;
  };

  const enemyTurn = () => {
    if (enemy.stun > 0) { enemy.stun--; log.push(`${enemy.name} is held and cannot act.`); return; }
    const standing = liveAllies();
    let target: Fighter = hero;
    if (standing.length && rand(r) < B.ALLY_TARGET_SHARE) target = standing[Math.floor(rand(r) * standing.length)];
    else {
      const guard = standing.find(a => a.abilities.includes('guard'));
      if (guard && rand(r) < B.ALLY_GUARD_INTERCEPT) { target = guard; log.push(`${guard.name} throws itself in the way.`); }
    }
    const mult = target === hero ? input.takenMult(enemy.element) : 1;
    const d = damage(target, hit(r, enemy.atk, target.def) * mult);
    log.push(`${enemy.name} hits ${target === hero ? 'you' : target.name} for ${d}.`);
    if (target !== hero && target.hp <= 0 && !target.down) { target.down = true; alliesDown.push(target.id); log.push(`${target.name} goes down!`); }
  };

  for (rounds = 1; rounds <= B.MAX_ROUNDS; rounds++) {
    const actors: { f: Fighter; init: number }[] = [hero, enemy, ...liveAllies()].map(f => ({ f, init: f.spd + rand(r) * 3 }));
    actors.sort((a, b) => b.init - a.init);
    for (const { f } of actors) {
      if (ended()) break;
      if (f.down || f.hp <= 0) continue;
      if (f === hero) heroTurn(rounds);
      else if (f === enemy) enemyTurn();
      else allyTurn(f, rounds);
    }
    if (ended()) break;
  }
  rounds = Math.min(rounds, B.MAX_ROUNDS);
  let won = enemy.hp <= 0 && hero.hp > 0;
  if (!won && !fled && hero.hp > 0 && enemy.hp > 0) {
    // time ran out: whoever is in better shape carries the day
    won = enemy.hp / enemy.maxHp < pct();
    log.push(won ? `${enemy.name} falters and gives up the fight.` : `Exhausted, you are driven off.`);
  }
  if (won) log.push(`${enemy.name} is defeated.`);
  else if (!fled && hero.hp <= 0) log.push('You fall.');
  return { won, fled, rounds, used, alliesDown, heroHp: hero.hp, enemyHp: enemy.hp, koed: hero.hp <= 0, log };
}
