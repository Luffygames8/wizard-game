/** Player actions unlocked by relationship tiers (§13) and apprentice management (§14). */
import {
  registerAction, REG, applyEffects, addRel, relation, addMeter, getMeter, capped, chance, rint, d20, pick, all, find, rankOf, tracks, log, modded, attr,
  type RunState, type Ctx, type Effect,
} from '../../core';
import { soc, type Placement } from './state';
import { atTier, tierOf, tierSteps, TIER_NAMES } from './tiers';
import { meet, isMet } from './npcs';
import { MAX_COMPANIONS } from './config';
import {
  HERO, canTake, takeApprentice, teach, placeApprentice, directApprentices, expertTracks, founded, heroRank, connected, defect,
} from './lineage';

type P = { npc: string };
const npcOk = (s: RunState, id: string | undefined): true | string => (!id ? 'Choose someone' : !s.npcs[id]?.alive ? 'They are not available' : true);
/** With you: same location, a companion, or an un-placed direct apprentice (they travel with you). */
export function withYou(s: RunState, id: string): boolean {
  const n = s.npcs[id]; const st = soc(s);
  return !!n && (n.location === s.location || st.companions.includes(id) || (n.mentor === HERO && !!st.appr[id] && !st.appr[id].placement && !st.appr[id].defected));
}
function gate(s: RunState, p: P | undefined, tier: string, here = true): true | string {
  const ok = npcOk(s, p?.npc); if (ok !== true) return ok;
  if (here && !withYou(s, p!.npc)) return 'They are not here';
  if (!atTier(s, p!.npc, tier)) return `Requires ${TIER_NAMES[tier as keyof typeof TIER_NAMES]}`;
  return true;
}
const cdKey = (what: string, id: string) => `${what}:${id}`;
function cooldown(s: RunState, what: string, id: string, seasons: number): true | string {
  const t = soc(s).cd[cdKey(what, id)];
  return t !== undefined && s.clock.turn - t < seasons ? `Not again so soon (${seasons - (s.clock.turn - t)} season(s))` : true;
}
const used = (s: RunState, what: string, id: string) => { soc(s).cd[cdKey(what, id)] = s.clock.turn; };
const both = (...xs: (true | string)[]) => xs.find(x => x !== true) ?? true;

/** Relation gain from spending time, capped per NPC per season (anti-grind). */
function warm(s: RunState, id: string, base: number, scale: number) {
  const cha = attr(s, 'charisma');
  const amt = capped(s, `rel:${id}`, Math.round(base * scale * (0.8 + cha / 25)), 12);
  if (amt > 0) addRel(s, id, amt); else relation(s, id).lastTurn = s.clock.turn;
  const r = relation(s, id); r.loyalty = Math.min(100, r.loyalty + Math.round(2 * scale));
  return amt;
}

/** Best teachable skill of an NPC: [key, value]. */
export function bestSkill(s: RunState, id: string, filter: (k: string) => boolean = () => true): [string, number] | undefined {
  const e = Object.entries(s.npcs[id]?.skills ?? {}).filter(([k]) => filter(k)).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  return e[0];
}
const TEACHABLE = (k: string) => k.startsWith('school:') || k.startsWith('style:') || ['martial', 'smith', 'alchemy'].includes(k);
const COMBAT_SKILL = (k: string) => k.startsWith('school:') || k.startsWith('style:') || k === 'martial';
function xpEffect(skill: string, amount: number, source: string): Effect | undefined {
  if (skill.startsWith('school:')) return { op: 'schoolXp', school: skill.slice(7), amount, source };
  if (skill.startsWith('style:')) return { op: 'styleXp', style: skill.slice(6), amount, source };
  if (skill === 'martial') return { op: 'martialXp', amount, source };
  if (skill === 'smith') return { op: 'smithXp', amount, source };
  if (skill === 'alchemy') return { op: 'alchemyXp', amount, source };
  return undefined;
}
/** Grant hero XP through the owning system's op, only if that system is installed. Returns whether anything applied. */
export function heroXp(s: RunState, skill: string, amount: number, source: string, ctx: Ctx): boolean {
  const eff = xpEffect(skill, amount, source);
  if (!eff || !REG.effects.has(eff.op)) return false;
  if (skill.startsWith('school:') && !tracks(s)[skill] && REG.effects.has('learnSchool')) applyEffects(s, [{ op: 'learnSchool', school: skill.slice(7) }], ctx);
  if (skill.startsWith('style:') && !tracks(s)[skill] && REG.effects.has('learnStyle')) applyEffects(s, [{ op: 'learnStyle', style: skill.slice(6) }], ctx);
  applyEffects(s, [eff], ctx);
  return true;
}
const heroSkillRank = (s: RunState, skill: string) => (skill.startsWith('style:') ? rankOf(s, skill) : heroRank(s, skill));

export function licenseCost(s: RunState): { influence: number; gold: number } {
  const loc = find('location', s.location);
  const wealth = find('region', loc?.region)?.wealth ?? 2;
  const tier = loc?.tier ?? 1;
  const capital = (loc?.services ?? []).includes('court') || tier >= 5;
  let influence = 8 * (wealth + tier) * (capital ? 2 : 1);
  const vouched = Object.keys(s.relations).some(id => s.flags[`vouch:${id}`] && s.npcs[id]?.alive && find('location', s.npcs[id].location)?.region === loc?.region);
  if (vouched) influence = Math.round(influence / 2);
  return { influence: Math.round(modded(s, 'license:influence', influence)), gold: Math.round(40 * wealth * tier * (capital ? 1.5 : 1)) };
}
export const INSTITUTION_KINDS: Record<string, string> = { academy: 'Academy', dojo: 'Dojo', college: 'College', smithy_school: 'Smithy-School', order: 'Order' };

export function installActions() {
  // ------------------------------------------------------------ any tier
  registerAction<P>({
    id: 'social_visit', name: 'Spend time with', category: 'social', desc: 'Talk, share a meal, help out. Strengthens the bond.', slots: 1,
    fatigueKey: (s, p) => `visit:${p?.npc}`,
    available: (s, p) => both(npcOk(s, p?.npc), p && withYou(s, p.npc) ? true : 'They are not here', p && atTier(s, p.npc, 'disliked') ? 'They refuse to see you' : true),
    run: (s, p, ctx) => { meet(s, p.npc); const g = warm(s, p.npc, 7, ctx.scale); return { ok: true, msg: `You spend time with ${s.npcs[p.npc].name}${g ? ` (+${g})` : ''}.` }; },
  });
  registerAction<P & { gold?: number }>({
    id: 'social_gift', name: 'Give a gift', category: 'social', slots: 0, fatigueKey: (s, p) => `gift:${p?.npc}`,
    available: (s, p) => both(npcOk(s, p?.npc), p && withYou(s, p.npc) ? true : 'They are not here', s.gold >= (p?.gold ?? 15) ? true : 'Not enough gold'),
    run: (s, p, ctx) => {
      const g = Math.max(5, p.gold ?? 15); s.gold -= g; meet(s, p.npc);
      const greedy = s.npcs[p.npc].personality.includes('greedy') ? 1.5 : 1;
      const amt = warm(s, p.npc, Math.min(10, g / 5) * greedy, ctx.scale);
      return { ok: true, msg: `${s.npcs[p.npc].name} accepts your gift${amt ? ` (+${amt})` : ''}.` };
    },
  });
  // ------------------------------------------------------------ Acquaintance
  registerAction<P & { item: string; qty?: number }>({
    id: 'social_trade', name: 'Trade', category: 'social', desc: 'Sell goods to someone who knows you, at a better price the closer you are.', slots: 1, fatigueKey: 'trade',
    available: (s, p) => both(gate(s, p, 'acquaintance'), p?.item && s.inventory.some(i => i.id === p.item && i.qty > 0) ? true : 'Nothing to sell'),
    run: (s, p, ctx) => {
      const st = s.inventory.find(i => i.id === p.item)!;
      const qty = Math.min(st.qty, Math.max(1, p.qty ?? st.qty));
      const value = find('item', p.item)?.value ?? 1;
      const each = value * (0.6 + 0.08 * tierSteps(s, p.npc));
      const gold = Math.round(qty * each * Math.max(0.5, ctx.scale));
      st.qty -= qty; if (st.qty <= 0) s.inventory.splice(s.inventory.indexOf(st), 1);
      applyEffects(s, [{ op: 'gold', amount: gold }], ctx); relation(s, p.npc).lastTurn = s.clock.turn;
      return { ok: true, msg: `Sold ${qty} for ${gold} gold.` };
    },
  });
  registerAction<P>({
    id: 'social_rumors', name: 'Ask for rumors', category: 'social', slots: 1, fatigueKey: 'rumors',
    available: (s, p) => both(gate(s, p, 'acquaintance'), p ? cooldown(s, 'rumor', p.npc, 4) : true),
    run: (s, p, ctx) => {
      used(s, 'rumor', p.npc); relation(s, p.npc).lastTurn = s.clock.turn;
      const n = s.npcs[p.npc];
      const region = find('location', n.location)?.region;
      const hidden = all('location').filter(l => l.hidden && !s.discovered.includes(l.id) && (l.region === region || chance(s, 0.25)));
      if (hidden.length && chance(s, 0.35 + 0.1 * tierSteps(s, p.npc))) {
        const l = pick(s, hidden); applyEffects(s, [{ op: 'discover', location: l.id }], ctx);
        return { ok: true, msg: `${n.name} tells you the way to ${l.name}.` };
      }
      const ev = all('event').filter(e => e.decks.includes('rumor') && !s.seen[e.id] && !s.scheduled.some(x => x.event === e.id));
      if (ev.length) {
        const e = pick(s, ev); s.scheduled.push({ event: e.id, due: s.clock.turn + 1, location: e.decks.includes('rumor:here') ? n.location : undefined });
        return { ok: true, msg: `${n.name} shares a rumor: "${e.title}". You will hear more soon.` };
      }
      return { ok: true, msg: `${n.name} has nothing useful to tell you.` };
    },
  });
  // ------------------------------------------------------------ Friend
  registerAction<P>({
    id: 'social_spar', name: 'Spar / train together', category: 'social', desc: 'Shared practice: both of you improve.', slots: 1, fatigueKey: 'spar',
    available: (s, p) => both(gate(s, p, 'friend'), p && bestSkill(s, p.npc, COMBAT_SKILL) ? true : 'They have no fighting art', (s.res.stamina?.cur ?? 0) >= 8 ? true : 'Too tired'),
    run: (s, p, ctx) => {
      const [k, v] = bestSkill(s, p.npc, COMBAT_SKILL)!;
      if (s.res.stamina) s.res.stamina.cur -= 8;
      const got = heroXp(s, k, 10 + 3 * v, 'sparring', ctx);
      warm(s, p.npc, 3, ctx.scale);
      return { ok: true, msg: got ? `You spar with ${s.npcs[p.npc].name}.` : `You spar with ${s.npcs[p.npc].name}; you learn little of their art yet.` };
    },
  });
  registerAction<P & { amount?: number }>({
    id: 'social_borrow', name: 'Borrow gold', category: 'social', slots: 0,
    available: (s, p) => both(gate(s, p, 'friend'), p && soc(s).debts[p.npc] ? 'You still owe them' : true),
    run: (s, p) => {
      const max = 20 + 15 * tierSteps(s, p.npc);
      const amt = Math.max(1, Math.min(max, p.amount ?? max));
      s.gold += amt; soc(s).debts[p.npc] = { amount: Math.ceil(amt * 1.1), since: s.clock.turn };
      relation(s, p.npc).loyalty -= 3;
      return { ok: true, msg: `${s.npcs[p.npc].name} lends you ${amt} gold.` };
    },
  });
  registerAction<P>({
    id: 'social_repay', name: 'Repay a friend', category: 'social', slots: 0,
    available: (s, p) => both(npcOk(s, p?.npc), p && soc(s).debts[p.npc] ? true : 'hidden', p && s.gold >= (soc(s).debts[p.npc]?.amount ?? 0) ? true : 'Not enough gold'),
    run: (s, p) => {
      const d = soc(s).debts[p.npc]; s.gold -= d.amount; delete soc(s).debts[p.npc];
      addRel(s, p.npc, 3); relation(s, p.npc).loyalty += 5;
      return { ok: true, msg: `You repay ${d.amount} gold.` };
    },
  });
  // ------------------------------------------------------------ Close Friend
  registerAction<P>({
    id: 'social_companion', name: 'Invite as companion', category: 'social', desc: 'They travel and fight beside you (small upkeep).', slots: 0,
    available: (s, p) => both(gate(s, p, 'close_friend'), soc(s).companions.length >= MAX_COMPANIONS ? 'Your party is full' : true, p && soc(s).companions.includes(p.npc) ? 'Already with you' : true),
    run: (s, p) => { soc(s).companions.push(p.npc); s.npcs[p.npc].location = s.location; return { ok: true, msg: `${s.npcs[p.npc].name} joins you.` }; },
  });
  registerAction<P>({
    id: 'social_dismiss', name: 'Part ways', category: 'social', slots: 0,
    available: (s, p) => (p && soc(s).companions.includes(p.npc) ? true : 'hidden'),
    run: (s, p) => { soc(s).companions = soc(s).companions.filter(c => c !== p.npc); relation(s, p.npc).lastTurn = s.clock.turn; return { ok: true, msg: `${s.npcs[p.npc].name} heads home.` }; },
  });
  registerAction<P>({
    id: 'social_introduce', name: 'Ask for introductions', category: 'social', desc: 'They vouch for you with their faction.', slots: 1,
    available: (s, p) => both(gate(s, p, 'close_friend'), p && s.npcs[p.npc]?.faction ? true : 'They belong to no faction', p && relation(s, p.npc).tags.includes('introduced') ? 'Already done' : true),
    run: (s, p) => {
      const f = s.npcs[p.npc].faction!; relation(s, p.npc).tags.push('introduced'); relation(s, p.npc).lastTurn = s.clock.turn;
      if (find('meter', 'reputation')) addMeter(s, 'reputation', 10 + 3 * tierSteps(s, p.npc), `faction:${f}`);
      return { ok: true, msg: `${s.npcs[p.npc].name} introduces you to ${find('faction', f)?.name ?? f}.` };
    },
  });
  registerAction<P>({
    id: 'social_vouch', name: 'Ask them to vouch for you', category: 'social', desc: 'A character reference for a license (sets flag "vouched").', slots: 0,
    available: (s, p) => both(gate(s, p, 'close_friend'), p ? cooldown(s, 'vouch', p.npc, 8) : true),
    run: (s, p) => {
      used(s, 'vouch', p.npc); s.flags.vouched = p.npc; s.flags[`vouch:${p.npc}`] = true; relation(s, p.npc).loyalty -= 2;
      return { ok: true, msg: `${s.npcs[p.npc].name} will vouch for you.` };
    },
  });
  // ------------------------------------------------------------ Confidant
  registerAction<P>({
    id: 'social_learn', name: 'Learn from them', category: 'social', desc: 'They teach you their school or style (mentor).', slots: 2, fatigueKey: (s, p) => `mentor:${p?.npc}`,
    available: (s, p) => {
      const g = gate(s, p, 'confidant'); if (g !== true) return g;
      const b = bestSkill(s, p!.npc, TEACHABLE);
      if (!b) return 'They have no craft to teach';
      if (heroSkillRank(s, b[0]) >= b[1]) return 'They have nothing left to teach you';
      if (!xpEffect(b[0], 1, 'mentor') || !REG.effects.has(xpEffect(b[0], 1, 'mentor')!.op)) return 'hidden';
      return true;
    },
    run: (s, p, ctx) => {
      const [k, v] = bestSkill(s, p.npc, TEACHABLE)!;
      heroXp(s, k, 20 + 5 * v, 'mentor', ctx); relation(s, p.npc).lastTurn = s.clock.turn;
      return { ok: true, msg: `${s.npcs[p.npc].name} teaches you (${k}).` };
    },
  });
  registerAction<P>({
    id: 'social_shelter', name: 'Hide with them', category: 'social', desc: 'Lie low for a season while you are hunted.', slots: 4,
    available: (s, p) => both(s.flags.hunted ? true : 'hidden', gate(s, p, 'confidant')),
    run: (s, p) => {
      delete s.flags.hunted; const r = relation(s, p.npc); r.loyalty -= 8; r.lastTurn = s.clock.turn;
      if (getMeter(s, 'infamy') > 0) addMeter(s, 'infamy', -5);
      return { ok: true, msg: `${s.npcs[p.npc].name} hides you until the hunt dies down.` };
    },
  });
  registerAction<P>({
    id: 'social_secrets', name: 'Share secrets', category: 'social', desc: 'They tell you what they have never told anyone.', slots: 1,
    available: (s, p) => both(gate(s, p, 'confidant'), p && relation(s, p.npc).tags.includes('secret') ? 'They have told you everything' : true),
    run: (s, p, ctx) => {
      const n = s.npcs[p.npc]; relation(s, p.npc).tags.push('secret'); relation(s, p.npc).lastTurn = s.clock.turn;
      const own = (find('npc', n.defId)?.events ?? []).filter(id => find('event', id));
      const pool = own.length ? own : all('event').filter(e => e.decks.includes('secret') && !s.seen[e.id]).map(e => e.id);
      if (pool.length) { const e = pick(s, pool); s.scheduled.push({ event: e, due: s.clock.turn + 1 }); return { ok: true, msg: `${n.name} shares a secret. A hidden path opens.` }; }
      const hidden = all('location').filter(l => l.hidden && !s.discovered.includes(l.id));
      if (hidden.length) { const l = pick(s, hidden); applyEffects(s, [{ op: 'discover', location: l.id }], ctx); return { ok: true, msg: `${n.name} tells you of ${l.name}.` }; }
      return { ok: true, msg: `${n.name} confides in you. Your bond deepens.` };
    },
  });
  // ------------------------------------------------------------ Sworn Ally
  registerAction<P>({
    id: 'social_custodian', name: 'Name as custodian', category: 'social', desc: 'If you die, they take custody of your apprentices and beasts.', slots: 0,
    available: (s, p) => both(gate(s, p, 'sworn_ally', false), p && s.flags.custodian === p.npc ? 'Already your custodian' : true),
    run: (s, p) => { s.flags.custodian = p.npc; return { ok: true, msg: `${s.npcs[p.npc].name} swears to care for what you leave behind.` }; },
  });
  registerAction<P>({
    id: 'social_lend_influence', name: 'Ask for their Influence', category: 'social', slots: 1,
    available: (s, p) => both(gate(s, p, 'sworn_ally', false), p ? cooldown(s, 'influence', p.npc, 4) : true),
    run: (s, p) => {
      used(s, 'influence', p.npc);
      const n = s.npcs[p.npc];
      const amt = 5 + Math.floor(Math.max(0, ...Object.values(n.skills)) / 2) + (n.role === 'noble' ? 5 : 0);
      addMeter(s, 'influence', amt); relation(s, p.npc).loyalty -= 4;
      return { ok: true, msg: `${n.name} lends you ${amt} Influence.` };
    },
  });
  // ------------------------------------------------------------ Rival duels
  registerAction<P & { accept: boolean }>({
    id: 'social_duel', name: 'Answer a duel challenge', category: 'social', slots: 1,
    available: (s, p) => (p && s.flags.duel_challenge === p.npc && s.npcs[p.npc]?.alive ? true : 'hidden'),
    run: (s, p) => {
      delete s.flags.duel_challenge;
      const n = s.npcs[p.npc];
      if (!p.accept) { addMeter(s, 'honor', -2); addRel(s, p.npc, -3); return { ok: true, msg: `You refuse ${n.name}'s challenge. People talk.` }; }
      const mine = Math.max(0, ...Object.keys(tracks(s)).filter(COMBAT_SKILL).map(k => rankOf(s, k)));
      const theirs = bestSkill(s, p.npc, COMBAT_SKILL)?.[1] ?? 1;
      const win = d20(s) + mine * 2 >= 10 + theirs * 2;
      if (win) { addMeter(s, 'honor', 3); addMeter(s, 'fame', 5); addRel(s, p.npc, 10); return { ok: true, msg: `You best ${n.name} in a fair duel.` }; }
      if (s.res.health) s.res.health.cur = Math.max(1, s.res.health.cur - 10);
      addMeter(s, 'honor', 1); addRel(s, p.npc, -5);
      return { ok: true, msg: `${n.name} wins the duel.` };
    },
  });

  // ------------------------------------------------------------ Apprentices (§14)
  registerAction<{ npc?: string; track?: string }>({
    id: 'appr_take', name: 'Take an apprentice', category: 'lineage', desc: 'Someone you know, or a promising youngster from here.', slots: 1,
    available: (s, p) => both(canTake(s, p?.npc), p?.npc && !withYou(s, p.npc) ? 'They are not here' : true, s.gold >= 10 ? true : 'Not enough gold'),
    run: (s, p) => { const n = takeApprentice(s, p?.npc, { track: p?.track }); if (!n) return { ok: false, msg: 'No apprentice' }; s.gold -= 10; return { ok: true, msg: `${n.name} is now your apprentice.` }; },
  });
  const isDirect = (s: RunState, id?: string) => !!id && !!soc(s).appr[id] && s.npcs[id]?.mentor === HERO && s.npcs[id].alive && connected(s, id);
  registerAction<P & { season?: boolean }>({
    id: 'appr_teach', name: 'Teach', category: 'lineage', desc: 'Your time raises their skill. A whole season teaches far more.',
    slots: (s, p) => (p?.season ? 4 : 1), fatigueKey: (s, p) => `teach:${p?.npc}`,
    available: (s, p) => both(isDirect(s, p?.npc) ? true : 'Not your apprentice', p && withYou(s, p.npc) ? true : 'They are away'),
    run: (s, p, ctx) => {
      const ups = teach(s, p.npc, ctx.scale, p.season ? 3.5 : 1);
      return { ok: true, msg: `You teach ${s.npcs[p.npc].name}${ups ? ` — they improve (+${ups})` : ''}.` };
    },
  });
  const place = (id: string, name: string, where: Placement, desc: string, req: (s: RunState, p: P) => true | string) => registerAction<P>({
    id, name, category: 'lineage', desc, slots: 1,
    available: (s, p) => both(isDirect(s, p?.npc) ? true : 'Not your apprentice', p && soc(s).appr[p.npc]?.placement ? 'Already placed' : true, p ? req(s, p) : true),
    run: (s, p) => { placeApprentice(s, p.npc, where); return { ok: true, msg: `${s.npcs[p.npc].name}: ${name.toLowerCase()}.` }; },
  });
  const sk = (s: RunState, id: string) => s.npcs[id].skills[soc(s).appr[id].track] ?? 0;
  place('appr_contract', 'Send on a contract', 'contract', 'Away for a season; earns gold and Fame, with some risk.', () => true);
  place('appr_guild', 'Place in a guild', 'guild', 'Earns Influence each season.', (s, p) => (sk(s, p.npc) >= 3 ? true : 'They need skill 3'));
  place('appr_court', 'Place at court', 'court', 'Earns more Influence each season; scandal risk.', (s, p) =>
    sk(s, p.npc) >= 4 && (getMeter(s, 'prestige') >= 20 || getMeter(s, 'noble_rank') >= 1) ? true : 'Needs skill 4 and Prestige 20 or a noble title');
  place('appr_arena', 'Enter in the colosseum', 'arena', 'Fights for a season: Fame and purses, or wounds.', (s, p) => (sk(s, p.npc) >= 2 ? true : 'They need skill 2'));
  registerAction<P>({
    id: 'appr_recall', name: 'Recall', category: 'lineage', slots: 0,
    available: (s, p) => (p && soc(s).appr[p.npc]?.placement ? true : 'hidden'),
    run: (s, p) => { soc(s).appr[p.npc].placement = undefined; return { ok: true, msg: `${s.npcs[p.npc].name} returns to you.` }; },
  });
  registerAction<P>({
    id: 'appr_answer', name: "Answer your apprentice's challenge", category: 'lineage', slots: 1,
    available: (s, p) => (p && soc(s).appr[p.npc]?.challenge !== undefined && isDirect(s, p.npc) ? true : 'hidden'),
    run: (s, p) => {
      const r = soc(s).appr[p.npc]; const n = s.npcs[p.npc]; r.challenge = undefined;
      const win = d20(s) + heroRank(s, r.track) * 2 >= 10 + (n.skills[r.track] ?? 0) * 2;
      if (win) { relation(s, p.npc).loyalty = Math.min(100, relation(s, p.npc).loyalty + 30); addMeter(s, 'honor', 2); return { ok: true, msg: `You defeat ${n.name}. They bow and stay, humbled.` }; }
      addMeter(s, 'prestige', -5);
      defect(s, n);
      return { ok: true, msg: `${n.name} defeats you and leaves to found their own school.` };
    },
  });
  registerAction<{ kind: string; name?: string }>({
    id: 'social_found', name: 'Found an institution', category: 'lineage',
    desc: 'An academy, dojo, college or smithy-school. Needs a license (Influence + gold), harder in rich cities and the capital.', slots: 4,
    available: (s, p) => {
      if (founded(s)) return 'You already run an institution';
      if (!expertTracks(s).length) return 'You must reach Expert first';
      const loc = find('location', s.location);
      if (!loc || (loc.kind !== 'city' && loc.kind !== 'town')) return 'Only in a town or city';
      if (!p?.kind || !INSTITUTION_KINDS[p.kind]) return 'Choose a kind';
      const c = licenseCost(s);
      if (getMeter(s, 'influence') < c.influence) return `License needs ${c.influence} Influence`;
      if (s.gold < c.gold) return `Needs ${c.gold} gold`;
      return true;
    },
    run: (s, p) => {
      const c = licenseCost(s); const loc = find('location', s.location)!;
      addMeter(s, 'influence', -c.influence); s.gold -= c.gold;
      const name = p.name?.trim() || `${loc.name} ${INSTITUTION_KINDS[p.kind]}`;
      soc(s).institution = { name, kind: p.kind, location: loc.id, founded: s.clock.turn, unpaid: 0 };
      s.flags.founded = name;
      addMeter(s, 'prestige', 10);
      s.stats.founded = 1;
      log(s, `You found ${name}.`, 'gold');
      return { ok: true, msg: `${name} opens its doors.` };
    },
  });
  void tierOf; void isMet; void rint; void directApprentices;
}
