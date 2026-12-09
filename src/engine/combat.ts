import type { CombatState, GameState, SpellDef } from './types';
import { ENEMY } from '../data/enemies';
import { AFF, AFFINITIES } from '../data/affinities';
import { ITEM } from '../data/items';
import { CREATURE } from '../data/creatures';
import { rand, chance } from './rng';
import {
  stat, affLevel, affBonusPct, affStatus, maxHp, maxMana, gainXp, rollLoot, log, hasSpecial, hasTrait, removeItem,
  clampVitals, practice,
} from './core';
import { rint } from './rng';
import { passDays } from './world';
import { onWinHook } from './adventure';
import { syncMode } from './foundations';

export function startCombat(s: GameState, enemyId: string, context: CombatState['context'], pay?: number, morality?: number) {
  const e = ENEMY[enemyId];
  // Mild scaling so old foes stay relevant, plus tougher foes in harsher places.
  const lvlGap = Math.max(0, s.player.level - e.level);
  const f = 1 + lvlGap * 0.05;
  const emax = Math.round(e.hp * f);
  s.combat = {
    enemy: enemyId, name: e.name, ehp: emax, emax, eatk: Math.round(e.atk * f), edef: Math.round(e.def * f),
    log: [`A ${e.name} appears! ${e.desc}`], shield: 0, stunned: 0, dot: 0, dotTurns: 0, context, pay, turn: 0, morality,
  };
  if (s.player.lineage === 'hawk') s.combat.log.push('Hawk eye: you strike first.');
  syncMode(s);
}

export interface SpellOption { aff: string; spell: SpellDef; usable: boolean }
export function availableSpells(s: GameState): SpellOption[] {
  const out: SpellOption[] = [];
  for (const a of AFFINITIES) {
    const lvl = affLevel(s, a.id);
    const st = affStatus(s, a.id);
    if (lvl < 1 || (st === 'locked' && lvl < 5)) continue;
    for (const sp of a.spells) if (lvl >= sp.minLevel) out.push({ aff: a.id, spell: sp, usable: s.player.mana >= sp.mana });
  }
  return out.sort((x, y) => affLevel(s, y.aff) - affLevel(s, x.aff));
}

function companionHit(s: GameState, c: CombatState) {
  const cr = s.creatures.find(x => x.id === s.activeCreature);
  if (cr) {
    const def = CREATURE[cr.creature];
    const enemy = ENEMY[c.enemy];
    let dmg = Math.round(def.power * (cr.stage + 1) * (0.8 + rand(s) * 0.4) * (1 + cr.bond / 150));
    if (enemy.weak.includes(def.affinity)) dmg = Math.round(dmg * 1.5);
    if (enemy.resist.includes(def.affinity)) dmg = Math.round(dmg * 0.5);
    dmg = Math.max(1, dmg - Math.floor(c.edef / 2));
    c.ehp -= dmg;
    c.log.push(`${cr.name} the ${def.stages[cr.stage]} strikes for ${dmg}!`);
  }
  if (s.apprentices.length && c.context !== 'duel') {
    let dmg = 0;
    for (const id of s.apprentices) dmg += Math.round((s.npcs[id]?.skill ?? 0) / 6);
    if (s.player.lineage === 'wolf') dmg = Math.round(dmg * 1.3);
    if (dmg > 0) { c.ehp -= dmg; c.log.push(`Your apprentices add ${dmg} damage.`); }
  }
}

function enemyTurn(s: GameState, c: CombatState) {
  const e = ENEMY[c.enemy];
  if (c.dotTurns > 0 && c.ehp > 0) {
    c.ehp -= c.dot; c.dotTurns--;
    c.log.push(`Lingering magic burns the ${e.name} for ${c.dot}.`);
  }
  if (c.ehp <= 0) return;
  if (c.stunned > 0) { c.stunned--; c.log.push(`The ${e.name} is stunned!`); return; }
  let dmg = Math.round(c.eatk * (0.8 + rand(s) * 0.4));
  if (s.player.race === 'vampire' && e.affinity === 'light') dmg = Math.round(dmg * 1.5);
  // dodge
  if (chance(s, stat(s, 'agility') * 0.012 + (s.player.lineage === 'cat' ? 0.05 : 0))) { c.log.push(`You dodge the ${e.name}'s attack!`); return; }
  dmg = Math.max(1, dmg - Math.floor(stat(s, 'willpower') / 4));
  if (c.shield > 0) {
    const ab = Math.min(c.shield, dmg); c.shield -= ab; dmg -= ab;
    if (ab) c.log.push(`Your ward absorbs ${ab}.`);
  }
  s.player.hp -= dmg;
  if (dmg > 0) c.log.push(`The ${e.name} hits you for ${dmg}.`);
}

function checkEnd(s: GameState, c: CombatState) {
  if (c.ehp <= 0) { win(s, c); return true; }
  if (s.player.hp <= 0) {
    if (hasSpecial(s, 'undying') && !c.usedUndying) {
      c.usedUndying = true; s.player.hp = Math.round(maxHp(s) * 0.3);
      c.log.push('The Gravewarden\'s Amulet pulls you back from death!');
      return false;
    }
    lose(s, c); return true;
  }
  return false;
}

function win(s: GameState, c: CombatState) {
  const e = ENEMY[c.enemy];
  s.monsterEcology ??= {};
  s.monsterEcology[c.enemy] = (s.monsterEcology[c.enemy] ?? 0) + 1;
  c.over = 'win';
  const rewards: string[] = [];
  gainXp(s, e.xp); rewards.push(`+${e.xp} XP`);
  let gold = rint(s, e.gold[0], e.gold[1]);
  if (c.pay) gold += c.pay;
  if (gold) { s.player.gold += gold; s.stats.earned += gold; rewards.push(`+${gold} gold`); }
  const lootTimes = hasTrait(s, 'Tracker') && e.shape === 'beast' ? 2 : 1;
  for (let i = 0; i < lootTimes; i++) rewards.push(...rollLoot(s, e.loot));
  if (c.morality) {
    s.player.morality = Math.max(-100, Math.min(100, s.player.morality + c.morality));
    rewards.push(`Morality ${c.morality > 0 ? '+' : ''}${c.morality}`);
    if (c.morality < 0) { s.player.infamy += -c.morality; s.stats.crimes++; }
  } else if (e.evil && c.context !== 'duel') {
    s.player.prestige += 1; rewards.push('+1 prestige');
  }
  if (c.context === 'contract') s.player.prestige += 2;
  // affinity practice from battle
  const main = AFFINITIES.filter(a => s.player.affinities[a.id]?.main);
  if (main.length) {
    const top = main.sort((a, b) => affLevel(s, b.id) - affLevel(s, a.id))[0];
    rewards.push(`+${(practiceFromBattle(s, top.id)).toFixed(1)} ${top.name}`);
  }
  for (const cr of s.creatures) if (cr.id === s.activeCreature) cr.bond = Math.min(100, cr.bond + 2);
  s.stats.kills++;
  if (c.onWin) rewards.push(onWinHook(s, c.onWin));
  c.rewards = rewards;
  c.log.push(`Victory! The ${e.name} is defeated.`);
  log(s, `Defeated ${e.name}. ${rewards.join(', ')}`, 'good');
}
function practiceFromBattle(s: GameState, id: string) { return practice(s, id, 4); }

function lose(s: GameState, c: CombatState) {
  c.over = 'lose';
  const e = ENEMY[c.enemy];
  const soft = s.phase !== 'adventure' || c.context === 'duel';
  const lost = soft ? 0 : Math.round(s.player.gold * 0.2);
  s.player.gold -= lost;
  s.player.hp = Math.max(1, Math.round(maxHp(s) * 0.25));
  c.rewards = soft ? ['Bruised pride. You\'ll do better next time.'] : [`Lost ${lost} gold`, 'You wake days later, battered.'];
  c.log.push(`You were defeated by the ${e.name}.`);
  log(s, `Defeated by ${e.name}.${lost ? ` Lost ${lost} gold.` : ''}`, 'bad');
  if (!soft) passDays(s, 3);
}

export function castSpell(s: GameState, affId: string, spellName: string) {
  const c = s.combat; if (!c || c.over) return;
  const a = AFF[affId]; const sp = a.spells.find(x => x.name === spellName);
  if (!sp || s.player.mana < sp.mana) return;
  s.player.mana -= sp.mana;
  c.turn++;
  const e = ENEMY[c.enemy];
  const lvl = affLevel(s, affId);
  const bonus = 1 + affBonusPct(s, affId) / 100;
  const roll = 0.85 + rand(s) * 0.3;
  c.fx = { aff: affId, key: c.turn, target: sp.kind === 'heal' || sp.kind === 'shield' ? 'self' : 'enemy' };
  const intMul = 1 + stat(s, 'intellect') / 25, wilMul = 1 + stat(s, 'willpower') / 25;
  const weak = e.weak.includes(affId) ? 1.5 : e.resist.includes(affId) ? 0.5 : 1;
  const crit = chance(s, stat(s, 'luck') * 0.01) ? 1.5 : 1;
  const raw = sp.power * (1 + lvl / 30) * intMul * bonus * roll * weak * crit;
  const tag = `${weak > 1 ? ' It\'s super effective!' : weak < 1 ? ' It resists.' : ''}${crit > 1 ? ' Critical!' : ''}`;
  switch (sp.kind) {
    case 'damage': {
      const d = Math.max(1, Math.round(raw - c.edef)); c.ehp -= d; c.log.push(`${sp.name} hits for ${d}.${tag}`); break;
    }
    case 'dot': {
      const d = Math.max(1, Math.round(raw * 0.6 - c.edef / 2)); c.ehp -= d;
      c.dot = Math.max(1, Math.round(raw * (s.player.lineage === 'serpent' ? 0.7 : 0.5))); c.dotTurns = 3;
      c.log.push(`${sp.name} deals ${d} and lingers.${tag}`); break;
    }
    case 'stun': {
      const d = Math.max(1, Math.round(raw - c.edef)); c.ehp -= d;
      if (chance(s, 0.75)) { c.stunned = 1; c.log.push(`${sp.name} deals ${d} and stuns!${tag}`); } else c.log.push(`${sp.name} deals ${d}.${tag}`);
      break;
    }
    case 'drain': {
      const d = Math.max(1, Math.round(raw - c.edef)); c.ehp -= d;
      let h = Math.round(d * 0.5 * (s.player.race === 'vampire' ? 1.5 : 1) * (hasSpecial(s, 'drain') ? 1.4 : 1));
      s.player.hp += h; c.log.push(`${sp.name} drains ${d}, healing you for ${h}.${tag}`); break;
    }
    case 'heal': {
      const h = Math.round(sp.power * (1 + lvl / 30) * wilMul * bonus * (hasSpecial(s, 'healer') ? 1.4 : 1));
      s.player.hp += h; c.log.push(`${sp.name} heals you for ${h}.`); break;
    }
    case 'shield': {
      const sh = Math.round(sp.power * (1 + lvl / 40) * wilMul * bonus); c.shield += sh; c.log.push(`${sp.name} grants a ${sh}-point ward.`); break;
    }
  }
  practice(s, affId, 0.6);
  clampVitals(s);
  afterPlayer(s, c);
}

function afterPlayer(s: GameState, c: CombatState) {
  if (checkEnd(s, c)) return;
  companionHit(s, c);
  if (checkEnd(s, c)) return;
  enemyTurn(s, c);
  s.player.mana = Math.min(maxMana(s), s.player.mana + 1 + (s.player.race === 'elf' ? 1 : 0));
  checkEnd(s, c);
  if (c.log.length > 30) c.log.splice(0, c.log.length - 30);
}

export function strike(s: GameState) {
  const c = s.combat; if (!c || c.over) return;
  c.turn++;
  const d = Math.max(1, Math.round((3 + stat(s, 'might') * 1.2) * (0.85 + rand(s) * 0.3) - c.edef));
  c.ehp -= d; c.fx = undefined;
  c.log.push(`You strike with your staff for ${d}.`);
  afterPlayer(s, c);
}
export function defend(s: GameState) {
  const c = s.combat; if (!c || c.over) return;
  c.turn++;
  c.shield += 6 + Math.round(stat(s, 'willpower') * 1.5);
  s.player.mana = Math.min(maxMana(s), s.player.mana + 6);
  c.log.push('You brace yourself and gather your focus. (+ward, +6 mana)');
  afterPlayer(s, c);
}
export function useCombatItem(s: GameState, id: string) {
  const c = s.combat; if (!c || c.over) return;
  const it = ITEM[id]; if (!it || !removeItem(s, id)) return;
  c.turn++;
  if (it.heal) s.player.hp += it.heal;
  if (it.restore) s.player.mana += it.restore;
  clampVitals(s);
  c.log.push(`You use ${it.name}.`);
  afterPlayer(s, c);
}
export function flee(s: GameState) {
  const c = s.combat; if (!c || c.over) return;
  c.turn++;
  const p = 0.35 + stat(s, 'agility') * 0.03 + (s.player.lineage === 'cat' ? 0.2 : 0) + (s.player.lineage === 'rabbit' ? 0.15 : 0);
  if (chance(s, p)) { c.over = 'fled'; c.rewards = ['You escaped.']; c.log.push('You escape!'); return; }
  c.log.push('You fail to escape!');
  enemyTurn(s, c); checkEnd(s, c);
}
export function endCombat(s: GameState) { s.combat = undefined; syncMode(s); }
