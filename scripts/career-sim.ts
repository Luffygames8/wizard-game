/**
 * S14.1 / S15: long adult careers as a player could live them. Every life is built and lived through actions and choices only: nothing is refilled, granted,
 * enrolled or set by the script, so what a life ends up with is what it earned. (`scripts/adult-lives.ts` is the other kind: a CONTROLLED content-availability
 * test that sets regard, mastery and rank directly. Its numbers say what CAN be offered, never how often a player gets there.)
 *
 *   npx vite-node scripts/career-sim.ts -- <out.jsonl> <seeds> <background:profession[:mod[+mod]...]>
 *   npx vite-node scripts/career-sim.ts -- --report <out.jsonl...>
 *
 * Backgrounds: graduate withdrew expelled never mentored. Professions: smith tamer scholar. Adults start at 16; matched seeds; lived to AGE_END.
 * Mods (joined with +): strategy `novice` (the built-in player only) or `optimized` (also plans money and the forge); default is `competent`.
 * `surface` (a living human, not a Duskhallow wight), `plain` (no meta unlocks), `poor` (born destitute), `loner`, `late`, `weak`, `gifted`, `switch`.
 * CONTROLLED experiments (they inject what a player could not; never read them as play): `cap` (250 gold more at the start), `noupkeep` (living and forge
 * costs handed back each season), `freestock` (iron never runs out), `t0`..`t6` (the trade's hidden talent set to that tier).
 * `noguild` (CONTROLLED: no guild and no contracts, to see how much of a gap is time spent on them).
 * S16: `nonet` (CONTROLLED: every connection counts as just drawn on), `nopatron` (turns patronage down; otherwise it is accepted), `norival` (walks away).
 * Every row is measured in ITS OWN profession: standing, rank, work and money of that craft. Unrelated money is counted separately.
 */
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { boot } from '../src/core/boot';
import { newRun } from '../src/core/run';
import { actionView, ageYears, all, choiceViews, choose, closeEvent, doAction, find, get, tracks, type RunState } from '../src/core';
import { localDecide, sensibleBot } from '../src/sim/bots/sensible';
import { delveAction, inDelve, roomChoice } from '../src/sim/bots/common';
import { bestEventChoice } from '../src/sim/policy';
import { candidatesFor } from '../src/sim/candidates';
import { optionsOf } from '../src/core';
import { REG } from '../src/core/registry';
import { bloomOf, character, DISCIPLINE_OF, observeSeasonLimit } from '../src/core';
import { jobOfKind } from '../src/systems/career/state';
import { forgeUpkeep } from '../src/systems/smithing/forge';
import { bestStanding, contacts, oppDef, peek as career, standing } from '../src/systems/career';
import { CRAFTS, WEAPON_GRADES } from '../src/data/schemas';
import { metaFor } from '../src/sim/sim';
import type { BotCtx, Decision } from '../src/sim/bots/types';
import { chooseRoom, closeRoom, dismissReport, roomView } from '../src/systems/dungeons';
import { st } from '../src/systems/institutions/state';
import { eligible, free } from '../src/systems/institutions/alumni';
import { campusOf, campusRank } from '../src/systems/institutions/campus';
import { guildRank, mainGuild } from '../src/systems/institutions/guilds';
import { adult, study, newTally, d, BUY } from './lib/academy-play';
import type { AftermathDef, Effect } from '../src/data/schemas';

export const AGE_END = 48;
const CLASS = { smith: 'blacksmith', tamer: 'beast_tamer', scholar: 'wizard' } as const;
type Prof = keyof typeof CLASS;
type Back = 'graduate' | 'withdrew' | 'expelled' | 'never' | 'mentored';

function build(back: Back, prof: Prof, seed: number, surface: boolean, mods: Set<string>): RunState | string {
  const cls = CLASS[prof];
  if (back === 'never' || back === 'mentored') {
    return newRun({ mode: 'custom', seed, startAge: mods.has('late') ? 34 : 16, class: cls, race: surface ? 'human' : 'wight', ...(mods.has('poor') ? { family: 'destitute' } : {}),
      attrBuy: { ...BUY[mods.has('weak') ? 'weak' : mods.has('gifted') ? 'exceptional' : 'ordinary'] } }, metaFor(mods.has('plain') ? 'none' : 'all'));
  }
  const plan = back === 'expelled' ? d({ skip: 2, pursuit: 'rest', exam: 'first', events: 'first', courses: 'careless', mentor: false, breaks: 'rest' }) : d();
  const s = adult(seed, plan, cls);
  if (typeof s === 'string') return s;
  const t = newTally(seed);
  if (back === 'withdrew') {
    study(s, plan, t, x => (st(x).academy?.year ?? 1) >= 2);
    for (let i = 0; i < 20 && s.pending; i++) { if (s.pending.result) closeEvent(s); else choose(s, choiceViews(s).filter(v => v.enabled)[0].index); }
    s.queue.length || doAction(s, 'academy_drop_out');
  } else study(s, plan, t);
  if (st(s).academy) return 'still studying';
  if (back === 'graduate' && !st(s).graduated.length) return 'did not graduate';
  if (back === 'expelled' && !st(s).expelled.length) return 'not expelled';
  if (back === 'withdrew' && !st(s).dropouts.length) return 'did not withdraw';
  return s;
}

/** Everyone in the matched rows lives where the Ossuary is: a wight in Duskhallow, who cannot cross to the living cities. */
export const HOME_GUILD = 'necromancers_court';
/** When study has gone as far as it can, a person goes and is examined (any academy, library or hall): the highest waiting rank first. */
const examined = (s: RunState): Decision | undefined => {
  const ready = Object.entries(tracks(s)).filter(([, t]) => t.ready && t.gate === 'proof').sort((a, b) => b[1].rank - a[1].rank);
  for (const [key] of ready) if (actionView(s, 'take_examination', { key }).ok) return { id: 'take_examination', params: { key } };
  return undefined;
};
/** Work somebody asked for, done the way an attentive person would: make what was asked, hand it over, fit the handling to the animal, look before answering. */
const asked = (s: RunState, m: { forged?: number }): Decision | undefined => {
  if (!career(s)?.jobs.length) return undefined;
  const opts = (id: string) => (optionsOf(id)?.(s) ?? []).map(o => o.params as Record<string, string>).filter(p => actionView(s, id, p).ok);
  const give = opts('career_deliver')[0];
  if (give) return { id: 'career_deliver', params: give };
  const c = jobOfKind(s, 'commission'), want = c && oppDef(c.opp)!.commission!;
  if (want && m.forged !== s.clock.turn) {
    const fits = opts('smith_forge').find(p => {
      const t = find('weapon', p.template) ?? find('armor', p.template);
      const kind = find('weapon', p.template)?.type ?? find('armor', p.template)?.slot;
      if (want.kinds && !want.kinds.includes(kind!)) return false;
      if (t && want.minValue && t.value < want.minValue) return false;
      return !!t && (want.item === 'weapon') === !!find('weapon', t.id) && WEAPON_GRADES.indexOf(t.grade) >= WEAPON_GRADES.indexOf(want.grade) && (!want.material || p.material === want.material);
    });
    if (fits) { m.forged = s.clock.turn; return { id: 'smith_forge', params: fits }; }
    // no stock: buy what the work calls for
    const stock = (s.sys.smithing as { materials?: Record<string, number> } | undefined)?.materials ?? {};
    const need = want.material ?? 'iron';
    if ((stock[need] ?? 0) < (want.item === 'armor' ? 3 : 2)) { const buy = candidatesFor(s, 'smith_buy_material').filter(x => (x.params as { id?: string }).id === need).pop(); if (buy) return { id: buy.id, params: buy.params }; }
  }
  // work that cannot be done is given up, not held for ever
  if (c && s.clock.turn - c.turn > 16) return { id: 'career_drop', params: { kind: 'commission' } };
  const animal = jobOfKind(s, 'case');
  if (animal) {
    const temper = oppDef(animal.opp)!.case!.temper;
    const p = { approach: temper === 'wary' ? 'patience' : temper === 'fierce' ? 'firmness' : 'watching' };
    if (actionView(s, 'career_visit', p).ok) return { id: 'career_visit', params: p };
  }
  const q = jobOfKind(s, 'inquiry');
  if (q) {
    const d = oppDef(q.opp)!.inquiry!, tried = q.visits ?? 0;
    if ((q.found?.length ?? 0) >= 2 || tried >= 6) {
      const p = opts('career_conclude').find(x => d.answers.find(a => a.id === x.id)!.sound);
      if (p && (q.found?.length ?? 0) >= 1) return { id: 'career_conclude', params: p };
    }
    const lead = opts('career_lead')[0];
    if (lead && q.last !== s.clock.turn) return { id: 'career_lead', params: lead };
  }
  return undefined;
};
/** Which contracts, actions and crafts belong to each trade. Everything else a life earns or spends is counted as unrelated. */
export const TRADE = {
  smith: { craft: 'smithing', track: 'smithing', contracts: ['forge'] },
  tamer: { craft: 'beasts', track: 'tamer', contracts: ['hunt', 'capture'] },
  scholar: { craft: 'research', track: 'research', contracts: ['research', 'investigate', 'tutor'] },
} as const;
type Strategy = 'novice' | 'competent' | 'optimized';
const okOpts = (s: RunState, id: string) => (optionsOf(id)?.(s) ?? []).map(o => o.params as Record<string, string>).filter(p => actionView(s, id, p).ok);
/** For actions that only exist once S15.1 is built, so that the same script measures before and after. */
const can = (s: RunState, id: string) => REG.actions.has(id) && actionView(s, id).ok;
const forgeFlag = (s: RunState) => Number(s.flags.forge ?? 0);
const gearList = (s: RunState) => ((s.sys.smithing as { gear?: { uid: string; value: number; forgedBy?: string }[]; equipped?: Record<string, string> } | undefined)?.gear ?? []);
/** A smith who looks after the trade: gets the fire back, keeps stock money back, takes paid work when it pays. */
function mindsForge(s: RunState, m: { ordered?: number; sold?: number }, strategy: Strategy): Decision | undefined {
  if (actionView(s, 'smith_upgrade_forge').ok && forgeFlag(s) === 0 && s.gold >= 320) return { id: 'smith_upgrade_forge' };
  // S15.1 ways in for somebody without a fire of their own (absent before that phase)
  const waiting = !!jobOfKind(s, 'commission');
  if (can(s, 'smith_hire_bench') && (waiting || s.gold >= 40)) return { id: 'smith_hire_bench' };
  if (waiting && !actionView(s, 'smith_take_order').ok && can(s, 'smith_workshop_shift')) return { id: 'smith_workshop_shift' };
  if (m.ordered !== s.clock.turn && !(s.sys.career as { jobs?: unknown[] } | undefined)?.jobs?.length && actionView(s, 'smith_take_order').ok) { m.ordered = s.clock.turn; return { id: 'smith_take_order' }; }
  // hired hands: when there is no money to work on one's own account
  if (s.gold < 40 && can(s, 'smith_workshop_shift') && m.ordered !== s.clock.turn) { m.ordered = s.clock.turn; return { id: 'smith_workshop_shift' }; }
  // what any smith who means to get on does: learn from a workshop, and make the best work one can once it can be afforded
  const S = s.sys.smithing as { blueprints?: string[] } | undefined;
  if ((tracks(s).smithing?.rank ?? 0) >= 2) {
    if ((S?.blueprints?.length ?? 0) < 3 && s.clock.turn % 2 === 0 && can(s, 'smith_workshop_shift')) return { id: 'smith_workshop_shift' };
    const fine = okOpts(s, 'smith_forge').find(p => (find('weapon', p.template) ?? find('armor', p.template))?.grade === 'fine');
    if (fine && s.gold >= 60 && m.sold !== s.clock.turn && s.clock.turn % 3 === 0) { m.sold = s.clock.turn; return { id: 'smith_forge', params: fine }; }
  }
  const piece = okOpts(s, 'smith_masterpiece')[0];
  if (piece) return { id: 'smith_masterpiece', params: piece };
  if (can(s, 'smith_stand_on_record')) return { id: 'smith_stand_on_record' };
  if (tracks(s).smithing?.ready && s.gold >= 80) {
    const buy = candidatesFor(s, 'smith_buy_material').filter(x => (x.params as { id?: string }).id === 'steel').pop();
    const have = (s.sys.smithing as { materials?: Record<string, number> } | undefined)?.materials?.steel ?? 0;
    if (have < 2 && buy && (S?.blueprints?.length ?? 0) > 0) return { id: buy.id, params: buy.params };
  }
  if (strategy !== 'optimized') return undefined;
  if (m.sold !== s.clock.turn) {
    const eq = new Set(Object.values((s.sys.smithing as { equipped?: Record<string, string> } | undefined)?.equipped ?? {}));
    const spare = gearList(s).filter(g => !eq.has(g.uid)).sort((a, b) => b.value - a.value)[0];
    if (spare && s.gold < 200 && actionView(s, 'smith_sell', { uid: spare.uid }).ok) { m.sold = s.clock.turn; return { id: 'smith_sell', params: { uid: spare.uid } }; }
  }
  if (forgeFlag(s) >= 1 && s.gold >= 900 && actionView(s, 'smith_upgrade_forge').ok) return { id: 'smith_upgrade_forge' };
  return undefined;
}
const ENROLS = ['academy_apply', 'academy_enroll', 'academy_send_application', 'academy_trial', 'academy_set_out'];
/** What a scholar does with a free week: write if there is a library, else read in their own subject. */
const scholarly = (s: RunState): Decision | undefined => {
  const write = candidatesFor(s, 'write_treatise')[0];
  if (write) return { id: write.id, params: write.params };
  if (actionView(s, 'study', { key: 'research', span: 'week' }).ok) return { id: 'study', params: { key: 'research', span: 'week' } };
  return undefined;
};
/** The working life: the class's sensible player at home, plus what a person in that trade also does with their time. */
function worker(prof: Prof, back: Back, loner: boolean, surface: boolean, strategy: Strategy, multi = false) {
  // (S16.1) the living outside Duskhallow play exactly as those in it do, in their own town: the old generic player made the comparison unfair
  return (s: RunState, ctx: BotCtx): Decision => {
    const m = ctx.mem as { written?: number; extra?: number; exam?: number; forged?: number; ordered?: number; sold?: number };
    if (!surface && s.location !== 'duskhallow') return { id: 'travel', params: { to: 'duskhallow' } };
    const rested = (s.res.stamina?.cur ?? 0) > (s.res.stamina?.max ?? 1) * 0.3 && (s.res.health?.cur ?? 0) > (s.res.health?.max ?? 1) * 0.5;
    if (m.exam !== s.clock.turn) { m.exam = s.clock.turn; const x = examined(s); if (x) return x; }
    if (strategy !== 'novice') {
      const job = asked(s, m); if (job) return job;
      if (prof === 'smith' && rested) { const f = mindsForge(s, m, strategy); if (f) return f; }
    }
    const chosen = localDecide(s, CLASS[prof], ctx.mem, surface ? undefined : HOME_GUILD);
    const dec = (back === 'never' || back === 'mentored') && ENROLS.includes(chosen.id) ? { id: 'end_season' } : chosen;
    if (dec.id !== 'end_season') return dec;
    // what is left of the season: the things a person also does with their time (after the work, so that a season's commission is not crowded out)
    if (rested && m.extra !== s.clock.turn) {
      m.extra = s.clock.turn;
      if (back === 'mentored' && s.clock.turn % 2 === 0) {
        const t = candidatesFor(s, 'social_learn')[0] ?? candidatesFor(s, 'path_seek_mentor')[0];
        if (t) return { id: t.id, params: t.params };
      }
      if (prof === 'scholar') { const r = scholarly(s); if (r) return r; }
      // a second craft, kept up alongside the first
      if (multi && s.clock.turn % 2 === 1) { const r = prof === 'scholar' ? mindsForge(s, m, strategy) : scholarly(s); if (r) return r; }
    }
    if (!loner && m.written !== s.clock.turn) {
      const C = campusOf(s);
      for (const slot of C ? Object.keys(C.cohort) : []) if (actionView(s, 'alumni_write', { slot }).ok) return { id: 'alumni_write', params: { slot } };
      m.written = s.clock.turn;
      const friend = candidatesFor(s, 'social_visit')[0];
      if (friend && s.clock.turn % 3 === 0) return { id: friend.id, params: friend.params };
    }
    return dec;
  };
}

/** A way out: the last choice, with nothing staked and nothing to roll. */
const wayOut = (event: string, index: number) => {
  const c = get('event', event).choices[index];
  return index === get('event', event).choices.length - 1 && !c.cost?.length && Array.isArray(c.outcomes) && !c.outcomes.some(o => (o.effects as Effect[] | undefined)?.some(e => e.op !== 'rel'));
};

export function life(back: Back, prof: Prof, seed: number, mod = '') {
  const mods = new Set(mod.split('+').filter(Boolean));
  const strategy: Strategy = mods.has('novice') ? 'novice' : mods.has('optimized') ? 'optimized' : 'competent';
  const loner = mods.has('loner'), surface = mods.has('surface');
  const name = `${back}:${prof}${mod ? `:${mod}` : ''}`;
  if ((surface || ['plain', 'poor', 'late', 'weak', 'gifted'].some(x => mods.has(x))) && back !== 'never' && back !== 'mentored') return { name, seed, out: 'this condition cannot be set for somebody who attended' };
  const made = build(back, prof, seed, surface, mods);
  if (typeof made === 'string') return { name, seed, out: made };
  const s = made;
  // every row is an opening-test life that has come of age: the lives this work is for. This chooses the kind of life; it grants nothing.
  s.flags['opening:life'] = true; s.flags['grown:marked'] = true;
  // ---- controlled experiments only (see the header)
  if (mods.has('cap')) s.gold += 250;
  const tier = [...mods].find(x => /^t[0-6]$/.test(x));
  if (tier) character(s).talent[DISCIPLINE_OF[TRADE[prof].track === 'tamer' ? 'bond' : TRADE[prof].track]] = Number(tier[1]);
  const topUp = () => { if (mods.has('freestock')) { const S = s.sys.smithing as { materials?: Record<string, number> } | undefined; if (S?.materials) S.materials.iron = Math.max(S.materials.iron ?? 0, 6); } };
  const start = { age: ageYears(s), gold: s.gold, turn: s.clock.turn };
  const entries = all('aftermath') as AftermathDef[];
  const special = all('contract').filter(c => c.byOffer).map(c => c.id);
  const first = worker(prof, back, loner, surface, strategy, mods.has('multi'));
  // a career changer takes up scholarship at thirty, or smithing if scholarship was what they left
  const second = worker(prof === 'scholar' ? 'smith' : 'scholar', back, loner, surface, strategy);
  const act = (x: RunState, c: BotCtx) => (mods.has('switch') && ageYears(x) >= 30 ? second(x, c) : first(x, c));
  const ctx: BotCtx = { rng: { rng: (seed ^ 0x51f15e) | 0 }, mem: {} };
  const open = new Set<string>(), got: string[] = [], took: string[] = [], offered: string[] = [], done: string[] = [];
  let got_work = 0, scenes = 0, patronAsked = 0, patronSeasons = 0;
  let earned = 0, spent = 0, broke = 0, debtSeasons = 0, active = 0, seasons = 0, rests = 0, fails = 0, lastTurn = -1, worked = false, known: Record<string, number> = {};
  const acts: Record<string, number> = {};
  // S17 measures: the trade's own track at fixed ages; trials open, tried and passed; practice and what the season's limit took from it
  const at: Record<number, { rank: number; standing: number; gold: number }> = {};
  const trial = { open: 0, tried: 0, passed: 0 };
  let lost = 0, raw = 0, gainedRanks: number[] = [];
  const mine = () => tracks(s)[TRADE[prof].track];
  let seen = -1;
  // seasons spent waiting, and on what
  const wait: Record<string, number> = {};
  const TRIAL = { smith: 'smith_masterpiece', tamer: 'tamer_trial', scholar: '' }[prof];
  const waitingOn = () => {
    const t = mine(); if (!t?.ready) return;
    if (t.gate !== 'trial') { wait.proof = (wait.proof ?? 0) + 1; return; }
    const opts = TRIAL === 'smith_masterpiece' ? (optionsOf(TRIAL)?.(s) ?? []).map(o => o.params as Record<string, string>) : [{}];
    const views = opts.map(p => actionView(s, TRIAL, p));
    const why = views.some(v => v.ok) ? 'open' : (views[0] as { why?: string })?.why ?? 'nothing to submit';
    wait[why] = (wait[why] ?? 0) + 1;
  };
  observeSeasonLimit((key, offered, earned) => { if (key.startsWith(`${TRADE[prof].track}:`)) { raw += offered; lost += offered - earned; } });
  const trade = TRADE[prof];
  let inTrade = 0, costTrade = 0, ownForge = 0, coldForge = 0, lostForge: number | undefined;
  const PRO = /^(career_|smith_(take_order|sell|buy_material|upgrade_forge|relocate_forge|hire_bench|workshop_shift))/;
  const money = (before: number, what = '') => {
    const delta = s.gold - before; if (delta > 0) earned += delta; else spent -= delta;
    if (what) { if (delta > 0) inTrade += delta; else costTrade -= delta; }
  };
  const tradeContract = (cid?: string) => !!cid && (trade.contracts as readonly string[]).includes(find('contract', cid)?.type ?? '');
  const look = () => {
    for (const id of special) { const until = st(s).offers[id]; if (until !== undefined && known[id] !== until) { offered.push(id); known[id] = until; } }
    if (s.clock.turn === lastTurn) return;
    lastTurn = s.clock.turn; seasons++; if (career(s)?.patron) patronSeasons++; if (worked) active++; worked = false;
    if (s.gold < 10) broke++; if (s.debt.amount > 0) debtSeasons++;
    if (Number(s.flags.forge ?? 0) > 0) { ownForge++; if ((s.sys.smithing as { forge?: { cold?: boolean } } | undefined)?.forge?.cold) coldForge++; }
    // what could come to this life now, whether or not it does: reading changes nothing
    if (free(s)) for (const { x } of eligible(s)) open.add(x.id);
  };
  for (let i = 0; i < 12000 && s.status === 'active' && ageYears(s) < AGE_END; i++) {
    look();
    for (const age of [20, 30, 40, 47]) if (!at[age] && ageYears(s) >= age) at[age] = { rank: mine()?.rank ?? 0, standing: standing(s, trade.craft), gold: s.gold };
    while (mine() && gainedRanks.length < mine().rank) gainedRanks.push(ageYears(s));
    const gold = s.gold;
    topUp();
    if (mods.has('nonet') && career(s)) { const C = career(s)!; for (const id of contacts(s)) (C.used ??= {})[id] = s.clock.turn; }
    if (s.pending) {
      if (s.pending.result) { closeEvent(s); continue; }
      const views = choiceViews(s);
      if (!views.some(v => v.enabled)) { closeEvent(s); continue; }
      const x = entries.find(e => e.event === s.pending!.id), event = s.pending.id;
      // somebody who wants the work takes it when a scene offers it, rather than the few coins beside it (the same in every row)
      const wants = find('event', event)?.choices.findIndex(c => c.outcomes && JSON.stringify(c.outcomes).includes('"offerContract"')) ?? -1;
      // patronage and rivalry are choices of temperament, set by the row rather than weighed like a gamble
      const temper = event === 'cw_patron' ? (mods.has('nopatron') ? 1 : 0) : mods.has('norival') && views.some(v => v.index === 3) && /^cw_p_(show|beast|finding)$/.test(event) ? 3 : undefined;
      const idx = temper !== undefined && views.some(v => v.index === temper && v.enabled) ? temper : views.some(v => v.index === wants && v.enabled) ? wants : bestEventChoice(s, views, sensibleBot(CLASS[prof]).weights);
      if (event.startsWith('cw_p_')) scenes++;
      if (event === 'cw_patron') patronAsked++;
      if (x) { got.push(x.id); if (!wayOut(event, idx)) took.push(x.id); }
      if (event.startsWith('cw_')) got_work++;
      choose(s, idx); money(gold, event.startsWith('cw_') ? 'work' : ''); continue;
    }
    if (s.victoryChoice) { doAction(s, 'victory_continue'); continue; }
    if (inDelve(s)) { const rv = roomView(s); if (rv) { if (rv.result) closeRoom(s); else chooseRoom(s, roomChoice(s, rv, sensibleBot(CLASS[prof]).weights)); money(gold); continue; } }
    if ((s.sys.dungeons as { report?: unknown } | undefined)?.report) dismissReport(s);
    let dec = inDelve(s) ? delveAction(s) : act(s, ctx);
    // control for guild work crowding out the trade: never joins one, never takes a contract
    if (mods.has('noguild') && /^(guild_|contract_)/.test(dec.id)) dec = { id: 'end_season' };
    const id = (dec.params as { contract?: string } | undefined)?.contract ?? st(s).active?.id;
    const contractId = dec.id.startsWith('contract_') ? id : undefined;
    const forge0 = Number(s.flags.forge ?? 0), upkeep0 = dec.id === 'end_season' && forge0 > 0 && s.gold >= forgeUpkeep(s) ? forgeUpkeep(s) : 0;
    if (s.clock.turn !== seen && mine()?.ready && mine().gate === 'trial') trial.open++;
    if (s.clock.turn !== seen) { waitingOn(); seen = s.clock.turn; }
    const waiting = mine()?.ready && mine().gate === 'trial' ? mine().rank : undefined;
    const r = doAction(s, dec.id, dec.params);
    if (waiting !== undefined && mine() && !(mine().ready)) { trial.tried++; if (mine().rank > waiting) trial.passed++; }
    costTrade += upkeep0;
    if (forge0 > 0 && !Number(s.flags.forge ?? 0) && lostForge === undefined) lostForge = ageYears(s);
    if (process.env.TRACE && dec.id === 'career_drop' && !r.ok) console.log('DROP', r.msg);
    if (process.env.TRACE) acts[`${r.ok ? '' : '!'}${dec.id}`] = (acts[`${r.ok ? '' : '!'}${dec.id}`] ?? 0) + 1;
    if (r.ok) {
      fails = 0;
      if (dec.id === 'rest') rests++;
      else if (!['end_season', 'travel', 'repay_debt', 'alumni_write'].includes(dec.id)) worked = true;
      if ((dec.id === 'contract_take' || dec.id === 'contract_work') && id && special.includes(id)) done.push(id);
    } else if (++fails >= 3) { doAction(s, 'end_season'); fails = 0; }
    // forge upkeep was counted above as a cost of the trade; the rest of a season's change is living
    if (dec.id === 'end_season' && mods.has('noupkeep') && s.gold < gold) s.gold = gold;
    if (dec.id === 'end_season') { const delta = s.gold - gold + upkeep0; if (delta > 0) earned += delta; else spent -= delta; spent += upkeep0; }
    else money(gold, PRO.test(dec.id) || tradeContract(contractId) ? 'work' : '');
  }
  look();
  if (process.env.TRACE) console.log(name, seed, JSON.stringify(career(s)?.marks), JSON.stringify(career(s)?.done), (s.sys.smithing as any)?.blueprints, acts.smith_forge, acts.career_deliver, acts.smith_masterpiece, tracks(s).smithing?.rank);
  if ((back === 'never' || back === 'mentored') && (st(s).academy || st(s).graduated.length || st(s).dropouts.length || st(s).expelled.length)) return { name, seed, out: 'attended after all' };
  const C = campusOf(s), guild = mainGuild(s);
  const relations = Object.values(s.relations);
  const meaningful = new Set([...took, ...done]).size;
  return {
    name, seed, out: 'lived', alive: s.status === 'active', endAge: ageYears(s), startAge: start.age, years: seasons / 4, activeYears: active / 4,
    open: open.size, got: got.length, took: took.length, followUps: got.filter(g => entries.find(e => e.id === g)?.since).length, meaningful,
    offered: offered.length, specialistDone: done.length, contracts: s.stats.contracts ?? 0, won: s.stats.contractsWon ?? 0,
    topRank: Math.max(0, ...Object.values(tracks(s)).map(t => t.rank)), guildRank: guild ? guildRank(s, guild.id) : 0,
    standing: bestStanding(s)[0]?.level ?? 0, crafts: CRAFTS.filter(c => standing(s, c) >= 2).length,
    askedFor: got_work, jobs: Object.values(career(s)?.done ?? {}).reduce((a, b) => a + b, 0), milestones: career(s)?.milestones.length ?? 0,
    // this row's own trade
    pStanding: standing(s, trade.craft), pRank: tracks(s)[trade.track]?.rank ?? 0, pJobs: career(s)?.done[trade.craft] ?? 0,
    scenes, patron: patronAsked, patronYears: patronSeasons / 4, contacts: contacts(s).length, rivalsMet: Object.keys(career(s)?.rivals ?? {}).length, work: got_work,
    pEarned: inTrade, pCost: costTrade, pNet: inTrade - costTrade, ownForge: ownForge / 4, coldForge: coldForge / 4, lostForge,
    degree: C && st(s).graduated.length ? campusRank(C) : undefined,
    gold: s.gold, earned, spent, broke, debtSeasons, rests,
    friends: relations.filter(r => r.value >= 25).length, rivals: relations.filter(r => r.value <= -20).length,
    disciplines: Object.values(tracks(s)).filter(t => t.rank >= 2).length, level: character(s).level,
    gotIds: got, wait, marks: career(s)?.marks[trade.craft] ?? {},
    at, trial, rankAges: gainedRanks, xpRaw: Math.round(raw), xpLost: Math.round(lost), bloom: bloomOf(s),
    forged: (s.sys.smithing as { forged?: number } | undefined)?.forged ?? 0,
    superb: gearList(s).filter(g => g.forgedBy === 'hero' && (g as { quality?: string }).quality === 'superb').length,
    patterns: (s.sys.smithing as { blueprints?: string[] } | undefined)?.blueprints?.length ?? 0,
    beasts: Object.values(career(s)?.marks.beasts ?? {}).reduce((a, b) => a + b, 0),
  };
}

function report(files: string[]) {
  const rows = files.flatMap(f => readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l))) as any[];
  const q = (xs: number[], p: number) => { const a = [...xs].sort((x, y) => x - y); return a.length ? a[Math.min(a.length - 1, Math.floor(p * a.length))] : 0; };
  const pct = (g: any[], f: (r: any) => boolean) => Math.round((100 * g.filter(f).length) / Math.max(1, g.length));
  const mid = (g: any[], k: string) => `${q(g.map(r => r[k] ?? 0), 0.5)} (${q(g.map(r => r[k] ?? 0), 0.25)}–${q(g.map(r => r[k] ?? 0), 0.75)})`;
  const mean = (g: any[], k: string) => (g.reduce((a, r) => a + (r[k] ?? 0), 0) / Math.max(1, g.length)).toFixed(2);
  console.log('| life | lived/seeds | standing mean | reach 3 % | reach 4 % | rank mean | work done | trade net gold, median (quartiles) | gold at end, median | broke seasons, median | ended under 10 gold % | lost forge % | friends | work offers | people scenes | connections | patron years | rivals |');
  console.log(`|---|${'---|'.repeat(17)}`);
  for (const name of [...new Set(rows.map(r => r.name))]) {
    const every = rows.filter(r => r.name === name), g = every.filter(r => r.out === 'lived');
    console.log(`| ${name} | ${g.length}/${every.length} | ${mean(g, 'pStanding')} | ${pct(g, r => r.pStanding >= 3)} | ${pct(g, r => r.pStanding >= 4)} | ${mean(g, 'pRank')} | ${mean(g, 'pJobs')} | ${mid(g, 'pNet')} | ${q(g.map(r => r.gold), 0.5)} | ${q(g.map(r => r.broke), 0.5)} | ${pct(g, r => r.gold < 10)} | ${name.includes(':smith') ? pct(g, r => r.lostForge !== undefined) : '—'} | ${mean(g, 'friends')} | ${mean(g, 'work')} | ${mean(g, 'scenes')} | ${mean(g, 'contacts')} | ${mean(g, 'patronYears')} | ${mean(g, 'rivalsMet')} |`);
  }
}

const argv = process.argv[1]?.includes('_diag') ? [] : process.argv.slice(2).filter(a => a !== '--' && !a.endsWith('.ts'));
if (argv[0] === '--report') { boot(); report(argv.slice(1)); }
else if (argv.length >= 3) {
  boot();
  const [out, seeds, ...names] = argv;
  const have = new Set(existsSync(out) ? readFileSync(out, 'utf8').trim().split('\n').filter(Boolean).map(l => { const x = JSON.parse(l); return `${x.name}:${x.seed}`; }) : []);
  for (const name of names) {
    const [back, prof, mod] = name.split(':');
    for (let i = 0; i < Number(seeds); i++) if (!have.has(`${name}:${1000 + i}`)) appendFileSync(out, `${JSON.stringify(life(back as Back, prof as Prof, 1000 + i, mod))}\n`);
    console.log(`done ${name}`);
  }
}
