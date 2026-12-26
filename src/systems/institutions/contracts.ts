/**
 * Work & contracts (§17). Every requirement lists capabilities ANY power system can fill; the player assigns one of
 * their qualifying options to each requirement (any school at the rank counts — fixes v1's "only latest school").
 * Success: d20 + sum of assigned option bonuses + relevant attribute/2 (+ check:contract mods) vs Contract.dc.
 * Pay scales with region wealth, regional reputation and risk; repeating a contract type pays less (anti-grind).
 */
import { z } from 'zod';
import type { Attr, CheckDef } from '../../data/schemas';
import {
  REG, find, get, all, applyEffects, isOpeningLife, withoutProof, deed, evalCond, newCtx, attr, modded, d20, tierFor, tierOdds, band, fork, shuffle,
  requirementOptions, log, registerAction, registerEffect, registerSeasonHook,
  type RunState, type Ctx, type CapabilityOption, type CheckTier,
} from '../../core';
import { st, meter, meterVal } from './state';
import { mainGuild, guildRank, guildContractDone, guildPenalty, atWar } from './guilds';
import { awardXp, craftOf } from './xp';
import { adventurerContractDone, partyPayMult, contractCategory } from './adventurers';
import { gradEffects } from './grad';

const O = 'institutions';
type ContractDef = ReturnType<typeof get<'contract'>>;
export const BOARD_SIZE = 5;
export const OFFER_SEASONS = 4;
export const ACCEPT_DEADLINE = 2;
export const TYPE_MEMORY = 4;

export const TYPE_ATTR: Record<ContractDef['type'], Attr> = {
  escort: 'might', hunt: 'agility', investigate: 'intellect', enchant: 'intellect', heal: 'willpower', ward: 'willpower',
  smuggle: 'agility', assassinate: 'agility', diplomacy: 'charisma', research: 'intellect', delve: 'might', capture: 'agility',
  tutor: 'intellect', court: 'charisma', forge: 'might', supply: 'intellect', bodyguard: 'might', arena_fix: 'charisma', labor: 'might',
};
const TIER_MULT: Record<CheckTier, number> = { crit: 1.5, success: 1, partial: 0.5, fail: 0 };
const XP_TIER: Record<CheckTier, number> = { crit: 1.5, success: 1, partial: 0.5, fail: 0.25 };

const region = (s: RunState) => find('region', find('location', s.location)?.region);
/** Locations list may hold location ids or region ids; empty = anywhere. */
const atPlace = (s: RunState, c: ContractDef) => !c.locations.length || c.locations.includes(s.location) || c.locations.includes(region(s)?.id ?? '');

export function eligibleHere(s: RunState, c: ContractDef): boolean {
  if (!atPlace(s, c)) return false;
  if (c.cond && !evalCond(s, c.cond)) return false;
  const m = mainGuild(s);
  if (c.guild) { if (m?.id !== c.guild || guildRank(s, c.guild) < (c.minGuildRank ?? 1)) return false; }
  else if (c.minGuildRank && (!m || guildRank(s, m.id) < c.minGuildRank)) return false;
  return true;
}
/** Contract board at the current location: refreshes each season (deterministic per seed/season/location). */
export function board(s: RunState): string[] {
  const S = st(s);
  let b = S.boards[s.location];
  if (!b || b.turn !== s.clock.turn) {
    // open work is sampled once per season; guild-only work is always posted at the hall for eligible members
    const pool = all('contract').filter(c => !c.guild && !c.byOffer && atPlace(s, c)).map(c => c.id);
    b = S.boards[s.location] = { turn: s.clock.turn, ids: shuffle(fork(s, `board:${s.location}:${s.clock.turn}`), pool).slice(0, BOARD_SIZE) };
  }
  const guildJobs = all('contract').filter(c => c.guild).map(c => c.id);
  const offered = Object.keys(S.offers).filter(id => S.offers[id] > s.clock.turn && find('contract', id));
  return [...new Set([...offered, ...[...b.ids, ...guildJobs].filter(id => find('contract', id) && eligibleHere(s, get('contract', id)))])].filter(id => !S.doneThisSeason.includes(id));
}

/** Anti-grind: −20% per contract of the same type completed in the last TYPE_MEMORY seasons (min 25%). */
export function typeMult(s: RunState, type: string) {
  const recent = (st(s).history[type] ?? []).filter(t => s.clock.turn - t < TYPE_MEMORY).length;
  return Math.max(0.25, 1 - 0.2 * recent);
}
export function payFor(s: RunState, c: ContractDef): number {
  const wealth = 0.6 + 0.2 * (region(s)?.wealth ?? 2);
  const rep = 1 + meterVal(s, 'reputation', '$region') / 200;
  const risk = 1 + 0.15 * c.risk;
  const dropout = s.flags.dropout && !s.flags.graduated ? 0.85 : 1;
  const war = c.guild && atWar(s) ? 1.3 : 1;
  const grad = gradEffects(s)?.pay ?? 1;
  return Math.round(c.pay * wealth * rep * risk * dropout * war * grad * typeMult(s, c.type));
}
export const staminaCost = (c: ContractDef) => 4 * c.slots + 2 * c.risk;

export interface RequirementView { id: string; label: string; optional: boolean; options: CapabilityOption[] }
export function requirementViews(s: RunState, c: ContractDef): RequirementView[] {
  return c.requirements.map(r => ({ id: r.id, label: r.label, optional: !!r.optional, options: requirementOptions(s, r.anyOf) }));
}
/** Validate assignments: every non-optional requirement filled with one of ITS qualifying options; no option used twice. */
export function validateAssignments(s: RunState, c: ContractDef, asg: Record<string, string> = {}): true | string {
  const used = new Set<string>();
  for (const r of requirementViews(s, c)) {
    const pick = asg[r.id];
    if (!pick) { if (r.optional) continue; return r.options.length ? `Assign something to "${r.label}"` : `You have nothing for "${r.label}"`; }
    if (!r.options.some(o => o.id === pick)) return `${pick} does not qualify for "${r.label}"`;
    if (used.has(pick)) return `${pick} cannot fill two requirements`;
    used.add(pick);
  }
  for (const k of Object.keys(asg)) if (!c.requirements.some(r => r.id === k)) return `Unknown requirement ${k}`;
  return true;
}
/** Greedy best assignment (highest bonus first, distinct options) — for the UI default and bots. */
export function bestAssignments(s: RunState, c: ContractDef): Record<string, string> {
  const out: Record<string, string> = {}; const used = new Set<string>();
  for (const r of requirementViews(s, c)) {
    const o = [...r.options].sort((a, b) => b.bonus - a.bonus).find(x => !used.has(x.id));
    if (o) { out[r.id] = o.id; used.add(o.id); }
  }
  return out;
}
export function contractBonus(s: RunState, c: ContractDef, asg: Record<string, string>): number {
  let sum = 0;
  for (const r of requirementViews(s, c)) { const o = r.options.find(x => x.id === asg[r.id]); if (o) sum += o.bonus; }
  return Math.round(modded(s, 'check:contract', sum + Math.floor(attr(s, TYPE_ATTR[c.type]) / 2)));
}
const checkDefFor = (c: ContractDef): CheckDef => ({ dc: c.dc, using: [{ attr: TYPE_ATTR[c.type] }], label: `contract:${c.type}` });
/** Odds as words ("likely"…); exact percentage only if an odds revealer grants it. */
export function contractOdds(s: RunState, c: ContractDef, asg: Record<string, string>) {
  const bonus = contractBonus(s, c, asg);
  const odds = tierOdds(bonus, c.dc);
  const p = odds.crit + odds.success;
  const exact = REG.oddsRevealers.some(r => r(s, checkDefFor(c)) === 'exact');
  return { bonus, dc: c.dc, pSuccess: p, odds, band: band(p), mode: exact ? 'exact' as const : 'band' as const, text: exact ? `${Math.round(p * 100)}%` : band(p) };
}
export function contractView(s: RunState, id: string, asg?: Record<string, string>) {
  const c = get('contract', id);
  const a = asg ?? bestAssignments(s, c);
  return { id, title: c.title, desc: c.desc, type: c.type, category: contractCategory(c.type), slots: c.slots, risk: c.risk, illegal: c.illegal, guild: c.guild,
    pay: payFor(s, c), stamina: staminaCost(c), requirements: requirementViews(s, c), assignments: a,
    valid: validateAssignments(s, c, a), odds: contractOdds(s, c, a) };
}

/** Resolve a contract with locked assignments. Returns a summary message. */
export function resolveContract(s: RunState, c: ContractDef, asg: Record<string, string>, ctx: Ctx): string {
  const S = st(s);
  const bonus = contractBonus(s, c, asg);
  const die = d20(s);
  const tier = tierFor(die, die + bonus, c.dc);
  const tm = typeMult(s, c.type);
  applyEffects(s, [{ op: 'res', id: 'stamina', amount: -staminaCost(c) }], ctx);
  const list = tier === 'crit' ? (c.outcomes.crit ?? c.outcomes.success) : tier === 'success' ? c.outcomes.success : tier === 'partial' ? (c.outcomes.partial ?? c.outcomes.fail) : c.outcomes.fail;
  applyEffects(s, list, ctx);
  const pay = Math.round(payFor(s, c) * TIER_MULT[tier] * ctx.scale * partyPayMult(s));
  if (pay > 0) applyEffects(s, [{ op: 'gold', amount: pay }], ctx);
  // complications
  if (tier === 'partial') applyEffects(s, [{ op: 'res', id: 'health', amount: -2 * c.risk }], ctx);
  if (tier === 'fail') { applyEffects(s, [{ op: 'res', id: 'health', amount: -4 * c.risk }], ctx); meter(s, 'reputation', -3, '$region'); }
  if (tier === 'crit' || tier === 'success') { meter(s, 'honor', 1); meter(s, 'reputation', 2, '$region'); if (tier === 'crit') meter(s, 'fame', 1 + c.risk); }
  if (c.illegal) meter(s, 'infamy', tier === 'fail' ? 2 + c.risk + 3 : 2 + c.risk);
  // XP for every assigned system
  const xp = (8 + 4 * c.risk) * XP_TIER[tier] * ctx.scale * tm;
  const teach = () => { for (const opt of Object.values(asg)) awardXp(s, opt, xp, 'contract', ctx.notes); };
  // work that was not brought off teaches, and proves nothing (opening-test lives; ordinary lives are as they were)
  if (isOpeningLife(s) && (tier === 'fail' || tier === 'partial')) withoutProof(teach); else teach();
  if (tier === 'crit' || tier === 'success') for (const craft of new Set(Object.values(asg).map(o => craftOf(s, o)).filter((x): x is string => !!x))) {
    deed(s, { craft, kind: 'contract', diff: Math.floor((c.dc - 10) / 2) });
  }
  guildContractDone(s, c.guild, c.risk, TIER_MULT[tier]);
  adventurerContractDone(s, c, TIER_MULT[tier]);
  (S.history[c.type] ??= []).push(s.clock.turn);
  S.doneThisSeason.push(c.id);
  delete S.offers[c.id];
  s.stats.contracts = (s.stats.contracts ?? 0) + 1;
  if (tier !== 'fail') s.stats.contractsWon = (s.stats.contractsWon ?? 0) + 1;
  const word = { crit: 'a triumph', success: 'done', partial: 'done, with complications', fail: 'a failure' }[tier];
  return `${c.title}: ${word}.${pay > 0 ? ` +${pay} gold.` : ''}`;
}
export function abandonContract(s: RunState, why: string) {
  const S = st(s); const a = S.active; if (!a) return;
  const c = find('contract', a.id);
  S.active = undefined;
  meter(s, 'honor', -5);
  if (c) { applyEffects(s, c.abandon, newCtx({ source: 'abandon' })); guildPenalty(s, c.guild, 15); }
  log(s, `Contract abandoned: ${c?.title ?? a.id} (${why}).`, 'bad');
}

type TakeP = { contract: string; assignments?: Record<string, string> };
function takeAvailable(s: RunState, p: TakeP | undefined): true | string {
  if (!p?.contract) return 'Choose a contract';
  const c = find('contract', p.contract); if (!c) return 'Unknown contract';
  if (!board(s).includes(c.id)) return 'Not offered here';
  const v = validateAssignments(s, c, p.assignments); if (v !== true) return v;
  if ((s.res.stamina?.cur ?? 0) < staminaCost(c)) return 'Too exhausted';
  return true;
}

export function installContracts() {
  registerEffect('offerContract', (s, e, ctx) => {
    if (!find('contract', e.contract)) return;
    st(s).offers[e.contract] = s.clock.turn + OFFER_SEASONS;
    ctx.notes.push(`Contract offered: ${get('contract', e.contract).title}`);
  }, { owner: O, schema: z.object({ op: z.literal('offerContract'), contract: z.string() }).strict() });

  registerAction({
    id: 'contract_board', name: 'Contract board', category: 'work', slots: 0,
    desc: 'See the contracts on offer here. The board changes every season.',
    available: s => (board(s).length ? true : 'No work here this season'),
    run: s => ({ ok: true, msg: board(s).map(id => { const v = contractView(s, id); return `${v.title} — ${v.pay} gold, ${v.odds.text}`; }).join('\n') }),
  });
  registerAction<TakeP>({
    id: 'contract_take', name: 'Take a contract', category: 'work', desc: 'Assign your abilities to each requirement and do the job.',
    slots: (_s, p) => find('contract', p?.contract)?.slots ?? 1,
    fatigueKey: (_s, p) => `contract:${find('contract', p?.contract)?.type ?? '?'}`,
    available: (s, p) => (st(s).active ? 'Finish or abandon your current contract' : takeAvailable(s, p)),
    run: (s, p, ctx) => ({ ok: true, msg: resolveContract(s, get('contract', p.contract), p.assignments ?? {}, ctx) }),
  });
  registerAction<TakeP>({
    id: 'contract_accept', name: 'Accept a contract (do it later)', category: 'work', slots: 0,
    desc: `Commit now, work it within ${ACCEPT_DEADLINE} seasons. Walking away costs Honor.`,
    available: (s, p) => { if (st(s).active) return 'You already hold a contract'; const v = takeAvailable(s, p); return v === 'Too exhausted' ? true : v; },
    run: (s, p) => {
      const S = st(s);
      S.active = { id: p.contract, assignments: p.assignments ?? {}, acceptedTurn: s.clock.turn, deadline: s.clock.turn + ACCEPT_DEADLINE };
      S.doneThisSeason.push(p.contract);
      return { ok: true, msg: `Accepted: ${get('contract', p.contract).title}.` };
    },
  });
  registerAction<{ assignments?: Record<string, string> }>({
    id: 'contract_work', name: 'Work your contract', category: 'work',
    slots: s => find('contract', st(s).active?.id)?.slots ?? 1,
    fatigueKey: s => `contract:${find('contract', st(s).active?.id)?.type ?? '?'}`,
    available: (s, p) => {
      const a = st(s).active; if (!a) return 'hidden';
      const c = find('contract', a.id); if (!c) return 'Unknown contract';
      const v = validateAssignments(s, c, p?.assignments ?? a.assignments); if (v !== true) return v;
      return (s.res.stamina?.cur ?? 0) >= staminaCost(c) ? true : 'Too exhausted';
    },
    run: (s, p, ctx) => {
      const S = st(s); const a = S.active!; S.active = undefined;
      return { ok: true, msg: resolveContract(s, get('contract', a.id), p?.assignments ?? a.assignments, ctx) };
    },
  });
  registerAction({
    id: 'contract_abandon', name: 'Abandon your contract', category: 'work', slots: 0,
    available: s => (st(s).active ? true : 'hidden'),
    run: s => { abandonContract(s, 'walked away'); return { ok: true, msg: 'You walk away from the job.' }; },
  });

  registerSeasonHook('institutions:contracts', 530, s => {
    const S = st(s);
    S.doneThisSeason = S.active ? [S.active.id] : [];
    if (S.active && S.active.deadline <= s.clock.turn) abandonContract(s, 'deadline missed');
    for (const [id, exp] of Object.entries(S.offers)) if (exp <= s.clock.turn) delete S.offers[id];
    for (const k of Object.keys(S.history)) { S.history[k] = S.history[k].filter(t => s.clock.turn - t < TYPE_MEMORY); if (!S.history[k].length) delete S.history[k]; }
    for (const k of Object.keys(S.boards)) if (S.boards[k].turn < s.clock.turn) delete S.boards[k];
  });
}
