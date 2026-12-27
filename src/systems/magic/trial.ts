/**
 * Breakthrough trials (§5): from Adept up, entering a rank needs a multi-step trial:
 *   1. guide    — find a teacher (gold, or free with a mentor) or a text (a tome / forbidden text: sanity, maybe corruption)
 *   2. reagents — consume a reagent item or buy them with gold
 *   3. trial    — d20 + best of (school bonus, willpower/2) + preparation vs DC; once per season
 * Success → core breakthrough() (rank up, spells unlock, Prestige). Partial → mild backlash, may retry next season.
 * Failure → breakthrough(false) (lose 40% progress) + a full backlash roll (injury, mana burn, sanity, corruption; T4–T5 can kill).
 */
import { proFor, proOdds, proTier, } from '../../core';
import type { CheckDef } from '../../data/schemas';
import { REG } from '../../core/registry';
import { checkBonus, tierFor, tierOdds, band } from '../../core/checks';
import { d20 } from '../../core/rng';
import { breakthrough } from '../../core/progress';
import { relation } from '../../core/relations';
import { find } from '../../core/db';
import { log, type RunState, type CheckTier } from '../../core/state';
import type { Ctx } from '../../core/registry';
import {
  DARK, fullBacklash, keyOf, mildBacklash, ms, onRankUp, prestige, rankLabel, schoolName, schoolTrack, tierOf,
} from './lib';

export type GuideVia = 'teacher' | 'text';
export type ReagentVia = 'gold' | 'item';

export const trialDc = (s: RunState, id: string) => 10 + (schoolTrack(s, id)?.rank ?? 0) + 1 + tierOf(id);
export const teacherCost = (s: RunState, id: string) => 25 * tierOf(id) * ((schoolTrack(s, id)?.rank ?? 0) + 1);
export const reagentCost = (s: RunState, id: string) => 15 * tierOf(id) * ((schoolTrack(s, id)?.rank ?? 0) + 1);
export const textSanity = (id: string) => 3 * tierOf(id);

const hasTag = (s: RunState, tag: string) => s.inventory.find(i => i.qty > 0 && find('item', i.id)?.tags.includes(tag));
/** A mentor for the breakthrough: flag magic:mentor:<school>, or a known NPC with skill school:<id> ≥ next rank and relation ≥ 40. */
export function freeTeacher(s: RunState, id: string): string | undefined {
  if (s.flags[`magic:mentor:${id}`]) return 'mentor';
  const next = (schoolTrack(s, id)?.rank ?? 0) + 1;
  return Object.values(s.npcs).find(n => n.alive && (n.skills[keyOf(id)] ?? 0) >= next && relation(s, n.id).value >= 40)?.id;
}
export const textItem = (s: RunState, id: string) => hasTag(s, `tome:${id}`) ?? hasTag(s, 'forbidden_text');
export const reagentItem = (s: RunState, id: string) => hasTag(s, `reagent:${id}`) ?? hasTag(s, 'reagent');

export function trialCheck(id: string): CheckDef { return { dc: 0, using: [{ school: id }, { attr: 'willpower' }], label: 'breakthrough' }; }
/** Odds for the trial step, as the player sees them (words unless an odds revealer grants exact). */
export function trialOdds(s: RunState, id: string) {
  const check = { ...trialCheck(id), dc: trialDc(s, id) };
  const prep = ms(s).trials[id]?.prep ?? 0;
  const bonus = checkBonus(s, check).bonus + prep;
  const o = proOdds(s, bonus, check.dc, proFor(s, 'magic', keyOf(id), true));
  const p = o.crit + o.success;
  const exact = REG.oddsRevealers.some(r => r(s, check) === 'exact');
  return { bonus, dc: check.dc, odds: o, pSuccess: p, mode: exact ? 'exact' as const : 'band' as const, text: exact ? `${Math.round(p * 100)}%` : band(p) };
}
/** What the UI shows for a ready school: current step and its costs. */
export function breakthroughPlan(s: RunState, id: string) {
  const t = schoolTrack(s, id);
  if (!t?.ready) return undefined;
  const tr = ms(s).trials[id] ?? { step: 'guide', prep: 0 };
  return {
    school: id, toRank: t.rank + 1, toRankName: rankLabel(t.rank + 1), step: tr.step, prep: tr.prep,
    teacher: { gold: freeTeacher(s, id) ? 0 : teacherCost(s, id), free: !!freeTeacher(s, id) },
    text: { available: !!textItem(s, id), sanity: textSanity(id), corruption: DARK.has(id) ? 2 * tierOf(id) : 0 },
    reagents: { gold: reagentCost(s, id), item: reagentItem(s, id)?.id },
    triedThisSeason: !!s.caps[`magic:trial:${id}`],
    odds: trialOdds(s, id),
  };
}

export interface StepResult { ok: boolean; msg: string; tier?: CheckTier }
/** Perform the current step of a school's breakthrough. */
export function breakthroughStep(s: RunState, id: string, via: string | undefined, ctx: Ctx): StepResult {
  const t = schoolTrack(s, id);
  if (!t?.ready) return { ok: false, msg: 'No breakthrough awaits in that school.' };
  const st = ms(s);
  const tr = (st.trials[id] ??= { step: 'guide', prep: 0 });
  const name = schoolName(id);
  if (tr.step === 'guide') {
    const want = via ?? (freeTeacher(s, id) ? 'teacher' : textItem(s, id) ? 'text' : 'teacher');
    if (want === 'text') {
      const it = textItem(s, id);
      if (!it) return { ok: false, msg: `You have no text on ${name}.` };
      s.res.sanity && (s.res.sanity.cur = Math.max(0, s.res.sanity.cur - textSanity(id)));
      if (DARK.has(id) && s.res.corruption) s.res.corruption.cur = Math.min(100, s.res.corruption.cur + 2 * tierOf(id));
      tr.prep += 1;
      ctx.notes.push(`−${textSanity(id)} sanity`);
    } else {
      const free = freeTeacher(s, id);
      const cost = free ? 0 : teacherCost(s, id);
      if (s.gold < cost) return { ok: false, msg: `A ${name} teacher asks ${cost} gold.` };
      s.gold -= cost;
      if (cost) ctx.notes.push(`−${cost} gold`);
      tr.prep += free ? 3 : 2;
    }
    tr.step = 'reagents';
    return { ok: true, msg: `You find guidance for the ${name} breakthrough. Now gather reagents.` };
  }
  if (tr.step === 'reagents') {
    const it = reagentItem(s, id);
    const want = via ?? (it ? 'item' : 'gold');
    if (want === 'item') {
      if (!it) return { ok: false, msg: 'You have no suitable reagents.' };
      it.qty -= 1; if (it.qty <= 0) s.inventory.splice(s.inventory.indexOf(it), 1);
      tr.prep += 1;
    } else {
      const cost = reagentCost(s, id);
      if (s.gold < cost) return { ok: false, msg: `The reagents cost ${cost} gold.` };
      s.gold -= cost; ctx.notes.push(`−${cost} gold`);
    }
    tr.step = 'trial';
    return { ok: true, msg: `The reagents for the ${name} trial are ready.` };
  }
  // trial
  const capKey = `magic:trial:${id}`;
  if (s.caps[capKey]) return { ok: false, msg: 'You must recover before attempting the trial again this season.' };
  s.caps[capKey] = 1;
  const check = { ...trialCheck(id), dc: trialDc(s, id) };
  const bonus = checkBonus(s, check).bonus + tr.prep;
  const die = d20(s);
  const tier = proTier(s, die, bonus, check.dc, proFor(s, 'magic', keyOf(id), true));
  const from = t.rank;
  if (tier === 'crit' || tier === 'success') {
    breakthrough(s, keyOf(id), true);
    delete st.trials[id];
    onRankUp(s, id, from, t.rank);
    prestige(s, t.rank * tierOf(id));
    if (tier === 'crit' && s.res.sanity) s.res.sanity.cur = Math.min(s.res.sanity.max, s.res.sanity.cur + 5);
    log(s, `Breakthrough! ${name}: ${rankLabel(t.rank)}.`, 'good');
    return { ok: true, tier, msg: `${tier === 'crit' ? 'A flawless breakthrough' : 'You break through'}: ${name} ${rankLabel(t.rank)}.` };
  }
  if (tier === 'partial') {
    const text = mildBacklash(s, id, ctx);
    return { ok: true, tier, msg: `You survive the trial but do not break through. ${text} You may try again next season.` };
  }
  breakthrough(s, keyOf(id), false);
  delete st.trials[id];
  const text = fullBacklash(s, id, ctx);
  log(s, `The ${name} breakthrough fails. ${text}`, 'bad');
  return { ok: true, tier, msg: `The trial fails. ${text}` };
}
