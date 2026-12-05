import type { GameState, StatId, Player } from './types';
import { STATS } from './types';
import { RACE } from '../data/races';
import { BG, TALENTS, TALENT } from '../data/backgrounds';
import { LOC } from '../data/locations';
import { AFFINITIES, AFF } from '../data/affinities';
import { ACADEMIES, ACADEMY, CLASS } from '../data/academy';
import { rand, rint, pick, weighted, shuffle } from './rng';
import {
  log, initNpcs, initMarkets, maxHp, maxMana, practice, strongestAff, affLevel, stat, genNpc, changeRel, addItem,
  econ, talent, DAYS_PER_YEAR, age,
} from './core';
import { applyEffect, startRandomEvent } from './effects';
import { startCombat } from './combat';

export interface NewGameOpts {
  name: string; seed: number; race: string; lineage?: string; background: string; birthplace: string; talent: string;
}

/** Talent is rolled from the seed (+ reroll count) so a run is reproducible. */
export function rollTalent(seed: number, reroll: number): string {
  const h = { rng: (seed ^ Math.imul(reroll + 1, 0x9e3779b1)) | 0 };
  return weighted(h, TALENTS, t => t.weight)!.id;
}

export function newGame(o: NewGameOpts): GameState {
  const r = RACE[o.race], lin = r.lineages?.find(l => l.id === o.lineage), b = BG[o.background], L = LOC[o.birthplace];
  const stats = Object.fromEntries(STATS.map(k => [k, 5])) as Record<StatId, number>;
  for (const src of [r.stats, lin?.stats ?? {}, b.stats]) for (const [k, v] of Object.entries(src)) stats[k as StatId] += v ?? 0;
  for (const k of STATS) stats[k] = Math.max(1, stats[k]);
  const affinities: Player['affinities'] = {};
  for (const a of AFFINITIES) {
    const v = (r.affinity[a.id] ?? 0) + (lin?.affinity[a.id] ?? 0) + (b.affinity[a.id] ?? 0) + (L.affinityBonus?.[a.id] ?? 0);
    affinities[a.id] = { lvl: Math.max(0, v * 0.6), main: false };
  }
  const h = { rng: o.seed };
  const s: GameState = {
    version: 1, seed: o.seed, rng: o.seed, phase: 'childhood', ageDays: 6 * DAYS_PER_YEAR, day: 0,
    player: {
      name: o.name || 'Nameless', race: o.race, lineage: o.lineage, background: o.background, birthplace: o.birthplace, talent: o.talent,
      stats, statPoints: 0, hp: 1, mana: 1, level: 1, xp: 0, gold: b.gold, morality: b.morality, prestige: b.prestige, infamy: 0, bounty: 0,
      affinities, inventory: [], equipment: {}, artifacts: [], titles: [],
      looks: { skin: rint(h, 0, 99), hair: rint(h, 0, 99), hairStyle: rint(h, 0, 5), eyes: rint(h, 0, 99) },
    },
    location: o.birthplace, log: [], flags: {}, childhoodYear: 0, childStep: 'event',
    npcs: {}, market: {}, properties: [], licenses: [], eggs: [], creatures: [], apprentices: [],
    stats: { kills: 0, earned: 0, explored: 0, deeds: 0, crimes: 0, weeks: 0 }, nextId: 1,
  };
  s.rng = h.rng;
  if (b.econ === 'rich') s.flags.noble_blood = true;
  for (const it of b.items ?? []) addItem(s, it);
  initNpcs(s); initMarkets(s);
  s.player.hp = maxHp(s); s.player.mana = maxMana(s);
  log(s, `${s.player.name} was born in ${L.name} to a ${b.name.toLowerCase()} family. Talent: ${TALENT[o.talent].name}.`, 'info');
  startChildYear(s);
  return s;
}

// ---------------- Childhood (ages 6–12) ----------------
export const CHILD_FOCUS = [
  { id: 'study', name: 'Study books', desc: '+Intellect, Arcane', fx: { stats: { intellect: 1 }, aff: { arcane: 4, '*': 3 } } },
  { id: 'play', name: 'Play outdoors', desc: '+Agility, +Might, Nature/Wind', fx: { stats: { agility: 1, might: 1 }, aff: { nature: 3, wind: 3 } } },
  { id: 'family', name: 'Help the family', desc: '+Willpower, gold, morality', fx: { stats: { willpower: 1 }, morality: 2, gold: 0 } },
  { id: 'magic', name: 'Practice magic in secret', desc: 'Grow your strongest leaning', fx: { aff: { '*': 8, '?': 3 } } },
  { id: 'friends', name: 'Make friends', desc: '+Charisma, a new friend', fx: { stats: { charisma: 1 } } },
  { id: 'mischief', name: 'Get into mischief', desc: '+Luck, Shadow/Mind, -morality', fx: { stats: { luck: 1 }, aff: { shadow: 3, mind: 3 }, morality: -2 } },
] as const;

export function startChildYear(s: GameState) {
  s.childStep = 'event';
  if (!startRandomEvent(s, 'childhood')) s.childStep = 'focus';
}
export function childFocus(s: GameState, id: string) {
  const f = CHILD_FOCUS.find(x => x.id === id); if (!f) return;
  const fx = { ...f.fx } as Record<string, unknown>;
  if (id === 'family') fx.gold = econ(s) === 'rich' ? 60 : econ(s) === 'middle' ? 20 : 6;
  const notes = applyEffect(s, fx);
  if (id === 'friends') { const n = genNpc(s, 'friend', s.location); changeRel(s, n.id, 35); notes.push(`Befriended ${n.name}`); }
  log(s, `Age ${age(s)}: ${f.name}. ${notes.join(', ')}`);
  s.ageDays += DAYS_PER_YEAR; s.day += DAYS_PER_YEAR; s.childhoodYear++;
  if (age(s) >= 13) { enterAcademy(s); return; }
  startChildYear(s);
}

// ---------------- Academy (ages 13–17, 8 terms) ----------------
function enterAcademy(s: GameState) {
  s.phase = 'academy';
  s.academy = { id: '', term: 1, step: 'choose', grades: [], classmates: [] };
  log(s, `At 13, letters arrive from the academies of the ${LOC[s.location].realm === 'underworld' ? 'Underworld' : 'realm'}.`, 'good');
}
export function academyOptions(s: GameState) {
  const realm = LOC[s.player.birthplace].realm;
  return ACADEMIES.filter(a => a.realm === realm).map(a => {
    const rich = econ(s) === 'rich';
    const scholarship = a.scholarshipTalent !== undefined && talent(s).tier >= a.scholarshipTalent;
    let cost = rich ? 0 : scholarship ? 0 : a.tuition;
    let reason = rich && a.tuition ? 'Family pays tuition' : scholarship && a.tuition ? 'Scholarship (talent)' : a.tuition ? `Tuition ${a.tuition} gold` : 'Free';
    let ok = true;
    if (a.econ && !a.econ.includes(econ(s)) && !scholarship) { ok = false; reason = `Nobles only, or ${TALENTS[(a.scholarshipTalent ?? 5) - 1].name}+ talent`; }
    else if (cost > s.player.gold) { ok = false; reason = `Tuition ${a.tuition} gold (you have ${s.player.gold})`; }
    if (a.races && !a.races.includes(s.player.race)) { ok = false; reason = 'Does not admit your race'; }
    return { a, ok, cost, reason };
  });
}
export function chooseAcademy(s: GameState, id: string) {
  const opt = academyOptions(s).find(o => o.a.id === id);
  if (!opt || !opt.ok || !s.academy) return;
  s.player.gold -= opt.cost;
  s.academy.id = id;
  s.location = opt.a.location;
  s.player.prestige += Math.round(opt.a.prestige / 3);
  for (let i = 0; i < 4; i++) {
    const n = genNpc(s, 'classmate', opt.a.location, undefined, 'classmate');
    n.rel = rint(s, -5, 15);
    s.academy.classmates.push(n.id);
  }
  addItem(s, 'apprentice_robe'); s.player.equipment.robe = 'apprentice_robe';
  s.academy.step = talent(s).slots >= 99 ? 'classes' : 'affinity';
  if (talent(s).slots >= 99) for (const a of AFFINITIES) s.player.affinities[a.id].main = true;
  log(s, `You enrolled at ${opt.a.name}.${talent(s).slots >= 99 ? ' As a Divine talent, every affinity is yours.' : ''}`, 'good');
}
export function declareAffinities(s: GameState, ids: string[]) {
  if (!s.academy || ids.length === 0 || ids.length > talent(s).slots) return;
  for (const id of ids) s.player.affinities[id].main = true;
  for (const id of ids) practice(s, id, 10);
  log(s, `Affinities declared: ${ids.map(i => AFF[i].name).join(', ')}.`, 'good');
  s.academy.step = 'classes';
}
export function academyClasses(s: GameState) {
  const ac = ACADEMY[s.academy!.id];
  return ac.classes.map(c => CLASS[c]).filter(c => !c.minTerm || s.academy!.term >= c.minTerm);
}
export function takeClasses(s: GameState, ids: string[]) {
  if (!s.academy || ids.length !== 3) return;
  const notes: string[] = [];
  let gradeSum = 0;
  const mains = AFFINITIES.filter(a => s.player.affinities[a.id].main).map(a => a.id);
  for (const id of ids) {
    const c = CLASS[id];
    const fx: Record<string, unknown> = {};
    if (c.aff) fx.aff = { ...c.aff };
    if (c.stats) fx.stats = c.stats;
    if (c.prestige) fx.prestige = c.prestige;
    if (c.gold) fx.gold = c.gold;
    applyEffect(s, fx);
    if (c.anyMain && mains.length) {
      const top = strongestAff(s, true);
      practice(s, top, c.anyMain);
      const other = pick(s, mains);
      if (other !== top) practice(s, other, c.anyMain / 2);
    }
    const roll = rint(s, 1, 20) + stat(s, 'intellect') + Math.round(affLevel(s, strongestAff(s, true)) / 5);
    gradeSum += roll;
    notes.push(c.name);
  }
  const avg = gradeSum / 3;
  s.academy.grades.push(avg);
  log(s, `Term ${s.academy.term}: ${notes.join(', ')} — grade ${gradeLetter(avg)}.`, 'info');
  s.academy.step = 'event';
  if (!startRandomEvent(s, 'academy')) s.academy.step = 'free';
}
export function gradeLetter(v: number) { return v >= 34 ? 'A+' : v >= 29 ? 'A' : v >= 24 ? 'B' : v >= 19 ? 'C' : v >= 14 ? 'D' : 'F'; }

export const FREE_TIME = [
  { id: 'train', name: 'Train in the practice yard', desc: 'Strengthen your best affinity, gain XP' },
  { id: 'library', name: 'Explore the library', desc: 'Branch into a neighbouring affinity' },
  { id: 'social', name: 'Spend time with a classmate', desc: 'Build a friendship' },
  { id: 'job', name: 'Work a part-time job', desc: 'Earn some gold' },
  { id: 'duel', name: 'Duel in the arena', desc: 'Fight a classmate for XP and prestige' },
];
export function freeTime(s: GameState, id: string, npc?: string) {
  if (!s.academy) return;
  const notes: string[] = [];
  switch (id) {
    case 'train': notes.push(...applyEffect(s, { aff: { '*': 7 }, xp: 15 })); break;
    case 'library': notes.push(...applyEffect(s, { aff: { '?': 7 }, stats: { intellect: rand(s) < 0.3 ? 1 : 0 } })); break;
    case 'social': {
      const id2 = npc ?? pick(s, s.academy.classmates);
      changeRel(s, id2, 8 + Math.round(stat(s, 'charisma') / 2)); notes.push(`Grew closer to ${s.npcs[id2].name}`); break;
    }
    case 'job': { const g = rint(s, 15, 35) + stat(s, 'might'); s.player.gold += g; notes.push(`+${g} gold`); break; }
    case 'duel': startCombat(s, 'rival_duelist', 'duel'); notes.push('A duel begins!'); break;
  }
  log(s, `Free time: ${FREE_TIME.find(f => f.id === id)?.name}. ${notes.join(', ')}`);
  s.ageDays += Math.round(DAYS_PER_YEAR / 2); s.day += Math.round(DAYS_PER_YEAR / 2);
  s.academy.term++;
  s.academy.step = s.academy.term > 8 ? 'graduate' : 'classes';
  s.player.hp = maxHp(s); s.player.mana = maxMana(s);
}

export function graduationRank(s: GameState) {
  const g = s.academy!.grades; const avg = g.reduce((a, b) => a + b, 0) / Math.max(1, g.length);
  const flags = s.flags.cheated ? -3 : 0;
  const v = avg + flags;
  return v >= 30 ? 'Valedictorian' : v >= 25 ? 'First Honors' : v >= 19 ? 'Graduate' : 'Barely Passed';
}
export function graduate(s: GameState) {
  if (!s.academy) return;
  const rank = graduationRank(s);
  const ac = ACADEMY[s.academy.id];
  const mult = rank === 'Valedictorian' ? 1.5 : rank === 'First Honors' ? 1.1 : rank === 'Graduate' ? 0.8 : 0.4;
  s.player.prestige += Math.round(ac.prestige * mult);
  s.academy.graduatedRank = rank;
  s.flags.graduated = true;
  addItem(s, 'twig_wand'); if (!s.player.equipment.staff) s.player.equipment.staff = 'twig_wand';
  addItem(s, 'minor_heal', 2); addItem(s, 'mana_tonic', 1);
  const cities = Object.values(LOC).filter(l => l.realm === ac.realm && l.kind === 'city');
  for (const id of s.academy.classmates) {
    const n = s.npcs[id];
    n.location = pick(s, shuffle(s, cities)).id;
    if (n.dynamic === 'classmate') n.dynamic = 'graduate';
    n.skill = (n.skill ?? 10) + 25;
  }
  s.phase = 'adventure';
  s.player.hp = maxHp(s); s.player.mana = maxMana(s);
  log(s, `You graduated from ${ac.name} as ${rank}! The world is yours to explore.`, 'good');
}
