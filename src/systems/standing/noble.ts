/** Noble rank & royalty (§15): ranks, income, obligations, decrees, Monarch powers, the throne win. */
import { z } from 'zod';
import {
  all, find, addMeter, applyEffects, applyEffect, canAfford, evalCond, log, bump, newCtx, setMeter, getMeter, modded, rollCheck, doomMax, chance,
  registerAction, registerCondition, registerEffect, registerSeasonHook, type Ctx, type RunState,
} from '../../core';
import { SYS, st, rankOrder, orderOfRank, rankByOrder, m, drain, hasService, type ObligationKind } from './state';

// ---------------------------------------------------------------- ranks
export function setRank(s: RunState, order: number, ctx: Ctx = newCtx()) {
  if (!find('meter', 'noble_rank')) return;
  const prev = rankOrder(s);
  setMeter(s, 'noble_rank', order);
  const now = rankOrder(s);
  if (now === prev) return;
  const name = rankByOrder(now)?.name ?? find('meter', 'noble_rank')!.ladder?.[now] ?? `rank ${now}`;
  ctx.notes.push(`Noble rank: ${name}`);
  if (now > prev) { bump(s, 'rankUps'); st(s).missed = 0; st(s).nextObligation = Math.max(st(s).nextObligation, s.clock.turn + 1); }
  else { st(s).obligation = undefined; }
}

// ---------------------------------------------------------------- decrees
export const activeDecrees = (s: RunState) => all('decree').filter(d => !!s.flags[`decree:${d.id}`]);
export const decreeMods = (s: RunState) => activeDecrees(s).flatMap(d => d.mods);
export function passDecree(s: RunState, id: string, ctx: Ctx = newCtx()) {
  const d = find('decree', id);
  if (!d) { ctx.notes.push(`(unknown decree ${id})`); return; }
  s.flags[`decree:${id}`] = s.clock.turn + 1; // truthy even on turn 0
  bump(s, 'decrees');
  log(s, `Decree proclaimed: ${d.name}. ${d.desc}`, 'info');
  ctx.notes.push(`Decree: ${d.name}`);
  applyEffects(s, d.effects, ctx);
}

// ---------------------------------------------------------------- per-season income & obligations
export function influenceIncome(s: RunState): number {
  const r = rankByOrder(rankOrder(s));
  const honor = m(s, 'honor');
  const base = (r?.influence ?? 0) + Math.floor(m(s, 'prestige') / 200) + (honor >= 40 ? 1 : honor <= -50 ? -1 : 0);
  return Math.max(0, Math.round(modded(s, 'standing:influence', base)));
}
export const taxIncome = (s: RunState) => Math.max(0, Math.round(modded(s, 'standing:tax', rankByOrder(rankOrder(s))?.tax ?? 0)));
/** Influence above this decays 20% per season: hoarding gives nothing (§11). */
export const influenceCap = (s: RunState) => 40 + 40 * rankOrder(s);

function seasonIncome(s: RunState) {
  const L = st(s).ledger = {} as Record<string, number>;
  if (s.flags.imprisoned) return;
  const inf = influenceIncome(s);
  if (inf && find('meter', 'influence')) { L.influence = Math.round(addMeter(s, 'influence', inf)); }
  const tax = taxIncome(s);
  if (tax) { const before = s.gold; applyEffect(s, { op: 'gold', amount: tax }, newCtx()); L.tax = s.gold - before; }
  const cur = m(s, 'influence'), cap = influenceCap(s);
  if (cur > cap) { const lost = Math.ceil((cur - cap) * 0.2); drain(s, 'influence', lost); L.influenceLapsed = lost; }
}

const KINDS: ObligationKind[] = ['levy', 'court', 'petitions'];
function seasonObligations(s: RunState) {
  const S = st(s);
  const rank = rankOrder(s);
  if (rank < 1) { S.obligation = undefined; return; }
  if (s.flags.imprisoned) { if (S.obligation) S.obligation.due++; return; }
  if (S.obligation && S.obligation.due <= s.clock.turn) {
    // missed
    S.missed++;
    if (find('meter', 'honor')) addMeter(s, 'honor', -5);
    drain(s, 'influence', 5 * rank);
    log(s, `You ignored your ${S.obligation.kind} obligation. Your liege and your vassals take note.`, 'bad');
    S.ledger.missedObligation = 1;
    S.obligation = undefined;
    S.nextObligation = s.clock.turn + 1;
    if (S.missed >= 3) {
      S.missed = 0;
      setRank(s, rank - 1);
      drain(s, 'prestige', 20);
      log(s, `Stripped of rank for neglecting your duties. You are now ${rankByOrder(rankOrder(s))?.name ?? 'lower'}.`, 'bad');
    }
  }
  if (!S.obligation && s.clock.turn >= S.nextObligation && rankOrder(s) >= 1) {
    const kinds = rankOrder(s) === 1 ? KINDS.slice(0, 2) : KINDS;
    const kind = kinds[s.clock.turn % kinds.length];
    S.obligation = { kind, due: s.clock.turn + 2, created: s.clock.turn };
    log(s, `Obligation: ${kind === 'levy' ? 'your liege calls the levy' : kind === 'court' ? 'you are summoned to court' : 'petitioners crowd your gate'} (due in 2 seasons).`, 'info');
    const ev = `standing_obligation_${kind}`;
    if (find('event', ev)) s.queue.push(ev);
  }
}
export function meetObligation(s: RunState) {
  const S = st(s);
  if (!S.obligation) return false;
  S.obligation = undefined; S.missed = 0; S.nextObligation = s.clock.turn + 2;
  bump(s, 'obligationsMet');
  return true;
}
export function levyCost(s: RunState) { const r = rankOrder(s); return { gold: 15 * r, influence: 5 * r }; }

// ---------------------------------------------------------------- tyranny & rebellion
function seasonRebellion(s: RunState) {
  if (!s.flags.tyrant || rankOrder(s) < 6 || s.flags.imprisoned) return;
  const rep = m(s, 'reputation', '$region');
  if (!chance(s, 0.05 + Math.max(0, -rep) / 400)) return;
  if (find('event', 'standing_rebellion')) { s.queue.push('standing_rebellion'); return; }
  const c = newCtx();
  applyEffect(s, { op: 'res', id: 'health', amount: -15 }, c);
  drain(s, 'influence', 30); drain(s, 'prestige', 20);
  log(s, 'Rebellion! Peasants burn your granaries and an assassin’s blade finds you.', 'bad');
}

// ---------------------------------------------------------------- actions
const atCourt = (s: RunState) => hasService(s, 'court');
const why = (cond: boolean, msg: string) => (cond ? true : msg);

export function installNoble() {
  registerEffect('nobleRank', (s, e, c) => {
    const o = orderOfRank(e.to);
    if (o < 0) { c.notes.push(`(unknown noble rank ${e.to})`); return; }
    setRank(s, o, c);
  }, { owner: SYS, schema: z.object({ op: z.literal('nobleRank'), to: z.string() }).strict() });
  registerEffect('decree', (s, e, c) => passDecree(s, e.id, c), { owner: SYS, schema: z.object({ op: z.literal('decree'), id: z.string() }).strict() });
  registerCondition('nobleRank', (s, a: { min?: string }) => a.min === undefined || rankOrder(s) >= orderOfRank(a.min),
    { owner: SYS, schema: z.object({ min: z.string().optional() }).strict() });

  registerSeasonHook('standing:income', 510, seasonIncome);
  registerSeasonHook('standing:obligations', 520, seasonObligations);
  registerSeasonHook('standing:rebellion', 590, seasonRebellion);

  registerAction<{ }>({
    id: 'standing:advance_rank', name: 'Seek advancement', category: 'court', desc: 'Petition the crown for the next noble rank (cost and requirements per rank).', slots: 2,
    available: s => {
      const next = rankByOrder(rankOrder(s) + 1);
      if (!next) return 'hidden';
      if (!atCourt(s)) return 'Only at a court';
      if (next.cond && !evalCond(s, next.cond)) return `Not yet worthy of ${next.name}`;
      if (!canAfford(s, next.cost)) return `Cannot afford ${next.name}`;
      return true;
    },
    run: (s, _p, c) => {
      const next = rankByOrder(rankOrder(s) + 1)!;
      applyEffects(s, next.cost, c);
      setRank(s, next.order, c);
      log(s, next.order === 6 ? `You claim the throne. Crown yourself when the realm is ready.` : `You are raised to ${next.name}.`, 'gold');
      return { ok: true, msg: `You are now ${next.name}.` };
    },
  });
  registerAction({
    id: 'standing:fulfill_obligation', name: 'Fulfill obligation', category: 'court', desc: 'Answer the levy, attend court, or hear petitions.', fatigueKey: 'obligation',
    slots: s => (st(s).obligation?.kind === 'levy' ? 1 : 2),
    available: s => {
      const o = st(s).obligation;
      if (!o) return 'hidden';
      if (o.kind === 'court' && !atCourt(s)) return 'You must travel to a court';
      if (o.kind === 'levy') { const c = levyCost(s); if (s.gold < c.gold && m(s, 'influence') < c.influence) return `Needs ${c.gold} gold or ${c.influence} Influence`; }
      return true;
    },
    run: (s, _p, c) => {
      const o = st(s).obligation!;
      if (o.kind === 'levy') {
        const cost = levyCost(s);
        if (s.gold >= cost.gold) applyEffect(s, { op: 'gold', amount: -cost.gold }, c); else drain(s, 'influence', cost.influence);
        applyEffect(s, { op: 'meter', id: 'honor', amount: 2 }, c);
      } else if (o.kind === 'court') {
        applyEffects(s, [{ op: 'meter', id: 'prestige', amount: 4 }, { op: 'meter', id: 'influence', amount: 3 }], c);
      } else {
        applyEffects(s, [{ op: 'meter', id: 'reputation', key: '$region', amount: 5 }, { op: 'meter', id: 'honor', amount: 2 }, { op: 'meter', id: 'influence', amount: 2 }], c);
      }
      meetObligation(s);
      return { ok: true, msg: 'Duty done.' };
    },
  });
  registerAction<{ decree: string }>({
    id: 'standing:pass_decree', name: 'Pass a decree', category: 'court', desc: 'Spend Influence to change the law (Baron or higher, at court).', slots: 1, fatigueKey: 'decree',
    available: (s, p) => {
      if (rankOrder(s) < 2) return 'hidden';
      if (!atCourt(s)) return 'Only at a court';
      if (!p?.decree) return 'Choose a decree';
      const d = find('decree', p.decree);
      if (!d) return 'Unknown decree';
      if (s.flags[`decree:${d.id}`]) return 'Already in force';
      if (d.cond && !evalCond(s, d.cond)) return 'The court will not hear it';
      if (m(s, 'influence') < decreeCost(s)) return `Needs ${decreeCost(s)} Influence`;
      return true;
    },
    run: (s, p, c) => { drain(s, 'influence', decreeCost(s)); passDecree(s, p.decree, c); return { ok: true, msg: 'The decree is proclaimed.' }; },
  });
  registerAction<{ decree: string }>({
    id: 'standing:repeal_decree', name: 'Repeal a decree', category: 'court', slots: 1, fatigueKey: 'decree',
    available: (s, p) => (rankOrder(s) < 2 || !activeDecrees(s).length ? 'hidden' : !atCourt(s) ? 'Only at a court' : !p?.decree || !s.flags[`decree:${p.decree}`] ? 'Choose an active decree' : m(s, 'influence') < 10 ? 'Needs 10 Influence' : true),
    run: (s, p, c) => { drain(s, 'influence', 10); delete s.flags[`decree:${p.decree}`]; c.notes.push('Decree repealed'); return { ok: true }; },
  });

  // ------------------------------------------------ Monarch powers
  const monarch = (s: RunState) => rankOrder(s) >= 6;
  registerAction<{ target: string }>({
    id: 'standing:declare_war', name: 'Declare war', category: 'crown', desc: 'Send the realm’s armies against a region or faction (60 Influence, 200 gold, a full season).', slots: 4, fatigueKey: 'war',
    available: (s, p) => !monarch(s) ? 'hidden' : s.clock.turn - st(s).lastWar < 4 ? 'The realm is still recovering from the last war'
      : !p?.target ? 'Choose a target' : m(s, 'influence') < 60 ? 'Needs 60 Influence' : s.gold < 200 ? 'Needs 200 gold' : true,
    run: (s, p, c) => {
      st(s).lastWar = s.clock.turn;
      drain(s, 'influence', 60); applyEffect(s, { op: 'gold', amount: -200 }, c);
      const r = rollCheck(s, { dc: 16, using: [{ attr: 'charisma' }, { meter: 'influence', per: 0.05 }, { meter: 'prestige', per: 0.02 }, { martial: true }], label: 'war' });
      const key = p.target;
      if (r.tier === 'crit' || r.tier === 'success') {
        applyEffects(s, [{ op: 'meter', id: 'fame', amount: 60 }, { op: 'meter', id: 'prestige', amount: 40 }, { op: 'meter', id: 'reputation', key, amount: -40 }, { op: 'gold', amount: 300 }, { op: 'flag', id: `conquered:${key}` }], c);
        bump(s, 'warsWon');
        return { ok: true, msg: 'Victory! The enemy sues for peace.' };
      }
      if (r.tier === 'partial') { applyEffects(s, [{ op: 'meter', id: 'fame', amount: 10 }, { op: 'meter', id: 'reputation', key, amount: -15 }], c); return { ok: true, msg: 'A bloody stalemate.' }; }
      drain(s, 'prestige', 40);
      applyEffects(s, [{ op: 'meter', id: 'reputation', key: '$region', amount: -15 }, { op: 'res', id: 'health', amount: -20 }], c);
      return { ok: true, msg: 'Defeat. Your armies break and you are wounded in the rout.' };
    },
  });
  registerAction({
    id: 'standing:mobilize_realm', name: 'Mobilize against the Calamity', category: 'crown', desc: 'Rally the kingdoms (80 Influence, 150 gold): the doom clock is pushed back.', slots: 2, fatigueKey: 'mobilize',
    available: s => !monarch(s) ? 'hidden' : !s.calamity.id || s.flags.calamity_averted ? 'There is nothing to march against'
      : s.clock.turn - st(s).lastMobilize < 4 ? 'The armies are still regrouping' : m(s, 'influence') < 80 ? 'Needs 80 Influence' : s.gold < 150 ? 'Needs 150 gold' : true,
    run: (s, _p, c) => {
      st(s).lastMobilize = s.clock.turn;
      drain(s, 'influence', 80); applyEffect(s, { op: 'gold', amount: -150 }, c);
      const cut = Math.max(3, Math.round(doomMax(s) * 0.06 * c.scale));
      applyEffects(s, [{ op: 'doom', amount: -cut }, { op: 'meter', id: 'fame', amount: 20 }, { op: 'meter', id: 'reputation', key: '$region', amount: 10 }], c);
      bump(s, 'mobilizations');
      return { ok: true, msg: `The kingdoms march. The doom recedes (−${cut}).` };
    },
  });
  registerAction({
    id: 'standing:rule_as_tyrant', name: 'Rule as a tyrant', category: 'crown', desc: 'Double taxes, crush dissent, answer to no one. A villain’s path with no return.', slots: 1,
    available: s => (!monarch(s) || s.flags.tyrant ? 'hidden' : true),
    run: (s, _p, c) => {
      s.flags.tyrant = true; s.flags.villain = true;
      applyEffects(s, [{ op: 'meter', id: 'morality', amount: -30 }, { op: 'meter', id: 'infamy', amount: 40 }, { op: 'meter', id: 'honor', amount: -20 }], c);
      log(s, 'You rule by fear now. Taxes double; whispers of rebellion begin.', 'bad');
      return { ok: true };
    },
  });
  registerAction({
    id: 'standing:coronation', name: 'Coronation', category: 'crown', desc: 'Be crowned before the realm: the throne win (100 Influence, 500 gold; needs a loyal realm or a realm too afraid to object).', slots: 4,
    available: s => {
      if (!monarch(s) || s.flags.throne_won) return 'hidden';
      if (!atCourt(s)) return 'Only at a court';
      if (m(s, 'influence') < 100) return 'Needs 100 Influence';
      if (s.gold < 500) return 'Needs 500 gold';
      if (!legitimate(s)) return 'The realm does not accept you (needs regional Reputation 30+, or rule as a tyrant with Infamy 80+)';
      return true;
    },
    run: (s, _p, c) => {
      drain(s, 'influence', 100); applyEffect(s, { op: 'gold', amount: -500 }, c);
      s.flags.throne_won = true;
      applyEffect(s, { op: 'win', path: 'throne', text: `${s.hero.name} is crowned before the realm. Long may they reign.` }, c);
      return { ok: true };
    },
  });
}
export const decreeCost = (s: RunState) => 15 + 5 * activeDecrees(s).length;
export const legitimate = (s: RunState) => m(s, 'reputation', '$region') >= 30 || (!!s.flags.tyrant && m(s, 'infamy') >= 80);
export { getMeter };
