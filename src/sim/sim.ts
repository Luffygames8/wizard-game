/**
 * Headless simulator. Plays whole seeded lives with a Bot through the public engine API and returns one record per run.
 * Deterministic per (bot, class, race, seed, meta). Content loading uses import.meta.glob, so run under Vite
 * (vite-node / vitest).
 */
import { LEGEND_CHAINS } from '../core/save';
import { boot } from '../core/boot';
import { all, find } from '../core/db';
import { newRun, creationCost } from '../core/run';
import { newMeta, recordRun, type MetaState } from '../core/meta';
import { doAction, actionView } from '../core/actions';
import { choiceViews, choose, closeEvent } from '../core/events';
import { getMeter } from '../core/meters';
import { tracks } from '../core/progress';
import { pick, hash, weighted } from '../core/rng';
import type { RunState } from '../core/state';
import { roomView, chooseRoom, closeRoom, dismissReport } from '../systems/dungeons';
import { successors } from '../systems/succession';
import { standingView } from '../systems/standing';
import type { Bot, BotCtx } from './bots/types';
import { bestEventChoice } from './policy';
import { delveAction, inDelve, roomChoice } from './bots/common';

export const CLASSES = ['wizard', 'alchemist', 'beast_tamer', 'swordsman', 'blacksmith'] as const;
export const LAUNCH_RACES = ['human', 'elf', 'dwarf', 'orc', 'halfling', 'beastfolk', 'dragonkin'] as const;
export const PRIMARY_TRACK: Record<string, string> = { wizard: 'school:*', alchemist: 'alchemy', beast_tamer: 'tamer', swordsman: 'martial', blacksmith: 'smithing' };

export interface RunRecord {
  bot: string; cls: string; race: string; seed: number; meta: 'none' | 'all';
  /** Phase 8: hidden dungeons found, tales heard, ancient knowledge recovered, combinations made */
  /** Phase 11: grown apprentices able to succeed at the end, and whether a victory was lived past */
  heirs?: number; livedOn?: boolean;
  hiddenFound?: number; traitTiers?: number[]; traitsAwake?: number; advClasses?: string[]; pathsDone?: number; businesses?: number; capitals?: number; talesHeard?: number; knowledge?: number; combos?: number;
  /** "win:<path>", "loss:<cause>", "cap" (step cap hit, still alive), "crash" */
  outcome: string; kind: 'win' | 'loss' | 'cap' | 'crash'; path?: string; cause?: string;
  ageStart: number; ageEnd: number; seasons: number; steps: number; actions: number;
  /** [age, gold, debt] sampled every year */
  goldCurve: [number, number, number][];
  peakGold: number; endGold: number;
  peakRanks: Record<string, number>;
  /** age when the primary track first reached each rank */
  primaryRankAge: Record<number, number>;
  primaryPeak: number;
  feats: number; titles: string[];
  meters: Record<string, number>;
  res: Record<string, number>;
  events: number; eventIds?: string[];
  chainsStarted: string[]; chainsDone: string[]; chainState: Record<string, string>; legendsStarted: string[]; legendsDone: string[]; legendCompleted: boolean;
  dungeonsCleared: number; delves: number;
  arenaFights: number; arenaWins: number; arenaBets: number; arenaStaked: number; arenaBetWinnings: number; betProfit: number;
  debtSeasons: number; maxDebt: number; prisonSeasons: number;
  lastAction?: string; lastEvent?: string; lastEnemy?: string; lastCombat?: string;
  actionCounts?: Record<string, number>;
  error?: string;
}
export interface SimOpts { bot: Bot; cls?: string; race?: string; seeds: number[]; meta?: 'none' | 'all'; maxSteps?: number;
  /** Phase 12: a meta carried across lives (campaign play); each finished life is recorded into it */
  carry?: MetaState; keepEvents?: boolean; keepActions?: boolean;
  /** continue a life already begun (S18: one that had its childhood by hand) instead of creating one */
  from?: (seed: number) => RunState;
  /** tests only: look at the finished run's state (the Activity Log growth test uses it) */
  inspect?: (s: RunState) => void }

let booted = false;
export function ensureBoot() { if (!booted) { const issues = boot(); booted = true; if (issues.length) console.warn('content issues', issues.length); } }

export function metaFor(kind: 'none' | 'all'): MetaState {
  const m = newMeta();
  if (kind === 'all') m.unlocks = all('metaUnlock').map(u => u.id);
  return m;
}

/** Character creation for a run: class/race fixed or rolled from the bot's seed; with all unlocks, a strong kit. */
function creation(o: SimOpts, seed: number, metaKind: 'none' | 'all') {
  const h = { rng: (seed ^ hash('sim:creation')) | 0 };
  const cls = o.bot.cls ?? o.cls ?? pick(h, CLASSES);
  const races = metaKind === 'all' ? all('race').filter(r => find('race', r.id)!.realm !== 'underworld').map(r => r.id) : [...LAUNCH_RACES];
  const race = o.race ?? pick(h, races);
  if (metaKind === 'none') return { mode: 'custom' as const, seed, class: cls, race };
  // with unlocks the "sensible" player also spends the creation budget well: gentry family + a fitting talent
  const gift = cls === 'wizard' ? 'dragon_dreamer' : cls === 'beast_tamer' ? 'beast_star' : cls === 'alchemist' ? 'quick_study' : 'iron_constitution';
  const kit: { mode: 'custom'; seed: number; class: string; race: string; family?: string; gift?: string } = { mode: 'custom' as const, seed, class: cls, race, family: 'gentry', gift };
  // each race has its own budget: drop the gift, then the family, until the kit fits
  if (creationCost(kit).cost > creationCost(kit).budget) delete kit.gift;
  if (creationCost(kit).cost > creationCost(kit).budget) delete kit.family;
  return kit;
}

/** Childhood policy (Phase 2): every simulated life starts at birth. Leans into lessons and the discipline of the
 *  profession the bot means to take, keeps friends, seeks a mentor, and comes of age into that profession. */
const CHILD_DISCIPLINE: Record<string, string> = { wizard: 'magic', swordsman: 'martial', alchemist: 'alchemy', blacksmith: 'smithing', beast_tamer: 'bond' };
function childAction(s: RunState, ctx: BotCtx, cls: string): { id: string; params?: unknown } {
  if (actionView(s, 'come_of_age', { profession: cls }).ok) return { id: 'come_of_age', params: { profession: cls } };
  const opts: [string, unknown, number][] = [
    ['child_grow', undefined, 5], ['child_mentor', undefined, 6], ['child_lessons', undefined, 3],
    ['child_practice', { d: CHILD_DISCIPLINE[cls] ?? 'research' }, 3], ['child_play', undefined, 2], ['child_chores', undefined, 1], ['child_wander', undefined, 1],
  ];
  const ok = opts.filter(([id, p]) => actionView(s, id, p).ok);
  if (!ok.length) return { id: 'end_season' };
  const [id, params] = weighted(ctx.rng, ok, x => x[2])!;
  return { id, params };
}

/** capitals reached during the current run (Phase 9 check that the great cities are part of travel) */
let capitalsSeen = new Set<string>();
export function runOne(o: SimOpts, seed: number): RunRecord {
  ensureBoot();
  capitalsSeen = new Set<string>();
  const metaKind = o.meta ?? 'none';
  const opts = creation(o, seed, metaKind);
  const s = o.from ? o.from(seed) : newRun(opts, o.carry ?? metaFor(metaKind));
  const ctx: BotCtx = { rng: { rng: (seed ^ hash(`bot:${o.bot.id}`)) | 0 }, mem: {} };
  const maxSteps = o.maxSteps ?? 12000;
  const rec: RunRecord = {
    bot: o.bot.id, cls: s.hero.class, race: s.hero.race, seed, meta: metaKind, outcome: 'cap', kind: 'cap',
    ageStart: Math.floor(s.hero.ageSeasons / 4), ageEnd: 0, seasons: 0, steps: 0, actions: 0, goldCurve: [], peakGold: s.gold, endGold: 0,
    peakRanks: {}, primaryRankAge: {}, primaryPeak: 0, feats: 0, titles: [], meters: {}, res: {}, events: 0,
    chainsStarted: [], chainsDone: [], chainState: {}, legendsStarted: [], legendsDone: [], legendCompleted: false,
    dungeonsCleared: 0, delves: 0, arenaFights: 0, arenaWins: 0, arenaBets: 0, arenaStaked: 0, arenaBetWinnings: 0, betProfit: 0,
    debtSeasons: 0, maxDebt: 0, prisonSeasons: 0,
  };
  const counts: Record<string, number> = {};
  let lastTurn = s.clock.turn, fails = 0, step = 0;
  const onSeason = () => {
    while (lastTurn < s.clock.turn) {
      lastTurn++;
      if (s.debt.amount > 0) rec.debtSeasons++;
      if (s.flags.imprisoned) rec.prisonSeasons++;
      rec.maxDebt = Math.max(rec.maxDebt, s.debt.amount);
      if (lastTurn % 4 === 0) rec.goldCurve.push([Math.floor(s.hero.ageSeasons / 4), s.gold, s.debt.amount]);
      sampleRanks(s, rec);
    }
    rec.peakGold = Math.max(rec.peakGold, s.gold);
  };
  try {
    for (; step < maxSteps && s.status === 'active'; step++) {
      if (s.location === 'aetherfall' || s.location === 'anvilspire') capitalsSeen.add(s.location);
      if (s.pending) {
        if (s.pending.result) { closeEvent(s); continue; }
        const views = choiceViews(s);
        const en = views.filter(v => v.enabled);
        if (!en.length) { closeEvent(s); continue; }
        rec.lastEvent = s.pending.id;
        const idx = o.bot.chooseEvent ? o.bot.chooseEvent(s, views, ctx) : bestEventChoice(s, views, o.bot.weights);
        choose(s, idx);
        onSeason();
        continue;
      }
      if (s.victoryChoice) {
        const c = o.bot.chooseVictory ? o.bot.chooseVictory(s, ctx) : 'end';
        doAction(s, c === 'end' ? 'victory_end' : 'victory_continue');
        continue;
      }
      if (inDelve(s)) {
        const rv = roomView(s);
        if (rv) {
          if (rv.result) { closeRoom(s); continue; }
          const key = o.bot.chooseRoom ? o.bot.chooseRoom(s, rv, ctx) : roomChoice(s, rv, o.bot.weights);
          chooseRoom(s, key);
          onSeason();
          continue;
        }
      }
      if ((s.sys.dungeons as { report?: unknown } | undefined)?.report) dismissReport(s);
      const d = s.gameMode === 'childhood' ? childAction(s, ctx, opts.class) : inDelve(s) && o.bot.id !== 'random' ? delveAction(s) : o.bot.act(s, ctx);
      const r = doAction(s, d.id, d.params);
      if (r.ok) { fails = 0; rec.actions++; rec.lastAction = d.id; counts[d.id] = (counts[d.id] ?? 0) + 1; }
      else if (++fails >= 3) { doAction(s, 'end_season'); fails = 0; }
      onSeason();
    }
  } catch (e) {
    rec.kind = 'crash'; rec.outcome = 'crash'; rec.error = String((e as Error)?.stack ?? e).slice(0, 600);
  }
  rec.steps = step;
  finish(s, rec);
  if (o.carry && s.status === 'ended') recordRun(o.carry, s);
  if (o.keepActions) rec.actionCounts = counts;
  if (o.keepEvents) rec.eventIds = Object.keys(s.seen);
  o.inspect?.(s);
  return rec;
}

function sampleRanks(s: RunState, rec: RunRecord) {
  const age = Math.floor(s.hero.ageSeasons / 4);
  const prim = PRIMARY_TRACK[s.hero.class];
  let primRank = 0;
  for (const [k, t] of Object.entries(tracks(s))) {
    const key = k.startsWith('school:') ? k : k;
    rec.peakRanks[key] = Math.max(rec.peakRanks[key] ?? 0, t.rank);
    if (prim === 'school:*' ? k.startsWith('school:') : k === prim) primRank = Math.max(primRank, t.rank);
  }
  for (let r = 1; r <= primRank; r++) if (rec.primaryRankAge[r] === undefined) rec.primaryRankAge[r] = age;
  rec.primaryPeak = Math.max(rec.primaryPeak, primRank);
}

function finish(s: RunState, rec: RunRecord) {
  sampleRanks(s, rec);
  if (rec.kind !== 'crash') {
    if (s.result) {
      rec.kind = s.result.kind; rec.path = s.result.path; rec.cause = s.result.cause;
      rec.outcome = s.result.kind === 'win' ? `win:${s.result.path}` : `loss:${s.result.cause}`;
    }
  }
  rec.heirs = s.status === 'ended' ? successors(s).length : 0; rec.livedOn = !!s.victory && (s.result?.ageYears ?? 0) > s.victory.ageYears;
  rec.ageEnd = Math.floor(s.hero.ageSeasons / 4); rec.seasons = s.clock.turn; rec.endGold = s.gold;
  rec.events = Object.keys(s.seen).length;
  rec.chainsStarted = Object.keys(s.chains);
  rec.chainState = { ...s.chains };
  rec.chainsDone = Object.entries(s.chains).filter(([, v]) => v === 'done').map(([k]) => k);
  rec.legendsStarted = rec.chainsStarted.filter(c => LEGEND_CHAINS.includes(c));
  rec.legendsDone = rec.chainsDone.filter(c => LEGEND_CHAINS.includes(c));
  rec.legendCompleted = !!s.flags.legend_completed;
  const st = s.stats;
  rec.dungeonsCleared = st.dungeonsCleared ?? 0; rec.delves = st.delves ?? 0;
  const lr = s.sys.lore as { hiddenFound?: string[]; heard?: string[]; knowledge?: string[]; combos?: string[] } | undefined;
  const bz = s.sys.business as { list?: { type: string; last?: { income: number } }[] } | undefined;
  rec.businesses = bz?.list?.length ?? 0; rec.capitals = capitalsSeen.size;
  const ch = (s.hero as { char?: { traits?: { id: string; tier: number; awakened: boolean }[] } }).char;
  rec.traitTiers = (ch?.traits ?? []).map(t => t.tier); rec.traitsAwake = (ch?.traits ?? []).filter(t => t.awakened).length;
  const pz = s.sys.paths as { classes?: string[]; paths?: Record<string, { done: boolean }> } | undefined;
  rec.advClasses = pz?.classes ?? []; rec.pathsDone = Object.values(pz?.paths ?? {}).filter(p => p.done).length;
  rec.hiddenFound = lr?.hiddenFound?.length ?? 0; rec.talesHeard = lr?.heard?.length ?? 0; rec.knowledge = lr?.knowledge?.length ?? 0; rec.combos = lr?.combos?.length ?? 0;
  rec.arenaFights = st.arenaFights ?? 0; rec.arenaWins = st.arenaWins ?? 0; rec.arenaBets = st.arenaBets ?? 0;
  rec.arenaStaked = st.arenaStaked ?? 0; rec.arenaBetWinnings = st.arenaBetWinnings ?? 0; rec.betProfit = rec.arenaBetWinnings - rec.arenaStaked;
  for (const m of ['fame', 'prestige', 'infamy', 'honor', 'influence', 'morality', 'social_class', 'noble_rank']) if (find('meter', m)) rec.meters[m] = Math.round(getMeter(s, m));
  for (const [k, r] of Object.entries(s.res)) rec.res[k] = Math.round(r.cur);
  try { const v = standingView(s) as any; rec.feats = Object.keys(v?.feats?.list ?? v?.feats ?? {}).length; } catch { /* view shape differs */ }
  const sst = s.sys.standing as { feats?: Record<string, number>; held?: Record<string, string> } | undefined;
  if (sst?.feats) rec.feats = Object.keys(sst.feats).length;
  rec.titles = Object.values(sst?.held ?? {});
  rec.lastEnemy = s.flags['combat:last_enemy'] as string | undefined;
  rec.lastCombat = s.flags['combat:last'] as string | undefined;
}

export function simulate(o: SimOpts): RunRecord[] {
  ensureBoot();
  return o.seeds.map(seed => runOne(o, seed));
}

/** Phase 12: play `lives` lives in a row on one carried meta, so achievements and discovery chains can build up. */
export function campaign(o: Omit<SimOpts, 'carry'>, lives: number, startSeed = 1): { meta: MetaState; records: RunRecord[] } {
  ensureBoot();
  const meta = newMeta();
  const records: RunRecord[] = [];
  for (let i = 0; i < lives; i++) records.push(runOne({ ...o, carry: meta }, startSeed + i));
  return { meta, records };
}
