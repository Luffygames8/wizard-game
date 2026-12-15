/** Feats & titles (§12): feat/title ops and conditions, auto-granting after actions. */
import { z } from 'zod';
import {
  all, find, addMeter, applyEffects, evalCond, log, bump, newCtx, registerCondition, registerEffect, getMeter, grantAchievement, gainCharXp,
  type Ctx, type RunState,
} from '../../core';
import { FEAT_FAME, SYS, TIERS, st, type FeatTier } from './state';
import type { Attr } from '../../data/schemas';

const tierIdx = (t: string) => TIERS.indexOf(t as FeatTier);
/** Number of held feats of at least `tier`. */
export function featCount(s: RunState, tier: FeatTier = 'minor'): number {
  const want = tierIdx(tier);
  return Object.keys(st(s).feats).filter(id => tierIdx(find('feat', id)?.tier ?? 'minor') >= want).length;
}
export const hasFeat = (s: RunState, id: string) => st(s).feats[id] !== undefined;

/** Grant a feat once: Fame by tier, Legacy (stat + meter), rewards. Returns false if already held or unknown. */
export function grantFeat(s: RunState, id: string, ctx: Ctx = newCtx()): boolean {
  const f = find('feat', id);
  const S = st(s);
  if (!f) { ctx.notes.push(`(unknown feat ${id})`); return false; }
  if (S.feats[id] !== undefined) return false;
  S.feats[id] = s.clock.turn;
  bump(s, 'feats');
  if (find('meter', 'fame')) addMeter(s, 'fame', FEAT_FAME[f.tier]);
  if (f.legacy) {
    bump(s, 'feat_legacy', f.legacy);
    if (find('meter', 'legacy')) addMeter(s, 'legacy', f.legacy);
  }
  ctx.notes.push(`Feat: ${f.name} (+${FEAT_FAME[f.tier]} Fame)`);
  log(s, `Feat — ${f.name}: ${f.desc}`, 'gold');
  applyEffects(s, f.rewards, ctx);
  // feats are the first achievements (roadmap §6.6): recorded for life, with character XP, and for great and
  // legendary milestones a permanent +1 to the attribute the feat leans on most
  if (grantAchievement(s, `feat:${id}`)) {
    gainCharXp(s, ACHIEVEMENT_XP[f.tier], 'discovery');
    if (f.tier === 'great' || f.tier === 'legendary') {
      const best = (Object.entries(s.hero.attrs) as [Attr, number][]).sort((x, y) => y[1] - x[1])[0][0];
      applyEffects(s, [{ op: 'attr', id: best, amount: 1 }], ctx);
    }
  }
  return true;
}
const ACHIEVEMENT_XP: Record<FeatTier, number> = { minor: 40, notable: 100, great: 250, legendary: 600 };

export function titleEarned(s: RunState, id: string): boolean {
  const S = st(s);
  if (S.titles[id] !== undefined) return true;
  const t = find('title', id);
  if (!t) return false;
  const held = find('title', S.held[t.track]);
  return !!held && held.order > t.order;
}
export function grantTitle(s: RunState, id: string, ctx: Ctx = newCtx()): boolean {
  const t = find('title', id);
  if (!t) { ctx.notes.push(`(unknown title ${id})`); return false; }
  const S = st(s);
  if (S.titles[id] !== undefined) return false;
  S.titles[id] = s.clock.turn;
  const cur = find('title', S.held[t.track]);
  if (!cur || t.order >= cur.order) S.held[t.track] = id;
  bump(s, 'titles');
  ctx.notes.push(`Title: ${t.name}`);
  if (t.order > 0) log(s, `You are now known as ${t.name}. ${t.desc}`, 'gold');
  return true;
}
/** Mods of the active title on each track. */
export const heldTitleMods = (s: RunState) => Object.values(st(s).held).flatMap(id => find('title', id)?.mods ?? []);

/** A condition that references another system's leaf not installed yet counts as false (never throws). */
export function safeCond(s: RunState, cond: object | undefined, ctx: Ctx = newCtx()): boolean {
  try { return evalCond(s, cond as never, ctx); } catch { return false; }
}
export function titleReqMet(s: RunState, id: string): boolean {
  const t = find('title', id);
  if (!t) return false;
  const fame = find('meter', 'fame') ? getMeter(s, 'fame') : 0;
  if (t.req.fame !== undefined && fame < t.req.fame) return false;
  for (const r of t.req.feats) if (featCount(s, r.tier) < r.count) return false;
  return safeCond(s, t.req.cond);
}

/** Post-action/season: grant every feat whose trigger holds and every title whose requirements hold. */
export function autoGrant(s: RunState) {
  if (s.status !== 'active') return;
  const S = st(s);
  for (let pass = 0; pass < 4; pass++) {
    let changed = false;
    for (const f of all('feat')) {
      if (!f.trigger || S.feats[f.id] !== undefined) continue;
      if (safeCond(s, f.trigger)) changed = grantFeat(s, f.id) || changed;
    }
    for (const t of [...all('title')].sort((a, b) => a.order - b.order)) {
      if (S.titles[t.id] !== undefined) continue;
      const held = find('title', S.held[t.track]);
      if (held && held.order >= t.order) continue; // Hero holders never become Infamous by drift, and vice versa
      if (titleReqMet(s, t.id)) changed = grantTitle(s, t.id) || changed;
    }
    if (!changed || s.status !== 'active') break;
  }
}

export function installFeats() {
  registerEffect('feat', (s, e, c) => { grantFeat(s, e.id, c); }, { owner: SYS, schema: z.object({ op: z.literal('feat'), id: z.string() }).strict() });
  registerEffect('title', (s, e, c) => { grantTitle(s, e.id, c); }, { owner: SYS, schema: z.object({ op: z.literal('title'), id: z.string() }).strict() });
  registerCondition('feat', (s, a: string) => hasFeat(s, a), { owner: SYS, schema: z.string() });
  registerCondition('title', (s, a: string) => titleEarned(s, a), { owner: SYS, schema: z.string() });
}
