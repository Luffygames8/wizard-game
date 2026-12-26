/**
 * Guilds (§16): one main guild, ranks 1..N (any number per guild) on the keyed meter 'guild_rank' (key = guild id, 0 = not a member),
 * dues per season by rank, promotion (progress + guild contracts + feats + trial), services (shop, trainers, hall),
 * politics (elections, guild wars) and leadership at rank 6 (election via Influence, or seizure by force).
 */
import { z } from 'zod';
import type { CheckDef, Modifier } from '../../data/schemas';
import {
  REG, find, get, all, applyEffects, evalCond, rollCheck, log, startEvent, chance, rint, pick,
  registerAction, registerCondition, registerEffect, registerSeasonHook, registerPostAction, registerDeckProvider,
  registerModProvider, registerMeterHook, setMeter, getMeter, type RunState, type Ctx,
} from '../../core';
import { st, meter, meterVal } from './state';
import { awardXp } from './xp';
import { gradEffects } from './grad';

const O = 'institutions';
/** Promotion progress needed to leave rank r (index = current rank). */
export const PROMO_PROGRESS = [0, 30, 60, 100, 150, 220];
/** Progress needed to leave a rank: any number of ranks. */
export const promoProgress = (rank: number) => PROMO_PROGRESS[rank] ?? 220 + 80 * (rank - 5);
/** Highest rank of a guild (its rank count). */
export const topRank = (g: { ranks: unknown[] }) => g.ranks.length;
export const EXPEL_COOLDOWN = 12;
export const TRIAL_COOLDOWN = 2;
export const UNPAID_LIMIT = 3;

type GuildDef = ReturnType<typeof get<'guild'>>;

export const mainGuild = (s: RunState) => st(s).guild;
export function guildRank(s: RunState, id: string): number { return find('meter', 'guild_rank') ? getMeter(s, 'guild_rank', id) : (mainGuild(s)?.id === id ? 1 : 0); }
let internal = false;
/** Called after joining (registration evaluation, rivals). */
export const joinHooks: ((s: RunState, id: string) => void)[] = [];
export function setGuildRank(s: RunState, id: string, rank: number) { setRank(s, id, rank); }
function setRank(s: RunState, id: string, rank: number) {
  if (!find('meter', 'guild_rank')) return;
  internal = true;
  try { setMeter(s, 'guild_rank', rank, id); } finally { internal = false; }
}
const atHall = (s: RunState, id: string) => !!find('location', s.location)?.services.includes(`guild:${id}`);
export const atWar = (s: RunState) => { const w = st(s).war; return w && w.guild === mainGuild(s)?.id && w.until > s.clock.turn ? w : undefined; };

export function duesFor(s: RunState, g: GuildDef, rank: number) {
  if (mainGuild(s)?.leader) return 0;
  return Math.round((g.ranks[rank - 1]?.dues ?? 0) * (atWar(s) ? 1.25 : 1));
}
export function entryFee(s: RunState, g: GuildDef) {
  let fee = g.ranks[0].dues * 2;
  if (s.flags.dropout && !s.flags.graduated) fee *= 1.5;
  else if (s.flags.graduated) fee *= gradEffects(s)?.guildFee ?? 0.75;
  return Math.round(fee);
}

/** Join (replacing any current main guild). Hostile guilds (both directions) think less of you. */
export function joinGuild(s: RunState, id: string, ctx?: Ctx) {
  const g = get('guild', id); const S = st(s);
  if (S.guild?.id === id) return;
  if (S.guild) leaveGuild(s, 'joined another guild');
  S.guild = { id, progress: s.flags.dropout && !s.flags.graduated ? -20 : 0, contracts: 0, unpaid: 0, joinedTurn: s.clock.turn, leader: false, officials: 0, assignments: 0, lastServiceTurn: s.clock.turn, party: [] };
  setRank(s, id, 1);
  for (const f of joinHooks) f(s, id);
  meter(s, 'reputation', 10, `guild:${id}`);
  const hostile = new Set([...g.hostileTo, ...all('guild').filter(o => o.hostileTo.includes(id)).map(o => o.id)]);
  for (const h of hostile) meter(s, 'reputation', -15, `guild:${h}`);
  ctx?.notes.push(`Joined ${g.name}`);
  log(s, `You join ${g.name}.`, 'good');
}
export function leaveGuild(s: RunState, why: string) {
  const S = st(s); const m = S.guild; if (!m) return;
  const rank = guildRank(s, m.id);
  S.guild = undefined; setRank(s, m.id, 0);
  s.flags[`left_guild:${m.id}`] = true;
  if (rank >= 3) meter(s, 'prestige', -2);
  log(s, `You leave ${find('guild', m.id)?.name ?? m.id} (${why}).`, 'info');
}
export function expelFromGuild(s: RunState, why: string) {
  const S = st(s); const m = S.guild; if (!m) return;
  S.guild = undefined; S.guildExpelled[m.id] = s.clock.turn; setRank(s, m.id, 0);
  s.flags[`guild_expelled:${m.id}`] = true;
  meter(s, 'prestige', -5); meter(s, 'reputation', -20, `guild:${m.id}`);
  log(s, `Expelled from ${find('guild', m.id)?.name ?? m.id} (${why}).`, 'bad');
}

export function promotionNeeds(s: RunState) {
  const m = mainGuild(s); if (!m) return undefined;
  const rank = guildRank(s, m.id); const g = get('guild', m.id); const top = topRank(g);
  if (rank >= top) return { target: top + 1, progress: 0, contracts: 0, feats: 0, officials: 0, ok: false, why: 'Highest rank' };
  const target = rank + 1;
  // the upper third of ranks wants deeds: feats or completed special assignments (a scout's deeds count like a fighter's)
  const featsNeed = REG.effects.has('feat') && target >= Math.ceil(top * 0.6) ? target - Math.ceil(top * 0.6) + 1 : 0;
  const deeds = (s.stats.feats ?? 0) + (m.assignments ?? 0);
  const officialsNeed = g.evaluation && target >= 4 ? 5 * (target - 3) : 0;
  const need = { target, progress: promoProgress(rank), contracts: rank, feats: featsNeed, officials: officialsNeed };
  let why: string | undefined;
  if (m.progress < need.progress) why = `Needs ${need.progress} guild standing (${m.progress})`;
  else if (m.contracts < need.contracts) why = `Needs ${need.contracts} guild contracts at this rank (${m.contracts})`;
  else if (deeds < featsNeed) why = `Needs ${featsNeed} deeds (feats or special assignments)`;
  else if ((m.officials ?? 0) < officialsNeed) why = `The officials do not yet trust you (${m.officials ?? 0}/${officialsNeed})`;
  else if (m.lastTrialTurn !== undefined && s.clock.turn - m.lastTrialTurn < TRIAL_COOLDOWN) why = 'Recently failed a trial';
  else if (m.trialFor) why = 'Trial under way';
  return { ...need, ok: !why, why };
}
export function promote(s: RunState) {
  const m = mainGuild(s)!; const g = get('guild', m.id);
  const r = guildRank(s, m.id) + 1;
  m.progress = 0; m.contracts = 0; m.trialFor = undefined;
  setRank(s, m.id, r);
  meter(s, 'prestige', 2 * r);
  const reward = g.ranks[r - 1].reward ?? 0;
  if (reward) s.gold += reward;
  m.officials = Math.min(100, (m.officials ?? 0) + 5);
  log(s, `Promoted to ${g.ranks[r - 1].name} of ${g.name}.${reward ? ` The guild pays you ${reward} gold.` : ''}`, 'gold');
}
function failTrial(s: RunState) {
  const m = mainGuild(s)!;
  m.trialFor = undefined; m.lastTrialTurn = s.clock.turn; m.progress = Math.floor(m.progress * 0.75);
  log(s, 'You fail the promotion trial.', 'bad');
}
const trialCheck = (target: number): CheckDef => ({ dc: 10 + 2 * target, label: 'guild_trial',
  using: [{ attr: 'might' }, { attr: 'intellect' }, { attr: 'charisma' }, { martial: true }, { school: '*' }] });

/** Called by contracts when a guild contract resolves. tierMult: crit 1.5, success 1, partial 0.5, fail 0. */
export function guildContractDone(s: RunState, guildId: string | undefined, risk: number, tierMult: number) {
  const m = mainGuild(s); if (!m || !guildId || m.id !== guildId) return;
  if (tierMult > 0) { m.contracts++; m.progress += Math.round((10 + 5 * risk) * tierMult); m.lastServiceTurn = s.clock.turn; m.officials = Math.min(100, (m.officials ?? 0) + 1); }
}
export function guildPenalty(s: RunState, guildId: string | undefined, amount: number) {
  const m = mainGuild(s); if (!m || !guildId || m.id !== guildId) return;
  m.progress -= amount; meter(s, 'reputation', -5, `guild:${guildId}`);
}

/** Services: "shop:<itemId>", "shop:<item|potion|material|ingredient>:<id>", "trainer:<optionId>", "hall"; optional "@<minRank>" suffix. */
export function parseService(svc: string) {
  const [body, min] = svc.split('@');
  return { body, minRank: min ? Number(min) : 1 };
}
export function serviceList(s: RunState) {
  const m = mainGuild(s); if (!m) return [];
  const g = get('guild', m.id); const rank = guildRank(s, m.id);
  return g.services.map(svc => ({ id: svc, ...parseService(svc), usable: rank >= parseService(svc).minRank && atHall(s, m.id) }));
}
function shopTarget(body: string): { type: 'item' | 'potion' | 'material' | 'ingredient'; id: string } | undefined {
  const parts = body.split(':'); if (parts[0] !== 'shop') return undefined;
  if (parts.length === 2) return { type: 'item', id: parts[1] };
  const t = parts[1] as 'item' | 'potion' | 'material' | 'ingredient';
  return ['item', 'potion', 'material', 'ingredient'].includes(t) ? { type: t, id: parts.slice(2).join(':') } : undefined;
}
export function shopPrice(s: RunState, body: string): number | undefined {
  const t = shopTarget(body); if (!t) return undefined;
  const def = find(t.type, t.id) as { value: number } | undefined; if (!def) return undefined;
  return Math.max(1, Math.round(def.value * (1 - 0.04 * guildRank(s, mainGuild(s)?.id ?? ''))));
}
export const trainCost = (s: RunState) => Math.max(5, Math.round(25 * (1 - 0.05 * guildRank(s, mainGuild(s)?.id ?? ''))));
const findService = (s: RunState, svc: string | undefined) => serviceList(s).find(x => x.id === svc);

export function guildView(s: RunState) {
  const m = mainGuild(s); if (!m) return undefined;
  const g = get('guild', m.id); const rank = guildRank(s, m.id);
  return { id: g.id, name: g.name, rank, rankName: g.ranks[rank - 1]?.name, membership: m, dues: duesFor(s, g, rank),
    promotion: promotionNeeds(s), services: serviceList(s), war: atWar(s), atHall: atHall(s, g.id) };
}

export function installGuilds() {
  registerCondition('guild', (s, a: { id?: string; rank?: number }) => {
    const id = a.id ?? mainGuild(s)?.id; if (!id) return false;
    return guildRank(s, id) >= (a.rank ?? 1);
  }, { owner: O, schema: z.object({ id: z.string().optional(), rank: z.number().optional() }).strict() });

  registerEffect('joinGuild', (s, e, ctx) => joinGuild(s, e.guild, ctx),
    { owner: O, schema: z.object({ op: z.literal('joinGuild'), guild: z.string() }).strict() });
  registerEffect('guildRep', (s, e, ctx) => {
    const m = mainGuild(s); if (!m) return;
    m.progress += e.amount; ctx.notes.push(`Guild standing ${e.amount >= 0 ? '+' : ''}${e.amount}`);
  }, { owner: O, schema: z.object({ op: z.literal('guildRep'), amount: z.number() }).strict() });

  registerAction<{ guild: string }>({
    id: 'guild_join', name: 'Join a guild', category: 'guild', slots: 1, desc: 'Pay the entry fee and take rank 1. One main guild at a time.',
    available: (s, p) => {
      if (!p?.guild) return 'Choose a guild';
      const g = find('guild', p.guild); if (!g) return 'Unknown guild';
      if (!atHall(s, g.id)) return 'Visit the guild hall';
      if (mainGuild(s)?.id === g.id) return 'Already a member';
      if (mainGuild(s)) return 'Leave your current guild first';
      const ex = st(s).guildExpelled[g.id];
      if (ex !== undefined && s.clock.turn - ex < EXPEL_COOLDOWN) return 'They expelled you';
      if (g.joinCond && !evalCond(s, g.joinCond)) return 'They will not have you';
      if (s.gold < entryFee(s, g)) return `Entry fee: ${entryFee(s, g)} gold`;
      return true;
    },
    run: (s, p, ctx) => {
      const g = get('guild', p.guild);
      applyEffects(s, [{ op: 'gold', amount: -entryFee(s, g) }], ctx);
      joinGuild(s, g.id, ctx);
      return { ok: true, msg: `You join ${g.name}.` };
    },
  });
  registerAction({
    id: 'guild_leave', name: 'Leave your guild', category: 'guild', slots: 0,
    available: s => (mainGuild(s) ? true : 'hidden'),
    run: s => { leaveGuild(s, 'resigned'); return { ok: true, msg: 'You resign.' }; },
  });
  registerAction({
    id: 'guild_promotion', name: 'Promotion trial', category: 'guild', slots: 2, fatigueKey: 'guild_trial',
    desc: 'With enough standing, guild contracts and feats, face the trial for the next rank.',
    available: s => {
      const m = mainGuild(s); if (!m) return 'hidden';
      if (!atHall(s, m.id)) return 'Visit the guild hall';
      const n = promotionNeeds(s)!; return n.ok ? true : n.why!;
    },
    run: s => {
      const m = mainGuild(s)!; const g = get('guild', m.id); const target = guildRank(s, m.id) + 1;
      const trial = g.ranks[target - 1].trial;
      if (trial && find('event', trial)) {
        m.trialFor = target; delete s.flags[`guild_trial:${g.id}`]; delete s.flags[`guild_trial_failed:${g.id}`];
        startEvent(s, trial);
        return { ok: true, msg: 'The trial begins.' };
      }
      const r = rollCheck(s, trialCheck(target));
      if (r.tier === 'crit' || r.tier === 'success') { promote(s); return { ok: true, msg: 'You pass the trial.' }; }
      failTrial(s);
      return { ok: true, msg: 'You fail the trial.' };
    },
  });
  registerAction<{ service: string }>({
    id: 'guild_train', name: 'Train with guild trainers', category: 'guild', slots: 1,
    fatigueKey: (_s, p) => `guild_train:${p?.service}`,
    available: (s, p) => {
      if (!mainGuild(s)?.id || !serviceList(s).some(x => x.body.startsWith('trainer:'))) return 'hidden';
      const svc = findService(s, p?.service);
      if (!svc || !svc.body.startsWith('trainer:')) return 'Choose a trainer';
      if (!svc.usable) return atHall(s, mainGuild(s)!.id) ? `Needs rank ${svc.minRank}` : 'Visit the guild hall';
      return s.gold >= trainCost(s) ? true : `Costs ${trainCost(s)} gold`;
    },
    run: (s, p, ctx) => {
      const svc = findService(s, p.service)!;
      applyEffects(s, [{ op: 'gold', amount: -trainCost(s) }], ctx);
      const op = awardXp(s, svc.body.slice('trainer:'.length), 20 * ctx.scale, 'trainer', ctx.notes);
      return { ok: true, msg: op ? 'You train under guild masters.' : 'The trainer has nothing to teach you.' };
    },
  });
  registerAction<{ service: string; qty?: number }>({
    id: 'guild_buy', name: 'Guild shop', category: 'guild', slots: 0,
    available: (s, p) => {
      if (!mainGuild(s)?.id || !serviceList(s).some(x => x.body.startsWith('shop:'))) return 'hidden';
      const svc = findService(s, p?.service);
      if (!svc || shopPrice(s, svc.body) === undefined) return 'Choose an item';
      if (!svc.usable) return atHall(s, mainGuild(s)!.id) ? `Needs rank ${svc.minRank}` : 'Visit the guild hall';
      const t = shopTarget(svc.body)!;
      if (t.type !== 'item' && !REG.effects.has(t.type)) return 'Unavailable';
      return s.gold >= shopPrice(s, svc.body)! * (p!.qty ?? 1) ? true : 'Cannot afford';
    },
    run: (s, p, ctx) => {
      const svc = findService(s, p.service)!; const t = shopTarget(svc.body)!; const qty = p.qty ?? 1;
      applyEffects(s, [{ op: 'gold', amount: -shopPrice(s, svc.body)! * qty }, { op: t.type, id: t.id, qty } as never], ctx);
      return { ok: true, msg: 'Purchased.' };
    },
  });
  registerAction({
    id: 'guild_hall_rest', name: 'Rest at the guild hall', category: 'guild', slots: 1, fatigueKey: 'rest',
    available: s => {
      const m = mainGuild(s); if (!m || !serviceList(s).some(x => x.body === 'hall')) return 'hidden';
      return serviceList(s).find(x => x.body === 'hall')!.usable ? true : 'Visit the guild hall';
    },
    run: (s, _p, ctx) => {
      applyEffects(s, ['health', 'stamina', 'sanity'].filter(id => s.res[id]).map(id => ({ op: 'res' as const, id, amount: Math.round(s.res[id].max * 0.4 * ctx.scale) })), ctx);
      return { ok: true, msg: 'You rest among guildmates.' };
    },
  });
  const leadCheck: CheckDef = { dc: 18, label: 'guild_election', using: [{ attr: 'charisma' }, { meter: 'influence', per: 0.1 }, { meter: 'prestige', per: 0.05 }] };
  registerAction({
    id: 'guild_lead', name: 'Stand for guild master', category: 'guild', slots: 2, fatigueKey: 'guild_lead',
    desc: 'At the top rank, campaign for leadership. Costs 10 Influence; win big Influence each season.',
    available: s => {
      const m = mainGuild(s); if (!m || guildRank(s, m.id) < topRank(get('guild', m.id)) || m.leader) return 'hidden';
      if (!atHall(s, m.id)) return 'Visit the guild hall';
      return meterVal(s, 'influence') >= 10 || !find('meter', 'influence') ? true : 'Needs 10 Influence';
    },
    run: s => {
      meter(s, 'influence', -10);
      const r = rollCheck(s, leadCheck);
      if (r.tier === 'crit' || r.tier === 'success') { mainGuild(s)!.leader = true; meter(s, 'prestige', 20); s.flags[`guild_leader:${mainGuild(s)!.id}`] = true; return { ok: true, msg: 'Elected guild master!' }; }
      return { ok: true, msg: 'The vote goes against you.' };
    },
  });
  const seizeCheck: CheckDef = { dc: 20, label: 'guild_seize', using: [{ attr: 'might' }, { martial: true }, { school: '*' }, { meter: 'infamy', per: 0.1 }] };
  registerAction({
    id: 'guild_seize', name: 'Seize the guild by force', category: 'guild', slots: 2, fatigueKey: 'guild_seize',
    desc: 'At the top rank, take the guild by force: Infamy and Honor loss either way; failure means expulsion.',
    available: s => { const m = mainGuild(s); if (!m || guildRank(s, m.id) < topRank(get('guild', m.id)) || m.leader) return 'hidden'; return atHall(s, m.id) ? true : 'Visit the guild hall'; },
    run: (s, _p, ctx) => {
      const r = rollCheck(s, seizeCheck);
      meter(s, 'honor', -20);
      if (r.tier === 'crit' || r.tier === 'success') { mainGuild(s)!.leader = true; meter(s, 'infamy', 20); s.flags[`guild_leader:${mainGuild(s)!.id}`] = true; return { ok: true, msg: 'The guild is yours.' }; }
      meter(s, 'infamy', 10); applyEffects(s, [{ op: 'res', id: 'health', amount: -10 }], ctx);
      expelFromGuild(s, 'failed coup');
      return { ok: true, msg: 'The coup fails.' };
    },
  });

  // ---------------------------------------------------------------- hooks
  registerSeasonHook('institutions:guild', 520, s => {
    const m = mainGuild(s); if (!m) return;
    const g = find('guild', m.id); if (!g) return;
    const rank = guildRank(s, g.id);
    const dues = duesFor(s, g, rank);
    if (dues > 0) {
      if (s.gold >= dues) { s.gold -= dues; m.unpaid = 0; }
      else {
        m.unpaid++; m.progress -= 10; meter(s, 'reputation', -5, `guild:${g.id}`);
        log(s, `Unpaid guild dues (${dues} gold) to ${g.name}.`, 'bad');
        if (m.unpaid >= UNPAID_LIMIT) { expelFromGuild(s, 'unpaid dues'); return; }
      }
    }
    meter(s, 'influence', Math.max(0, rank - 2) + (m.leader ? 6 : 0));
    // politics: elections every 8 seasons challenge a sitting leader
    if (m.leader && s.clock.turn % 8 === 0) {
      const r = rollCheck(s, { ...leadCheck, dc: 15 });
      if (r.tier === 'fail') { m.leader = false; delete s.flags[`guild_leader:${g.id}`]; meter(s, 'prestige', -10); log(s, `You lose the ${g.name} election.`, 'bad'); }
      else { meter(s, 'prestige', 5); log(s, `Re-elected master of ${g.name}.`, 'good'); }
    }
    // guild wars
    const S = st(s);
    if (S.war && S.war.until <= s.clock.turn) { log(s, `The war between ${g.name} and ${find('guild', S.war.enemy)?.name ?? S.war.enemy} ends.`, 'info'); S.war = undefined; delete s.flags[`guild_war:${g.id}`]; }
    const foes = g.hostileTo.filter(h => find('guild', h));
    if (!S.war && foes.length && chance(s, 0.04)) {
      const enemy = pick(s, foes);
      S.war = { guild: g.id, enemy, until: s.clock.turn + rint(s, 4, 8) };
      s.flags[`guild_war:${g.id}`] = enemy;
      log(s, `${g.name} is at war with ${find('guild', enemy)!.name}! Dues rise, guild contracts pay more.`, 'bad');
    }
  });
  registerPostAction('institutions:guild', s => {
    const m = mainGuild(s); if (!m?.trialFor) return;
    if (s.flags[`guild_trial:${m.id}`]) { delete s.flags[`guild_trial:${m.id}`]; promote(s); }
    else if (s.flags[`guild_trial_failed:${m.id}`]) { delete s.flags[`guild_trial_failed:${m.id}`]; failTrial(s); }
  });
  registerDeckProvider(s => {
    const m = mainGuild(s); if (!m) return [];
    const keys = [`guild:${m.id}`];
    if (atWar(s)) keys.push(`guild:${m.id}:war`);
    if (s.clock.turn % 8 === 7 || s.clock.turn % 8 === 0) keys.push(`guild:${m.id}:election`);
    if (m.leader) keys.push(`guild:${m.id}:leader`);
    return keys;
  });
  registerModProvider('institutions:guild', s => {
    const m = mainGuild(s); if (!m) return [];
    const g = find('guild', m.id); if (!g) return [];
    const out: Modifier[] = [];
    g.ranks.slice(0, guildRank(s, g.id)).forEach(r => out.push(...r.mods));
    return out;
  });
  registerMeterHook('guild_rank', (s, prev, next, key) => {
    if (internal) return;
    const m = mainGuild(s); if (!m || key !== m.id) return;
    if (next === 0) { st(s).guild = undefined; log(s, `You are no longer a member of ${find('guild', key)?.name ?? key}.`, 'bad'); }
    else if (next > prev) { m.progress = 0; m.contracts = 0; }
  });
}
