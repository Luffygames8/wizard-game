import type { Choice, Effect, GameEvent, GameState, StatId } from './types';
import { STATS } from './types';
import { EVENTS, EVENT } from '../data/events';
import { weighted, rint, pick } from './rng';
import {
  practice, log, gainXp, clampVitals, addItem, giveEgg, giveArtifact, rollLoot, changeRel, checkCond, genNpc,
  stat, affLevel, strongestAff, loc, hasSpecial, maxHp,
} from './core';
import { ITEM } from '../data/items';
import { AFF } from '../data/affinities';
import { startCombat } from './combat';
import { passDays } from './world';
import { recruitApprentice } from './adventure';

/** Apply one effect bundle. Returns human-readable notes describing what changed. */
export function applyEffect(s: GameState, e: Effect, npc?: string): string[] {
  const p = s.player, notes: string[] = [];
  if (e.stats) for (const [k, v] of Object.entries(e.stats)) {
    p.stats[k as StatId] = Math.max(1, p.stats[k as StatId] + (v ?? 0));
    notes.push(`${v! > 0 ? '+' : ''}${v} ${k}`);
  }
  if (e.aff) for (const [k, v] of Object.entries(e.aff)) {
    const g = practice(s, k, v);
    const id = k === '*' || k === '?' ? '' : k;
    if (g > 0) notes.push(`+${g.toFixed(1)} ${id ? AFF[id].name : 'magic'} affinity`);
  }
  if (e.gold) { p.gold = Math.max(0, p.gold + e.gold); notes.push(`${e.gold > 0 ? '+' : ''}${e.gold} gold`); }
  if (e.goldPct) { const d = Math.round(p.gold * e.goldPct / 100); p.gold = Math.max(0, p.gold + d); notes.push(`${d >= 0 ? '+' : ''}${d} gold`); }
  if (e.morality) {
    // Public deeds weigh more on the scale, and also change your reputation.
    const m = Math.round(e.morality * (e.public ? 1.5 : 1));
    p.morality = Math.max(-100, Math.min(100, p.morality + m));
    notes.push(`Morality ${m > 0 ? '+' : ''}${m}`);
    if (e.public) {
      if (m > 0) { p.prestige += Math.ceil(m / 2); s.stats.deeds++; }
      else { p.infamy += Math.ceil(-m / 2); s.stats.crimes++; }
    }
  }
  if (e.prestige) { p.prestige += e.prestige; notes.push(`Prestige ${e.prestige > 0 ? '+' : ''}${e.prestige}`); }
  if (e.infamy) {
    const inf = hasSpecial(s, 'disguise') ? Math.ceil(e.infamy / 2) : e.infamy;
    p.infamy = Math.max(0, p.infamy + inf); notes.push(`Infamy +${inf}`);
    if (inf > 0) s.stats.crimes++;
  }
  if (e.xp) { gainXp(s, e.xp); notes.push(`+${e.xp} XP`); }
  if (e.hp) { p.hp += e.hp; notes.push(`${e.hp > 0 ? '+' : ''}${e.hp} HP`); }
  if (e.mana) { p.mana += e.mana; }
  clampVitals(s);
  if (p.hp <= 0) p.hp = 1;
  if (e.item) for (const it of Array.isArray(e.item) ? e.item : [e.item]) { addItem(s, it); notes.push(`Got ${ITEM[it].name}`); }
  if (e.loot) notes.push(...rollLoot(s, e.loot).map(x => `Found ${x}`));
  if (e.egg) notes.push(giveEgg(s, typeof e.egg === 'string' ? e.egg : undefined));
  if (e.artifact) { const m = giveArtifact(s, typeof e.artifact === 'string' ? e.artifact : undefined); if (m) notes.push(m); }
  if (e.flag) {
    if (e.flag === 'recruit_apprentice') notes.push(recruitApprentice(s));
    else s.flags[e.flag] = true;
  }
  if (e.unflag) delete s.flags[e.unflag];
  if (e.rel && npc) { changeRel(s, npc, e.rel); notes.push(`${s.npcs[npc]?.name}: ${e.rel > 0 ? '+' : ''}${e.rel} relationship`); }
  if (e.npcRel) { changeRel(s, e.npcRel.npc, e.npcRel.delta); notes.push(`${s.npcs[e.npcRel.npc]?.name}: +${e.npcRel.delta} relationship`); }
  if (e.title && !p.titles.includes(e.title)) p.titles.push(e.title);
  if (e.travel) s.location = e.travel;
  if (e.days) passDays(s, e.days);
  if (e.fight) {
    const L = loc(s);
    const enemy = e.fight === '*' ? pick(s, L.enemies) : e.fight;
    startCombat(s, enemy, 'event');
  }
  return notes;
}

function fill(s: GameState, text: string, npc?: string) {
  return text.replace(/\{name\}/g, s.player.name).replace(/\{npc\}/g, npc ? s.npcs[npc]?.name ?? 'someone' : 'someone').replace(/\{loc\}/g, loc(s).name);
}
export const eventText = (s: GameState) => {
  if (!s.pending) return null;
  const ev = EVENT[s.pending.id];
  return { ev, title: ev.title, text: fill(s, ev.text, s.pending.npc), fill: (t: string) => fill(s, t, s.pending!.npc) };
};

function npcForRole(s: GameState, role?: string): string | undefined {
  if (!role) return undefined;
  const here = Object.values(s.npcs).filter(n => n.location === s.location);
  if (role === 'classmate' && s.academy) {
    return pick(s, s.academy.classmates);
  }
  if (role === 'rival') {
    const rivals = Object.values(s.npcs).filter(n => n.dynamic === 'rival' || n.dynamic === 'nemesis' || n.dynamic === 'graduate');
    if (rivals.length) return pick(s, rivals).id;
  }
  const match = here.filter(n => n.role === role);
  if (match.length && role !== 'child') return pick(s, match).id;
  return genNpc(s, role, s.location).id;
}

export function eligibleEvents(s: GameState, phase: GameEvent['phase'], tag?: 'city' | 'wild' | 'road'): GameEvent[] {
  return EVENTS.filter(e => e.phase === phase && !(e.once && s.flags[`ev_${e.id}`]) && checkCond(s, e.cond) &&
    (phase !== 'adventure' || !e.tag || e.tag === 'any' || e.tag === tag));
}
export function startRandomEvent(s: GameState, phase: GameEvent['phase'], tag?: 'city' | 'wild' | 'road'): boolean {
  const list = eligibleEvents(s, phase, tag);
  const ev = weighted(s, list, e => e.weight ?? 5);
  if (!ev) return false;
  startEvent(s, ev.id);
  return true;
}
export function startEvent(s: GameState, id: string) {
  const ev = EVENT[id];
  if (ev.once) s.flags[`ev_${id}`] = true;
  s.pending = { id, npc: npcForRole(s, ev.npcRole) };
}
export function choiceAvailable(s: GameState, c: Choice) { return checkCond(s, c.requires); }

/** Resolve a choice on the pending event. Leaves s.pending.result set so the UI can show the outcome. */
export function chooseOption(s: GameState, idx: number) {
  if (!s.pending || s.pending.result) return;
  const ev = EVENT[s.pending.id];
  const c = ev.choices[idx];
  if (!c || !choiceAvailable(s, c)) return;
  const npc = s.pending.npc;
  let text = '', tone: 'good' | 'bad' | 'info' = 'info';
  let notes: string[] = [];
  if (c.check) {
    const k = c.check;
    let bonus = 0, label = '';
    if (k.stat) { bonus = stat(s, k.stat); label = k.stat; }
    if (k.aff) { const id = k.aff === '*' ? strongestAff(s) : k.aff; bonus = Math.round(affLevel(s, id) / 3); label = `${AFF[id].name} affinity`; }
    const roll = rint(s, 1, 20);
    const ok = roll + bonus >= k.dc;
    const eff = ok ? k.success : k.fail;
    text = `${ok ? 'Success' : 'Failure'}! (${label} check: ${roll}+${bonus} vs ${k.dc}) `;
    tone = ok ? 'good' : 'bad';
    notes = applyEffect(s, eff, npc);
    if (eff.msg) text += fill(s, eff.msg, npc);
  } else if (c.effects) {
    notes = applyEffect(s, c.effects, npc);
    if (c.effects.msg) text = fill(s, c.effects.msg, npc);
  }
  const full = [text.trim(), notes.length ? notes.join(' · ') : ''].filter(Boolean).join('\n');
  s.pending.result = full || 'So it goes.';
  s.pending.resultTone = tone;
  log(s, `${ev.title}: ${c.text}${notes.length ? ' — ' + notes.join(', ') : ''}`, tone === 'bad' ? 'bad' : 'info');
  if (s.player.hp > maxHp(s)) s.player.hp = maxHp(s);
}
export const STAT_IDS = STATS;
