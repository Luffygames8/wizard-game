/**
 * Relationship dynamics (§13): NPCs react to the meters they value, neglected bonds drift toward 0, low-loyalty
 * NPCs may betray you, debts sour friendships, and hostile NPCs act against you each season.
 */
import { find, getMeter, addMeter, chance, pick, relation, log, applyEffects, REG, newCtx, all, isOpeningLife, householdSupports, type RunState, type NpcRuntime } from '../../core';
import { NEGLECT_SEASONS, DECAY_POS, DECAY_NEG, BETRAY_LOYALTY, BETRAY_MAX_P, DEBT_GRACE, COMPANION_UPKEEP } from './config';
import { soc } from './state';
import { baseLoyalty } from './npcs';
import { tierOf, meetsTier } from './tiers';
import { defect, killMember } from './lineage';

/** Relation change per unit of meter change, by meter. Unlisted meters use 0.25. */
const VALUE_RATE: Record<string, number> = { fame: 0.1, prestige: 0.15, influence: 0, legacy: 0, social_class: 3, noble_rank: 3, guild_rank: 2 };

/** Meter hook ('*'): NPCs you know who value a meter warm to rises and cool to falls ("-meter" = they dislike it). */
export function onMeter(s: RunState, meter: string, prev: number, next: number, key?: string) {
  const delta = next - prev;
  if (!delta) return;
  const rate = VALUE_RATE[meter] ?? 0.25;
  if (!rate) return;
  for (const [id, rel] of Object.entries(s.relations)) {
    const n = s.npcs[id];
    if (!n || !n.alive || !rel.tags.includes('met')) continue;
    let sign = 0;
    if (n.values.includes(meter)) sign = 1; else if (n.values.includes(`-${meter}`)) sign = -1;
    if (!sign) continue;
    if (key && meter === 'reputation') {
      const region = find('location', n.location)?.region;
      if (key !== region && key !== `faction:${n.faction}`) continue;
    }
    const amt = Math.max(-5, Math.min(5, Math.round(delta * rate * sign)));
    if (amt) rel.value = Math.max(-100, Math.min(100, rel.value + amt)); // passive: does not refresh lastTurn
  }
}

/** Season hook: neglected relations drift toward 0. */
export function decay(s: RunState) {
  for (const [id, rel] of Object.entries(s.relations)) {
    const n = s.npcs[id];
    if (!n || !n.alive || n.echo) continue;
    if (soc(s).companions.includes(id)) { rel.lastTurn = s.clock.turn; continue; } // travelling together
    if (s.clock.turn - rel.lastTurn <= NEGLECT_SEASONS) continue;
    if (rel.value > 0) {
      const step = n.personality.includes('loyal') ? Math.ceil(DECAY_POS / 2) : DECAY_POS;
      rel.value = Math.max(0, rel.value - step);
      // neighbours in the home town drift apart without turning disloyal; only deeds take them below their own measure
      const floor = isOpeningLife(s) && n.location === 'millbrook' ? Math.min(rel.loyalty, baseLoyalty(n)) : 0;
      rel.loyalty = Math.max(floor, rel.loyalty - 1);
    } else if (rel.value < 0 && !n.personality.includes('vengeful')) rel.value = Math.min(0, rel.value + DECAY_NEG);
  }
}

/** How tempting it is for this NPC to sell you out (0..100). */
export function incentive(s: RunState, n: NpcRuntime): number {
  let x = 10;
  if (n.personality.includes('greedy')) x += 20;
  if (n.personality.includes('ambitious')) x += 10;
  if (n.personality.includes('scheming')) x += 20;
  if (n.personality.includes('loyal') || n.personality.includes('honest')) x -= 20;
  x += Math.min(20, Math.floor(s.gold / 50));
  x += Math.min(20, Math.floor(getMeter(s, 'infamy') / 4));      // a bounty on you
  if (s.flags.hunted) x += 15;
  if (soc(s).debts[n.id]) x -= 10;                               // they want their money back
  return Math.max(0, Math.min(100, x));
}
export function betrayChance(s: RunState, n: NpcRuntime): number {
  const rel = relation(s, n.id);
  // goodwill earned without ever "meeting" someone (an errand, a town matter) leaves loyalty unset at 0: that is not disloyalty
  const loyalty = isOpeningLife(s) && rel.loyalty === 0 && !rel.tags.includes('met') ? baseLoyalty(n) : rel.loyalty;   // older lives keep their rules
  if (loyalty >= BETRAY_LOYALTY || rel.tags.includes('betrayed') || rel.value < 6) return 0;
  return Math.max(0, Math.min(BETRAY_MAX_P, (incentive(s, n) - loyalty) / 300));
}
/** Season hook: at most one betrayal per season, deterministic on the run RNG. */
export function betrayalRoll(s: RunState) {
  // a dependent child of an opening life is not betrayed or preyed on: the first season builds these very bonds (season audit). Checked before any draw.
  if (householdSupports(s, 1)) return;
  const ids = Object.keys(s.relations).filter(id => s.npcs[id]?.alive && !s.npcs[id].echo).sort();
  for (const id of ids) {
    const p = betrayChance(s, s.npcs[id]);
    if (p > 0 && chance(s, p)) { betray(s, id); return; }
  }
}

/** The NPC betrays the hero. Consequences scale with how close they were. */
export function betray(s: RunState, id: string, notes: string[] = []) {
  const n = s.npcs[id];
  if (!n || !n.alive) return;
  const rel = relation(s, id);
  const wasTier = tierOf(s, id);
  const stolen = Math.min(s.gold, Math.round(s.gold * (n.personality.includes('greedy') ? 0.3 : 0.15)));
  s.gold -= stolen;
  if (stolen) notes.push(`−${stolen} gold`);
  if (meetsTier(wasTier, 'confidant')) { addMeter(s, 'prestige', -5); notes.push('Your secrets are out (−5 Prestige)'); }
  if (getMeter(s, 'infamy') >= 20) { s.flags.hunted = true; notes.push('They reported your crimes: you are hunted'); }
  rel.value = Math.min(rel.value - 60, -45);
  rel.loyalty = 0;
  rel.lastTurn = s.clock.turn;
  if (!rel.tags.includes('betrayed')) rel.tags.push('betrayed');
  const st = soc(s);
  st.companions = st.companions.filter(c => c !== id);
  delete st.debts[id];
  if (st.appr[id] && !st.appr[id].defected) defect(s, n);
  if (s.flags.custodian === id) delete s.flags.custodian;
  s.stats.betrayals = (s.stats.betrayals ?? 0) + 1;
  log(s, `${n.name} has betrayed you!${stolen ? ` (${stolen} gold gone)` : ''}`, 'bad');
}

/** Season hook: unpaid debts and companion upkeep. */
export function debtsAndCompanions(s: RunState) {
  const st = soc(s);
  for (const [id, d] of Object.entries(st.debts)) {
    if (!s.npcs[id]?.alive) { delete st.debts[id]; continue; }
    if (s.clock.turn - d.since > DEBT_GRACE) { const r = relation(s, id); r.value = Math.max(-100, r.value - 5); r.loyalty = Math.max(0, r.loyalty - 3); }
  }
  for (const id of [...st.companions]) {
    const n = s.npcs[id];
    if (!n?.alive) { st.companions = st.companions.filter(c => c !== id); continue; }
    if (s.gold >= COMPANION_UPKEEP) s.gold -= COMPANION_UPKEEP;
    else { const r = relation(s, id); r.value = Math.max(-100, r.value - 4); log(s, `${n.name} goes hungry on the road with you.`, 'bad'); }
  }
}

/** Deck keys for hostile NPCs (§13): "rival", "rival:<id>", "enemy", "enemy:<id>", "nemesis", "nemesis:<id>", plus "apprentice_challenge". */
export function hostileDecks(s: RunState): string[] {
  const out: string[] = [];
  for (const id of Object.keys(s.relations)) {
    const n = s.npcs[id];
    if (!n?.alive) continue;
    const t = tierOf(s, id);
    if (t === 'rival' || t === 'enemy' || t === 'nemesis') out.push(t, `${t}:${id}`);
  }
  if (Object.values(soc(s).appr).some(r => r.challenge !== undefined && !r.defected)) out.push('apprentice_challenge');
  return [...new Set(out)];
}

/**
 * Season hook: hostile NPCs act without needing content. Rivals issue duel challenges (flag duel_challenge),
 * enemies sabotage / spread rumors / report crimes, a nemesis sends assassins.
 */
export function hostiles(s: RunState) {
  if (householdSupports(s, 1)) return;
  const ids = Object.keys(s.relations).filter(id => s.npcs[id]?.alive).sort();
  for (const id of ids) {
    const n = s.npcs[id]; const t = tierOf(s, id); const rel = relation(s, id);
    if (t === 'rival' && chance(s, 0.1)) { s.flags.duel_challenge = id; log(s, `${n.name} publicly challenges you to a duel.`, 'info'); }
    else if (t === 'enemy' && chance(s, 0.12)) {
      const roll = pick(s, ['sabotage', 'rumors', 'report'] as const);
      if (roll === 'sabotage') { const loss = Math.min(s.gold, 10 + Math.floor(s.gold * 0.05)); s.gold -= loss; log(s, `${n.name} sabotages your affairs (−${loss} gold).`, 'bad'); }
      else if (roll === 'rumors') { addMeter(s, 'prestige', -3); const reg = find('location', n.location)?.region; if (reg && find('meter', 'reputation')) addMeter(s, 'reputation', -3, reg); log(s, `${n.name} spreads rumors about you.`, 'bad'); }
      else if (getMeter(s, 'infamy') >= 10) { s.flags.hunted = true; log(s, `${n.name} reports your crimes to the guard. You are hunted.`, 'bad'); }
    } else if (t === 'nemesis') {
      if (chance(s, 0.08)) assassins(s, n);
    }
  }
}
function assassins(s: RunState, n: NpcRuntime) {
  log(s, `${n.name} sends assassins after you.`, 'bad');
  if (all('event').some(e => e.id === 'nemesis_assassins')) { s.queue.push('nemesis_assassins'); return; }
  if (REG.effects.has('combat') && all('enemy').some(e => e.id === 'assassin')) {
    applyEffects(s, [{ op: 'combat', enemy: 'assassin', context: `nemesis:${n.id}`, onLose: [{ op: 'res', id: 'health', amount: -15 }] }], newCtx({ source: 'social:nemesis', npc: n.id }));
    return;
  }
  // fallback: a sworn ally or companion may intercept
  const guard = soc(s).companions.find(c => meetsTier(tierOf(s, c), 'sworn_ally'));
  if (guard) { if (chance(s, 0.3)) killMember(s, s.npcs[guard], `${s.npcs[guard].name} dies stopping the assassins.`); else log(s, `${s.npcs[guard].name} drives the assassins off.`, 'good'); return; }
  const r = s.res.health; if (r) r.cur = Math.max(1, r.cur - 12);
}
