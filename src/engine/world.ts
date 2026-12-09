import type { CreatureState, GameState } from './types';
import { rand, chance } from './rng';
import { BUSINESS, INCOME_TIER_MULT } from '../data/economy';
import { LOC, LOCATIONS } from '../data/locations';
import { CREATURE } from '../data/creatures';
import { AFF } from '../data/affinities';
import {
  log, age, lifespan, maxHp, maxMana, clampVitals, hasTrait, hasSpecial, attitude, affLevel, strongestAff, rankName,
  moralityLabel, DAYS_PER_YEAR,
} from './core';
import { advanceMinutes, ageStage, MINUTES_PER_DAY, syncMode } from './foundations';

/** Advance the clock. Weekly ticks (income, market, eggs, apprentices) and birthdays happen here. */
export function passDays(s: GameState, n: number) {
  syncMode(s);
  for (let i = 0; i < n; i++) {
    advanceMinutes(s, MINUTES_PER_DAY);
    s.player.ageStage = ageStage(age(s));
    if (!s.calamity.started && age(s) >= s.calamity.triggerAge) {
      s.calamity.started = true;
      s.calamity.triggeredAge = age(s);
      s.calamity.progress = 0;
      log(s, `The Calamity has begun to stir. Doom now advances on a story pace.`, 'bad');
    }
    if (s.phase !== 'adventure') continue;
    if (s.day % 7 === 0) weeklyTick(s);
    if (s.ageDays % DAYS_PER_YEAR === 0) birthday(s);
    if (s.phase !== 'adventure') return; // died
  }
}

function weeklyTick(s: GameState) {
  const p = s.player;
  s.stats.weeks++;
  let income = 0, upkeep = 0, prest = 0;
  for (const prop of s.properties) {
    if (prop.kind !== 'business' || !prop.business) continue;
    const b = BUSINESS[prop.business]; const L = LOC[prop.location];
    let inc = b.income * (1 + 0.6 * (prop.level - 1)) * INCOME_TIER_MULT[L.tier] * (0.7 + rand(s) * 0.6);
    if (hasTrait(s, 'Craftsman')) inc *= 1.1;
    if (hasSpecial(s, 'income')) inc *= 1.25;
    inc *= 1 + attitude(s, prop.location) * 0.05;
    if ((prop.business === 'smithy') && (L.culture === 'dwarf' || L.culture === 'dragonkin')) inc *= 1.3;
    if (prop.business === 'academy') inc *= 1 + s.apprentices.length * 0.05;
    inc = Math.round(inc);
    prop.earned += inc; income += inc;
    prest += b.prestigePerWeek * prop.level;
    if (b.housing) upkeep += 3 * prop.level * L.tier;
    if (b.illegal) {
      p.morality = Math.max(-100, p.morality + (b.morality ?? 0));
      p.infamy += prop.level;
      if (b.id === 'smuggling' && chance(s, 0.03 + p.infamy / 4000)) {
        const fine = Math.round(b.cost * 0.5 * prop.level);
        p.gold = Math.max(0, p.gold - fine);
        log(s, `The watch raided your Smuggling Ring in ${L.name}! Fined ${fine} gold.`, 'bad');
      }
    }
  }
  if (p.titles.includes('monarch') || p.titles.includes('sovereign')) { income += 1500; prest += 5; }
  if (p.titles.includes('dark_lord')) { income += 700; p.infamy += 2; }
  if (income || upkeep) {
    p.gold += income - upkeep; s.stats.earned += income;
    p.gold = Math.max(0, p.gold);
    log(s, `Week ${s.stats.weeks}: income +${income}${upkeep ? `, upkeep -${upkeep}` : ''} gold.`, 'gold');
  }
  p.prestige += Math.round(prest);
  // market drift: random walk with a pull back to normal
  for (const l of LOCATIONS) {
    const m = s.market[l.id]; if (!m) continue;
    for (const g of Object.keys(m)) {
      m[g] += (rand(s) - 0.5) * 0.14 + (1 - m[g]) * 0.06;
      m[g] = Math.max(0.55, Math.min(1.7, m[g]));
    }
  }
  if (chance(s, 0.12)) {
    const l = LOCATIONS[Math.floor(rand(s) * LOCATIONS.length)];
    const goods = Object.keys(s.market[l.id]);
    const g = goods[Math.floor(rand(s) * goods.length)];
    const up = chance(s, 0.5);
    s.market[l.id][g] = up ? 1.65 : 0.6;
    log(s, `Market news: ${up ? 'shortage' : 'glut'} of ${g.replace('_', ' ')} in ${l.name}!`, 'info');
  }
  // NPC careers and lifecycles continue while the player is elsewhere.
  for (const npc of Object.values(s.npcs)) {
    npc.alive ??= true;
    npc.age ??= 20 + Math.floor(rand(s) * 30);
    npc.career ??= npc.role;
    if (npc.alive && npc.age >= 65 + Math.floor(rand(s) * 40) && chance(s, 0.02)) {
      npc.alive = false;
      npc.career = 'deceased';
      log(s, `${npc.name} has died. Their career as ${npc.role} comes to an end.`, 'info');
    } else if (npc.alive) {
      npc.age++;
    }
  }
  for (const [species, pressure] of Object.entries(s.monsterEcology)) {
    s.monsterEcology[species] = Math.max(0, pressure - 1);
  }
  // eggs
  for (const egg of [...s.eggs]) {
    const def = CREATURE[egg.creature];
    let mult = 1;
    if (hasSpecial(s, 'hatch')) mult *= 2;
    if (p.race === 'dragonkin' && def.body === 'dragon') mult *= 1.5;
    egg.progress += 7 * mult;
    if (egg.progress >= def.hatchDays) {
      s.eggs = s.eggs.filter(e => e !== egg);
      const names = ['Ember', 'Pip', 'Sable', 'Nimbus', 'Thorn', 'Wisp', 'Bramble', 'Onyx', 'Sol', 'Rime', 'Echo', 'Fang'];
      const personalities: CreatureState['personality'][] = ['bold', 'cautious', 'playful', 'loyal'];
      const cr = {
        id: `cr${s.nextId++}`, creature: def.id, name: names[Math.floor(rand(s) * names.length)],
        stage: 0 as const, growth: 0, bond: 10,
        affinity: def.affinity,
        personality: personalities[Math.floor(rand(s) * personalities.length)],
        variant: rand(s) < 0.08 ? 'rare' as const : 'common' as const,
      };
      s.creatures.push(cr);
      if (!s.activeCreature) s.activeCreature = cr.id;
      log(s, `Your egg hatched! Meet ${cr.name}, a ${def.name} ${def.stages[0]}.`, 'good');
    }
  }
  for (const cr of s.creatures) {
    const def = CREATURE[cr.creature];
    if (cr.stage >= 2) continue;
    cr.growth += 7 * (1 + cr.bond / 200);
    if (cr.growth >= def.growDays[cr.stage as 0 | 1]) {
      cr.stage = (cr.stage + 1) as 1 | 2;
      log(s, `${cr.name} has grown into a ${def.stages[cr.stage]}!`, 'good');
    }
  }
  // apprentices learn from you
  for (const id of s.apprentices) {
    const n = s.npcs[id]; if (!n) continue;
    const yours = affLevel(s, n.affinity ?? strongestAff(s));
    const before = n.skill ?? 0;
    n.skill = Math.min(100, before + 0.6 + yours / 60);
    if (before < 60 && n.skill >= 60) log(s, `${n.name} is ready to graduate from your tutelage.`, 'good');
  }
  // recovery
  p.hp = Math.min(maxHp(s), p.hp + Math.round(maxHp(s) * 0.15));
  p.mana = Math.min(maxMana(s), p.mana + Math.round(maxMana(s) * 0.25));
  // infamy slowly fades, bounty grows from it
  if (p.infamy > 0) p.infamy = Math.max(0, p.infamy - 0.5);
  clampVitals(s);
}

function birthday(s: GameState) {
  const a = age(s), life = lifespan(s);
  log(s, `You are now ${a} years old.`, 'info');
  if (a >= life || (a >= life * 0.9 && chance(s, 0.25))) {
    endGame(s, `You passed away peacefully at the age of ${a}.`);
  }
}

export function legacyTitle(s: GameState): string {
  const p = s.player;
  if (p.titles.includes('sovereign')) return 'Sovereign of the Dead';
  if (p.titles.includes('monarch')) return p.morality >= 25 ? 'The Beloved Monarch' : p.morality <= -40 ? 'The Tyrant on the Throne' : 'The Wizard Monarch';
  if (p.titles.includes('dark_lord')) return 'The Dark Lord';
  if (s.properties.some(x => x.business === 'academy')) return 'Founder of a Great Academy';
  if (affLevel(s, strongestAff(s)) >= 90) return `Archmage of ${AFF[strongestAff(s)].name}`;
  if (p.gold >= 50000) return 'Merchant Prince';
  if (p.morality >= 60) return 'The Saint';
  if (p.morality <= -60) return 'The Feared';
  return 'A Wizard\'s Life';
}

export function scoreOf(s: GameState) {
  const p = s.player;
  const affSum = Object.values(p.affinities).reduce((a, x) => a + x.lvl, 0);
  return Math.round(p.prestige + p.gold / 50 + affSum * 2 + s.properties.length * 60 + p.artifacts.length * 150 +
    s.creatures.length * 80 + p.level * 25 + Math.abs(p.morality) * 2);
}

export function endGame(s: GameState, cause: string) {
  const p = s.player;
  s.phase = 'ended';
  const title = legacyTitle(s);
  const lines = [
    cause,
    `${p.name} the ${title}. ${rankName(s)} of society, ${moralityLabel(p.morality).toLowerCase()} in heart.`,
    `Strongest magic: ${AFF[strongestAff(s)].name} (${Math.floor(affLevel(s, strongestAff(s)))}).`,
    `Properties: ${s.properties.length} · Artifacts: ${p.artifacts.length} · Companions: ${s.creatures.length} · Apprentices trained: ${Object.values(s.npcs).filter(n => n.dynamic === 'graduate' && n.generated && n.role === 'apprentice').length}`,
    `Foes defeated: ${s.stats.kills} · Gold earned: ${s.stats.earned} · Good deeds: ${s.stats.deeds} · Crimes: ${s.stats.crimes}`,
  ];
  s.ending = { title, text: lines.join('\n'), score: scoreOf(s) };
  log(s, cause, 'info');
}
export const locName = (id: string) => LOC[id]?.name ?? id;
