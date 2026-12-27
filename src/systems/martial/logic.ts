/** Martial (§6) — XP, styles, level-up effects, breakthrough trials. */
import { addMeter } from '../../core/meters';
import { applyEffects, newCtx } from '../../core/effects';
import { attr, resMax } from '../../core/mods';
import { breakthrough, gainXp, openTrack, track, type GainResult, proFor, proOdds, proTier, } from '../../core/progress';
import { capped } from '../../core/actions';
import { isOpeningLife } from '../../core/opening';
import { chance, d20 } from '../../core/rng';
import { find } from '../../core/db';
import { log, type RunState, type CheckTier } from '../../core/state';
import { tierFor, tierOdds, band } from '../../core/checks';
import { REG, type Ctx } from '../../core/registry';
import {
  BASE_VIGOR, FALLBACK_CAPS, FOCUS_MAX, PER_LEVEL, STYLE_SYSTEM, TRACK, bestStyleRank, honorRefusal, isMartialCharacter,
  knowsStyle, level, martialBonus, ms, realmName, styleCap, styleKey, honor,
} from './state';

const note = (ctx: Ctx | undefined, text: string) => { ctx?.notes.push(text); };

export function ensureTrack(s: RunState) { return openTrack(s, TRACK, 'martial'); }
export function ensureVigor(s: RunState) { if (!s.res.vigor) s.res.vigor = { cur: BASE_VIGOR, max: BASE_VIGOR }; }

/** Apply the fallback season cap when the power-system content doesn't declare `source`. */
function preCap(s: RunState, system: string, key: string, source: string, amt: number): { amt: number; capped: boolean } {
  const ps = find('powerSystem', system);
  if (ps?.sources.some(x => x.id === source)) return { amt, capped: false };
  const cap = FALLBACK_CAPS[source];
  if (cap === undefined) return { amt, capped: false };
  // S17: opening-test lives have the limit applied once, inside gainXp
  if (isOpeningLife(s)) return { amt, capped: false };
  const allowed = capped(s, `${key}:${source}`, amt, cap);
  return { amt: allowed, capped: allowed < amt };
}

/** Martial Level XP from a named source (drill, spar, combat, arena, master, manual, meditate, training, event). */
export function gainMartial(s: RunState, amount: number, source: string, scale = 1, ctx?: Ctx): GainResult {
  ensureTrack(s);
  const pc = preCap(s, 'martial', TRACK, source, Math.max(0, amount * scale));
  if (pc.amt <= 0) return { gained: 0, rankUps: 0, blocked: 'season_cap' };
  const r = gainXp(s, TRACK, pc.amt, source, 1, { cap: FALLBACK_CAPS[source] });
  if (r.gained) note(ctx, `+${r.gained} martial XP`);
  if (pc.capped && !r.blocked) r.blocked = 'season_cap';
  sync(s);
  return r;
}

/** Style XP. Dishonorable styles learn 30% faster; an honorable style whose Honor floor you've fallen below learns at half speed. */
export function gainStyle(s: RunState, id: string, amount: number, source: string, scale = 1, ctx?: Ctx): GainResult {
  if (!knowsStyle(s, id)) return { gained: 0, rankUps: 0 };
  const def = find('martialStyle', id);
  let amt = Math.max(0, amount * scale);
  if (def?.dishonorable) amt *= 1.3;
  if (def?.honorMin !== undefined && honor(s) < def.honorMin) amt *= 0.5;
  syncStyleCaps(s);
  const pc = preCap(s, STYLE_SYSTEM, styleKey(id), source, amt);
  if (pc.amt <= 0) return { gained: 0, rankUps: 0, blocked: 'season_cap' };
  const r = gainXp(s, styleKey(id), pc.amt, source, 1, { cap: FALLBACK_CAPS[source] });
  if (r.gained) note(ctx, `+${r.gained} ${def?.name ?? id} XP`);
  if (pc.capped && !r.blocked) r.blocked = 'season_cap';
  return r;
}

/** Learn a style (opens its track at Novice). Enforces the style's Honor floor and the dishonor lock. */
export function learnStyle(s: RunState, id: string, ctx?: Ctx): { ok: boolean; why?: string } {
  const def = find('martialStyle', id);
  if (!def) return { ok: false, why: `Unknown style ${id}.` };
  if (knowsStyle(s, id)) return { ok: false, why: `You already know ${def.name}.` };
  const why = honorRefusal(s, def.honorMin);
  if (why) { note(ctx, `${def.name}: ${why}`); return { ok: false, why }; }
  openTrack(s, styleKey(id), STYLE_SYSTEM, { rank: 1, maxRank: styleCap(level(s)) });
  ms(s).styles.push(id);
  log(s, `You learn the ${def.name} style.`, 'good');
  note(ctx, `Learned ${def.name}`);
  return { ok: true };
}

export function syncStyleCaps(s: RunState) {
  const cap = styleCap(level(s));
  for (const id of ms(s).styles) { const t = track(s, styleKey(id)); if (t) t.maxRank = cap; }
}

/**
 * Reconcile everything that depends on Martial Level: per-level heals, Vigor pool, style caps,
 * the `martial_affinity` flag, realm-change logs. Safe to call any time (idempotent).
 */
export function sync(s: RunState) {
  const st = ms(s);
  const lv = level(s);
  if (lv >= 1) ensureVigor(s);
  if (lv > st.seenLevel) {
    const before = realmName(s, st.seenLevel);
    for (let i = st.seenLevel; i < lv; i++) {
      for (const id of ['health', 'stamina', 'vigor'] as const) {
        const r = s.res[id];
        if (r) r.cur = Math.min(resMax(s, id), r.cur + PER_LEVEL[id]);
      }
    }
    const after = realmName(s, lv);
    if (after !== before) log(s, `Your martial realm rises: ${after}.`, 'gold');
    if (lv >= 10) log(s, 'You stand at the summit of the martial path. The Saint\'s Road lies open, if you choose to walk it.', 'gold');
  }
  st.seenLevel = lv;
  syncStyleCaps(s);
  if (isMartialCharacter(s)) s.flags.martial_affinity = true; else delete s.flags.martial_affinity;
}

// ------------------------------------------------------------------------------------- breakthrough trials
export type TrialKind = 'duel' | 'dungeon' | 'vision';
export const TRIALS: Record<TrialKind, { name: string; attr: 'might' | 'agility' | 'willpower'; slots: number; dcMod: number; desc: string }> = {
  duel: { name: 'Duel a master', attr: 'might', slots: 1, dcMod: 0, desc: 'Pay a master\'s purse and cross blades. Win, and they name your new realm.' },
  dungeon: { name: 'Hold a dungeon floor alone', attr: 'agility', slots: 2, dcMod: -1, desc: 'Survive a floor of a dungeon without help. Costs blood either way.' },
  vision: { name: 'Meditate through a vision', attr: 'willpower', slots: 1, dcMod: 1, desc: 'Sit until the vision comes, and do not flinch. Costs sanity.' },
};
export const trialTarget = (s: RunState) => level(s) + 1;
export const trialDc = (s: RunState, kind: TrialKind) => 12 + 2 * trialTarget(s) + TRIALS[kind].dcMod + (ms(s).crippled ? 3 : 0);
export const trialBonus = (s: RunState, kind: TrialKind) =>
  martialBonus(s) + bestStyleRank(s) + Math.floor(attr(s, TRIALS[kind].attr) / 4) + ms(s).focus;
export function trialCostText(s: RunState, kind: TrialKind) {
  const t = trialTarget(s);
  return kind === 'duel' ? `${10 * t} gold` : kind === 'dungeon' ? `${2 * t} health` : `${t} sanity`;
}
/** Odds as words unless an odds revealer grants exact (label 'martial_trial'). */
export function trialOdds(s: RunState, kind: TrialKind) {
  const dc = trialDc(s, kind), bonus = trialBonus(s, kind);
  const o = proOdds(s, bonus, dc, proFor(s, 'martial', TRACK, true));
  const p = o.crit + o.success;
  const check = { dc, using: [{ martial: true as const }], label: 'martial_trial' };
  const exact = REG.oddsRevealers.some(r => r(s, check) === 'exact');
  return { dc, bonus, pSuccess: p, text: exact ? `${Math.round(p * 100)}%` : band(p), mode: exact ? 'exact' : 'band' };
}

/** Roll a trial (the action path). Costs are paid by the caller. */
export function rollTrial(s: RunState, kind: TrialKind, ctx: Ctx): CheckTier {
  const die = d20(s);
  const tier = proTier(s, die, trialBonus(s, kind), trialDc(s, kind), proFor(s, 'martial', TRACK, true));
  resolveTrial(s, tier, kind, ctx);
  return tier;
}

/**
 * Apply a breakthrough trial result (used by the trial action and by the `martialBreakthrough` op from events).
 * success/crit: enter the next Martial Level. partial: progress setback, half Vigor.
 * fail: setback + injury + Vigor sickness for some seasons; at Level 7+ a chance of crippling.
 */
export function resolveTrial(s: RunState, tier: CheckTier, kind: TrialKind | undefined, ctx: Ctx): boolean {
  const t = track(s, TRACK);
  if (!t?.ready) { note(ctx, 'No breakthrough awaits.'); return false; }
  const st = ms(s);
  const target = trialTarget(s);
  st.lastTrial = s.clock.turn;
  st.trials.attempts++;
  st.focus = 0;
  if (tier === 'crit' || tier === 'success') {
    breakthrough(s, TRACK, true);
    st.trials.passed++;
    s.stats.depth_legacy = (s.stats.depth_legacy ?? 0) + target * 2;
    if (find('meter', 'fame')) addMeter(s, 'fame', target * 2 + (tier === 'crit' ? target : 0));
    if (kind === 'duel' && find('meter', 'honor')) addMeter(s, 'honor', 3); // a fair duel
    if (s.res.vigor) s.res.vigor.cur = resMax(s, 'vigor');
    log(s, `Breakthrough! You enter Martial Level ${target}.`, 'gold');
    note(ctx, `Martial Level ${target}`);
    sync(s);
    return true;
  }
  breakthrough(s, TRACK, false);
  st.trials.failed++;
  if (tier === 'partial') {
    if (s.res.vigor) s.res.vigor.cur = Math.floor(s.res.vigor.cur / 2);
    log(s, 'You fall just short of the breakthrough. Your progress slips.', 'bad');
    note(ctx, 'Breakthrough failed (close)');
    return false;
  }
  // full failure
  if (find('injury', 'trial_wound')) applyEffects(s, [{ op: 'injury', id: 'trial_wound' }], ctx);
  else if (s.res.health) { s.res.health.cur = Math.max(0, s.res.health.cur - 4 * target); note(ctx, `-${4 * target} health`); }
  const seasons = 1 + Math.ceil(target / 3);
  st.vigorSick = { until: s.clock.turn + seasons, amount: 5 * target };
  if (s.res.vigor) s.res.vigor.cur = Math.min(s.res.vigor.cur, resMax(s, 'vigor'));
  note(ctx, `Vigor sickness for ${seasons} seasons`);
  if (target >= 7 && chance(s, 0.1 * (target - 5))) {
    st.crippled++;
    if (find('injury', 'crippled')) applyEffects(s, [{ op: 'injury', id: 'crippled' }], ctx);
    log(s, 'The failed breakthrough cripples you. Your body will never be quite what it was.', 'bad');
    note(ctx, 'Crippled');
  } else log(s, 'The breakthrough fails. You are wounded and your Vigor gutters.', 'bad');
  return false;
}

export function clearVigorSickness(s: RunState) { delete ms(s).vigorSick; }
export { newCtx };
