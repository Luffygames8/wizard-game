/**
 * "Sensible mixed" bot, one per class: plays like a careful human. Keeps health and money safe, trains its main
 * power system with variety (to dodge diminishing returns), takes contracts with good odds, travels to its class hub
 * (academy / guild / forge / training hall), attempts breakthroughs when the odds look fair, follows the legendary chains
 * counter chain (and other quest chains) step by step, and takes apprentices late in life. Public APIs only.
 */
import { find } from '../../core/db';
import { actionView } from '../../core/actions';
import type { RunState } from '../../core/state';
import { breakthroughPlan, knownSchools, canGain } from '../../systems/magic';
import { trialOdds } from '../../systems/martial';
import { guildView, academyView } from '../../systems/institutions';
import { forgeLevel, smithRank, gearById } from '../../systems/smithing/state';
import { breakthroughNeeds } from '../../systems/alchemy/craft';
import { discoveryCandidates, satisfies, sumProps } from '../../systems/alchemy/props';
import { marketStock, buyPrice } from '../../systems/alchemy/market';
import { rank as alchemyRank } from '../../systems/alchemy/state';
import { shopPrice } from '../../systems/institutions/guilds';
import { track } from '../../core/progress';
import { all } from '../../core/db';
import { candidatesFor, can, type Cand } from '../candidates';
import { profile } from '../policy';
import { activeChains, believedP, chainStepLocations, distanceTo, healthFrac, meter, resFrac, stepToward } from '../world';
import { dungeonsAt } from '../../systems/dungeons';
import { lore, currentStep } from '../../systems/lore';
import { bs as businesses } from '../../systems/business';
import { bestContract, survival } from './common';
import type { Bot, BotCtx, Decision } from './types';

interface ClassCfg {
  hub: string; guild: string; academy?: string; academyTypeSrc?: string;
  /** where to return to right now (defaults to hub) */
  hubOf?: (s: RunState) => string;
  train: (s: RunState, m: Mem) => Scored[];
  money?: (s: RunState, m: Mem) => Scored[];
}
interface Mem { saving?: boolean; expKey?: string; exp?: string[]; lastDelve?: number; lastCapital?: number; seasonActs: Record<string, number>; turn: number; chainTries: number; chainTurn: number; lastFail?: string; cool?: Record<string, number>; stepTries?: Record<string, number>; expedition?: string }
type Scored = { d: Decision; score: number };

const dec = (c: Cand): Decision => ({ id: c.id, params: c.params });
const sc = (s: RunState, c: Cand | Decision, base: number): Scored => {
  let rm = 1;
  try { rm = actionView(s, c.id, (c as Cand).params).repeatMult; } catch { /* */ }
  return { d: { id: c.id, params: (c as Cand).params }, score: base * rm };
};
const first = (s: RunState, id: string, filter?: (c: Cand) => boolean) => candidatesFor(s, id).find(c => !filter || filter(c));
const gold = (s: RunState) => s.gold;
const startOfSeason = (s: RunState) => s.clock.slot === 0;
const reserve = (s: RunState) => 30 + 12 * Math.max(0, meter(s, 'social_class'));

// ---------------------------------------------------------------- class plans
function guildTrain(s: RunState, prefix: string, base: number): Scored[] {
  if (gold(s) < reserve(s) + 25) return [];
  return candidatesFor(s, 'guild_train').filter(c => c.params.service.startsWith(prefix)).slice(0, 1).map(c => sc(s, c, base));
}
function focusSchool(s: RunState): string | undefined {
  const ks = knownSchools(s);
  const gainable = ks.filter(k => canGain(s, k.id)).sort((a, b) => b.tier - a.tier || b.rank - a.rank);
  return gainable[0]?.id;
}
const WIZARD: ClassCfg = {
  hub: 'aldermere', guild: 'mages_conclave', academy: 'royal_arcanum',
  train: (s) => {
    const out: Scored[] = [];
    // open a higher-tier school as soon as one is allowed (the Archmage road needs a Tier 4 school)
    const ks = knownSchools(s);
    const topTier = Math.max(0, ...ks.map(k => k.tier));
    const begin = candidatesFor(s, 'magic_begin').map(c => ({ c, t: find('school', c.params.school)?.tier ?? 1 })).filter(x => x.t > topTier).sort((a, b) => b.t - a.t)[0];
    if (begin && gold(s) >= 10 * begin.t + 20) out.push({ d: dec(begin.c), score: 80 });
    const school = focusSchool(s);
    if (school) {
      const p = { school };
      if (startOfSeason(s) && can(s, 'magic_meditate', p) && (resFrac(s, 'mana') < 0.4 || resFrac(s, 'sanity') < 0.6)) out.push({ d: { id: 'magic_meditate', params: p }, score: 40 });
      if (can(s, 'magic_mentor', p) && gold(s) > reserve(s) + 40) out.push(sc(s, { id: 'magic_mentor', params: p }, 36));
      if (can(s, 'magic_practice', p) && resFrac(s, 'mana') > 0.35) out.push(sc(s, { id: 'magic_practice', params: p }, 30));
      if (can(s, 'magic_study', p)) out.push(sc(s, { id: 'magic_study', params: p }, 24));
      out.push(...guildTrain(s, 'trainer:school', 28));
    }
    for (const c of candidatesFor(s, 'magic_read_tome')) out.push({ d: dec(c), score: 45 });
    return out;
  },
};
const SWORDSMAN: ClassCfg = {
  hub: 'skaldhold', guild: 'blademasters_hall', academy: 'skald_dojo',
  train: (s) => {
    const out: Scored[] = [];
    if (startOfSeason(s) && can(s, 'martial_season', {}) && gold(s) > reserve(s) && resFrac(s, 'stamina') > 0.5) out.push(sc(s, { id: 'martial_season', params: {} }, 34));
    const master = first(s, 'martial_master');
    if (master && gold(s) > reserve(s) + 40) out.push(sc(s, master, 36));
    const spar = first(s, 'martial_spar');
    if (spar && resFrac(s, 'stamina') > 0.3) out.push(sc(s, spar, 28));
    if (can(s, 'martial_drill', {}) && resFrac(s, 'stamina') > 0.25) out.push(sc(s, { id: 'martial_drill', params: {} }, 22));
    out.push(...guildTrain(s, 'trainer:martial', 27), ...guildTrain(s, 'trainer:style', 20));
    for (const c of candidatesFor(s, 'martial_manual')) out.push({ d: dec(c), score: 45 });
    // arena duels: purse, Fame and combat XP when healthy
    if (healthFrac(s) > 0.8) { const f = first(s, 'arena_fight', c => c.params.type === 'duel' && c.params.style === 'efficient'); if (f) out.push(sc(s, f, 26)); }
    return out;
  },
};
// ---- alchemy helpers: a good alchemist reads its breakthrough needs, buys what it can, and experiments with intent
const alcState = (s: RunState) => (s.sys.alchemy ?? { ingredients: {}, potions: {}, recipes: [] }) as { ingredients: Record<string, number>; potions: Record<string, number>; recipes: string[] };
const RARITY = ['common', 'uncommon', 'rare', 'epic', 'legendary'];
const rIdx = (r: string | undefined) => Math.max(0, RARITY.indexOf(r ?? 'common'));
const isGreatWork = (potion: string) => !!find('potion', potion)?.tags.includes('great_work');
/** Guild-shop option for a service body (e.g. "shop:potion:alkahest"), if usable and affordable. */
function guildShop(s: RunState, body: string, keep = 0): Cand | undefined {
  return candidatesFor(s, 'guild_buy').find(c => String(c.params.service).split('@')[0] === body && s.gold - (shopPrice(s, body) ?? 0) >= keep);
}
/**
 * Best experiment: a 2–4 ingredient mixture (from stock) that would discover an undiscovered recipe, preferring Great
 * Works and higher ranks. Reads recipe inputs from content, as a player with the herbal open would. Memoised per season.
 */
function targetedExperiment(s: RunState, m: Mem, avoidRare: boolean): string[] | undefined {
  const a = alcState(s);
  const key = `${s.clock.turn >> 2}:${a.recipes.length}:${avoidRare}`;
  if (m.expKey === key) return m.exp;
  m.expKey = key; m.exp = undefined;
  // held ingredients, plus cheap ones the local market sells (bought before the experiment)
  const avail: Record<string, number> = {};
  for (const [id, q] of Object.entries(a.ingredients)) if (q > 0 && (!avoidRare || rIdx(find('ingredient', id)?.rarity) < 2)) avail[id] = q;
  const price: Record<string, number> = {};
  const priceOf = (id: string) => (price[id] ??= buyPrice(s, 'ingredient', id)); // modded prices are costly to read
  for (const id of marketStock(s).ingredients) if (rIdx(find('ingredient', id)?.rarity) < 2 && priceOf(id) <= 12) avail[id] = Math.max(avail[id] ?? 0, 3);
  const ids = Object.keys(avail).sort((x, y) => Object.values(find('ingredient', y)?.props ?? {}).reduce((p, q) => p + q, 0) - Object.values(find('ingredient', x)?.props ?? {}).reduce((p, q) => p + q, 0)).slice(0, 9);
  let best: { ids: string[]; score: number } | undefined;
  // cheap pre-filter: property inputs of the recipes an experiment could reveal (exact check via discoveryCandidates)
  const known = new Set(a.recipes); const r = alchemyRank(s);
  const open = all('recipe').filter(rc => rc.discoverable && !known.has(rc.id) && rc.minRank <= r + 1 && rc.inputs.every(i => 'prop' in i));
  if (!open.length) return undefined;
  const props = (id: string) => (find('ingredient', id)?.props ?? {}) as Record<string, number>;
  const vec: Record<string, number> = {};
  const add = (id: string, k: number) => { for (const [p, n] of Object.entries(props(id))) vec[p] = (vec[p] ?? 0) + k * n; };
  const maybe = () => open.some(rc => rc.inputs.every(i => 'prop' in i && (vec[i.prop] ?? 0) >= i.min));
  const rec = (start: number, cur: string[]) => {
    if (cur.length >= 2 && maybe()) {
      const c = discoveryCandidates(s, cur)[0];
      if (c) {
        const kind = find('potion', c.product)?.kind;
        const cost = cur.reduce((x, id) => x + ((a.ingredients[id] ?? 0) > 0 ? 0 : priceOf(id)), 0);
        const score = c.minRank * 10 + (isGreatWork(c.product) ? 100 : 0) + (kind === 'transmutation' ? 80 : 0) + (find('potion', c.product)?.value ?? 0) / 10 - cur.length - cost / 5;
        if (cost <= Math.max(0, s.gold - 20) && (!best || score > best.score)) best = { ids: [...cur], score };
      }
    }
    if (cur.length === 4) return;
    for (let i = start; i < ids.length; i++) {
      const used = cur.filter(x => x === ids[i]).length;
      if (used >= (avail[ids[i]] ?? 0)) continue;
      cur.push(ids[i]); add(ids[i], 1); rec(i, cur); add(ids[i], -1); cur.pop();
    }
  };
  rec(0, []);
  m.exp = best?.ids;
  return m.exp;
}
/**
 * Market shopping for brewing: for the most valuable known recipe that the local market can supply, a greedy mixture
 * of cheap market ingredients covering its property inputs; returns the next ingredient to buy (for two batches).
 */
function brewShopping(s: RunState, only?: (rc: NonNullable<ReturnType<typeof find<'recipe'>>>) => boolean): { id: string; qty: number } | undefined {
  const stock = marketStock(s).ingredients;
  if (!stock.length) return undefined;
  const a = alcState(s); const r = alchemyRank(s);
  const price: Record<string, number> = {};
  const priceOf = (id: string) => (price[id] ??= buyPrice(s, 'ingredient', id));
  const recipes = a.recipes.map(id => find('recipe', id)!).filter(rc => rc && rc.minRank <= r && rc.inputs.every(i => 'prop' in i) && (only ? only(rc) : !isGreatWork(rc.product)))
    .sort((x, y) => (find('potion', y.product)?.value ?? 0) * y.qty - (find('potion', x.product)?.value ?? 0) * x.qty);
  for (const rc of recipes) {
    if (satisfies(rc, Object.entries(a.ingredients).flatMap(([id, q]) => Array(Math.max(0, q)).fill(id)))) return undefined; // can brew already
    const mix: string[] = [];
    for (let k = 0; k < 4 && !satisfies(rc, mix); k++) {
      const vec = sumProps(mix);
      let best: { id: string; v: number } | undefined;
      for (const id of stock) {
        const ing = find('ingredient', id); if (!ing) continue;
        const gain = rc.inputs.reduce((x, i) => x + ('prop' in i ? Math.min(Math.max(0, i.min - ((vec as Record<string, number>)[i.prop] ?? 0)), (ing.props as Record<string, number>)[i.prop] ?? 0) : 0), 0);
        const v = gain / priceOf(id);
        if (gain > 0 && (!best || v > best.v)) best = { id, v };
      }
      if (!best) break;
      mix.push(best.id);
    }
    if (!satisfies(rc, mix)) continue;
    const cost = mix.reduce((x, id) => x + priceOf(id), 0) * 2;
    if (cost > s.gold - reserve(s)) continue;
    const value = (find('potion', rc.product)?.value ?? 0) * rc.qty * 2 * 0.6;
    if (!only && value < cost * 0.8) continue;
    const need: Record<string, number> = {};
    for (const id of mix) need[id] = (need[id] ?? 0) + 2;
    const next = Object.entries(need).find(([id, n]) => (a.ingredients[id] ?? 0) < n);
    if (next) return { id: next[0], qty: next[1] - (a.ingredients[next[0]] ?? 0) };
  }
  return undefined;
}
const ALCHEMIST: ClassCfg = {
  hub: 'thornvale', guild: 'alchemists_circle', academy: 'tidewright_college',
  train: (s, m) => {
    const out: Scored[] = [];
    const tox = s.res.toxicity?.cur ?? 0;
    const a = alcState(s);
    const r = alchemyRank(s);
    const ready = !!track(s, 'alchemy')?.ready;
    // formularies (the Great Work recipes) are read at once; at Grandmaster, buy them and the legendary reagents
    for (const c of candidatesFor(s, 'use_item')) if (find('item', c.params.item)?.tags.includes('formulary')) out.push({ d: dec(c), score: 90 });
    if (r >= 6) {
      for (const [f, rc] of [['red_lion_formulary', 'philosophers_stone'], ['verdant_formulary', 'elixir_of_life']] as const) {
        if (a.recipes.includes(rc) || s.inventory.some(i => i.id === f && i.qty > 0)) continue;
        const c = guildShop(s, `shop:${f}`, reserve(s)); if (c) out.push({ d: dec(c), score: 75 });
      }
    }
    if (r >= 7) {
      const want: Record<string, number> = {};
      if (a.recipes.includes('philosophers_stone')) Object.assign(want, { red_lion_salt: 1, quicksilver: 2 });
      else if (a.recipes.includes('elixir_of_life')) Object.assign(want, { verdant_tear: 1, phoenix_feather: 1 });
      for (const [id, n] of Object.entries(want)) if ((a.ingredients[id] ?? 0) < n) { const c = guildShop(s, `shop:ingredient:${id}`, 20); if (c) out.push({ d: dec(c), score: 74 }); }
    }
    // the breakthrough: rare reagents + a great work
    if (ready) {
      if (can(s, 'alchemy_breakthrough', {})) out.push({ d: { id: 'alchemy_breakthrough', params: {} }, score: healthFrac(s) > 0.5 && tox < 70 ? 68 : 20 });
      const n = breakthroughNeeds(s);
      // short of money for the materials: take paid work first
      if (gold(s) < 100) { const bc = bestContract(s, 0.5); if (bc) out.push({ d: dec(bc.cand), score: 45 + bc.ev / 6 }); }
      const minR = rIdx(n.minIngredientRarity);
      const have = Object.entries(a.ingredients).filter(([id]) => rIdx(find('ingredient', id)?.rarity) >= minR).reduce((x, [, q]) => x + q, 0);
      const workHeld = Object.keys(a.potions).some(id => (a.potions[id] ?? 0) > 0 && isGreatWork(id) && rIdx(find('potion', id)?.rarity) >= rIdx(n.minWorkRarity)) || !!s.flags['alchemy:great_work'];
      // buy only when everything can be bought at once (brewing would otherwise eat a half-built stockpile)
      const rarePrice = Math.min(...all('ingredient').filter(i => rIdx(i.rarity) >= minR).map(i => shopPrice(s, `shop:ingredient:${i.id}`) ?? 999));
      const workPrice = workHeld ? 0 : rIdx(n.minWorkRarity) <= 1 ? (shopPrice(s, 'shop:potion:alkahest') ?? 999) : rIdx(n.minWorkRarity) <= 2 ? (shopPrice(s, 'shop:potion:panacea') ?? 999) : (shopPrice(s, 'shop:potion:aurum_potabile') ?? 999);
      const affordAll = gold(s) >= Math.max(0, n.rareCount - have) * rarePrice + workPrice + 5;
      m.saving = !affordAll || have >= n.rareCount;
      if (have < n.rareCount && affordAll) {
        const ing = all('ingredient').filter(i => rIdx(i.rarity) >= minR).sort((x, y) => x.value - y.value);
        const g = ing.map(i => guildShop(s, `shop:ingredient:${i.id}`, 5)).find(Boolean);
        if (g) out.push({ d: dec(g), score: 62 });
        else for (const i of ing) { const p = { kind: 'ingredient', id: i.id, qty: 1 }; if (can(s, 'alchemy_buy', p) && s.gold > 60) { out.push({ d: { id: 'alchemy_buy', params: p }, score: 62 }); break; } }
      }
      if (!workHeld) {
        const body = rIdx(n.minWorkRarity) <= 1 ? 'shop:potion:alkahest' : rIdx(n.minWorkRarity) <= 2 ? 'shop:potion:panacea' : 'shop:potion:aurum_potabile';
        const g = affordAll ? guildShop(s, body, 5) : undefined;
        if (g) out.push({ d: dec(g), score: 62 });
        for (const c of candidatesFor(s, 'alchemy_brew')) {
          const rc = find('recipe', c.params.recipe); const pot = rc && find('potion', rc.product);
          if (pot && isGreatWork(pot.id) && rIdx(pot.rarity) >= rIdx(n.minWorkRarity)) out.push({ d: dec(c), score: 60 });
        }
        const gw = brewShopping(s, rc => isGreatWork(rc.product) && rIdx(find('potion', rc.product)?.rarity) >= rIdx(n.minWorkRarity));
        if (gw && can(s, 'alchemy_buy', { kind: 'ingredient', ...gw })) out.push({ d: { id: 'alchemy_buy', params: { kind: 'ingredient', ...gw } }, score: 61 });
      }
    }
    // brewing: the Great Work above all, then the most valuable known recipe
    for (const c of candidatesFor(s, 'alchemy_brew')) {
      const rc = find('recipe', c.params.recipe); const val = find('potion', rc?.product ?? '')?.value ?? 0;
      if (rc?.product === 'philosophers_stone' || rc?.product === 'elixir_of_life') { out.push({ d: dec(c), score: 300 }); continue; }
      if (ready && m.saving) continue; // keep the breakthrough stockpile (greedy brewing would use rare reagents)
      // brew several batches when the stock and the season allow (XP and potions per batch)
      const room = 4 - s.clock.slot;
      const batches = [3, 2].find(n => n * (rc?.slots ?? 1) <= room && can(s, 'alchemy_brew', { recipe: c.params.recipe, batches: n })) ?? 1;
      // the transmutation reagent is the alchemist's purse: keep a couple in stock
      const reagent = find('potion', rc?.product ?? '')?.kind === 'transmutation' && (a.potions[rc!.product] ?? 0) < 2;
      out.push(sc(s, { id: 'alchemy_brew', params: { recipe: c.params.recipe, batches } } as Cand, tox > 55 ? 10 : reagent ? 37 : 28 + Math.min(8, val / 10) + batches));
    }
    // experiments with intent (rare reagents are kept for the breakthrough)
    if (tox < 50 && healthFrac(s) > 0.5) {
      const ids = targetedExperiment(s, m, ready);
      if (ids && can(s, 'alchemy_experiment', { ingredients: ids })) out.push(sc(s, { id: 'alchemy_experiment', params: { ingredients: ids } } as Cand, 34));
      else if (ids) {
        // buy what the mixture still lacks
        const lack = ids.find(id => (a.ingredients[id] ?? 0) < ids.filter(x => x === id).length);
        const p = lack && { kind: 'ingredient', id: lack, qty: ids.filter(x => x === lack).length - (a.ingredients[lack] ?? 0) };
        if (p && can(s, 'alchemy_buy', p)) out.push({ d: { id: 'alchemy_buy', params: p }, score: 35 });
      }
    }
    const shop = ready && m.saving ? undefined : brewShopping(s);
    if (shop && can(s, 'alchemy_buy', { kind: 'ingredient', ...shop })) out.push({ d: { id: 'alchemy_buy', params: { kind: 'ingredient', ...shop } }, score: 31 });
    const g = first(s, 'alchemy_gather', c => !c.params.season);
    if (g) out.push(sc(s, g, find('location', s.location)?.kind === 'wild' ? 27 : 20));
    out.push(...guildTrain(s, 'trainer:alchemy', 28));
    // transmutation where it is legal: gold and XP
    const reg = find('location', s.location)?.region ?? '';
    const legal = !s.flags[`alchemy:transmute_banned:${reg}`] && (find('region', reg)?.laws as { transmutation?: boolean } | undefined)?.transmutation !== false;
    if (legal && can(s, 'alchemy_transmute', {})) out.push(sc(s, { id: 'alchemy_transmute', params: {} }, 38));
    // an apothecary shop once there is money for it: passive income and XP
    if (can(s, 'alchemy_open_shop') && s.location === 'thornvale' && gold(s) > reserve(s) + 160) out.push({ d: { id: 'alchemy_open_shop' }, score: 40 });
    // sell surplus potions (keep great works and one of each healing potion)
    const sell = candidatesFor(s, 'alchemy_sell').filter(c => c.params.kind === 'potion' && !isGreatWork(c.params.id) && find('potion', c.params.id)?.kind !== 'transmutation' && (c.params.qty >= 3 || gold(s) < reserve(s) * 2))
      .sort((x, y) => (find('potion', y.params.id)?.value ?? 0) * y.params.qty - (find('potion', x.params.id)?.value ?? 0) * x.params.qty);
    if (sell.length) out.push(sc(s, sell[0], gold(s) < reserve(s) * 3 ? 30 : 18));
    for (const c of candidatesFor(s, 'alchemy_stock_shop').filter(c => !isGreatWork(c.params.potion) && find('potion', c.params.potion)?.kind !== 'healing')) { out.push({ d: dec(c), score: 25 }); break; }
    return out;
  },
};
const TAMER: ClassCfg = {
  hub: 'lumenhal', guild: 'beastmasters_lodge', academy: 'starlight_conservatory',
  train: (s) => {
    const out: Scored[] = [];
    if (can(s, 'tamer_trial') && healthFrac(s) > 0.5) out.push({ d: { id: 'tamer_trial' }, score: 66 });
    if (can(s, 'tame_beast', {})) out.push({ d: { id: 'tame_beast', params: {} }, score: 70 });
    if (can(s, 'beast_accept', {})) out.push({ d: { id: 'beast_accept', params: {} }, score: 70 });
    // bonding grows from shared experience (no feeding): elemental experiences and rites when they are open
    for (const id of ['beast_attune', 'beast_ritual', 'beast_commune']) for (const c of candidatesFor(s, id)) out.push(sc(s, c, 31));
    if (can(s, 'incubate_eggs')) out.push(sc(s, { id: 'incubate_eggs' }, 30));
    if (startOfSeason(s) && can(s, 'beast_season') && gold(s) > reserve(s) + 20) out.push(sc(s, { id: 'beast_season' }, 30));
    const tb = candidatesFor(s, 'train_beast');
    if (tb.length && resFrac(s, 'stamina') > 0.3) out.push(sc(s, tb[s.clock.slot % tb.length], 28));
    out.push(...guildTrain(s, 'trainer:beast', 26));
    if (can(s, 'breed_beasts', {})) out.push({ d: { id: 'breed_beasts', params: {} }, score: 30 });
    // wilds hold taming encounters
    if (find('location', s.location)?.kind === 'wild') out.push(sc(s, { id: 'explore' }, 24));
    if (healthFrac(s) > 0.8) { const f = first(s, 'arena_fight', c => c.params.type === 'pit' && c.params.style === 'efficient'); if (f) out.push(sc(s, f, 22)); }
    return out;
  },
};
const GRADES = ['common', 'fine', 'masterwork', 'unique', 'ancient', 'legendary'];
type GearLite = { uid: string; grade: string; quality?: string; forgedBy?: string; reforgedBy?: string; judged?: boolean; value?: number };
const smGear = (s: RunState) => ((s.sys.smithing as { gear?: GearLite[] } | undefined)?.gear ?? []);
/** The piece a smith keeps for the guild's judges: own, unjudged, not flawed, masterwork or better. */
const masterpieceKeep = (s: RunState) => smGear(s).filter(g => (g.forgedBy === 'hero' || g.reforgedBy === 'hero') && !g.judged && g.quality !== 'flawed' && g.quality !== 'cursed' && GRADES.indexOf(g.grade) >= 2)
  .sort((a, b) => GRADES.indexOf(b.grade) - GRADES.indexOf(a.grade) || (b.quality === 'superb' ? 1 : 0) - (a.quality === 'superb' ? 1 : 0))[0];
const forgeLoc = (s: RunState) => (s.sys.smithing as { forge?: { location?: string } } | undefined)?.forge?.location;
const BLACKSMITH: ClassCfg = {
  hub: 'hammerdeep', guild: 'smiths_forge', academy: 'anvil_college',
  // work at your own forge until there is money to haul it to Hammerdeep (guild, judges, trainers)
  hubOf: s => { const f = forgeLoc(s); return f && f !== 'hammerdeep' && forgeLevel(s) > 0 && gold(s) < reserve(s) + 100 * forgeLevel(s) ? f : 'hammerdeep'; },
  train: (s) => {
    const out: Scored[] = [];
    const forgeAt = forgeLoc(s);
    // the class starts with a forge where it was born: build one if lost, move it to the smithing city when affordable
    if (forgeLevel(s) === 0) {
      if (can(s, 'smith_upgrade_forge')) out.push({ d: { id: 'smith_upgrade_forge' }, score: 90 });
      else { const bc = bestContract(s, 0.45, false); if (bc) out.push({ d: dec(bc.cand), score: 40 }); }
    } else if (forgeAt !== 'hammerdeep' && s.location === 'hammerdeep' && can(s, 'smith_relocate_forge') && gold(s) > reserve(s) + 100 * forgeLevel(s)) {
      out.push({ d: { id: 'smith_relocate_forge' }, score: 60 });
    } else if (can(s, 'smith_upgrade_forge') && gold(s) > reserve(s) + 150) out.push({ d: { id: 'smith_upgrade_forge' }, score: 32 });
    if (startOfSeason(s) && can(s, 'smith_take_order')) out.push(sc(s, { id: 'smith_take_order' }, gold(s) < reserve(s) * 2 ? 36 : 30));
    for (const c of candidatesFor(s, 'smith_masterpiece')) out.push({ d: dec(c), score: 70 });
    // forge the best pattern the materials allow; buy iron when short
    const forges = candidatesFor(s, 'smith_forge');
    if (forges.length) {
      const grade = (id: string) => ['common', 'fine', 'masterwork'].indexOf(find('weapon', id)?.grade ?? 'common');
      forges.sort((a, b) => grade(b.params.template) - grade(a.params.template) || (find('weapon', b.params.template)?.value ?? 0) - (find('weapon', a.params.template)?.value ?? 0));
      out.push(sc(s, forges[0], 30));
    }
    const mats = (s.sys.smithing as { materials?: Record<string, number> } | undefined)?.materials ?? {};
    if (Object.values(mats).reduce((x, q) => x + q, 0) < 5 && gold(s) > reserve(s) + 30) {
      const buy = candidatesFor(s, 'smith_buy_material').filter(c => ['iron', 'steel'].includes(c.params.id)).pop();
      if (buy) out.push({ d: dec(buy), score: 29 });
    }
    if (can(s, 'smith_work', { slots: 4 }) && startOfSeason(s)) out.push(sc(s, { id: 'smith_work', params: { slots: 4 } }, 35));
    else { const w1 = first(s, 'smith_work', c => c.params.slots === 1); if (w1) out.push(sc(s, w1, 26)); }
    const uniq = candidatesFor(s, 'smith_start_unique')[0];
    if (uniq) out.push({ d: dec(uniq), score: 33 });
    // sell, but keep the masterpiece candidate (and anything equipped)
    const keep = masterpieceKeep(s)?.uid;
    const sell = candidatesFor(s, 'smith_sell').filter(c => c.params.uid !== keep);
    if (sell.length > 1 || (sell.length && gold(s) < reserve(s) * 2)) out.push(sc(s, sell[0], 27));
    const eq = candidatesFor(s, 'smith_equip').filter(c => c.params.uid !== keep)[0];
    if (eq) out.push({ d: dec(eq), score: 12 });
    out.push(...guildTrain(s, 'trainer:smithing', 26));
    void smithRank; void gearById;
    return out;
  },
};
export const CLASS_CFG: Record<string, ClassCfg> = { wizard: WIZARD, swordsman: SWORDSMAN, alchemist: ALCHEMIST, beast_tamer: TAMER, blacksmith: BLACKSMITH };

// ---------------------------------------------------------------- breakthroughs
function breakthroughs(s: RunState): Scored[] {
  const out: Scored[] = [];
  for (const k of knownSchools(s)) {
    const plan = breakthroughPlan(s, k.id);
    if (!plan || plan.triedThisSeason) continue;
    if (plan.step === 'guide') {
      const via = plan.text.available && !plan.text.corruption ? 'text' : 'teacher';
      if (via === 'teacher' && gold(s) < plan.teacher.gold + reserve(s)) continue;
      if (can(s, 'magic_breakthrough', { school: k.id, via })) out.push({ d: { id: 'magic_breakthrough', params: { school: k.id, via } }, score: 65 });
    } else if (plan.step === 'reagents') {
      const via = plan.reagents.item ? 'item' : 'gold';
      if (via === 'gold' && gold(s) < plan.reagents.gold + reserve(s)) continue;
      if (can(s, 'magic_breakthrough', { school: k.id, via })) out.push({ d: { id: 'magic_breakthrough', params: { school: k.id, via } }, score: 65 });
    } else {
      const p = believedP(plan.odds as any);
      const deadly = k.tier >= 4;
      if (p >= (deadly ? 0.7 : 0.5) && healthFrac(s) > 0.7 && can(s, 'magic_breakthrough', { school: k.id })) out.push({ d: { id: 'magic_breakthrough', params: { school: k.id } }, score: 66 });
    }
  }
  // martial trial: the kind with the best odds we can pay for; meditate first to build focus
  const mt = candidatesFor(s, 'martial_trial');
  if (mt.length) {
    let best: { c: Cand; p: number } | undefined;
    for (const c of mt) { const o = trialOdds(s, c.params.kind); const p = believedP({ mode: o.mode, pSuccess: o.pSuccess, band: o.text }); if (!best || p > best.p) best = { c, p }; }
    const focus = ((s.sys.martial as { focus?: number } | undefined)?.focus ?? 0);
    if (best && (best.p >= 0.5 || (focus >= 4 && best.p >= 0.35)) && healthFrac(s) > 0.6) out.push({ d: dec(best.c), score: 66 });
    else if (can(s, 'martial_meditate')) out.push({ d: { id: 'martial_meditate' }, score: 40 });
  }
  if (can(s, 'martial_saint')) out.push({ d: { id: 'martial_saint' }, score: 1000 });
  return out;
}

// ---------------------------------------------------------------- institutions
function institutions(s: RunState, cfg: ClassCfg): Scored[] {
  const out: Scored[] = [];
  // knowledge: read the books you carry, learn the patterns of the gear you own, buy books when rich
  for (const c of candidatesFor(s, 'study_tome')) out.push(sc(s, c, 34));
  for (const c of candidatesFor(s, 'smith_study_pattern')) out.push(sc(s, c, 30));
  // Phase 9: a business once there is money to spare; run it in person when there; staff and improve it
  if (gold(s) > reserve(s) + 600 && !businesses(s).list.some(b => find('businessType', b.type)?.legacy !== 'institution' && !find('businessType', b.type)?.legacy))
    for (const c of candidatesFor(s, 'found_business')) out.push(sc(s, c, 24));
  for (const b of businesses(s).list.filter(x => x.location === s.location)) {
    if (b.managed < s.clock.turn) out.push(sc(s, { id: 'manage_business', params: { id: b.id, focus: b.quality < 70 ? 'quality' : b.staff.length ? 'staff' : 'customers' } }, 30));
    if (gold(s) > reserve(s) + 150) out.push(sc(s, { id: 'hire_staff', params: { id: b.id } }, 23));
    if (gold(s) > reserve(s) + 400) for (const c of candidatesFor(s, 'upgrade_business').filter(c => c.params.id === b.id)) out.push(sc(s, c, 21));
  }
  // Phase 10: advanced classes when qualified; paths and trials where their mentors are; a temple reading for a mark
  for (const c of candidatesFor(s, 'take_advanced_class')) out.push(sc(s, c, 40));
  for (const c of candidatesFor(s, 'path_seek_mentor')) out.push(sc(s, c, 27));
  for (const c of candidatesFor(s, 'path_trial')) out.push(sc(s, c, 29));
  if (can(s, 'seek_truth_of_mark')) out.push(sc(s, { id: 'seek_truth_of_mark' }, 16));
  // Phase 8: listen for tales in towns; work recovered knowledge into new techniques
  if (lore(s).heard.length < 4 && can(s, 'hear_folktales')) out.push(sc(s, { id: 'hear_folktales' }, 20));
  for (const c of candidatesFor(s, 'combine_ancient')) out.push(sc(s, c, 36));
  if (gold(s) > reserve(s) + 400) for (const c of candidatesFor(s, 'buy_book')) out.push(sc(s, c, 22));
  const gv = guildView(s);
  // crafters live off their guild (trainers, reagents, judges): join as soon as the fee is affordable
  const crafter = ['alchemist', 'blacksmith', 'beast_tamer'].includes(s.hero.class);
  if (!gv && can(s, 'guild_join', { guild: cfg.guild }) && gold(s) > (crafter ? 15 : reserve(s) + 30)) out.push({ d: { id: 'guild_join', params: { guild: cfg.guild } }, score: 55 });
  // promotion raises dues: only when the purse can carry them for a while
  if (gv && can(s, 'guild_promotion') && gold(s) > reserve(s) + 4 * (gv.dues + 6)) out.push({ d: { id: 'guild_promotion' }, score: 50 });
  if (cfg.academy && (s.location === find('academy', cfg.academy)?.location)) {
    const av = academyView(s, cfg.academy);
    if (!av.enrolled && !av.graduated && !av.expelled) {
      if (av.admitted && can(s, 'academy_enroll', { academy: cfg.academy })) out.push({ d: { id: 'academy_enroll', params: { academy: cfg.academy } }, score: 50 });
      else if (!av.admitted && !(s.sys.institutions as { dropouts?: string[] } | undefined)?.dropouts?.includes(cfg.academy) && can(s, 'academy_apply', { academy: cfg.academy }) && believedP({ mode: 'band', pSuccess: 0, band: av.examOdds } as any) >= 0.5) out.push({ d: { id: 'academy_apply', params: { academy: cfg.academy } }, score: 45 });
    } else if (av.enrolled) {
      const courses = candidatesFor(s, 'academy_course').filter(c => !av.courses.find(x => x.id === c.params.course)?.passed);
      if (courses.length) out.push(sc(s, courses[0], 33));
      // one look at the capstone a season (the bot otherwise takes "postpone" again and again), and no one stays enrolled for ever
      const enr = (s.sys.institutions as { academy?: { enrolledTurn: number } }).academy;
      if (can(s, 'academy_capstone') && s.seen[find('academy', cfg.academy)?.capstone ?? ''] !== s.clock.turn) out.push({ d: { id: 'academy_capstone' }, score: 45 });
      if (enr && s.clock.turn - enr.enrolledTurn > 24 && can(s, 'academy_drop_out')) out.push({ d: { id: 'academy_drop_out' }, score: 60 });
    }
  }
  return out;
}

// ---------------------------------------------------------------- lineage (late game, a second road to victory)
function lineage(s: RunState): Scored[] {
  const out: Scored[] = [];
  const take = candidatesFor(s, 'appr_take')[0];
  if (take && gold(s) > reserve(s) + 20) out.push({ d: dec(take), score: 42 });
  const teach = candidatesFor(s, 'appr_teach').filter(c => !c.params.season);
  if (teach.length) out.push(sc(s, teach[s.clock.turn % teach.length], 25));
  for (const k of ['academy', 'dojo', 'college', 'smithy_school', 'order']) if (can(s, 'social_found', { kind: k }) && gold(s) > reserve(s) + 60) { out.push({ d: { id: 'social_found', params: { kind: k } }, score: 48 }); break; }
  for (const id of ['appr_guild', 'appr_contract']) { const c = candidatesFor(s, id)[0]; if (c && s.clock.turn % 3 === 0) out.push({ d: dec(c), score: 15 }); }
  return out;
}

// ---------------------------------------------------------------- chains
/** Is the hero strong enough to walk into this step? The last two legend steps wait for real power (or a long life). */
function readyFor(s: RunState, chain: string, step: string, legend: boolean): boolean {
  if (!legend) return true;
  const def = find('eventChain', chain);
  const idx = def ? def.steps.findIndex(x => x.id === step) : 0;
  const late = def ? idx >= def.steps.length - 2 : false;
  if (!late) return true;
  const top = Math.max(0, ...Object.values((s.sys.progress ?? {}) as Record<string, { rank: number }>).map(t => t.rank));
  return top >= 5 || s.hero.ageSeasons / 4 > 55;
}
/**
 * Expeditions: pick the most urgent active chain whose next step we can reach, travel there and explore until the
 * step fires (at most 3 explores a season, so training continues). Give up on a step for 12 seasons after ~6 seasons.
 */
function chainMove(s: RunState, m: Mem): Decision | undefined {
  if (healthFrac(s) < 0.6) return undefined;
  if (m.chainTurn !== s.clock.turn) { m.chainTurn = s.clock.turn; m.chainTries = 0; }
  m.cool ??= {}; m.stepTries ??= {};
  m.expedition = undefined;
  for (const ch of activeChains(s)) {
    const key = `${ch.id}:${ch.step}`;
    if ((m.cool[key] ?? -1) > s.clock.turn) continue;
    if (!readyFor(s, ch.id, ch.step, ch.legend)) continue;
    const locs = chainStepLocations(ch.id, ch.step);
    if (locs && !locs.length) continue;
    const here = !locs || locs.includes(s.location);
    const step = here ? undefined : stepToward(s, locs!);
    if (!here && !step) continue;
    // side quests: only nearby ones, one look a season, dropped sooner; the Calamity gets the full treatment
    if (!ch.legend && !here && step!.dist > 2) continue;
    m.expedition = key;
    if (here) {
      if (m.chainTries >= (ch.legend ? 3 : 1)) { if (!ch.legend) m.expedition = undefined; return undefined; }
      m.chainTries++;
      m.stepTries[key] = (m.stepTries[key] ?? 0) + 1;
      if (m.stepTries[key] > (ch.legend ? 18 : 8)) { m.cool[key] = s.clock.turn + (ch.legend ? 12 : 20); m.stepTries[key] = 0; }
      return { id: 'explore' };
    }
    return { id: 'travel', params: { to: step!.to } };
  }
  return undefined;
}

// ---------------------------------------------------------------- folklore (Phase 8): follow a tale when its trail is near
function taleMove(s: RunState, m: Mem): Decision | undefined {
  m.cool ??= {}; m.stepTries ??= {};
  for (const id of lore(s).heard) {
    const st = currentStep(s, id); if (!st) continue;
    const key = `tale:${id}`;
    if ((m.cool[key] ?? -1) > s.clock.turn) continue;
    if (s.location === st.location) {
      m.stepTries[key] = (m.stepTries[key] ?? 0) + 1;
      if (m.stepTries[key] > 6) { m.cool[key] = s.clock.turn + 8; m.stepTries[key] = 0; continue; }
      if (can(s, 'investigate_folktale', { tale: id })) return { id: 'investigate_folktale', params: { tale: id } };
      continue;
    }
    if (distanceTo(s, st.location) > 2) continue;
    const step = stepToward(s, [st.location]);
    if (step) { m.expedition = key; return { id: 'travel', params: { to: step.to } }; }
  }
  return undefined;
}

// ---------------------------------------------------------------- dungeons (a careful delve every few years)
const topRank = (s: RunState) => Math.max(0, ...Object.values((s.sys.progress ?? {}) as Record<string, { rank: number }>).map(t => t.rank));
/** Every ~10 seasons, when healthy, delve a known dungeon of a fitting tier at or near here (≤ 3 steps away). */
function delveMove(s: RunState, m: Mem): Decision | undefined {
  if (healthFrac(s) < 0.85 || resFrac(s, 'stamina') < 0.6 || gold(s) < reserve(s) + 30) return undefined;
  if (s.hero.ageSeasons / 4 > 60) return undefined;
  m.lastDelve ??= s.clock.turn - 4; // first delve a few seasons into the life
  if (s.clock.turn - m.lastDelve < 10) return undefined;
  if (s.clock.turn - m.lastDelve > 16) { m.lastDelve = s.clock.turn; return undefined; } // could not get to one: try later
  const maxTier = 1 + Math.floor(topRank(s) / 2);
  const here = candidatesFor(s, 'dungeon_enter').filter(c => (find('dungeon', c.params.dungeon)?.tier ?? 9) <= maxTier)
    .sort((a, b) => (find('dungeon', b.params.dungeon)?.tier ?? 0) - (find('dungeon', a.params.dungeon)?.tier ?? 0));
  if (here.length) { m.lastDelve = s.clock.turn; return dec(here[0]); }
  // nothing enterable here (supplies too dear, wrong tier): give up for now rather than pace back and forth
  if (all('dungeon').some(d => d.location === s.location && d.tier <= maxTier)) { m.lastDelve = s.clock.turn; return undefined; }
  const targets = all('dungeon').filter(d => d.tier <= maxTier && dungeonsAt(s, d.location).some(x => x.id === d.id) && distanceTo(s, d.location) <= 3).map(d => d.location);
  if (!targets.length) return undefined;
  const step = stepToward(s, targets);
  if (!step) return undefined;
  m.expedition = 'delve';
  return { id: 'travel', params: { to: step.to } };
}

// ---------------------------------------------------------------- main loop
function decide(s: RunState, cfg: ClassCfg, m: Mem): Decision {
  if (m.turn !== s.clock.turn) { m.turn = s.clock.turn; m.seasonActs = {}; }
  const surv = survival(s, 0.4);
  if (surv) return surv;
  if (can(s, 'arena_spare', { spare: true })) return { id: 'arena_spare', params: { spare: true } };
  if (can(s, 'arena_retire')) return { id: 'arena_retire' };
  if (can(s, 'standing:coronation')) return { id: 'standing:coronation' };
  if (can(s, 'martial_saint')) return { id: 'martial_saint' };
  const treat = candidatesFor(s, 'treat_injury')[0];
  if (treat && gold(s) > reserve(s)) return dec(treat);
  if (can(s, 'standing:fulfill_obligation')) return { id: 'standing:fulfill_obligation' };
  if (s.debt.overdue >= 2 || gold(s) < 0) { const bc = bestContract(s, 0.45); if (bc) return dec(bc.cand); }

  const chain = chainMove(s, m);
  if (chain) return chain;
  // Phase 9: now and then, the class's great city (books, steel, merchants)
  const cap = ['wizard', 'alchemist', 'beast_tamer'].includes(s.hero.class) ? 'aetherfall' : 'anvilspire';
  m.lastCapital ??= s.clock.turn;
  if (s.location === cap) m.lastCapital = s.clock.turn;
  else if (s.clock.turn - m.lastCapital > 16 && gold(s) > reserve(s) + 120 && healthFrac(s) > 0.7 && distanceTo(s, cap) <= 7) {
    const step = stepToward(s, [cap]);
    if (step) { m.expedition = 'capital'; return { id: 'travel', params: { to: step.to } }; }
  }
  const tale = healthFrac(s) > 0.6 ? taleMove(s, m) : undefined;
  if (tale) return tale;
  const dv = delveMove(s, m);
  if (dv) return dv;

  const opts: Scored[] = [...breakthroughs(s), ...institutions(s, cfg)];
  const lvl = Math.max(0, ...Object.values((s.sys.progress ?? {}) as Record<string, { rank: number }>).map(t => t.rank));
  if (lvl >= 4) opts.push(...lineage(s));
  // money: contracts when short (or when the board has an excellent one)
  const bc = bestContract(s, 0.6);
  if (bc) opts.push({ d: dec(bc.cand), score: gold(s) < reserve(s) ? 40 + bc.ev / 4 : 18 + bc.ev / 6 });
  opts.push(...cfg.train(s, m));
  // variety: penalise doing the same activity many times this season
  for (const o of opts) o.score -= 6 * (m.seasonActs[o.d.id] ?? 0);
  opts.sort((a, b) => b.score - a.score);
  const best = opts[0];

  // go to the class hub when there is nothing good to do here (or early, to join the guild)
  const hub = cfg.hubOf?.(s) ?? cfg.hub;
  const atHub = s.location === hub;
  const remote = !find('location', s.location)?.services.length;
  if (!atHub && !m.expedition && (remote || !best || best.score < 24 || (!guildView(s) && gold(s) > 60 && s.clock.turn < 40))) {
    const step = stepToward(s, [hub]);
    if (step) return { id: 'travel', params: { to: step.to } };
  }
  if (best && best.score > 12) { m.seasonActs[best.d.id] = (m.seasonActs[best.d.id] ?? 0) + 1; return best.d; }
  if (healthFrac(s) < 0.8 && can(s, 'rest')) return { id: 'rest' };
  if (can(s, 'explore')) return { id: 'explore' };
  return { id: 'end_season' };
}

/**
 * The same player's choices without any journey: what a person does with their trade where they live. Used by the career simulator for lives that cannot cross
 * between the living and the dead realms; `guild` is the hall of the town they live in. Returns `end_season` when nothing more is worth doing.
 */
export function localDecide(s: RunState, cls: string, mem: Record<string, any>, guild?: string, perSeason = 5): Decision {
  const base = CLASS_CFG[cls], cfg = guild ? { ...base, guild } : base;
  const m = (mem.local ??= { seasonActs: {}, turn: -1, chainTries: 0, chainTurn: -1 }) as Mem;
  if (m.turn !== s.clock.turn) { m.turn = s.clock.turn; m.seasonActs = {}; }
  const surv = survival(s, 0.4);
  if (surv) return surv;
  const treat = candidatesFor(s, 'treat_injury')[0];
  if (treat && gold(s) > reserve(s)) return dec(treat);
  if (can(s, 'standing:fulfill_obligation')) return { id: 'standing:fulfill_obligation' };
  if (s.debt.overdue >= 2 || gold(s) < 0) { const bc = bestContract(s, 0.45); if (bc) return dec(bc.cand); }
  if (Object.values(m.seasonActs).reduce((a, b) => a + b, 0) >= perSeason) return { id: 'end_season' };
  const opts: Scored[] = [...breakthroughs(s), ...institutions(s, cfg), ...cfg.train(s, m)];
  const bc = bestContract(s, 0.6);
  if (bc) opts.push({ d: dec(bc.cand), score: gold(s) < reserve(s) ? 40 + bc.ev / 4 : 18 + bc.ev / 6 });
  for (const o of opts) o.score -= 6 * (m.seasonActs[o.d.id] ?? 0);
  opts.sort((a, b) => b.score - a.score);
  const best = opts.find(o => o.score > 12);
  if (!best) return { id: 'end_season' };
  m.seasonActs[best.d.id] = (m.seasonActs[best.d.id] ?? 0) + 1;
  return best.d;
}

export function sensibleBot(cls: string): Bot {
  const cfg = CLASS_CFG[cls];
  return {
    id: `sensible_${cls}`, cls, weights: profile({}),
    act(s: RunState, ctx: BotCtx) {
      const m = (ctx.mem.s ??= { seasonActs: {}, turn: -1, chainTries: 0, chainTurn: -1 }) as Mem;
      return decide(s, cfg, m);
    },
  };
}
