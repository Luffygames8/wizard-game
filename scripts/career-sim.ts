/**
 * S14.1 / S15: long adult careers as a player could live them. Every life is built and lived through actions and choices only: nothing is refilled, granted,
 * enrolled or set by the script, so what a life ends up with is what it earned. (`scripts/adult-lives.ts` is the other kind: a CONTROLLED content-availability
 * test that sets regard, mastery and rank directly. Its numbers say what CAN be offered, never how often a player gets there.)
 *
 *   npx vite-node scripts/career-sim.ts -- <out.jsonl> <seeds> <background:profession[:loner|:surface]...>
 *   npx vite-node scripts/career-sim.ts -- --report <out.jsonl...>
 *
 * Backgrounds: graduate withdrew expelled never mentored. Professions: smith tamer scholar. Adults start at 16; matched seeds; lived to AGE_END.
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
import { jobOfKind } from '../src/systems/career/state';
import { bestStanding, oppDef, peek as career, standing } from '../src/systems/career';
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

function build(back: Back, prof: Prof, seed: number, surface: boolean, variant = ''): RunState | string {
  const cls = CLASS[prof];
  if (back === 'never' || back === 'mentored') return newRun({ mode: 'custom', seed, startAge: variant === 'late' ? 34 : 16, class: cls, race: surface ? 'human' : 'wight', attrBuy: { ...BUY[variant === 'weak' ? 'weak' : variant === 'gifted' ? 'exceptional' : 'ordinary'] } }, metaFor('all'));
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
    if ((stock[need] ?? 0) < 3) { const buy = candidatesFor(s, 'smith_buy_material').filter(x => (x.params as { id?: string }).id === need).pop(); if (buy) return { id: buy.id, params: buy.params }; }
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
const ENROLS = ['academy_apply', 'academy_enroll', 'academy_send_application', 'academy_trial', 'academy_set_out'];
/** What a scholar does with a free week: write if there is a library, else read in their own subject. */
const scholarly = (s: RunState): Decision | undefined => {
  const write = candidatesFor(s, 'write_treatise')[0];
  if (write) return { id: write.id, params: write.params };
  if (actionView(s, 'study', { key: 'research', span: 'week' }).ok) return { id: 'study', params: { key: 'research', span: 'week' } };
  return undefined;
};
/** The working life: the class's sensible player at home, plus what a person in that trade also does with their time. */
function worker(prof: Prof, back: Back, loner: boolean, surface: boolean) {
  // the living who never went to Duskhallow: the whole of the class's player, journeys, halls and trainers included
  if (surface) { const bot = sensibleBot(CLASS[prof]); return (s: RunState, ctx: BotCtx): Decision => {
    const m = ctx.mem as { exam?: number; forged?: number };
    const job = asked(s, m); if (job) return job;
    if (m.exam !== s.clock.turn) { m.exam = s.clock.turn; const x = examined(s); if (x) return x; }
    // those who go looking for a teacher do so every other season, wherever they live
    const tm = ctx.mem as { taught?: number };
    if (back === 'mentored' && s.clock.turn % 2 === 0 && tm.taught !== s.clock.turn) {
      tm.taught = s.clock.turn;
      const t = candidatesFor(s, 'social_learn')[0] ?? candidatesFor(s, 'path_seek_mentor')[0] ?? candidatesFor(s, 'guild_train')[0] ?? candidatesFor(s, 'magic_mentor')[0] ?? candidatesFor(s, 'martial_master')[0] ?? candidatesFor(s, 'guild_join')[0] ?? candidatesFor(s, 'social_talk')[0];
      if (t) return { id: t.id, params: t.params };
    }
    const x = bot.act(s, ctx);
    // the built-in player signs up for a college by itself; in these rows nobody ever goes
    if (!ENROLS.includes(x.id) && x.id !== 'end_season') return x;
    // a scholar without a college reads, writes and is examined: the same extras the others have
    const mm = ctx.mem as { extra?: number };
    if (prof === 'scholar' && mm.extra !== s.clock.turn) {
      mm.extra = s.clock.turn;
      const r = scholarly(s); if (r) return r;
    }
    return { id: 'end_season' };
  }; }
  return (s: RunState, ctx: BotCtx): Decision => {
    const m = ctx.mem as { written?: number; extra?: number; exam?: number; forged?: number };
    if (s.location !== 'duskhallow') return { id: 'travel', params: { to: 'duskhallow' } };
    const rested = (s.res.stamina?.cur ?? 0) > (s.res.stamina?.max ?? 1) * 0.3 && (s.res.health?.cur ?? 0) > (s.res.health?.max ?? 1) * 0.5;
    if (m.exam !== s.clock.turn) { m.exam = s.clock.turn; const x = examined(s); if (x) return x; }
    const job = asked(s, m); if (job) return job;
    const chosen = localDecide(s, CLASS[prof], ctx.mem, HOME_GUILD);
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
  const loner = mod === 'loner', surface = mod === 'surface' || ['late', 'weak', 'gifted', 'switch'].includes(mod);
  const name = `${back}:${prof}${mod ? `:${mod}` : ''}`;
  if (surface && back !== 'never' && back !== 'mentored') return { name, seed, out: 'surface rows are for those who never attended' };
  const made = build(back, prof, seed, surface, mod);
  if (typeof made === 'string') return { name, seed, out: made };
  const s = made;
  // every row is an opening-test life that has come of age: the lives this work is for. This chooses the kind of life; it grants nothing.
  s.flags['opening:life'] = true; s.flags['grown:marked'] = true;
  const start = { age: ageYears(s), gold: s.gold, turn: s.clock.turn };
  const entries = all('aftermath') as AftermathDef[];
  const special = all('contract').filter(c => c.byOffer).map(c => c.id);
  const first = worker(prof, back, loner, surface);
  // a career changer takes up scholarship at thirty, or smithing if scholarship was what they left
  const second = worker(prof === 'scholar' ? 'smith' : 'scholar', back, loner, surface);
  const act = (x: RunState, c: BotCtx) => (mod === 'switch' && ageYears(x) >= 30 ? second(x, c) : first(x, c));
  const ctx: BotCtx = { rng: { rng: (seed ^ 0x51f15e) | 0 }, mem: {} };
  const open = new Set<string>(), got: string[] = [], took: string[] = [], offered: string[] = [], done: string[] = [];
  let got_work = 0;
  let earned = 0, spent = 0, broke = 0, debtSeasons = 0, active = 0, seasons = 0, rests = 0, fails = 0, lastTurn = -1, worked = false, known: Record<string, number> = {};
  const acts: Record<string, number> = {};
  const money = (before: number) => { const delta = s.gold - before; if (delta > 0) earned += delta; else spent -= delta; };
  const look = () => {
    for (const id of special) { const until = st(s).offers[id]; if (until !== undefined && known[id] !== until) { offered.push(id); known[id] = until; } }
    if (s.clock.turn === lastTurn) return;
    lastTurn = s.clock.turn; seasons++; if (worked) active++; worked = false;
    if (s.gold < 10) broke++; if (s.debt.amount > 0) debtSeasons++;
    // what could come to this life now, whether or not it does: reading changes nothing
    if (free(s)) for (const { x } of eligible(s)) open.add(x.id);
  };
  for (let i = 0; i < 12000 && s.status === 'active' && ageYears(s) < AGE_END; i++) {
    look();
    const gold = s.gold;
    if (s.pending) {
      if (s.pending.result) { closeEvent(s); continue; }
      const views = choiceViews(s);
      if (!views.some(v => v.enabled)) { closeEvent(s); continue; }
      const x = entries.find(e => e.event === s.pending!.id), event = s.pending.id;
      // somebody who wants the work takes it when a scene offers it, rather than the few coins beside it (the same in every row)
      const wants = find('event', event)?.choices.findIndex(c => c.outcomes && JSON.stringify(c.outcomes).includes('"offerContract"')) ?? -1;
      const idx = views.some(v => v.index === wants && v.enabled) ? wants : bestEventChoice(s, views, sensibleBot(CLASS[prof]).weights);
      if (x) { got.push(x.id); if (!wayOut(event, idx)) took.push(x.id); }
      if (event.startsWith('cw_')) got_work++;
      choose(s, idx); money(gold); continue;
    }
    if (s.victoryChoice) { doAction(s, 'victory_continue'); continue; }
    if (inDelve(s)) { const rv = roomView(s); if (rv) { if (rv.result) closeRoom(s); else chooseRoom(s, roomChoice(s, rv, sensibleBot(CLASS[prof]).weights)); money(gold); continue; } }
    if ((s.sys.dungeons as { report?: unknown } | undefined)?.report) dismissReport(s);
    const dec = inDelve(s) ? delveAction(s) : act(s, ctx);
    const id = (dec.params as { contract?: string } | undefined)?.contract ?? st(s).active?.id;
    const r = doAction(s, dec.id, dec.params);
    if (process.env.TRACE && dec.id === 'career_drop' && !r.ok) console.log('DROP', r.msg);
    if (process.env.TRACE) acts[`${r.ok ? '' : '!'}${dec.id}`] = (acts[`${r.ok ? '' : '!'}${dec.id}`] ?? 0) + 1;
    if (r.ok) {
      fails = 0;
      if (dec.id === 'rest') rests++;
      else if (!['end_season', 'travel', 'repay_debt', 'alumni_write'].includes(dec.id)) worked = true;
      if ((dec.id === 'contract_take' || dec.id === 'contract_work') && id && special.includes(id)) done.push(id);
    } else if (++fails >= 3) { doAction(s, 'end_season'); fails = 0; }
    money(gold);
  }
  look();
  if (process.env.TRACE) console.log(name, acts, tracks(s), s.location);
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
    degree: C && st(s).graduated.length ? campusRank(C) : undefined,
    gold: s.gold, earned, spent, broke, debtSeasons, rests,
    friends: relations.filter(r => r.value >= 25).length, rivals: relations.filter(r => r.value <= -20).length,
    gotIds: got,
  };
}

function report(files: string[]) {
  const rows = files.flatMap(f => readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l))) as any[];
  const cols: [string, string, number][] = [['standing', 'best standing', 2], ['crafts', 'crafts trusted', 2], ['askedFor', 'work offered', 1], ['jobs', 'work finished', 1], ['milestones', 'milestones', 1], ['open', 'could come', 1], ['got', 'came', 1], ['took', 'taken up', 1], ['followUps', 'follow-ups', 1], ['offered', 'specialist offers', 2], ['specialistDone', 'specialist done', 2],
    ['contracts', 'contracts', 0], ['topRank', 'top rank', 1], ['guildRank', 'guild rank', 1], ['earned', 'earned', 0], ['spent', 'spent', 0], ['gold', 'gold at end', 0], ['broke', 'broke seasons', 0], ['debtSeasons', 'debt seasons', 0],
    ['friends', 'friends', 1], ['years', 'years lived', 1], ['activeYears', 'years active', 1]];
  console.log(`| life | lived/seeds | alive at ${AGE_END} % | ${cols.map(c => c[1]).join(' | ')} |`);
  console.log(`|---|${'---|'.repeat(cols.length + 2)}`);
  for (const name of [...new Set(rows.map(r => r.name))]) {
    const every = rows.filter(r => r.name === name), g = every.filter(r => r.out === 'lived');
    const mean = (k: string) => g.reduce((a, r) => a + (r[k] ?? 0), 0) / Math.max(1, g.length);
    console.log(`| ${name} | ${g.length}/${every.length} | ${Math.round((100 * g.filter(r => r.alive).length) / Math.max(1, g.length))} | ${cols.map(([k, , n]) => mean(k).toFixed(n)).join(' | ')} |`);
  }
}

const argv = process.argv.slice(2).filter(a => a !== '--' && !a.endsWith('.ts'));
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
