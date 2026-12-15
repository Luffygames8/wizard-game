/**
 * Agent F — Beasts & taming (§9) and the keystone part of the party cap (§2.5).
 * See NOTES.md for the public API.
 */
import { z } from 'zod';
import { BEAST_RARITIES, type CheckDef } from '../../data/schemas';
import {
  registerEffect, registerCondition, registerCheckProvider, registerOddsRevealer, registerModProvider, registerSeasonHook,
  registerDeckProvider, registerRunStart, registerPostAction, registerCapability, registerCombatProvider,
  find, inRange, chance, endRun, log, type RunState, type CombatAlly,
} from '../../core';
import {
  SYS, st, beastDef, rarityIdx, makeBeast, addToParty, findBeast, addBondXp, addLoyalty, removeBeast, tamerXp, tamerRank,
  tamerTrack, isTamerClass, keystoneCount, hasAbility, elementsOf, illegalHere, BEAST_SENSE_RANK, shareExperience, type BeastInst, type BeastsState,
} from './model';
import { attemptTame, tamerSeesExact } from './taming';
import { addEgg, rollEggFromPool, incubateSeason } from './eggs';
import { capHook, upkeepHook, lawHook, evolveHook } from './upkeep';
import { installActions } from './actions';
import { installOptions } from './options';

const O = SYS;
const range = z.object({ min: z.number().optional(), max: z.number().optional() }).strict();
const usesBeastSources = (c: CheckDef) => c.using.some(u => 'tamer' in u || 'beastAbility' in u);
const ready = (b: BeastInst) => b.injured <= 0 && b.loyalty >= 20;
export const MAX_ALLIES = 3;

/** Beasts that fight beside you: healthy, loyal enough; the strongest three (all of them in beast pits). */
export function combatBeasts(s: RunState, context?: string): BeastInst[] {
  const list = st(s).party.filter(ready).sort((a, b) => b.bond - a.bond || b.stats.atk - a.stats.atk);
  return context === 'pit' || context === 'arena_pit' ? list : list.slice(0, MAX_ALLIES);
}

export function install() {
  // ------------------------------------------------------------------ effects
  registerEffect('beast', (s, e, ctx) => {
    if (!beastDef(e.id)) { ctx.notes.push(`Unknown beast ${e.id}`); return; }
    addToParty(s, makeBeast(s, e.id, { bond: e.bond }), ctx.notes);
  }, { owner: O, schema: z.object({ op: z.literal('beast'), id: z.string(), bond: z.number().int().min(1).max(5).optional() }).strict() });

  registerEffect('egg', (s, e, ctx) => {
    const id = e.id === '*' ? rollEggFromPool(s) : e.id;
    if (!id) { ctx.notes.push('No eggs to be found here'); return; }
    addEgg(s, id, ctx);
  }, { owner: O, schema: z.object({ op: z.literal('egg'), id: z.string() }).strict() });

  registerEffect('tame', (s, e, ctx) => { attemptTame(s, e.beast, e.dcMod ?? 0, ctx); },
    { owner: O, schema: z.object({ op: z.literal('tame'), beast: z.string(), dcMod: z.number().optional() }).strict() });

  registerEffect('beastBond', (s, e, ctx) => {
    const targets = e.beast === '*' ? [...st(s).party] : [findBeast(s, e.beast)].filter((x): x is BeastInst => !!x);
    for (const b of targets) addBondXp(s, b, e.amount, 'event', ctx.scale, ctx.notes);
  }, { owner: O, schema: z.object({ op: z.literal('beastBond'), amount: z.number(), beast: z.string().optional() }).strict() });

  // ------------------------------------------------------------------ conditions
  registerCondition('beast', (s, a) => st(s).party.some(b => {
    const d = beastDef(b.def);
    if (!d) return false;
    if (a.id && b.def !== a.id && !b.history.includes(a.id)) return false;
    if (a.element && !elementsOf(b).includes(a.element)) return false;
    if (a.rarity && rarityIdx(d.rarity) < rarityIdx(a.rarity)) return false;
    if (a.ability && !(ready(b) && hasAbility(b, a.ability))) return false;
    return true;
  }), { owner: O, schema: z.object({ id: z.string().optional(), element: z.string().optional(), rarity: z.enum(BEAST_RARITIES).optional(), ability: z.string().optional() }).strict() });
  registerCondition('beastCount', (s, a) => inRange(st(s).party.length, a), { owner: O, schema: range });

  // ------------------------------------------------------------------ checks & odds
  /** Tamer rank, +2 for Tamer-class heroes, +1 if your lead beast is Bond 4+. */
  registerCheckProvider('tamer', (s) => {
    const lead = st(s).party[0];
    return tamerRank(s) + (isTamerClass(s) ? 2 : 0) + (lead && lead.bond >= 4 ? 1 : 0);
  });
  /** Best beast with that utility ability: 1 + bond + half its rarity tier. */
  registerCheckProvider('beastAbility', (s, src) => {
    const vals = st(s).party.filter(b => ready(b) && hasAbility(b, src.beastAbility)).map(b => 1 + b.bond + Math.floor(rarityIdx(beastDef(b.def)?.rarity) / 2));
    return vals.length ? Math.max(...vals) : null;
  });
  registerOddsRevealer((s, check) => {
    if (tamerSeesExact(s, check)) return 'exact';
    if (usesBeastSources(check) && tamerRank(s) >= BEAST_SENSE_RANK) return 'exact';
    return null;
  });

  // ------------------------------------------------------------------ modifiers, capabilities, decks
  registerModProvider('beasts', (s) => {
    const out = [];
    const k = keystoneCount(s);
    if (k) out.push({ target: 'beastSlots', add: k });
    if (s.flags[`scouted:${s.location}`] === s.clock.turn) out.push({ target: 'check:*', add: 2 });
    return out;
  });
  registerCapability('beastAbility', (s, cap: { beastAbility: string }) => st(s).party.filter(b => ready(b) && hasAbility(b, cap.beastAbility))
    .map(b => ({ id: `beast:${b.uid}`, label: b.name, system: O, bonus: b.bond + rarityIdx(beastDef(b.def)?.rarity) })));
  registerDeckProvider((s) => {
    const b = s.sys[SYS] as BeastsState | undefined;
    if (!b) return [];
    const out: string[] = [];
    if (b.party.length) out.push('beasts');
    if (b.eggs.length) out.push('beast_egg');
    const lost = Object.values(b.lost);
    if (lost.some(l => l.how === 'released')) out.push('beast_memory');
    if (lost.some(l => l.how === 'feral')) out.push('beast_feral');
    if (b.party.some(x => illegalHere(s, x))) out.push('beast_illegal');
    return out;
  });

  // ------------------------------------------------------------------ combat
  registerCombatProvider({
    id: O,
    allies: (s, c) => combatBeasts(s, c.context).map((b): CombatAlly => ({
      id: `beast:${b.uid}`, name: b.name, kind: 'beast', system: O, stats: { ...b.stats }, element: beastDef(b.def)?.element,
      abilities: (beastDef(b.def)?.abilities ?? []).filter(a => a.combat).map(a => a.id),
    })),
    after: (s, r, ctx) => {
      const fought = combatBeasts(s, r.context);
      if (!fought.length) return;
      for (const b of fought) {
        if (r.alliesDown.includes(`beast:${b.uid}`)) {
          if (r.deadly && chance(s, 0.3)) { removeBeast(s, b.uid, 'died', ctx.notes); continue; }
          b.injured = 2; addLoyalty(b, -5);
          ctx.notes.push(`${b.name} is hurt`);
        } else if (r.won) { addBondXp(s, b, 10, 'combat', ctx.scale, ctx.notes); shareExperience(s, b, 'combat', ctx.notes); }
      }
      if (r.won) tamerXp(s, 10, 'combat', ctx.scale);
    },
  });

  // ------------------------------------------------------------------ hooks
  registerRunStart('beasts:tamer', 500, (s) => { if (isTamerClass(s)) tamerTrack(s); });
  registerSeasonHook('beasts:cap', 510, capHook);
  registerSeasonHook('beasts:upkeep', 520, upkeepHook);
  registerSeasonHook('beasts:eggs', 530, incubateSeason);
  registerSeasonHook('beasts:law', 540, lawHook);
  registerSeasonHook('beasts:evolve', 550, evolveHook);
  /** Taming (or evolving into) a Primordial beast is the Beast Tamer win path, if content defines winPath "primordial_bond". */
  // the road and the wild together: exploring or travelling in a beast's home regions is a habitat experience
  registerPostAction('beasts:experience', (s) => {
    const b = st(s);
    const now = { explores: s.stats.explores ?? 0, travels: s.stats.travels ?? 0 };
    const was = b.seen ?? now; b.seen = now;
    if (!b.party.length || (now.explores <= was.explores && now.travels <= was.travels)) return;
    const region = find('location', s.location)?.region ?? '';
    for (const inst of b.party) {
      if (inst.injured > 0) continue;
      const home = beastDef(inst.def)?.habitats.includes(region);
      if (home) shareExperience(s, inst, 'habitat');
      else if (now.travels > was.travels) shareExperience(s, inst, 'travel');
    }
  });
  registerPostAction('beasts:primordial', (s) => {
    if (s.flags.tamed_primordial && find('winPath', 'primordial_bond') && s.status === 'active') {
      log(s, 'A Primordial beast answers to you. The old world bows.', 'gold');
      endRun(s, 'win', 'primordial_bond', `${s.hero.name} bonded with a Primordial beast.`);
    }
  });

  installActions();
  installOptions();
}
