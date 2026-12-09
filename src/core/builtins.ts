/** Core condition leaves, effect ops, check providers, season hooks, loss checks and basic actions. */
import { z } from 'zod';
import { ATTRS, SEASONS, TIMES, type Attr, type Effect } from '../data/schemas';
import { all, find, get } from './db';
import {
  registerAction, registerActionOptions, registerCheckProvider, registerCondition, registerEffect, registerLossCheck, registerPostAction, registerSeasonHook, type Ctx,
} from './registry';
import { chance, weighted } from './rng';
import { bump, log, type RunState } from './state';
import { evalCond, inRange, oneOf } from './conditions';
import { applyEffects, newCtx } from './effects';
import { addMeter, decayMeters, getMeter } from './meters';
import { addRel, relation } from './relations';
import { ageYears, seasonName, spendTime, timeOfDay, year, endSeason, SEASON_MINUTES, formatDuration, travelMinutes } from './clock';
import { attr, resMax, modded } from './mods';
import { doomMax, endRun, startCalamity, updateCalamityStage } from './run';
import { drawEvent, releaseScheduled, setChain, startEvent, pumpQueue } from './events';
import { novelty, repeatMult } from './actions';
import { hasCapability } from './capabilities';
import { installCharacter } from './character';
import { ageNpcs } from './npcage';
import { installItems, provenanceNow } from './items';
import { isUnique, claimUnique, releaseUnique, searchForUnique, announceUnique } from './uniques';

const O = 'core';
const range = z.object({ min: z.number().optional(), max: z.number().optional() }).strict();
const strOrArr = z.union([z.string(), z.array(z.string())]);
const curLoc = (s: RunState) => find('location', s.location);
const curRegion = (s: RunState) => find('region', curLoc(s)?.region ?? '');
const npcOf = (id: string, ctx: Ctx) => (id === '$npc' ? ctx.npc : id);
/**
 * Realms: Undead races (realm "underworld") live in the Underworld. Reaching the surface needs a "veil"
 * (item tag, spell utility tag or flag); the living need an "underworld_passage" (writ, guide, death-touched magic).
 * Systems may grant either by setting the flag.
 */
export function canCrossRealm(s: RunState, to: string): boolean {
  const key = to === 'surface' ? 'veil' : 'underworld_passage';
  const undead = find('race', s.hero.race)?.realm === 'underworld';
  if (to === 'underworld' && undead) return true;
  if (to === 'surface' && !undead) return true;
  return !!s.flags[key] || s.inventory.some(i => i.qty > 0 && find('item', i.id)?.tags.includes(key));
}
let installed = false;

export function installCore() {
  if (installed) return;
  installed = true;
  installCharacter(O);
  installItems(O);
  // ------------------------------------------------------------ conditions
  registerCondition('all', (s, a: object[], c) => a.every(x => evalCond(s, x, c)), { owner: O });
  registerCondition('any', (s, a: object[], c) => a.some(x => evalCond(s, x, c)), { owner: O });
  registerCondition('not', (s, a: object, c) => !evalCond(s, a, c), { owner: O });
  registerCondition('attr', (s, a) => inRange(attr(s, a.id), a), { owner: O, schema: range.extend({ id: z.enum(ATTRS) }) });
  registerCondition('res', (s, a) => { const r = s.res[a.id]; if (!r) return false; const v = a.pct ? (r.cur / resMax(s, a.id)) * 100 : r.cur; return inRange(v, a); },
    { owner: O, schema: range.extend({ id: z.string(), pct: z.boolean().optional() }) });
  registerCondition('gold', (s, a) => inRange(s.gold, a), { owner: O, schema: range });
  registerCondition('meter', (s, a) => !!find('meter', a.id) && inRange(getMeter(s, a.id, a.key), a), { owner: O, schema: range.extend({ id: z.string(), key: z.string().optional() }) });
  registerCondition('flag', (s, a: string) => !!s.flags[a], { owner: O, schema: z.string() });
  registerCondition('notFlag', (s, a: string) => !s.flags[a], { owner: O, schema: z.string() });
  registerCondition('flagIs', (s, a) => s.flags[a.id] === a.value, { owner: O });
  registerCondition('class', (s, a) => oneOf(s.hero.class, a), { owner: O, schema: strOrArr });
  registerCondition('race', (s, a) => oneOf(s.hero.race, a), { owner: O, schema: strOrArr });
  registerCondition('lineage', (s, a) => oneOf(s.hero.lineage, a), { owner: O, schema: strOrArr });
  registerCondition('background', (s, a) => oneOf(s.hero.background, a), { owner: O, schema: strOrArr });
  registerCondition('gift', (s, a: string) => s.hero.gift === a, { owner: O, schema: z.string() });
  registerCondition('flaw', (s, a: string) => s.hero.flaw === a, { owner: O, schema: z.string() });
  registerCondition('location', (s, a) => oneOf(s.location, a), { owner: O, schema: strOrArr });
  registerCondition('region', (s, a) => oneOf(curLoc(s)?.region, a), { owner: O, schema: strOrArr });
  registerCondition('locationKind', (s, a) => oneOf(curLoc(s)?.kind, a), { owner: O, schema: strOrArr });
  registerCondition('realm', (s, a: string) => (curRegion(s)?.realm ?? 'surface') === a, { owner: O, schema: z.string() });
  registerCondition('service', (s, a: string) => !!curLoc(s)?.services.some(x => x === a || x.startsWith(`${a}:`)), { owner: O, schema: z.string() });
  registerCondition('season', (s, a) => oneOf(seasonName(s), a), { owner: O, schema: z.union([z.enum(SEASONS), z.array(z.enum(SEASONS))]) });
  registerCondition('time', (s, a) => oneOf(timeOfDay(s), a), { owner: O, schema: z.union([z.enum(TIMES), z.array(z.enum(TIMES))]) });
  registerCondition('age', (s, a) => inRange(ageYears(s), a), { owner: O, schema: range });
  registerCondition('year', (s, a) => inRange(year(s), a), { owner: O, schema: range });
  registerCondition('calamity', (s, a) => oneOf(s.calamity.id, a), { owner: O, schema: strOrArr });
  registerCondition('doom', (s, a) => inRange(a.pct ? (s.calamity.doom / doomMax(s)) * 100 : s.calamity.doom, a), { owner: O, schema: range.extend({ pct: z.boolean().optional() }) });
  registerCondition('calamityStage', (s, a) => inRange(s.calamity.stage, a), { owner: O, schema: range });
  registerCondition('item', (s, a) => { const id = typeof a === 'string' ? a : a.id; const q = typeof a === 'string' ? 1 : a.qty ?? 1; return (s.inventory.find(i => i.id === id)?.qty ?? 0) >= q; }, { owner: O });
  registerCondition('stat', (s, a) => { const v = s.stats[a.id] ?? 0; return v >= (a.min ?? -Infinity) && v <= (a.max ?? Infinity); },
    { owner: O, schema: z.object({ id: z.string(), min: z.number().optional(), max: z.number().optional() }).strict() });
  registerCondition('itemTag', (s, a: string) => s.inventory.some(i => i.qty > 0 && (find('item', i.id)?.tags.includes(a) ?? false)), { owner: O, schema: z.string() });
  registerCondition('injury', (s, a: string) => s.injuries.includes(a), { owner: O, schema: z.string() });
  registerCondition('unlocked', (s, a: string) => !!s.flags[`unlock:${a}`], { owner: O, schema: z.string() });
  registerCondition('metaKnown', (s, a: string) => !!s.flags[`meta:${a}`], { owner: O, schema: z.string() });
  registerCondition('ascension', (s, a) => inRange(s.ascension, a), { owner: O, schema: range });
  registerCondition('rel', (s, a, c) => { const id = npcOf(a.npc, c); return !!id && inRange(relation(s, id).value, a); }, { owner: O, schema: range.extend({ npc: z.string() }) });
  registerCondition('chain', (s, a) => { const st = s.chains[a.id]; return a.step === undefined ? st !== undefined && st !== 'done' && st !== 'failed' : oneOf(st, a.step); },
    { owner: O, schema: z.object({ id: z.string(), step: strOrArr.optional() }).strict() });
  registerCondition('seen', (s, a: string) => s.seen[a] !== undefined, { owner: O, schema: z.string() });
  registerCondition('chance', (s, a: number) => chance(s, a), { owner: O, schema: z.number().min(0).max(1) });
  registerCondition('status', (s, a: string) => s.status === a, { owner: O, schema: z.string() });

  // ------------------------------------------------------------ effects
  const spendable = (s: RunState, e: { amount: number }) => e.amount >= 0 || s.gold >= -e.amount;
  registerEffect('gold', (s, e, c) => {
    const amt = Math.round(e.scale ? e.amount * c.scale : e.amount);
    const real = amt > 0 ? Math.round(modded(s, 'gold:income', amt)) : amt;
    s.gold = Math.max(0, s.gold + real);
    if (real) c.notes.push(`${real > 0 ? '+' : ''}${real} gold`);
    if (real > 0) bump(s, 'goldEarned', real);
  }, { owner: O, affordable: spendable });
  registerEffect('pay', (s, e, c) => {
    const paid = Math.min(s.gold, e.amount);
    s.gold -= paid;
    const rest = e.amount - paid;
    if (rest > 0 && e.allowDebt) { s.debt.amount += rest; c.notes.push(`${rest} gold added to your debt`); }
    c.notes.push(`−${paid} gold`);
  }, { owner: O, affordable: (s, e) => e.allowDebt || s.gold >= e.amount });
  registerEffect('debt', (s, e, c) => { s.debt.amount = Math.max(0, s.debt.amount + e.amount); c.notes.push(`Debt ${e.amount > 0 ? '+' : ''}${e.amount}`); }, { owner: O });
  registerEffect('res', (s, e, c) => {
    let r = s.res[e.id];
    if (!r) r = s.res[e.id] = { cur: 0, max: 100 };
    let amt = Math.round(e.scale ? e.amount * c.scale : e.amount);
    // Undead (flag no_mortal_healing) gain only half from ordinary healing; grave salts and rites are written as larger heals.
    if (e.id === 'health' && amt > 0 && s.flags.no_mortal_healing && c.source !== 'undead_heal') amt = Math.max(1, Math.floor(amt / 2));
    const before = r.cur;
    r.cur = Math.max(0, Math.min(resMax(s, e.id), r.cur + amt));
    if (r.cur !== before) c.notes.push(`${r.cur > before ? '+' : ''}${r.cur - before} ${e.id}`);
  }, { owner: O, affordable: (s, e) => e.amount >= 0 || ['corruption', 'toxicity', 'stagnation'].includes(e.id) || (s.res[e.id]?.cur ?? 0) >= -e.amount });
  registerEffect('resMax', (s, e, c) => { const r = (s.res[e.id] ??= { cur: 0, max: 0 }); r.max = Math.max(1, r.max + e.amount); if (e.amount > 0) r.cur += e.amount; r.cur = Math.min(r.cur, r.max); c.notes.push(`Max ${e.id} ${e.amount > 0 ? '+' : ''}${e.amount}`); }, { owner: O });
  registerEffect('attr', (s, e, c) => { const id = e.id as Attr; s.hero.attrs[id] = Math.max(1, Math.min(30, s.hero.attrs[id] + e.amount)); c.notes.push(`${id} ${e.amount > 0 ? '+' : ''}${e.amount}`); }, { owner: O, schema: z.object({ op: z.string(), id: z.enum(ATTRS), amount: z.number() }) });
  registerEffect('item', (s, e, c) => {
    const qty = e.qty ?? 1;
    if (qty > 0 && find('artifact', e.id)) { applyEffects(s, [{ op: 'artifact', id: e.id }], c); return; } // artifacts are unique
    const st = s.inventory.find(i => i.id === e.id);
    if (qty < 0 && st && isUnique(e.id) && st.qty + qty <= 0) releaseUnique(s, e.id, c.source?.includes('sell') ? 'sold' : 'transferred');
    if (qty > 0) { if (st) st.qty += qty; else s.inventory.push({ id: e.id, qty, prov: [provenanceNow(s, c.source ?? 'acquired')] }); }
    else if (st) { st.qty += qty; if (st.qty <= 0) s.inventory.splice(s.inventory.indexOf(st), 1); }
    c.notes.push(`${qty > 0 ? '+' : ''}${qty} ${find('item', e.id)?.name ?? e.id}`);
  }, { owner: O, affordable: (s, e) => (e.qty ?? 1) >= 0 || (s.inventory.find(i => i.id === e.id)?.qty ?? 0) >= -(e.qty ?? 1) });
  registerEffect('artifact', (s, e, c) => {
    const a = find('artifact', e.id);
    if (!a || s.inventory.some(i => i.id === e.id && i.qty > 0)) return;
    // one per life: refuse duplicates from any source (chest, monster, merchant, repeat clear)
    if (!claimUnique(s, e.id, c.source ?? 'found')) { c.notes.push(`${a.name} is already elsewhere in the world`); return; }
    s.inventory.push({ id: e.id, qty: 1 });
    c.notes.push(`Artifact: ${a.name}`);
    applyEffects(s, a.effectsOnGain, c);
  }, { owner: O, schema: z.object({ op: z.literal('artifact'), id: z.string() }).strict() });
  registerEffect('flag', (s, e) => { s.flags[e.id] = e.value ?? true; }, { owner: O });
  registerEffect('unflag', (s, e) => { delete s.flags[e.id]; }, { owner: O });
  registerEffect('meter', (s, e, c) => {
    const amt = e.scale ? e.amount * c.scale : e.amount;
    const d = addMeter(s, e.id, amt, e.key);
    if (Math.round(d)) c.notes.push(`${find('meter', e.id)?.name ?? e.id} ${d > 0 ? '+' : ''}${Math.round(d)}`);
  }, { owner: O, affordable: (s, e) => e.amount >= 0 || !find('meter', e.id)?.spendable || getMeter(s, e.id, e.key) >= -e.amount });
  registerEffect('rel', (s, e, c) => { const id = npcOf(e.npc, c); if (!id) return; addRel(s, id, e.amount); c.notes.push(`${s.npcs[id]?.name ?? id}: ${e.amount > 0 ? '+' : ''}${e.amount}`); }, { owner: O });
  registerEffect('time', (s, e) => spendTime(s, e.slots), { owner: O });
  registerEffect('age', (s, e) => { s.hero.ageSeasons += e.seasons; }, { owner: O });
  registerEffect('injury', (s, e, c) => { if (!s.injuries.includes(e.id)) { s.injuries.push(e.id); c.notes.push(`Injury: ${find('injury', e.id)?.name ?? e.id}`); bump(s, 'injuries'); } }, { owner: O });
  registerEffect('cure', (s, e, c) => { const i = s.injuries.indexOf(e.id); if (i >= 0) { s.injuries.splice(i, 1); c.notes.push(`Cured: ${find('injury', e.id)?.name ?? e.id}`); } }, { owner: O });
  registerEffect('doom', (s, e, c) => {
    if (!s.calamity.started) {
      // before the trigger, ominous deeds hasten the trigger chain instead of filling the clock
      if (e.amount > 0 && s.calamity.id) { s.calamity.triggerAge = Math.max(15, s.calamity.triggerAge - 1); c.notes.push('The omens grow darker'); }
      return;
    }
    s.calamity.doom = Math.max(0, s.calamity.doom + e.amount); c.notes.push(`Doom ${e.amount > 0 ? '+' : ''}${e.amount}`); updateCalamityStage(s);
  }, { owner: O });
  registerEffect('schedule', (s, e) => { s.scheduled.push({ event: e.event, due: s.clock.turn + e.inSeasons, location: e.location }); }, { owner: O });
  registerEffect('chain', (s, e, c) => setChain(s, e.id, e.to, c), { owner: O });
  registerEffect('discover', (s, e, c) => { if (!s.discovered.includes(e.location)) { s.discovered.push(e.location); novelty(s); c.notes.push(`Discovered ${find('location', e.location)?.name ?? e.location}`); } }, { owner: O });
  registerEffect('travel', (s, e) => {
    s.location = e.location;
    if (!s.discovered.includes(e.location)) { s.discovered.push(e.location); novelty(s); }
    // like the travel action: the roads out of where you arrive are known (otherwise a homeland start strands you)
    for (const n of Object.keys(find('location', e.location)?.connections ?? {})) if (!s.discovered.includes(n) && !find('location', n)?.hidden) s.discovered.push(n);
  }, { owner: O });
  registerEffect('startEvent', (s, e) => { s.queue.unshift(e.event); }, { owner: O });
  registerEffect('random', (s, e, c) => { const o = weighted(s, e.options as { weight: number; effects: Effect[] }[], x => x.weight); if (o) applyEffects(s, o.effects, c); }, { owner: O });
  registerEffect('if', (s, e, c) => applyEffects(s, evalCond(s, e.cond, c) ? e.then : e.else, c), { owner: O });
  registerEffect('log', (s, e) => log(s, e.text, e.tone), { owner: O });
  registerEffect('win', (s, e) => endRun(s, 'win', e.path, e.text), { owner: O });
  registerEffect('lose', (s, e) => endRun(s, 'loss', e.cause, e.text), { owner: O });

  // ------------------------------------------------------------ checks
  /** Attribute bonus: attr/2 rounded down (attrs run ~1–20). */
  registerCheckProvider('attr', (s, src) => Math.floor(attr(s, src.attr) / 2));
  registerCheckProvider('spellTag', (s, src) => (hasCapability(s, { spellTag: src.spellTag }) ? src.bonus : null));
  registerCheckProvider('techniqueTag', (s, src) => (hasCapability(s, { techniqueTag: src.techniqueTag }) ? src.bonus : null));
  registerCheckProvider('itemTag', (s, src) => (s.inventory.some(i => i.qty > 0 && find('item', i.id)?.tags.includes(src.itemTag)) ? src.bonus : null));
  registerCheckProvider('meter', (s, src) => (find('meter', src.meter) ? Math.floor(getMeter(s, src.meter, src.key) * src.per) : null));
  // Exact odds come only from systems (§1): Divination (B), beast-sense (F), allies (H), scouting (K).

  // ------------------------------------------------------------ season hooks (order: lower first)
  // Keep every resource within its modified maximum (a lost modifier, e.g. dropped gear, can shrink the max).
  registerPostAction('core:clampRes', s => { for (const [id, r] of Object.entries(s.res)) { const m = resMax(s, id); if (r.cur > m) r.cur = m; } });
  registerSeasonHook('core:regen', 100, s => {
    for (const ps of all('powerSystem')) {
      const r = s.res[ps.resource.id];
      if (r) r.cur = Math.min(resMax(s, ps.resource.id), r.cur + Math.round(modded(s, `res:${ps.resource.id}:regen`, ps.resource.regenPerSeason)));
    }
    for (const id of ['health', 'stamina', 'sanity']) { const r = s.res[id]; if (r) r.cur = Math.min(resMax(s, id), r.cur + Math.round(resMax(s, id) * 0.25)); }
    const tox = s.res.toxicity; if (tox) tox.cur = Math.max(0, tox.cur - 10);
  });
  registerSeasonHook('core:meters', 200, decayMeters);
  /** Stagnation (§1): a varied season (3+ different activities) lowers it, a monotonous one raises it. */
  registerSeasonHook('core:stagnation', 300, s => {
    const st = s.res.stagnation; if (!st) return;
    const variety = s.stats._lastVariety ?? 0;
    st.cur = Math.max(0, Math.min(st.max, st.cur + (variety >= 3 ? -6 : variety <= 1 ? 4 : 0)));
  });
  registerSeasonHook('core:debt', 400, s => {
    if (s.debt.amount <= 0) { s.debt.overdue = 0; return; }
    s.debt.amount = Math.ceil(s.debt.amount * 1.1);
    s.debt.overdue++;
    if (s.debt.overdue === 4) log(s, `Creditors grow impatient: ${s.debt.amount} gold owed. Two more seasons and they take everything.`, 'bad');
  });
  registerSeasonHook('core:calamity', 900, s => {
    const cal = find('calamity', s.calamity.id);
    const pace = Math.min(2, (s.calamity.pace ?? SEASON_MINUTES) / SEASON_MINUTES);
    if (!cal || s.flags.calamity_averted) return;
    if (!s.calamity.started) {
      if (ageYears(s) >= s.calamity.triggerAge) startCalamity(s);
      else if (ageYears(s) === s.calamity.triggerAge - 1 && !s.flags.calamity_foreshadowed) {
        s.flags.calamity_foreshadowed = true;
        log(s, `Travellers whisper of ill omens. Something is stirring: ${cal.name}.`, 'info');
      }
      return;
    }
    // story pace (§5.3): doom runs slower in academies, dungeons and other time-dilated modes
    s.calamity.doom += Math.max(0, modded(s, 'doom:rate', cal.perSeason) * pace);
    updateCalamityStage(s);
  });
  registerSeasonHook('core:schedule', 940, releaseScheduled);
  registerSeasonHook('core:aging', 950, s => {
    const life = (find('race', s.hero.race)?.lifespan ?? 80) + modded(s, 'lifespan:bonus', 0);
    const a = ageYears(s);
    if (a >= life * 0.85) {
      const p = Math.min(1, ((a - life * 0.85) / (life * 0.3)) * 0.25 + 0.02);
      if (chance(s, p)) endRun(s, 'loss', 'old_age', `${s.hero.name} dies peacefully of old age at ${a}.`);
    }
  });
  registerSeasonHook('core:npc_aging', 955, ageNpcs);
  registerSeasonHook('core:queue', 990, pumpQueue);

  // ------------------------------------------------------------ loss checks (§3.3)
  registerLossCheck('death', s => ((s.res.health?.cur ?? 1) <= 0 ? { cause: 'death', text: `${s.hero.name} has died.` } : null));
  registerLossCheck('madness', s => ((s.res.sanity?.cur ?? 1) <= 0 ? { cause: 'madness', text: `${s.hero.name}'s mind breaks. They wander off and are never seen again.` } : null));
  registerLossCheck('corruption', s => {
    if ((s.res.corruption?.cur ?? 0) < 100) return null;
    s.flags.villain = true; // returns as a villain Echo in future runs (§3)
    return { cause: 'corruption', text: `Corruption consumes ${s.hero.name}. Something else wears their face now, and it will be waiting in lives to come.` };
  });
  registerLossCheck('poison', s => ((s.res.toxicity?.cur ?? 0) >= 100 ? { cause: 'toxicity', text: `${s.hero.name}'s body gives out to accumulated poison.` } : null));
  registerLossCheck('debt', s => (s.debt.overdue >= 6 ? { cause: 'debt', text: `Creditors seize everything. ${s.hero.name} ends their days in a debtors' prison.` } : null));
  registerLossCheck('calamity', s => (s.calamity.id && s.calamity.started && !s.flags.calamity_averted && s.calamity.doom >= doomMax(s)
    ? { cause: 'calamity', text: `${find('calamity', s.calamity.id)?.name ?? 'The calamity'} comes to pass. The world you knew is gone.` } : null));

  // ------------------------------------------------------------ core actions
  registerAction<{ slots?: number }>({
    id: 'rest', name: 'Rest', category: 'self', desc: 'Recover health, stamina and sanity.', slots: 1, fatigueKey: 'rest',
    run: (s) => {
      for (const id of ['health', 'stamina', 'sanity']) { const r = s.res[id]; if (r) r.cur = Math.min(resMax(s, id), r.cur + Math.round(resMax(s, id) * 0.3)); }
      for (const ps of all('powerSystem')) { const r = s.res[ps.resource.id]; if (r) r.cur = Math.min(resMax(s, ps.resource.id), r.cur + ps.resource.regenOnRest); }
      return { ok: true, msg: 'You rest.' };
    },
  });
  registerAction<{ item: string }>({
    id: 'use_item', name: 'Use an item', category: 'self', desc: 'Eat, drink or apply something you carry.', slots: 0,
    available: (s, p) => {
      if (!p?.item) return s.inventory.some(i => i.qty > 0 && find('item', i.id)?.effects.length) ? 'Choose an item' : 'Nothing usable';
      const def = find('item', p.item);
      if (!def?.effects.length) return 'Cannot be used';
      return (s.inventory.find(i => i.id === p.item)?.qty ?? 0) > 0 ? true : 'You have none';
    },
    run: (s, p, c) => {
      const def = get('item', p!.item);
      applyEffects(s, [{ op: 'item', id: def.id, qty: -1 }], c);
      // Items tagged undead_heal (grave salts) mend the dead at full strength.
      applyEffects(s, def.effects, def.tags.includes('undead_heal') ? { ...c, source: 'undead_heal' } : c);
      return { ok: true, msg: `You use ${def.name}.` };
    },
  });
  registerAction({
    id: 'explore', name: 'Explore', category: 'world', desc: 'See what this place holds.', slots: 1,
    fatigueKey: s => `explore:${s.location}`,
    available: s => (all('event').length ? true : 'Nothing to find'),
    run: (s) => {
      // Phase 4: event rewards ignore ctx.scale, so repeated exploring of one place kept positive EV. Each consecutive
      // repeat now finds something only with the repeat-curve chance (100/75/50/25/10%); the first visit always does.
      bump(s, 'explores');
      const rep = s.fatigue.last === `explore:${s.location}` ? s.fatigue.repeats : 0;
      if (rep > 0 && !chance(s, repeatMult(rep))) return { ok: true, msg: 'You have already combed this place; nothing new turns up.' };
      const relic = searchForUnique(s);
      if (relic) { applyEffects(s, [{ op: 'artifact', id: relic }], newCtx({ source: `explore:${s.location}` })); announceUnique(s, relic); return { ok: true }; }
      const id = drawEvent(s);
      if (!id) return { ok: true, msg: 'Nothing of note happens.' };
      startEvent(s, id);
      return { ok: true };
    },
  });
  registerAction<{ to: string }>({
    id: 'travel', name: 'Travel', category: 'world', desc: 'Journey to a connected place.', fatigueKey: 'travel',
    slots: (s, p) => curLoc(s)?.connections[p?.to ?? ''] ?? 1,
    // real journey time (roadmap §5.1): each unit of road distance is TRAVEL_DAYS_PER_STEP days on foot
    minutes: (s, p) => travelMinutes(curLoc(s)?.connections[p?.to ?? ''] ?? 1),
    available: (s, p) => {
      if (!p?.to) return 'Choose a destination';
      const loc = curLoc(s);
      if (!loc || loc.connections[p.to] === undefined) return 'Not connected';
      const dest = find('location', p.to);
      if (!dest) return 'Unknown place';
      if (!s.discovered.includes(p.to)) return 'Undiscovered';
      if (dest.travelCond && !evalCond(s, dest.travelCond)) return 'The way is barred';
      const fromRealm = curRegion(s)?.realm ?? 'surface', toRealm = find('region', dest.region)?.realm ?? 'surface';
      if (fromRealm !== toRealm && !canCrossRealm(s, toRealm)) return toRealm === 'surface' ? 'The living world would burn you away. You need a veil.' : 'The living cannot pass the Gate without a writ or a guide.';
      return true;
    },
    run: (s, p) => {
      const dest = get('location', p.to);
      s.location = dest.id;
      for (const n of Object.keys(dest.connections)) if (!s.discovered.includes(n) && !find('location', n)?.hidden) s.discovered.push(n);
      bump(s, 'travels');
      const road = drawEvent(s, { only: ['road', dest.region] });
      if (road && chance(s, 0.35 + dest.danger * 0.08)) startEvent(s, road);
      return { ok: true, msg: `You arrive at ${dest.name}.` };
    },
  });
  registerAction<{ amount: number }>({
    id: 'repay_debt', name: 'Repay debt', category: 'self', slots: 0,
    available: (s) => (s.debt.amount <= 0 ? 'hidden' : s.gold <= 0 ? 'No gold' : true),
    run: (s, p) => {
      const amt = Math.min(s.gold, s.debt.amount, p?.amount ?? Infinity);
      s.gold -= amt; s.debt.amount -= amt;
      if (amt >= s.debt.amount * 0.25 || s.debt.amount === 0) s.debt.overdue = Math.max(0, s.debt.overdue - 2);
      return { ok: true, msg: `Repaid ${amt} gold.` };
    },
  });
  registerAction({
    id: 'end_season', name: 'Let the season pass', category: 'self', slots: 0, minutes: 0,
    run: (s) => { endSeason(s); return { ok: true }; },
  });

  // ------------------------------------------------------------ action options (UI pickers / bots)
  registerActionOptions<{ item: string }>('use_item', s => s.inventory
    .filter(i => i.qty > 0 && find('item', i.id)?.effects.length)
    .map(i => ({ label: `${find('item', i.id)!.name} (x${i.qty})`, params: { item: i.id }, hint: find('item', i.id)!.desc })));
  registerActionOptions<{ to: string }>('travel', s => Object.entries(curLoc(s)?.connections ?? {})
    .filter(([id]) => s.discovered.includes(id) && find('location', id))
    .map(([id, slots]) => { const l = find('location', id)!; return { label: l.name, params: { to: id }, hint: `${l.kind}${l.danger ? `, danger ${l.danger}` : ''} · ${find('region', l.region)?.name ?? l.region} · ${formatDuration(travelMinutes(slots))}` }; }));
  registerActionOptions<{ amount: number }>('repay_debt', s => {
    if (s.debt.amount <= 0) return [];
    const all = Math.min(s.gold, s.debt.amount);
    const opts = [{ label: `Repay ${all} gold`, params: { amount: all } }];
    const quarter = Math.ceil(s.debt.amount / 4);
    if (quarter < all) opts.push({ label: `Repay ${quarter} gold (a quarter)`, params: { amount: quarter } });
    return opts;
  });
}
export function _resetInstalled() { installed = false; }
