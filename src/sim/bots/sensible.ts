/**
 * "Sensible mixed" bot, one per class: plays like a careful human. Keeps health and money safe, trains its main
 * power system with variety (to dodge diminishing returns), takes contracts with good odds, travels to its class hub
 * (academy / guild / forge / training hall), attempts breakthroughs when the odds look fair, follows the Calamity
 * counter chain (and other quest chains) step by step, and takes apprentices late in life. Public APIs only.
 */
import { find } from '../../core/db';
import { actionView } from '../../core/actions';
import type { RunState } from '../../core/state';
import { breakthroughPlan, knownSchools, canGain } from '../../systems/magic';
import { trialOdds } from '../../systems/martial';
import { guildView, academyView } from '../../systems/institutions';
import { forgeLevel } from '../../systems/smithing/state';
import { candidatesFor, can, type Cand } from '../candidates';
import { profile } from '../policy';
import { activeChains, believedP, chainStepLocations, healthFrac, meter, resFrac, stepToward } from '../world';
import { bestContract, survival } from './common';
import type { Bot, BotCtx, Decision } from './types';

interface ClassCfg {
  hub: string; guild: string; academy?: string; academyTypeSrc?: string;
  train: (s: RunState, m: Mem) => Scored[];
  money?: (s: RunState, m: Mem) => Scored[];
}
interface Mem { seasonActs: Record<string, number>; turn: number; chainTries: number; chainTurn: number; lastFail?: string; cool?: Record<string, number>; stepTries?: Record<string, number>; expedition?: string }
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
const ALCHEMIST: ClassCfg = {
  hub: 'thornvale', guild: 'alchemists_circle', academy: 'tidewright_college',
  train: (s) => {
    const out: Scored[] = [];
    const tox = s.res.toxicity?.cur ?? 0;
    for (const c of candidatesFor(s, 'alchemy_brew')) out.push(sc(s, c, tox > 55 ? 10 : 32));
    const exp = candidatesFor(s, 'alchemy_experiment');
    if (exp.length && tox < 50 && healthFrac(s) > 0.6) out.push(sc(s, exp[Math.floor(s.clock.turn % exp.length)], 26));
    const g = first(s, 'alchemy_gather', c => !c.params.season);
    if (g) out.push(sc(s, g, find('location', s.location)?.kind === 'wild' ? 27 : 18));
    out.push(...guildTrain(s, 'trainer:alchemy', 28));
    const sell = candidatesFor(s, 'alchemy_sell').filter(c => c.params.kind === 'potion');
    if (sell.length) out.push(sc(s, sell[0], gold(s) < reserve(s) * 3 ? 30 : 15));
    if (can(s, 'alchemy_breakthrough', {})) out.push({ d: { id: 'alchemy_breakthrough', params: {} }, score: 60 });
    return out;
  },
};
const TAMER: ClassCfg = {
  hub: 'lumenhal', guild: 'beastmasters_lodge', academy: 'starlight_conservatory',
  train: (s) => {
    const out: Scored[] = [];
    if (can(s, 'tame_beast', {})) out.push({ d: { id: 'tame_beast', params: {} }, score: 70 });
    if (can(s, 'beast_accept', {})) out.push({ d: { id: 'beast_accept', params: {} }, score: 70 });
    if (can(s, 'feed_beasts')) out.push(sc(s, { id: 'feed_beasts' }, 33));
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
const BLACKSMITH: ClassCfg = {
  hub: 'hammerdeep', guild: 'smiths_forge', academy: 'anvil_college',
  train: (s) => {
    const out: Scored[] = [];
    // every smithing action needs your own forge (250 gold): build it first, saving through contracts until then
    if (forgeLevel(s) === 0) {
      if (can(s, 'smith_upgrade_forge')) out.push({ d: { id: 'smith_upgrade_forge' }, score: 90 });
      else { const bc = bestContract(s, 0.45, false); if (bc) out.push({ d: dec(bc.cand), score: 40 }); }
    } else if (can(s, 'smith_upgrade_forge') && gold(s) > reserve(s) + 150) out.push({ d: { id: 'smith_upgrade_forge' }, score: 32 });
    if (startOfSeason(s) && can(s, 'smith_take_order')) out.push(sc(s, { id: 'smith_take_order' }, 34));
    if (can(s, 'smith_masterpiece')) for (const c of candidatesFor(s, 'smith_masterpiece')) out.push({ d: dec(c), score: 70 });
    // forge the best pattern the materials allow; buy iron when short
    const forges = candidatesFor(s, 'smith_forge');
    if (forges.length) {
      const grade = (id: string) => ['common', 'fine', 'masterwork'].indexOf(find('weapon', id)?.grade ?? 'common');
      forges.sort((a, b) => grade(b.params.template) - grade(a.params.template) || (find('weapon', b.params.template)?.value ?? 0) - (find('weapon', a.params.template)?.value ?? 0));
      out.push(sc(s, forges[0], 30));
    } else if (gold(s) > reserve(s) + 30) {
      const buy = candidatesFor(s, 'smith_buy_material').filter(c => ['iron', 'steel'].includes(c.params.id)).pop();
      if (buy) out.push({ d: dec(buy), score: 29 });
    }
    if (can(s, 'smith_work', { slots: 4 }) && startOfSeason(s)) out.push(sc(s, { id: 'smith_work', params: { slots: 4 } }, 33));
    const uniq = candidatesFor(s, 'smith_start_unique')[0];
    if (uniq) out.push({ d: dec(uniq), score: 31 });
    const sell = candidatesFor(s, 'smith_sell');
    if (sell.length > 1 || (sell.length && gold(s) < reserve(s) * 2)) out.push(sc(s, sell[0], 27));
    const eq = candidatesFor(s, 'smith_equip')[0];
    if (eq) out.push({ d: dec(eq), score: 12 });
    out.push(...guildTrain(s, 'trainer:smithing', 26));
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
  const gv = guildView(s);
  if (!gv && can(s, 'guild_join', { guild: cfg.guild }) && gold(s) > reserve(s) + 30) out.push({ d: { id: 'guild_join', params: { guild: cfg.guild } }, score: 55 });
  if (gv && can(s, 'guild_promotion')) out.push({ d: { id: 'guild_promotion' }, score: 50 });
  if (cfg.academy && (s.location === find('academy', cfg.academy)?.location)) {
    const av = academyView(s, cfg.academy);
    if (!av.enrolled && !av.graduated && !av.expelled) {
      if (av.admitted && can(s, 'academy_enroll', { academy: cfg.academy }) && gold(s) > av.tuitionPerSeason * 6 + reserve(s)) out.push({ d: { id: 'academy_enroll', params: { academy: cfg.academy } }, score: 50 });
      else if (!av.admitted && can(s, 'academy_apply', { academy: cfg.academy }) && gold(s) > av.tuitionPerSeason * 6 + reserve(s) && believedP({ mode: 'band', pSuccess: 0, band: av.examOdds } as any) >= 0.5) out.push({ d: { id: 'academy_apply', params: { academy: cfg.academy } }, score: 45 });
    } else if (av.enrolled) {
      const courses = candidatesFor(s, 'academy_course').filter(c => !av.courses.find(x => x.id === c.params.course)?.passed);
      if (courses.length) out.push(sc(s, courses[0], 33));
      if (can(s, 'academy_capstone')) out.push({ d: { id: 'academy_capstone' }, score: 45 });
      if (gold(s) < av.tuitionPerSeason && can(s, 'academy_drop_out')) out.push({ d: { id: 'academy_drop_out' }, score: 20 });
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
/** Is the hero strong enough to walk into this step? The last two calamity steps wait for real power (or desperation). */
function readyFor(s: RunState, chain: string, step: string, calamity: boolean): boolean {
  if (!calamity) return true;
  const def = find('eventChain', chain);
  const idx = def ? def.steps.findIndex(x => x.id === step) : 0;
  const late = def ? idx >= def.steps.length - 2 : false;
  if (!late) return true;
  const doom = s.calamity.doom / ((s.flags.doom_max as number) || 100);
  const top = Math.max(0, ...Object.values((s.sys.progress ?? {}) as Record<string, { rank: number }>).map(t => t.rank));
  return top >= 5 || doom > 0.75 || s.hero.ageSeasons / 4 > 55;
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
    if (!readyFor(s, ch.id, ch.step, ch.calamity)) continue;
    const locs = chainStepLocations(ch.id, ch.step);
    if (locs && !locs.length) continue;
    const here = !locs || locs.includes(s.location);
    const step = here ? undefined : stepToward(s, locs!);
    if (!here && !step) continue;
    m.expedition = key;
    if (here) {
      if (m.chainTries >= 3) return undefined;
      m.chainTries++;
      m.stepTries[key] = (m.stepTries[key] ?? 0) + 1;
      if (m.stepTries[key] > 18) { m.cool[key] = s.clock.turn + 12; m.stepTries[key] = 0; }
      return { id: 'explore' };
    }
    return { id: 'travel', params: { to: step!.to } };
  }
  return undefined;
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
  const atHub = s.location === cfg.hub;
  const remote = !find('location', s.location)?.services.length;
  if (!atHub && !m.expedition && (remote || !best || best.score < 24 || (!guildView(s) && gold(s) > 60 && s.clock.turn < 40))) {
    const step = stepToward(s, [cfg.hub]);
    if (step) return { id: 'travel', params: { to: step.to } };
  }
  if (best && best.score > 12) { m.seasonActs[best.d.id] = (m.seasonActs[best.d.id] ?? 0) + 1; return best.d; }
  if (healthFrac(s) < 0.8 && can(s, 'rest')) return { id: 'rest' };
  if (can(s, 'explore')) return { id: 'explore' };
  return { id: 'end_season' };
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
