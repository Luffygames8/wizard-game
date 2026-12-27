/**
 * Taming (§9): requirement (affinity match OR item/spell/potion), a bond check scaled by rarity,
 * failure can injure you or anger the beast, released beasts remember you.
 */
import { TAMER_TRACK } from './model';
import { deed } from '../../core/deeds';
import { isOpeningLife } from '../../core/opening';
import { withoutProof } from '../../core/progress';
import type { CheckDef } from '../../data/schemas';
import {
  find, REG, evalCond, hasCapability, rollCheck, oddsView, chance, applyEffects, bump, log, type Ctx, type RunState, type CheckTier, rollPro, band, proOdds, proFor,
} from '../../core';
import {
  st, beastDef, rarityIdx, RARITY_DC, makeBeast, addToParty, tamerXp, isTamerClass, type BeastDef,
} from './model';

export const ANGER_SEASONS = 8;
export const ANGER_DC = 4;
export const MEMORY_DC = 6;
export const AFFINITY_DC = 2;
export const CALM_BOND_COST = 10;

/** Does the hero match one of the beast's affinities? Entries match class, race, lineage, a school they hold,
 * an element of a beast in the party, or the flag "affinity:<x>". */
export function affinityMatch(s: RunState, d: BeastDef): string | undefined {
  for (const a of d.tame.affinity) {
    if (s.hero.class === a || s.hero.race === a || s.hero.lineage === a) return a;
    if (s.flags[`affinity:${a}`]) return a;
    if (REG.conditions.has('school') && evalCond(s, { school: { id: a } })) return a;
    if (st(s).party.some(b => beastDef(b.def)?.element === a || b.element2 === a)) return a;
  }
  return undefined;
}
/** Does the hero hold one of the beast's taming items? Entries match an inventory item, a known spell,
 * a potion (capability "potion") or a spell utility tag (capability "spellTag"). */
export function itemMatch(s: RunState, d: BeastDef): { id: string; consumable: boolean } | undefined {
  for (const it of d.tame.items) {
    if ((s.inventory.find(i => i.id === it)?.qty ?? 0) > 0) return { id: it, consumable: true };
    if (REG.conditions.has('spell') && evalCond(s, { spell: it })) return { id: it, consumable: false };
    if (hasCapability(s, { potion: it })) return { id: it, consumable: false };
    if (hasCapability(s, { spellTag: it })) return { id: it, consumable: false };
  }
  return undefined;
}

export interface TamePlan { ok: boolean; why?: string; dc: number; check: CheckDef; parts: Record<string, number>; item?: { id: string; consumable: boolean } }
/** Everything needed to show (and roll) a taming attempt. */
export function tamePlan(s: RunState, beastId: string, dcMod = 0): TamePlan {
  const d = beastDef(beastId);
  const check: CheckDef = { dc: 99, using: [{ tamer: true }, { attr: 'charisma' }, { attr: 'willpower' }], label: 'tame' };
  if (!d) return { ok: false, why: 'Unknown beast', dc: 99, check, parts: {} };
  const b = st(s);
  const parts: Record<string, number> = { base: d.tame.dc, rarity: RARITY_DC[rarityIdx(d.rarity)] };
  if (dcMod) parts.situation = dcMod;
  let why: string | undefined;
  if (d.tame.chain && s.chains[d.tame.chain] !== 'done') why = 'It does not trust you yet (finish its quest)';
  const aff = affinityMatch(s, d);
  const item = itemMatch(s, d);
  const needsSomething = d.tame.affinity.length > 0 || d.tame.items.length > 0;
  if (needsSomething && !aff && !item) why ??= 'You need an affinity it recognises, or the right item, spell or potion';
  if (aff) parts.affinity = -AFFINITY_DC;
  const lost = b.lost[d.id];
  if (lost && (lost.how === 'released')) parts.memory = -MEMORY_DC;
  else if (lost && (lost.how === 'fled' || lost.how === 'feral')) parts.memory = 2;
  const ang = b.angered[d.id];
  if (ang !== undefined && s.clock.turn - ang < ANGER_SEASONS) parts.angered = ANGER_DC;
  if (b.trust[d.id]) parts.trust = -b.trust[d.id];
  if ((s.res.bond?.cur ?? 0) >= CALM_BOND_COST) parts.calm = -2;
  const dc = Object.values(parts).reduce((a, x) => a + x, 0);
  return { ok: !why, why, dc, check: { ...check, dc }, parts, item };
}
export function tameOdds(s: RunState, beastId: string, dcMod = 0) { return tamerOdds(s, tamePlan(s, beastId, dcMod).check); }
/** The odds as they are shown: a talent the tamer knows of counts in them. */
export function tamerOdds(s: RunState, check: CheckDef) {
  const view = oddsView(s, check);
  if (!isOpeningLife(s)) return view;
  const o = proOdds(s, view.bonus, check.dc, proFor(s, 'bond', TAMER_TRACK)), pSuccess = o.crit + o.success;
  return { ...view, odds: o, pSuccess, band: band(pSuccess), text: view.mode === 'exact' ? `${Math.round(pSuccess * 100)}%` : band(pSuccess) };
}

/** Roll a taming attempt. Returns the tier (or undefined if not allowed). */
export function attemptTame(s: RunState, beastId: string, dcMod: number, ctx: Ctx): CheckTier | undefined {
  const plan = tamePlan(s, beastId, dcMod);
  const d = beastDef(beastId);
  if (!d || !plan.ok) { ctx.notes.push(plan.why ?? 'Cannot tame'); return undefined; }
  const b = st(s);
  if (plan.parts.calm) s.res.bond.cur -= CALM_BOND_COST;
  if (plan.item?.consumable) applyEffects(s, [{ op: 'item', id: plan.item.id, qty: -1 }], ctx);
  const r = rollPro(s, plan.check, 'bond', 'tamer');
  const ri = rarityIdx(d.rarity);
  bump(s, 'tameAttempts');
  if (r.tier === 'crit' || r.tier === 'success') {
    const memory = b.lost[d.id]?.how === 'released' ? b.lost[d.id].bond : 0;
    const inst = makeBeast(s, d.id, { bond: Math.max(r.tier === 'crit' ? 2 : 1, memory) });
    delete b.trust[d.id]; delete b.angered[d.id]; delete s.flags[`beast_angered:${d.id}`];
    if (memory) ctx.notes.push(`${d.name} remembers you`);
    addToParty(s, inst, ctx.notes);
    tamerXp(s, 15 + 10 * ri, 'tame', ctx.scale);
    deed(s, { craft: 'beasts', kind: 'tame', diff: ri + 1 });
    bump(s, 'beastsTamed');
  } else if (r.tier === 'partial') {
    b.trust[d.id] = Math.min(6, (b.trust[d.id] ?? 0) + 2);
    ctx.notes.push(`${d.name} hesitates — it trusts you a little more`);
    const teach = () => { tamerXp(s, 5 + 2 * ri, 'tame', ctx.scale); };
    if (isOpeningLife(s)) withoutProof(teach); else teach();
  } else {
    // failure: injure you or anger it (rarer beasts are prouder)
    if (chance(s, 0.4 + ri * 0.05)) {
      b.angered[d.id] = s.clock.turn;
      s.flags[`beast_angered:${d.id}`] = true;
      ctx.notes.push(`${d.name} is angered`);
      log(s, `${d.name} is angered by your attempt and will not forget it soon.`, 'bad');
      if (find('event', 'beast_angered')) s.queue.push('beast_angered');
    } else {
      const dmg = 3 + 2 * ri;
      applyEffects(s, [{ op: 'res', id: 'health', amount: -dmg }], ctx);
      if (ri >= 3 && find('injury', 'beast_mauled') && chance(s, 0.25)) applyEffects(s, [{ op: 'injury', id: 'beast_mauled' }], ctx);
      log(s, `${d.name} lashes out as you try to tame it.`, 'bad');
    }
  }
  return r.tier;
}

/** Tamers see the exact odds of their tame checks. */
export const tamerSeesExact = (s: RunState, check: CheckDef) => check.label === 'tame' && isTamerClass(s);
