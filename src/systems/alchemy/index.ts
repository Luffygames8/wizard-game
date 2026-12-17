/**
 * Alchemy system (§7, Agent D). Ops: alchemyXp, learnRecipe, ingredient, potion. Conds: alchemyRank, recipe.
 * Actions, season hooks, check/capability/combat/modifier providers. See NOTES.md.
 */
import { z } from 'zod';
import {
  find, get, registerAction, registerCheckProvider, registerCondition, registerEffect, registerModProvider,
  registerRunStart, registerSeasonHook, registerCapability, registerCombatProvider, rankName, newCtx,
  type CombatOption, type RunState,
} from '../../core';
import {
  alc, addIngredient, addPotion, ensureTrack, hasFocus, hasTrack, ingredientQty, isAlchemist, potionQty, rank, spendFocus,
  FOCUS, SICKNESS_AT, SYS, TRACK,
} from './state';
import { attemptBreakthrough, brew, canBreakthrough, canBrew, canExperiment, canTransmute, experiment, gather, rollIngredients, transmute, xp } from './craft';
import { installAlchemyItems } from './items';
import { buy, canBuy, canSell, decaySaturation, sell, type TradeParams } from './market';
import { addToxicity, drinkPotion, sicknessRoll, toxicityOf, traitMods } from './toxicity';
import { gatherPool } from './props';
import * as shop from './apothecary';
import { installOptions } from './options';

const O = SYS;
const POTION_POWER: Record<string, number> = { common: 6, uncommon: 10, rare: 16, epic: 24, legendary: 34 };
const COMBAT_KIND: Record<string, CombatOption['kind'] | undefined> = {
  bomb: 'attack', healing: 'heal', buff: 'buff', vigor: 'buff', stamina: 'buff', mana: 'buff', poison: 'debuff', antidote: 'utility', mutagen: 'buff',
};
/** Potions that are thrown rather than drunk (no toxicity to the user). */
const THROWN = new Set(['bomb', 'poison']);

export function potionPower(id: string): number {
  const p = find('potion', id);
  if (!p) return 0;
  const tag = p.tags.find(t => t.startsWith('power:'));
  return tag ? Number(tag.slice(6)) || 0 : POTION_POWER[p.rarity] ?? 6;
}
/** Held potions matching a capability string: exact id, `kind:<kind>` or `tag:<tag>`. */
export function matchingPotions(s: RunState, want: string): string[] {
  return Object.keys(alc(s).potions).filter(id => {
    if (potionQty(s, id) <= 0) return false;
    const p = find('potion', id);
    if (want.startsWith('kind:')) return p?.kind === want.slice(5);
    if (want.startsWith('tag:')) return !!p?.tags.includes(want.slice(4));
    return id === want;
  }).sort();
}

export function install() {
  installOptions();
  installAlchemyItems();
  // ------------------------------------------------------------------ effects
  registerEffect('alchemyXp', (s, e, c) => {
    const r = xp(s, e.amount, e.source ?? 'event', c.scale);
    if (r.gained) c.notes.push(`+${r.gained} alchemy XP`);
  }, { owner: O, schema: z.object({ op: z.literal('alchemyXp'), amount: z.number(), source: z.string().optional() }).strict() });
  registerEffect('learnRecipe', (s, e, c) => {
    ensureTrack(s);
    const a = alc(s);
    if (a.recipes.includes(e.recipe)) return;
    a.recipes.push(e.recipe);
    c.notes.push(`Recipe learned: ${find('recipe', e.recipe)?.name ?? e.recipe}`);
  }, { owner: O, schema: z.object({ op: z.literal('learnRecipe'), recipe: z.string() }).strict() });
  registerEffect('ingredient', (s, e, c) => {
    const qty = e.qty ?? 1;
    if (e.id === '*') {
      const got = qty > 0 ? rollIngredients(s, qty) : [];
      if (got.length) c.notes.push(`+${got.map(id => find('ingredient', id)?.name ?? id).join(', ')}`);
      return;
    }
    const d = addIngredient(s, e.id, qty);
    if (d) c.notes.push(`${d > 0 ? '+' : ''}${d} ${find('ingredient', e.id)?.name ?? e.id}`);
  }, {
    owner: O, schema: z.object({ op: z.literal('ingredient'), id: z.string(), qty: z.number().int().optional() }).strict(),
    affordable: (s, e) => (e.qty ?? 1) >= 0 || ingredientQty(s, e.id) >= -(e.qty ?? 1),
  });
  registerEffect('potion', (s, e, c) => {
    const d = addPotion(s, e.id, e.qty ?? 1);
    if (d) c.notes.push(`${d > 0 ? '+' : ''}${d} ${find('potion', e.id)?.name ?? e.id}`);
  }, {
    owner: O, schema: z.object({ op: z.literal('potion'), id: z.string(), qty: z.number().int().optional() }).strict(),
    affordable: (s, e) => (e.qty ?? 1) >= 0 || potionQty(s, e.id) >= -(e.qty ?? 1),
  });

  // ------------------------------------------------------------------ conditions
  registerCondition('alchemyRank', (s, a) => rank(s) >= (a.min ?? 0), { owner: O, schema: z.object({ min: z.number().optional() }).strict() });
  registerCondition('recipe', (s, a: string) => alc(s).recipes.includes(a), { owner: O, schema: z.string() });
  registerCondition('potion', (s, a: string | { id: string; qty?: number }) => {
    const id = typeof a === 'string' ? a : a.id;
    return potionQty(s, id) >= (typeof a === 'string' ? 1 : a.qty ?? 1);
  }, { owner: O, schema: z.union([z.string(), z.object({ id: z.string(), qty: z.number().int().optional() }).strict()]) });

  // ------------------------------------------------------------------ checks, capabilities, mods
  registerCheckProvider('alchemy', s => (hasTrack(s) ? rank(s) * 2 : null));
  registerCapability('alchemyRank', (s, cap: { alchemyRank: number }) => (hasTrack(s) && rank(s) >= cap.alchemyRank
    ? [{ id: 'alchemy:rank', label: `Alchemy: ${rankName(s, TRACK)}`, system: O, bonus: rank(s) - cap.alchemyRank }] : []));
  registerCapability('potion', (s, cap: { potion: string }) => matchingPotions(s, cap.potion)
    .map(id => ({ id: `potion:${id}`, label: find('potion', id)?.name ?? id, system: O, bonus: 2 })));
  registerModProvider('alchemy:traits', traitMods);

  // ------------------------------------------------------------------ combat: potions as consumable options
  registerCombatProvider({
    id: O,
    options: s => Object.keys(alc(s).potions).sort().flatMap(id => {
      const p = find('potion', id);
      const kind = p && COMBAT_KIND[p.kind];
      if (!p || !kind || potionQty(s, id) <= 0) return [];
      const el = p.tags.find(t => t.startsWith('element:'))?.slice(8);
      return [{
        id: `potion:${id}`, name: p.name, system: O, desc: p.desc, kind, power: potionPower(id), element: el, tags: p.tags,
        cost: [{ op: 'potion', id, qty: -1 }], uses: Math.min(3, potionQty(s, id)),
      } satisfies CombatOption];
    }),
    onUse: (s, optionId, ctx) => {
      const p = find('potion', optionId.replace(/^potion:/, ''));
      if (p && !THROWN.has(p.kind)) addToxicity(s, p.toxicity, ctx);
    },
  });

  // ------------------------------------------------------------------ run start: alchemists begin as Novices
  registerRunStart('alchemy:start', 500, s => {
    if (!isAlchemist(s) || !find('powerSystem', TRACK)) return;
    const t = ensureTrack(s);
    if (t.rank < 1) t.rank = 1;
  });

  // ------------------------------------------------------------------ season hooks
  registerSeasonHook('alchemy:season', 520, s => {
    if (!s.sys[SYS]) return;
    decaySaturation(s);
    alc(s).transmuted = 0;
    const tox = toxicityOf(s);
    if (tox >= SICKNESS_AT) sicknessRoll(s, newCtx({ source: 'alchemy:sickness' }), (tox - 50) / 60);
  });
  registerSeasonHook('alchemy:apothecary', 560, shop.apothecarySeason);

  // ------------------------------------------------------------------ actions
  registerAction<{ season?: boolean }>({
    id: 'alchemy_gather', name: 'Gather ingredients', category: 'alchemy', desc: 'Forage for local ingredients (season and region dependent).',
    slots: (_s, p) => (p?.season ? 4 : 1),
    fatigueKey: (s, p) => `alchemy:gather:${s.location}${p?.season ? ':season' : ''}`,
    available: s => (find('location', s.location)?.kind === 'dungeon' ? 'hidden' : gatherPool(s).length ? true : 'Nothing to gather here this season'),
    run: (s, p, c) => gather(s, p, c),
  });
  registerAction<TradeParams>({
    id: 'alchemy_buy', name: 'Buy alchemical goods', category: 'alchemy', slots: 0,
    available: (s, p) => canBuy(s, p), run: (s, p, c) => buy(s, p, c),
  });
  registerAction<TradeParams>({
    id: 'alchemy_sell', name: 'Sell alchemical goods', category: 'alchemy', desc: 'A market day: prices fall as you flood the market.', slots: 1,
    fatigueKey: (_s, p) => `alchemy:sell:${p?.id ?? ''}`,
    available: (s, p) => canSell(s, p), run: (s, p, c) => sell(s, p, c),
  });
  registerAction<{ recipe: string; batches?: number; ingredients?: string[] }>({
    id: 'alchemy_brew', name: 'Brew', category: 'alchemy', desc: 'Brew a known recipe.',
    slots: (s, p) => (find('recipe', p?.recipe ?? '')?.slots ?? 1) * Math.max(1, p?.batches ?? 1),
    fatigueKey: (_s, p) => `alchemy:brew:${p?.recipe ?? ''}`,
    available: (s, p) => {
      const r = find('recipe', p?.recipe ?? '');
      const ok = canBrew(s, r, p?.ingredients);
      if (ok !== true) return ok;
      const b = Math.max(1, p?.batches ?? 1);
      if (r!.slots * b > 4) return 'At most a season of brewing at once';
      return hasFocus(s, FOCUS.brewPerSlot * r!.slots * b) ? true : 'Not enough focus';
    },
    run: (s, p, c) => {
      const r = get('recipe', p.recipe);
      const b = Math.max(1, p.batches ?? 1);
      spendFocus(s, FOCUS.brewPerSlot * r.slots * b);
      const res = brew(s, r, b, p.ingredients, c);
      return { ok: true, msg: `Brewed ${res.made}× ${find('potion', r.product)?.name ?? r.product} in ${res.batches} batch(es).` };
    },
  });
  registerAction<{ ingredients: string[] }>({
    id: 'alchemy_experiment', name: 'Experiment', category: 'alchemy', desc: 'Combine 2–4 ingredients and see what happens.', slots: 1,
    fatigueKey: 'alchemy:experiment',
    available: (s, p) => { const ok = canExperiment(s, p?.ingredients); return ok !== true ? ok : hasFocus(s, FOCUS.experiment) ? true : 'Not enough focus'; },
    run: (s, p, c) => {
      spendFocus(s, FOCUS.experiment);
      const r = experiment(s, p.ingredients, c);
      return { ok: true, msg: `Experiment: ${r.outcome}${r.recipe && r.outcome === 'discovered' ? ` (${find('recipe', r.recipe)?.name ?? r.recipe})` : ''}.` };
    },
  });
  registerAction<{ potion: string }>({
    id: 'alchemy_drink', name: 'Drink a potion', category: 'alchemy', slots: 0,
    available: (s, p) => (p?.potion && potionQty(s, p.potion) > 0 && find('potion', p.potion) ? true : 'You have none'),
    run: (s, p, c) => {
      const pot = get('potion', p.potion);
      addPotion(s, pot.id, -1);
      drinkPotion(s, pot, c);
      return { ok: true, msg: `You drink the ${pot.name}.` };
    },
  });
  registerAction<{ potion?: string }>({
    id: 'alchemy_transmute', name: 'Transmute metal', category: 'alchemy', desc: 'Turn base metal into gold. Risky, and banned in some lands.', slots: 2,
    fatigueKey: 'alchemy:transmute',
    available: (s, p) => { const ok = canTransmute(s, p); return ok !== true ? ok : hasFocus(s, FOCUS.transmute) ? true : 'Not enough focus'; },
    run: (s, p, c) => { spendFocus(s, FOCUS.transmute); return transmute(s, p, c); },
  });
  registerAction<{ ingredients?: string[]; potion?: string }>({
    id: 'alchemy_breakthrough', name: 'Alchemical breakthrough', category: 'alchemy', desc: 'Stake rare ingredients and a great work on the next rank.', slots: 4,
    available: (s, p) => { const ok = canBreakthrough(s, p); return ok !== true ? ok : hasFocus(s, FOCUS.breakthrough) ? true : 'Not enough focus'; },
    run: (s, p, c) => { spendFocus(s, FOCUS.breakthrough); return attemptBreakthrough(s, p, c); },
  });
  registerAction({
    id: 'alchemy_open_shop', name: 'Open an apothecary', category: 'alchemy', slots: 2,
    available: s => shop.canOpen(s), run: s => shop.open(s),
  });
  registerAction<{ potion: string; qty?: number }>({
    id: 'alchemy_stock_shop', name: 'Stock the apothecary', category: 'alchemy', slots: 0,
    available: (s, p) => shop.canStock(s, p), run: (s, p) => shop.stock(s, p),
  });
  registerAction({
    id: 'alchemy_close_shop', name: 'Close the apothecary', category: 'alchemy', slots: 0,
    available: s => (alc(s).apothecary ? true : 'hidden'), run: s => shop.close(s),
  });
}

export { alc, rank, TRACK };
