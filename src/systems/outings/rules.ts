/**
 * What each outing offers now, and what each step of it does. Pure reads of the run, plus one `apply` for the `outing` effect.
 * Rules (docs/WORLD_ACTIVITIES_SPEC.md): nothing expires; a repeatable job pays at most once a season; one-off finds pay once per life.
 */
import { advanceMinutes, log, ageYears, applyEffects, withDerivedRng, calendar, COMING_OF_AGE, gainCharXp, HOUR, seasonName, type Ctx, type RunState, isOpeningLife } from '../../core';
import type { Effect } from '../../data/schemas';
import { read, update, type OutingState, type StoryKey } from './state';
import { CHAPTERS, chapterStage, FINDS, findOf, errandLook, findLook, grownAsks, npcOf, WORK, WORK_BONUS, WORK_PAY } from './grown';
import { PRACTICE, practise } from './practice';
import { MILES, ROAD_KEEPSAKE, roadLook } from './road';
import { classmate, DEN_AGES, DEN_KEEPSAKE, denAsk, denLook } from './den';
import { DEN_KINDS, type DenKind } from './state';
import { ALMANAC, ALMANAC_AT, MENDS, TOWN_JOBS, TOWN_PAY, townAsk, townJob, townLook } from './town';
import { AFTERS, type AfterKey } from '../../data/outings/after.table';
import { afterLook, current } from './after';
import { customBy, customLook, customScene, HAND_ON_AT, pleased, yearOf } from './custom';
import { shelfDue, wildAt, wildLook } from './wild';
import { HOW } from '../../data/outings/roles.table';
import { bringer, caseDue, HOW_COIN, workDue } from './roles';
import { settle, twisted } from './twist';
import { heirId, newcomerKey } from './heirs';
import { hasPupil } from './pupil';
import { bringerOf, lateAnswered, lateDue } from './late';
import { innAsks, innStep } from './inn';
import { remarkAsk, remarkStep } from './remarks';
import { schoolAsks, schoolStep } from './school';
import { eyeLook, eyeStep } from './eye';
import { threadAsks, threadLook, threadStep } from './thread';
import { TWISTS } from '../../data/outings/twist.table';
import { backers, HOLLIS_ID, mendFlag, pupilDue, retireDue, trustDue, trustFlag } from './trust';
import { TIES } from '../../data/outings/trust.table';
import { GROWN_PATH, type PathWay } from '../../data/outings/temper.grown.content';
import { SHELF, WILD, type Who } from '../../data/outings/wild.table';
import { beatById, gate, showSit, sitLook, tellerNpc } from './sit';
import { FOLK } from '../../data/outings/folk.table';
import { folkAsking, lessonDue } from './folk';
import { LESSONS } from '../../data/outings/lessons.table';
import { generateNpc } from '../social/npcs';
import { hennaLook } from './henna';
import { littleLook, littleOpen } from './little';
import { otterAsk, otterLook } from './otter';
import { deeds, SHARE_PAY, VENTURE_AGE, tieAsks, tieLook, tieOpen } from './ties';
import { canTake, WHEEL_KEEPSAKE, wheelAsk, wheelLook, wheelOpen } from './wheel';
import { WHEEL_PATHS, type WheelPath } from './state';
import { EARNED, holds, OWN_NEEDS, PERKS, PERK_FROM, regardAsks, TOWN_KEEPSAKE, type Perk } from './regard';
import { ENDINGS, stage, STORIES, storyAsk, storyLook, within } from './stories';

export const ODO = 'hl_miller_odo', HOLLIS = 'hl_reeve_hollis', WREN = 'hl_herbalist_wren', BRAMBLE = 'hl_tamer_bramble';
export const ROUND_TO = [WREN, HOLLIS, BRAMBLE] as const;
const SHORT: Record<string, string> = { [WREN]: 'wren', [HOLLIS]: 'hollis', [BRAMBLE]: 'bramble' };
export const HERBS = [['sage', 'sage_clearing'], ['yarrow', 'yarrow_meadow'], ['willow', 'willow_bank']] as const;
export const STONES = [['north', 'stone_north'], ['east', 'stone_east'], ['west', 'stone_west'], ['beech', 'carved_tree']] as const;
/** each sighting: the spot, and the hours it happens (from, to; may run past midnight) */
export const SIGHTINGS = [['heron', 'heron_reeds', 5, 9], ['frogs', 'bridge_shallows', 17, 22], ['fireflies', 'orchard_wall', 20, 4]] as const;
export const ROUND_PAY = { child: 1, grown: 4 } as const;
export const KEPT_SILVER = 25, FINDER_SHARE = 10;
export const ROUTINE_MAX = 60;

const teacherOf = (s: RunState) => s.flags['morning:teacher'] as string | undefined;
export const isChild = (s: RunState) => ageYears(s) < COMING_OF_AGE;
export const paidThisSeason = (s: RunState, at: number | undefined) => at === s.clock.turn;
export const herbFor = (o: OutingState) => HERBS[o.basket.n % HERBS.length][0];
/** Is this person alive and still living here? */
export const here = (s: RunState, npc: string) => !!s.npcs[npc]?.alive && s.npcs[npc].location === 'millbrook';
/** Whose turn it is for a parcel, passing over anyone who has died or left; nobody if all three have. */
export const roundFor = (s: RunState, o: OutingState) => ROUND_TO.map((_, i) => ROUND_TO[(o.round.n + i) % ROUND_TO.length]).find(id => here(s, id));
/** The recipient of the parcel in hand. A parcel for someone who is gone goes back to Odo, so the job can never lock. */
export const carrying = (s: RunState, o: OutingState) => (o.round.to && (o.round.given || here(s, o.round.to)) ? o.round.to : undefined);

export interface Ask { id: string; npc: string; label: string; scene: string }
/** The things this person can be asked or told right now (beyond ordinary talk). */
export function asks(s: RunState, npc: string): Ask[] {
  const o = read(s); const out: Ask[] = [];
  const add = (id: string, label: string, scene: string) => out.push({ id, npc, label, scene });
  const { round, basket, wander } = o;
  const to = carrying(s, o);
  if (npc === ODO) {
    const next = roundFor(s, o);
    if (to && round.given) add('round_report', 'Tell Odo it is delivered', round.n === 0 ? 'ou_round_first' : 'ou_round_done');
    else if (!to && next && !paidThisSeason(s, round.paid)) add('round', 'Ask for something to carry', `ou_round_${SHORT[next]}`);
    if (o.box === 'kept' && !o.owned) add('silver', 'Tell him about the silver', 'ou_silver');
  }
  if (to === npc && !round.given) add('round_give', 'Hand over Odo’s parcel', twisted(s, `round_${SHORT[npc]}`, `ou_give_${SHORT[npc]}`));
  if (npc === WREN) {
    if (basket.want && basket.got) add('basket_give', 'Give Wren the herbs', `ou_thanks_${basket.want}`);
    else if (!basket.want && !paidThisSeason(s, basket.paid)) add('basket', 'Offer to gather for her basket', `ou_basket_${herbFor(o)}`);
  }
  if (npc === BRAMBLE) {
    if (wander.stage === 0) add('wander', 'Ask who he is looking for', 'ou_wander_ask');
    if (wander.stage === 2) add('wander_report', 'Tell him she is home', `ou_wander_${wander.how ?? 'waited'}`);
    if (o.seen.length === SIGHTINGS.length && !o.told) add('sightings', 'Tell him what you have seen', 'ou_tell_sightings');
  }
  if (npc === ODO && o.box === 'odo') add('tally', 'Ask about the tally box', 'ou_tally_odo');
  if (npc === HOLLIS && o.box === 'hollis') add('tally', 'Ask about the town book', 'ou_tally_hollis');
  const pool = otterAsk(s, o, npc); if (pool) add(pool.id, pool.label, pool.scene);
  for (const g of tieAsks(o, npc, isChild(s))) add(g.id, g.label, g.scene);
  const sack = denAsk(s, o, npc); if (sack) add(sack.id, sack.label, sack.scene);
  const wheel = wheelAsk(s, o, npc); if (wheel) add(wheel.id, wheel.label, wheel.scene);
  const job = townAsk(s, o, npc); if (job) add(job.id, job.label, job.scene);
  const own = storyAsk(o, npc); if (own) add(own.id, own.label, own.scene);
  for (const g of grownAsks(s, o, npc)) add(g.id, g.label, g.scene);
  for (const g of regardAsks(s, o, npc)) add(g.id, g.label, g.scene);
  // who they were as a child, come back to (data/outings/temper.grown.content.ts): only once grown, only for a yes
  if (ageYears(s) >= COMING_OF_AGE) for (const way of Object.keys(GROWN_PATH) as PathWay[]) {
    const g = GROWN_PATH[way], who = g.npc === 'teacher' ? teacherOf(s) : g.npc;
    if (who === npc && s.flags[`temper:path:${way}`] && !s.flags[`temper:after:${way}`]) add(`path_${way}`, g.label, `ou_path_${way}`);
  }
  const matter = caseDue(s, o); if (matter && bringer(s, matter.by) === npc) add(`case_${matter.id}`, `Hear them out: ${matter.title.toLowerCase()}`, `ou_case_${matter.id}`);
  const work = workDue(s, o); if (work?.ready && bringer(s, 'hl_reeve_hollis') === npc) add(`work_${work.work.id}`, work.work.title, `ou_work_${work.work.id}_${work.stage}`);
  for (const d of trustDue(s, o)) if (d.tie.npc === npc) add(`trust_${d.tie.key}`, d.tie[d.side].label, `ou_trust_${d.tie.key}_${d.side}`);
  for (const p of pupilDue(s, o)) if (p.npc === npc) add(`pupil_${p.key}`, 'Hear what they put by', `ou_pupil_${p.key}_${p.way}`);
  const retired = npc === HOLLIS_ID ? retireDue(s, o) : undefined; if (retired) add('retire', 'Ask about the seal', `ou_retire_${retired}`);
  const heir = ageYears(s) >= COMING_OF_AGE ? newcomerKey(s, npc) : undefined; if (heir) add(`heir_${heir}`, 'Ask how they are getting on', `ou_heir_${heir}`);
  if (npc === HOLLIS && s.flags['town:takes_pupil'] && !hasPupil(s)) add('teach', 'Ask about the child at the door', 'ou_pupil_take');
  const late = lateDue(s); if (late && bringerOf(s, late) === npc) add(`late_${late.id}`, late.title, `ou_late_${late.id}`);
  for (const t of [...threadAsks(s, npc), ...innAsks(s, npc), ...schoolAsks(s, npc)]) add(t.id, t.label, t.scene);
  const said = remarkAsk(s, npc); if (said) add(said.id, said.label, said.scene);
  const shelf = shelfDue(o, npc); if (shelf) add(`shelf_${shelf}`, 'See what they made of your finds', `ou_shelf_${shelf}`);
  return out;
}

/** The den friend, still about, and both old enough to mean a business by it. */
export const ventureReady = (s: RunState, o: OutingState) => ageYears(s) >= VENTURE_AGE && !!o.den.friend && here(s, o.den.friend);

/** The scene looking at this spot opens now, if any. Pure. */
/** what bridge day left to be found: once each */
function bridgeLook(s: RunState, spot: string): string | undefined {
  if (spot !== 'bridge_shallows') return undefined;
  const h = calendar(s).hour;
  if (s.flags['scenery:custom_bridge_lamps'] && !s.flags['outing:heard:moths'] && (h >= 17 || h < 2) && here(s, WREN)) return 'ou_bridge_moths';
  return s.flags['scenery:bridge_mended'] && !s.flags['outing:heard:mark'] ? 'ou_bridge_mark' : undefined;
}
/** a seasonal find lies at a spot only when nothing else is to be done there (a hint that something comes at another hour can wait) */
export function lookScene(s: RunState, spot: string): string | undefined {
  const got = outingScene(s, spot);
  // a matter of the town’s waits behind anything in hand, but not behind a leaving, a sighting or a stone that will still be there tomorrow
  return got && !/^ou_(left_|see_|hint_|den_left|stone_|find_)/.test(got) ? got : sitLook(s, read(s), spot) ?? customLook(s, read(s), spot) ?? (got && !/^ou_(hint|see)_/.test(got) ? got : bridgeLook(s, spot) ?? (got && !got.startsWith('ou_hint_') ? got : wildLook(s, read(s), spot) ?? threadLook(s, spot) ?? eyeLook(s, spot) ?? got));
}
function outingScene(s: RunState, spot: string): string | undefined {
  const carter = hennaLook(s, read(s), spot); if (carter) return carter;
  const little = littleLook(s, read(s), spot); if (little) return little;
  const road = roadLook(s, read(s), spot);
  if (road) return (road.startsWith('ou_left_') && afterLook(s, read(s), spot)) || road;   // and before the hearth's seasonal leaving
  const pool = otterLook(s, read(s), spot); if (pool) return pool;
  const tied = tieLook(read(s), spot, isChild(s), ventureReady(s, read(s)), s.clock.turn); if (tied) return tied;
  const den = denLook(s, read(s), spot);
  if (den) return (den === 'ou_den_left' && afterLook(s, read(s), spot)) || den;   // something new there comes before the season's coin
  const errand = errandLook(s, read(s), spot); if (errand) return errand;   // what the hero set out to do comes first
  const wheel = wheelLook(s, read(s), spot); if (wheel) return wheel;
  const town = townLook(s, read(s), spot); if (town) return town;
  const follows = afterLook(s, read(s), spot); if (follows) return follows;   // after anything already in hand
  const job = jobScene(s, spot), own = storyLook(s, spot) ?? findLook(s, read(s), spot);
  // a story or a find beats a passing sighting; a find (grown only) also beats reading a stone, which waits for the next look
  return own && (!job || /^ou_(see|hint)_/.test(job) || (own.startsWith('ou_find_') && job.startsWith('ou_stone_'))) ? own : job;
}
/** Jobs and finds come before a townsperson's story at the same spot; a story comes before a passing sighting. */
function jobScene(s: RunState, spot: string): string | undefined {
  const o = read(s);
  const herb = HERBS.find(h => h[1] === spot);
  if (herb) return o.basket.want === herb[0] && !o.basket.got ? twisted(s, `pick_${herb[0]}`, `ou_pick_${herb[0]}`) : undefined;
  if (spot === 'hollow_log') {
    if (o.wander.stage === 1) return 'ou_found';
    return o.wander.stage === 3 && o.wander.how === 'coaxed' && !paidThisSeason(s, o.wander.visited) ? 'ou_visit' : undefined;
  }
  if (spot === 'tracks_green') return o.wander.stage === 1 && !o.wander.green ? 'ou_track_green' : undefined;
  if (spot === 'tracks_bank') return o.wander.stage === 1 && !o.wander.bank ? 'ou_track_bank' : undefined;
  const stone = STONES.find(x => x[1] === spot);
  if (stone) return o.stones.includes(stone[0]) ? undefined : `ou_stone_${stone[0]}`;
  if (spot === 'mill_wall') return !o.box && o.stones.length === STONES.length ? (isChild(s) ? 'ou_box_child' : 'ou_box_grown') : undefined;
  const see = SIGHTINGS.find(x => x[1] === spot);
  if (see && !o.seen.includes(see[0])) return within(calendar(s).hour, see[2], see[3]) ? `ou_see_${see[0]}` : o.hints.includes(see[0]) ? undefined : `ou_hint_${see[0]}`;
  return undefined;
}

/** One step of one outing, taken by choosing in its scene. A step that does not fit the saved state does nothing, so nothing can be collected twice. */
export function apply(s: RunState, step: string, ctx: Ctx) {
  take(s, step, ctx);
  const now = read(s), shows = (key: string, on: boolean) => { if (on) s.flags[`scenery:${key}`] = true; else delete s.flags[`scenery:${key}`]; };
  const decided = (now.otter?.step ?? 0) >= 2;
  shows('holt', decided && now.otter?.pick === 'holt'); shows('slide', decided && now.otter?.pick === 'move');
  shows('den_flag', now.den.step === 6 && !!now.den.let);
  shows('waystation_camp', now.carter?.pick === 'stop'); shows('waystation_crates', now.carter?.pick === 'town');
  // a child's deeds are noted as they stand, so an older save picks up what was done before at its next outing
  if (isChild(s)) { const done = deeds(read(s)); if (done.length) update(s, u => { u.young = [...new Set([...(u.young ?? []), ...done])]; }); }
}
function take(s: RunState, step: string, ctx: Ctx) {
  const o = read(s); const child = isChild(s);
  const fx = (...e: object[]) => applyEffects(s, e as Effect[], ctx);
  const bond = (npc: string, amount: number) => fx({ op: 'rel', npc, amount });                 // an authored, one-time gain
  const warm = (npc: string) => {                                                              // at the cap it still counts as keeping in touch
    if ((s.relations[npc]?.value ?? 0) < ROUTINE_MAX) bond(npc, 1); else s.relations[npc].lastTurn = s.clock.turn;
  };   // repeatable goodwill stops where routine friendship stops
  const helped = (npc: string) => { s.flags[`outing:helped:${SHORT[npc] ?? 'odo'}`] = true; };   // they talk to a grown helper differently
  const xp = (n: number) => gainCharXp(s, n, 'exploration');
  const wait = (min: number) => advanceMinutes(s, min);
  /** What a grown New Life hero gains in themselves from town life, on top of skills. Every use is limited by a season or by once a life, so it cannot be farmed. */
  const grow = (n: number) => { if (child || !isOpeningLife(s)) return; xp(n); ctx.notes.push(`+${n} experience`); };
  /** grown heroes only: what the doing taught them (practice.ts) */
  const learn = ([system, n]: readonly [string, number], how: 'field' | 'once' | 'discovery' = 'field') => {
    if (child) return;
    // first anything still owed from an earlier occasion, then this; what cannot be taken in now is kept, not lost
    for (const [sys, owed] of Object.entries(read(s).owed ?? {})) if (practise(s, ctx, sys, owed, 'once')) update(s, u => { delete u.owed![sys]; });
    if (!practise(s, ctx, system, n, how)) update(s, u => { u.owed = { ...u.owed, [system]: (u.owed?.[system] ?? 0) + n }; });
  };
  /** accept, then see, then tell: the last gives the keepsake once and remembers how it was told */
  const storyStep = (key: StoryKey, ending?: string) => {
    const t = STORIES.find(x => x.key === key); if (!t) return;
    const at = stage(o, key);
    if (ending === undefined) {
      if ((at === 0 && t.unlocked(o)) || at === 1) update(s, u => { u.story[key] = (at + 1) as 1 | 2; });
      return;
    }
    if (at !== 2 || !ENDINGS[key].includes(ending)) return;
    bond(t.npc, 8); xp(30); fx({ op: 'weapon', id: t.keepsake }); learn(PRACTICE.story[key], 'once');
    if (child) s.flags['child_exception:smith_equip'] = s.flags['child_exception:smith_unequip'] = true;   // a gift can be worn at once
    s.flags[`outing:story:${key}`] = ending;
    update(s, u => { u.story[key] = 3; });
  };
  /** sixteen and older: each step checks the saved state, so nothing can be taken twice or early */
  const grownStep = (kind: string, what: string, ending?: string) => {
    if (child) return;
    if (kind === 'chapter') {
      const c = CHAPTERS.find(x => x.key === what); if (!c || o.story[c.key] !== 3) return;
      const at = chapterStage(o, c.key);
      if (ending === undefined) { if (at < 2) update(s, u => { u.grown.ch[c.key] = (at + 1) as 1 | 2; }); return; }
      if (at !== 2 || !['first', 'second'].includes(ending)) return;
      bond(npcOf(c.key), 8); xp(40); learn([PRACTICE.story[c.key][0], PRACTICE.chapter], 'discovery');
      if (c.key === 'odo' || c.key === 'hollis') fx({ op: 'gold', amount: 30 });
      else fx({ op: 'potion', id: 'healing_draught', qty: 2 });
      s.flags[`outing:chapter:${c.key}`] = ending;
      update(s, u => { u.grown.ch[c.key] = 3; });
    } else if (kind === 'find') {
      const f = FINDS.find(x => x.key === what), mine = findOf(s, o); if (!f || mine !== f || o.grown.find?.done) return;
      if (ending === '1' && !o.grown.find) { xp(10); update(s, u => { u.grown.find = { key: f.key }; }); }
      if (ending === '2' && o.grown.find) { xp(40); fx({ op: 'weapon', id: f.keepsake }); learn([PRACTICE.calling[f.key as keyof typeof PRACTICE.calling], PRACTICE.find], 'discovery'); update(s, u => { u.grown.find = { key: f.key, done: true }; }); }
    } else if (kind === 'work') {
      const w = o.grown.work;
      if (what === 'take' && !w.stage && w.paid !== s.clock.turn) update(s, u => { u.grown.work.stage = 1; });
      if (what === 'do' && w.stage === 1) { wait(30); update(s, u => { u.grown.work.stage = 2; }); }
      if (what === 'report' && w.stage === 2) {
        fx({ op: 'gold', amount: WORK_PAY + (o.grown.ch.hollis === 3 ? WORK_BONUS : 0) }); warm(HOLLIS);
        learn(PRACTICE.work[WORK[w.n % WORK.length].id as keyof typeof PRACTICE.work]); grow(25);
        update(s, u => { u.grown.work = { n: w.n + 1, paid: s.clock.turn }; });
      }
    }
  };
  /** the east road: each step checks the saved state, so nothing is taken twice */
  const roadStep = (what: string, part?: string) => {
    const r = o.road;
    if (what === 'mile') { if (MILES.some(m => m[0] === part) && !r.miles.includes(part!)) { xp(5); update(s, u => { u.road.miles.push(part!); }); } return; }
    if (what === 'cache' && !r.cache && r.miles.length === MILES.length) {
      xp(30); fx({ op: 'gold', amount: child ? 3 : 15 }, { op: 'weapon', id: ROAD_KEEPSAKE }); learn(PRACTICE.cache, 'once');
      if (child) s.flags['child_exception:smith_equip'] = s.flags['child_exception:smith_unequip'] = true;
      update(s, u => { u.road.cache = true; });
    }
    if (what === 'cart') {
      if (part === 'start' && r.cart === 0) update(s, u => { u.road.cart = 1; });
      if (part === 'stone' && r.cart === 1) { wait(15); update(s, u => { u.road.cart = 2; }); }
      if (part === 'mend' && r.cart === 2) { wait(30); xp(20); fx({ op: 'gold', amount: child ? 2 : 10 }); learn(PRACTICE.cart, 'once'); update(s, u => { u.road.cart = 3; }); }
    }
    if (what === 'gift' && r.cart === 3 && r.gift !== s.clock.turn) {
      fx({ op: 'gold', amount: child ? 1 : 3 });
      if (!child && seasonName(s) === 'spring') fx({ op: 'ingredient', id: 'silverleaf', qty: 1 });
      learn(PRACTICE.left); grow(10);
      update(s, u => { u.road.gift = s.clock.turn; });
    }
    if (what === 'view' && !r.view) { xp(10); update(s, u => { u.road.view = true; }); }
  };
  /** old ties: once each, and only for what a child did; `share` is the den venture's seasonal half */
  const tieStep = (key: string, pick?: string) => {
    if (key === 'share') {
      if (!child && o.tie?.share !== undefined && o.tie.share !== s.clock.turn) { fx({ op: 'gold', amount: SHARE_PAY }); update(s, u => { u.tie!.share = s.clock.turn; }); }
      return;
    }
    if (!tieOpen(o, key, child) || (pick !== 'a' && pick !== 'b')) return;
    const a = pick === 'a', friend = o.den.friend;
    if (key === 'odo') { if (a) fx({ op: 'gold', amount: 45 }); else { learn(PRACTICE.story.odo, 'once'); bond(ODO, 5); } }
    if (key === 'wren') { if (a) fx({ op: 'potion', id: 'healing_draught', qty: 3 }); else { learn(PRACTICE.story.wren, 'once'); fx({ op: 'ingredient', id: 'silverleaf', qty: 2 }); } }
    if (key === 'hollis') { if (a) fx({ op: 'gold', amount: 50 }); else { learn(PRACTICE.story.hollis, 'once'); bond(HOLLIS, 5); } }
    if (key === 'kid') { if (a) fx({ op: 'gold', amount: 40 }); else { learn(PRACTICE.story.bramble, 'once'); bond(BRAMBLE, 8); } }
    if (key === 'box') { if (a) fx({ op: 'gold', amount: 40 }); else { bond(HOLLIS, 10); bond(ODO, 10); } }
    if (key === 'den') {
      if (!ventureReady(s, o)) return;
      if (!a) { bond(friend!, 15); fx({ op: 'potion', id: 'healing_draught', qty: 2 }); }
    }
    xp(30);
    update(s, u => { u.tie = { ...u.tie, done: [...(u.tie?.done ?? []), key], ...(key === 'den' && a ? { share: s.clock.turn } : {}) }; });
  };
  /** the den: one chapter at a time, each only at its age, each checked against the saved state */
  const denStep = (what: string, pick?: string) => {
    const d = o.den, age = ageYears(s), k = DEN_KINDS.includes(pick as DenKind) ? pick as DenKind : undefined;
    // chosen when the den is found and kept: growing up or moving away does not swap them for someone else
    const id = d.friend ?? classmate(s);
    const friend = () => { if (id && s.npcs[id]?.alive) bond(id, 3); };
    const next = (n: number, extra: Partial<OutingState['den']> = {}) => { xp(15); friend(); update(s, u => { u.den = { ...u.den, ...extra, ...(id ? { friend: id } : {}), step: n, ...(n === 6 ? { done: s.clock.turn, ...(u.den.let && !u.den.littleId ? { littleId: newcomer('outings:little', undefined, true, 9, 'child') } : {}) } : {}) }; }); };
    if (what === 'left') { if (d.step === 6 && d.let && d.gift !== s.clock.turn) { fx({ op: 'gold', amount: 1 }); update(s, u => { u.den.gift = s.clock.turn; }); } return; }
    if (what === 'sack') { if (d.step === 1 && age >= DEN_AGES[1]) update(s, u => { u.den.sack = true; }); return; }
    if (age < DEN_AGES[d.step]) return;
    if (what === 'found' && d.step === 0 && k) next(1, { kind: k });
    if (what === 'roof' && d.step === 1 && d.sack) { wait(30); next(2, { sack: undefined }); }
    if (what === 'small' && d.step === 2 && (pick === 'in' || pick === 'out')) next(3, { let: pick === 'in' });
    if (what === 'flood' && d.step === 3 && k) { wait(15); next(4, { took: k }); }
    if (what === 'names' && d.step === 4) { wait(15); next(5); }
    if (what === 'last' && d.step === 5 && (pick === 'give' || pick === 'close')) {
      fx({ op: 'weapon', id: DEN_KEEPSAKE[d.took ?? d.kind ?? 'keep'] }); learn(PRACTICE.den, 'once'); xp(15); next(6, { let: pick === 'give' });
      s.flags['outing:den'] = pick;
      if (child) s.flags['child_exception:smith_equip'] = s.flags['child_exception:smith_unequip'] = true;
    }
  };
  /** a word from the town: earned from what has been done, said once; the favours after it come once a season */
  const regardStep = (who: string) => {
    if (who === 'own') {
      if (holds(s, 'own') || PERKS.filter(k => holds(s, k)).length < OWN_NEEDS) return;
      s.flags['town:own'] = true; xp(30);
      for (const npc of [ODO, HOLLIS, WREN, BRAMBLE]) if (here(s, npc)) bond(npc, 5);
      fx({ op: 'weapon', id: TOWN_KEEPSAKE });
      if (child) s.flags['child_exception:smith_equip'] = s.flags['child_exception:smith_unequip'] = true;
      return;
    }
    const k = who as Perk;
    if (PERKS.includes(k) && !holds(s, k) && EARNED[k](o) && here(s, PERK_FROM[k])) s.flags[`town:${k}`] = true;
  };
  /** the wheel mystery: one step at a time, each checked against the saved state */
  const wheelStep = (what: string, pick?: string) => {
    const w = o.wheel; if (!wheelOpen(s)) return;
    if (what === 'start' && w.step === 0) update(s, u => { u.wheel = { step: 1 }; });
    if (what === 'path' && w.step === 1 && WHEEL_PATHS.includes(pick as WheelPath) && canTake(s, pick as WheelPath)) { xp(10); update(s, u => { u.wheel = { step: 2, path: pick as WheelPath }; }); }
    if (what === 'trail' && w.path && w.step === Number(pick) + 1) { wait(30); xp(10); update(s, u => { u.wheel.step = w.step + 1; }); }
    if (what === 'end' && w.step === 4 && (pick === 'bound' || pick === 'freed')) { wait(HOUR); update(s, u => { u.wheel.step = 5; u.wheel.end = pick; }); }
    if (what === 'report' && w.step === 5 && w.path) {
      bond(ODO, 8); xp(40); fx({ op: 'weapon', id: WHEEL_KEEPSAKE[w.path] });
      learn([PRACTICE.wheel[w.path], PRACTICE.wheel.amount], 'discovery');
      s.flags['outing:wheel'] = w.end!;
      update(s, u => { u.wheel.step = 6; });
    }
    if (what === 'visit' && w.step === 6 && w.end === 'freed' && w.gift !== s.clock.turn) { fx({ op: 'gold', amount: 6 }); update(s, u => { u.wheel.gift = s.clock.turn; }); }
  };
  /** the season's job: taken from whoever has it, seen to at its spot, for coin or for goodwill */
  /** the third choices: each its own gain, and two of them at a price */
  const soured = (npc: string, by: number) => { if (here(s, npc)) bond(npc, -by); };
  const THIRD: Record<string, ((giver: string) => void) | undefined> = {
    seedbeds: () => fx({ op: 'ingredient', id: 'silverleaf', qty: 2 }),
    fair: g => { fx({ op: 'gold', amount: child ? 5 : 20 }); soured(g, 5); },
    woodpile: g => { fx({ op: 'gold', amount: child ? 6 : 24 }); soured(g, 4); },
    shearing: g => { if (here(s, g)) bond(g, 8); },
  };
  /** the mill race: each step checks the saved state, so it happens once */
  const otterStep = (what: string, help?: string) => {
    const at = o.otter?.step ?? 0, pick = o.otter?.pick;
    if (what === 'look') { if (!at) update(s, u => { u.otter = { step: 1 }; }); return; }
    if (at <= 1 && (what === 'holt' || what === 'move' || what === 'flush')) {
      wait(what === 'holt' ? 3 * HOUR : what === 'move' ? 2 * HOUR : HOUR / 2); xp(10);
      if (what === 'holt' && here(s, WREN)) bond(WREN, 6);
      if (what === 'move' && here(s, WREN)) bond(WREN, 10);
      if (what === 'flush') { fx({ op: 'gold', amount: child ? 3 : 12 }); if (here(s, ODO)) bond(ODO, 4); if (here(s, WREN)) bond(WREN, -4); }
      update(s, u => { u.otter = { step: 2, pick: what, at: s.clock.turn }; });
    } else if (what === 'after' && at === 2 && s.clock.turn > (o.otter!.at ?? Infinity)) {
      if (pick === 'holt') { fx({ op: 'item', id: 'pearl', qty: 1 }); if (here(s, ODO)) bond(ODO, 6); }
      if (pick === 'move' && here(s, WREN)) { bond(WREN, 6); learn(['alchemy', PRACTICE.town], 'once'); }
      if (pick === 'flush' && help) { if (here(s, ODO)) bond(ODO, 4); if (here(s, WREN)) bond(WREN, 4); }
      update(s, u => { u.otter = { ...u.otter!, step: 3 }; });
    }
  };
  /** someone to stand where the choice put them; drawn from a stream of its own, so nothing else in the run moves */
  const newcomer = (key: string, name: string | undefined, young: boolean, age: number, role: string) => withDerivedRng(s, key, () => {
    const n = generateNpc(s, { location: 'millbrook', age }); if (name) n.name = name; n.young = young; n.role = role; n.class = undefined; return n.id;
  });
  const hennaStep = (what: string, part?: string) => {
    const c = o.carter;
    if (what === 'stop' || what === 'town' || what === 'fee') {
      if (c || o.road.cart !== 3) return;
      const id = what === 'stop' ? newcomer('outings:henna', 'Henna', false, 34, 'carter') : undefined;
      if (what === 'fee') fx({ op: 'gold', amount: child ? 3 : 15 });
      xp(10); update(s, u => { u.carter = { pick: what, at: s.clock.turn, ...(id ? { id } : {}) }; });
    } else if (c && !c.done && s.clock.turn > c.at && (what === 'after' || (what === 'back' && c.pick === 'fee'))) {
      let id = c.id;
      if (what === 'back') { id = newcomer('outings:henna', 'Henna', false, 34, 'carter'); fx({ op: 'ingredient', id: 'silverleaf', qty: 1 }); }
      else if (c.pick === 'stop') fx({ op: 'ingredient', id: 'silverleaf', qty: 3 });
      else if (c.pick === 'town') {
        if (part === 'give') { if (here(s, HOLLIS)) bond(HOLLIS, 8); if (here(s, ODO)) bond(ODO, 4); }
        else fx({ op: 'gold', amount: child ? 5 : 25 });
      }
      update(s, u => { u.carter = { ...u.carter!, pick: what === 'back' ? 'stop' : u.carter!.pick, done: true, ...(id ? { id } : {}), ...(what === 'back' ? { back: true } : {}) }; });
    }
  };
  const littleStep = (what: string) => {
    if (!littleOpen(s, o) || (what !== 'help' && what !== 'sink')) return;
    const friend = o.den.friend; wait(HOUR); xp(10);
    if (what === 'help') { if (friend && here(s, friend)) bond(friend, 6); }
    else fx({ op: 'item', id: 'pearl', qty: 1 });
    update(s, u => { u.den = { ...u.den, little: what }; });
  };
  /** what comes of things: only the one in front of the hero, only a choice this character has, once */
  const afterStep = (key: string, pick?: string) => {
    if (current(s, o) !== key) return;
    const c = AFTERS[key as AfterKey].choices[Number(pick)];
    if (!c || (c.path && !canTake(s, c.path))) return;
    wait(HOUR); xp(10);
    if (c.gold) fx({ op: 'gold', amount: Math.max(c.gold, -s.gold) });   // a light purse pays what it holds; the choice is never refused
    if (c.pearl) fx({ op: 'item', id: 'pearl', qty: 1 });
    if (c.leaves) fx({ op: 'ingredient', id: 'silverleaf', qty: c.leaves });
    for (const [npc, amount] of Object.entries(c.rel ?? {})) if (here(s, npc)) bond(npc, amount);
    update(s, u => { u.after = { done: { ...u.after?.done, [key]: pick! }, last: s.clock.turn }; });
  };
  /** a seasonal find: only what lies there now, once */
  const wildStep = (id: string, to?: string) => {
    const w = WILD.find(x => x.id === id); if (!w || wildAt(s, o, w.mark) !== w || !to) return;
    const gift = w.give.find(g => g[0] === to), npc = gift && SHELF[gift[0]].npc;
    if (to !== 'keep' && (!npc || !here(s, npc))) return;
    wait(HOUR); xp(30); grow(20);
    if (npc) { bond(npc, 3); learn([w.craft, 12], 'once'); } else learn([w.craft, 20], 'once');
    update(s, u => { u.wild = { ...u.wild, got: { ...u.wild?.got, [id]: to } }; });
  };
  const pathStep = (way: string, take?: string) => {
    const g = GROWN_PATH[way as PathWay]; if (!g || child || !s.flags[`temper:path:${way}`] || s.flags[`temper:after:${way}`]) return;
    const who = g.npc === 'teacher' ? teacherOf(s) : g.npc; if (!who || !here(s, who) || (take !== 'learn' && take !== 'tie')) return;
    s.flags[`temper:after:${way}`] = take; wait(HOUR); grow(60);
    if (take === 'learn') learn([g.craft, 60], 'once'); else bond(who, 12);
  };
  /** the moths and the mark: a first finding, once */
  const bridgeStep = (what: string, pick?: string) => {
    if (bridgeLook(s, 'bridge_shallows') !== `ou_bridge_${what}`) return;
    if (what === 'moths' && (pick === 'learn' || pick === 'watch')) { wait(2 * HOUR); xp(20); if (pick === 'learn') learn(['alchemy', 30], 'once'); else bond(WREN, 6); }
    else if (what === 'mark' && (pick === 'show' || pick === 'own')) { wait(HOUR); xp(20); if (pick === 'show') { if (here(s, HOLLIS)) bond(HOLLIS, 6); } else learn(['smithing', 30], 'once'); }
    else return;
    s.flags[`outing:heard:${what}`] = s.clock.turn;
  };
  /** something offered by one who trusts you, or a thing had out with one who does not */
  const trustStep = (key: string, way?: string) => {
    const d = trustDue(s, read(s)).find(x => x.tie.key === key); const tie = TIES.find(t => t.key === key);
    if (!d || !tie || !d.tie[d.side].ways.some(w => w.id === way)) return;
    if (d.side === 'cool') {
      wait(way === 'amends' ? 6 * HOUR : HOUR / 2); s.flags[mendFlag(tie.key)] = way!;
      if (way === 'amends') bond(tie.npc, 20);
      return;
    }
    wait(3 * HOUR); grow(40); s.flags[trustFlag(tie.key)] = way!;
    if (way === 'share') { fx({ op: 'gold', amount: 45 }); bond(tie.npc, 5); }
    else if (way === 'teach') { learn(['smithing', 40], 'discovery'); bond(tie.npc, 8); }
    else if (way === 'cutting') { fx({ op: 'ingredient', id: 'silverleaf', qty: 3 }); bond(tie.npc, 5); }
    else if (way === 'lore') { learn(['alchemy', 40], 'discovery'); bond(tie.npc, 8); }
    else if (way === 'debts') { fx({ op: 'gold', amount: 45 }); bond(tie.npc, 5); }
    else if (way === 'words') { grow(30); bond(tie.npc, 10); }
    else if (way === 'watch') bond(tie.npc, 12);
    else if (way === 'learn') { learn(PRACTICE.story.bramble, 'discovery'); bond(tie.npc, 8); }
  };
  /** one of a long life's weighty matters, answered once */
  const lateStep = (id: string, pick?: string) => {
    const m = lateDue(s), w = m?.ways.find(x => x.id === pick); if (!m || m.id !== id || !w) return;
    wait(3 * HOUR); grow(60);
    if (w.gold) fx({ op: 'gold', amount: w.gold });
    for (const [who, amount] of Object.entries(w.rel ?? {})) if (here(s, who)) bond(who, amount);
    if (w.keepsake) fx({ op: 'weapon', id: w.keepsake });
    lateAnswered(s, id, w.id);
  };
  /** how the one before is spoken of to the one who has their place */
  const heirStep = (key: string, way?: string) => {
    const id = heirId(key); if (!id || newcomerKey(s, id) !== key || (way !== 'old' && way !== 'own')) return;
    wait(2 * HOUR); grow(30); s.flags[`outing:heard:new_${key}`] = way;
    bond(id, way === 'old' ? 8 : 12);
    if (way === 'old' && key !== 'bramble') fx(key === 'wren' ? { op: 'potion', id: 'healing_draught', qty: 1 } : { op: 'gold', amount: 20 });
  };
  /** a complication: its own result, then the job goes on as it would have */
  const twistStep = (key: string, pick?: string) => {
    const t = TWISTS.find(x => x.key === key), w = t?.ways[Number(pick)]; if (!t || !w) return;
    const [job, what] = key.split('_'), now = read(s);
    const npc = job === 'round' ? now.round.to : undefined;
    const open = job === 'round' ? !!npc && SHORT[npc] === what && !now.round.given : job === 'pick' ? now.basket.want === what && !now.basket.got : now.grown.work.stage === 1;
    if (!open) return;
    settle(s, key, w);
    if (w.hours) wait(w.hours * HOUR);
    if (w.gold) fx({ op: 'gold', amount: Math.max(w.gold, -s.gold) });
    for (const [who, amount] of Object.entries(w.rel ?? {})) if (here(s, who)) bond(who, amount);
    if (w.draught) fx({ op: 'potion', id: 'healing_draught', qty: 1 });
    if (w.flag) s.flags[w.flag] = true;
    if (w.hint && !now.hints.includes(w.hint)) update(s, u => { u.hints.push(w.hint!); });
    take(s, job === 'round' ? 'round.give' : job === 'pick' ? 'basket.pick' : 'work.do', ctx);
  };
  const pupilStep = (key: string, pick?: string) => {
    const p = pupilDue(s, read(s)).find(x => x.key === key); if (!p || (pick !== 'take' && pick !== 'more')) return;
    wait(2 * HOUR); grow(40); s.flags[`outing:heard:pupil_${key}`] = pick;
    const way = LESSONS.find(l => l.key === key)?.ways.find(w => w.id === p.way);
    if (pick === 'take') { fx({ op: 'gold', amount: 45 }); bond(p.npc, 4); }
    else { if (way) learn([way.practice, 40], 'discovery'); bond(p.npc, 10); }
  };
  const retireStep = (way?: string) => {
    const side = retireDue(s, read(s));
    const ways = { trusted: ['chair', 'keys'], plain: ['help', 'wish'], cool: ['side', 'on'] };
    if (!side || !way || !ways[side].includes(way)) return;
    wait(way === 'help' ? 6 * HOUR : HOUR); s.flags['outing:heard:retire'] = way;
    if (way === 'chair') { grow(40); bond(HOLLIS_ID, 8); s.flags['outing:heard:chair'] = true; }
    else if (way === 'keys') fx({ op: 'gold', amount: 60 });
    else if (way === 'help') { grow(30); bond(HOLLIS_ID, 10); }
    else if (way === 'side') { s.flags[mendFlag('hollis')] = 'amends'; bond(HOLLIS_ID, 20); }
  };
  /** a case brought to a settled adult: once each, one a season */
  const caseStep = (id: string, pick?: string) => {
    const c = caseDue(s, o); if (!c || c.id !== id) return;
    const x = c.choices.find(v => v.id === pick); if (!x) return;
    wait(HOUR); grow(s.flags['outing:heard:chair'] ? 60 : 45);   // more is brought to the second chair
    if (x.gold) fx({ op: 'gold', amount: Math.max(x.gold, -s.gold) });   // a light purse pays what it holds
    for (const [npc, amount] of Object.entries(x.rel ?? {})) if (here(s, npc)) bond(npc, amount);
    update(s, u => { u.roles = { ...u.roles, cases: { ...u.roles?.cases, [id]: x.id }, at: s.clock.turn }; });
  };
  /** a public work: the plan, the building a season later, the opening after that. What is built stays built. */
  const workStep = (id: string, pick?: string) => {
    const d = workDue(s, o); if (!d?.ready || d.work.id !== id) return;
    const set = (work: NonNullable<OutingState['roles']>['work']) => update(s, u => { u.roles = { ...u.roles, cases: u.roles?.cases ?? {}, work }; });
    if (d.stage === 'plan') { if (!d.work.plan.some(p => p[0] === pick)) return; wait(HOUR); grow(40); set({ id, plan: pick!, at: s.clock.turn }); return; }
    const st = o.roles!.work!;
    if (d.stage === 'build') {
      if (!HOW.some(h => h[0] === pick)) return;
      // two who have let you in turn out to help: half the price, half the hours
      const help = backers(s), backed = help.length >= 2, price = backed ? HOW_COIN / 2 : HOW_COIN;
      if (backed && (pick === 'coin' ? s.gold >= price : pick === 'hands')) ctx.notes.push(`${help.slice(0, 2).map(t => s.npcs[t.npc].name).join(' and ')} turn out to help`);
      if (pick === 'coin') { if (s.gold < price) return; fx({ op: 'gold', amount: -price }); grow(40); }
      else if (pick === 'hands') { wait((backed ? 3 : 6) * HOUR); grow(90); learn([PRACTICE.work.plank[0], 40], 'once'); }
      else { for (const npc of [HOLLIS, ODO, WREN, BRAMBLE]) if (here(s, npc)) bond(npc, 2); grow(60); }
      set({ ...st, how: pick!, at: s.clock.turn }); return;
    }
    if (pick !== 'words' && pick !== 'child') return;
    wait(2 * HOUR); grow(120);
    if (pick === 'words') { for (const npc of [HOLLIS, ODO]) if (here(s, npc)) bond(npc, 5); } else for (const npc of [WREN, BRAMBLE]) if (here(s, npc)) bond(npc, 5);
    s.flags[`outing:work:${id}`] = st.plan; s.flags[`scenery:work_${id}_${st.plan}`] = true;
    update(s, u => { u.roles = { cases: u.roles?.cases ?? {}, ...(u.roles?.at !== undefined ? { at: u.roles.at } : {}), built: s.clock.turn }; });
  };
  /** what someone made of the finds they were given: once each */
  const shelfStep = (who: string) => {
    const v = SHELF[who as Who]; if (!v || shelfDue(o, v.npc) !== who || !here(s, v.npc)) return;
    wait(HOUR); bond(v.npc, 8); xp(40); grow(40);
    if (who === 'wren') fx({ op: 'ingredient', id: 'silverleaf', qty: 3 });
    else if (who === 'bramble') fx({ op: 'potion', id: 'healing_draught', qty: 1 });
    else fx({ op: 'gold', amount: who === 'odo' ? 12 : 8 });
    learn([({ odo: 'smithing', wren: 'alchemy', bramble: 'bond', hollis: 'research' } as const)[who as Who], 40], 'once');
    update(s, u => { u.wild = { got: u.wild?.got ?? {}, shown: [...(u.wild?.shown ?? []), who] }; });
  };
  /** a matter that comes back: only the one in front, only a choice open to this hero, once */
  const sitStep = (id: string, pick?: string) => {
    const found = beatById(id); if (!found || o.sit?.cur !== id || o.sit.done[id]) return;
    const c = found.beat.choices.find(x => x.id === pick); if (!c || !gate(s, o, c.if)) return;
    wait(HOUR);
    if (c.gold) fx({ op: 'gold', amount: Math.max(c.gold, -s.gold) });
    if (c.leaves) fx({ op: 'ingredient', id: 'silverleaf', qty: c.leaves });
    if (c.pearl) fx({ op: 'item', id: 'pearl', qty: 1 });
    for (const [key, amount] of Object.entries(c.rel ?? {})) { const npc = tellerNpc(s, key); if (here(s, npc)) bond(npc, amount); }
    grow(found.n === 2 ? 80 : 30);
    if (found.n === 2) s.flags[`outing:sit:${found.thread.key}`] = c.id;
    update(s, u => { u.sit = { done: { ...u.sit?.done, [id]: { pick: c.id, at: s.clock.turn } }, last: s.clock.turn }; });
    showSit(s);
  };
  /** a yearly custom: only when due, once */
  const customStep = (key: string, pick?: string) => {
    const u = customBy(key); if (!u || !customScene(s, o, u)) return;
    const st = o.custom?.[key], n = st?.n ?? 0;
    if (st && n >= HAND_ON_AT && !st.end) {
      if (pick !== 'give' && pick !== 'keep') return;
      wait(HOUR); grow(40); if (pick === 'give' && here(s, u.who)) bond(u.who, 4);
      s.flags[`outing:heard:${key}`] = s.clock.turn;   // last year's remark is not made again
      update(s, x => { x.custom = { ...x.custom, [key]: { ...st, at: s.clock.turn, end: pick === 'give' ? 'given' : 'kept' } }; });
      showSit(s); return;
    }
    const c = u.years[yearOf(n)].choices.find(x => x.id === pick); if (!c) return;
    // what the bridge is given stays to be seen
    // and a word said in passing, once, so there is a reason to go and look
    if (key === 'bridge' && c.id === 'boards') { if (!s.flags['scenery:bridge_mended']) log(s, 'Someone mentions that one of the old boards turned over when the pegs went in, and there is something cut on the underside.', 'info'); s.flags['scenery:bridge_mended'] = true; }
    if (key === 'bridge' && c.id === 'lamps') { if (!s.flags['scenery:custom_bridge_lamps'] && here(s, WREN)) log(s, '“If those are staying up,” says Wren, “you want to see who turns up to them once it is dusk.”', 'info'); s.flags['scenery:custom_bridge_lamps'] = true; }
    wait(HOUR); grow(30); const who = pleased(u, c.id); if (here(s, who)) bond(who, c.rel);
    update(s, x => { x.custom = { ...x.custom, [key]: { n: n + 1, at: s.clock.turn, pick: c.id, ...(st?.end ? { end: st.end } : {}) } }; });
    showSit(s);
  };
  /** the one question a settled person has: once */
  const folkStep = (key: string, pick?: string) => {
    const f = FOLK.find(x => x.key === key), c = f?.ask.choices.find(x => x.id === pick), id = s.flags[`folk:${key}`];
    if (!f || !c || typeof id !== 'string' || !folkAsking(s, f)) return;
    wait(HOUR); grow(40); s.flags[`folk:${key}:said`] = c.id;
    if (here(s, id)) bond(id, 4);
    if (here(s, c.also[0])) bond(c.also[0], c.also[1]);
  };
  /** a lesson: only the one that is due; the first choice of all picks the way, and the other is closed to this hero */
  const lessonStep = (key: string, pick?: string) => {
    const f = FOLK.find(x => x.key === key), id = s.flags[`folk:${key}`]; if (!f || typeof id !== 'string') return;
    const due = lessonDue(s, o, f), t = LESSONS.find(x => x.key === key); if (!due || !t) return;
    const st = o.train?.[key], way = t.ways.find(w => w.id === (st?.way ?? pick)); if (!way) return;
    if (st && !(st.n === 1 ? way.second : way.third).choices.some(c => c[0] === pick)) return;
    const n = (st?.n ?? 0) + 1;
    wait(HOUR * 3); if (here(s, id)) bond(id, 3);
    learn([way.practice, [20, 30, 40][n - 1]], 'once'); grow(50);
    update(s, u => { u.train = { ...u.train, [key]: { n, way: way.id, at: s.clock.turn } }; });
  };
  const townStep = (what: string, id?: string) => {
    if (what === 'take') {
      const j = townJob(s, o);
      if (!o.town.cur && o.town.done !== s.clock.turn && j.id === id && here(s, j.giver)) update(s, u => { u.town.cur = j.id; });
      return;
    }
    const j = TOWN_JOBS.find(x => x.id === o.town.cur); if (!j || (what !== 'pay' && what !== 'give' && what !== 'third')) return;
    if (what === 'third' && !THIRD[j.id] && (!MENDS.includes(j.id) || o.town.mended?.includes(j.id))) return;
    wait(what === 'third' && MENDS.includes(j.id) ? 6 * HOUR : HOUR);
    const who = SHORT[j.giver] ?? 'odo';
    if (what === 'pay') fx({ op: 'gold', amount: Math.round((child ? TOWN_PAY.child : TOWN_PAY.grown) * (holds(s, who as Perk) ? 1.5 : 1) * (o.town.mended?.includes(j.id) ? 2 : 1)) });   // a friend of the town is paid like one
    else if (what === 'third') {
      if (MENDS.includes(j.id)) { if (here(s, j.giver)) bond(j.giver, 4); update(s, u => { u.town.mended = [...new Set([...(u.town.mended ?? []), j.id])]; }); }
      else THIRD[j.id]!(j.giver);
    } else if (here(s, j.giver)) { warm(j.giver); warm(j.giver); fx({ op: 'potion', id: 'healing_draught', qty: 1 }); }   // kindness comes home: the reply says who sent it
    if (here(s, j.giver)) helped(j.giver);
    learn([j.system, PRACTICE.town * (what === 'third' && j.id === 'shearing' ? 2 : 1)]);
    const first = !o.town.seen.includes(j.id), seen = first ? [...o.town.seen, j.id] : o.town.seen;
    if (first) xp(15);
    grow(20);
    if (first && seen.length === ALMANAC_AT) {
      fx({ op: 'weapon', id: ALMANAC });
      if (child) s.flags['child_exception:smith_equip'] = s.flags['child_exception:smith_unequip'] = true;
    }
    update(s, u => { u.town = { seen, done: s.clock.turn, ...(u.town.mended ? { mended: u.town.mended } : {}) }; });
  };
  switch (step) {
    case 'draught':
      if (holds(s, 'wren') && o.regard.draught !== s.clock.turn) { fx({ op: 'potion', id: 'healing_draught', qty: 1 }); warm(WREN); update(s, u => { u.regard.draught = s.clock.turn; }); }
      return;
    case 'goats':
      if (holds(s, 'bramble') && o.regard.goats !== s.clock.turn) { wait(HOUR); warm(BRAMBLE); learn(PRACTICE.visit); grow(5); update(s, u => { u.regard.goats = s.clock.turn; }); }
      return;
    case 'round.take':
      { const next = roundFor(s, o); if (next && !carrying(s, o) && !paidThisSeason(s, o.round.paid)) update(s, u => { u.round.to = next; u.round.given = false; }); }
      return;
    case 'round.give':
      if (o.round.to && !o.round.given) { warm(o.round.to); helped(o.round.to); update(s, u => { u.round.given = true; }); }
      return;
    case 'round.pay': {
      if (!o.round.to || !o.round.given) return;
      fx({ op: 'gold', amount: (child ? ROUND_PAY.child : ROUND_PAY.grown) + (o.grown.ch.odo === 3 ? 1 : 0) + (o.wheel.end === 'bound' && o.wheel.step === 6 ? 2 : 0) });   // the second wheel pays, and so does one that runs true
      helped(ODO);
      if (o.round.n === 0) { bond(ODO, 3); xp(15); } else warm(ODO);
      learn(PRACTICE.round); grow(15);
      update(s, u => { u.round = { n: o.round.n + 1, paid: s.clock.turn }; });
      return;
    }
    case 'basket.take':
      if (!o.basket.want && !paidThisSeason(s, o.basket.paid)) update(s, u => { u.basket.want = herbFor(o); u.basket.got = false; });
      return;
    case 'basket.pick':
      if (o.basket.want && !o.basket.got) { wait(15); update(s, u => { u.basket.got = true; }); }
      return;
    case 'basket.give': {
      if (!o.basket.want || !o.basket.got) return;
      if (!child) fx({ op: 'ingredient', id: 'silverleaf', qty: o.grown.ch.wren === 3 ? 2 : 1 });
      if (o.basket.n === 0) { bond(WREN, 4); xp(15); fx({ op: 'potion', id: 'healing_draught', qty: 1 }); }
      else warm(WREN);
      helped(WREN);
      learn(PRACTICE.basket); grow(15);
      update(s, u => { u.basket = { n: o.basket.n + 1, paid: s.clock.turn }; });
      return;
    }
    case 'wander.start': if (o.wander.stage === 0) update(s, u => { u.wander.stage = 1; }); return;
    case 'wander.green': if (o.wander.stage === 1) update(s, u => { u.wander.green = true; }); return;
    case 'wander.bank': if (o.wander.stage === 1) update(s, u => { u.wander.bank = true; }); return;
    case 'wander.waited': case 'wander.coaxed':
      if (o.wander.stage !== 1) return;
      if (step === 'wander.waited') wait(HOUR);
      update(s, u => { u.wander.stage = 2; u.wander.how = step === 'wander.waited' ? 'waited' : 'coaxed'; });
      return;
    case 'wander.report':
      if (o.wander.stage !== 2) return;
      bond(BRAMBLE, o.wander.how === 'coaxed' ? 5 : 8); xp(25); helped(BRAMBLE);
      update(s, u => { u.wander.stage = 3; });
      return;
    case 'wander.visit':
      if (o.wander.stage === 3 && !paidThisSeason(s, o.wander.visited)) { warm(BRAMBLE); learn(PRACTICE.visit); grow(5); update(s, u => { u.wander.visited = s.clock.turn; }); }
      return;
    case 'box.odo': case 'box.hollis': case 'box.kept': {
      if (o.box || o.stones.length !== STONES.length) return;
      const who = step.slice(4) as 'odo' | 'hollis' | 'kept';
      if (who === 'kept' && child) return;
      if (who === 'odo') { bond(ODO, 10); fx({ op: 'gold', amount: child ? 2 : FINDER_SHARE }); }
      if (who === 'hollis') { bond(HOLLIS, 10); if (!child) fx({ op: 'gold', amount: FINDER_SHARE }); }
      if (who === 'kept') fx({ op: 'gold', amount: KEPT_SILVER });
      xp(30); learn(PRACTICE.box, 'once');
      update(s, u => { u.box = who; });
      return;
    }
    case 'box.talk': return;
    case 'box.own':                                                             // owning up later: the silver goes back, the friendship is earned
      if (o.box !== 'kept' || o.owned || s.gold < KEPT_SILVER) return;
      fx({ op: 'gold', amount: -KEPT_SILVER }); bond(ODO, 8); update(s, u => { u.owned = true; });
      return;
    case 'see.tell':
      if (o.told || o.seen.length !== SIGHTINGS.length) return;
      bond(BRAMBLE, 5); xp(30); learn(PRACTICE.sightings, 'once'); update(s, u => { u.told = true; });
      return;
    default: {
      const [verb, what, ending] = step.split('.');
      if (verb === 'road') roadStep(what, ending);
      if (verb === 'regard') regardStep(what);
      if (verb === 'wheel') wheelStep(what, ending);
      if (verb === 'town') townStep(what, ending);
      if (verb === 'den') denStep(what, ending);
      if (verb === 'tie') tieStep(what, ending);
      if (verb === 'otter') otterStep(what, ending);
      if (verb === 'henna') hennaStep(what, ending);
      if (verb === 'after') afterStep(what, ending);
      if (verb === 'sit') sitStep(what, ending);
      if (verb === 'wild') wildStep(what, ending);
      if (verb === 'shelf') shelfStep(what);
      if (verb === 'case') caseStep(what, ending);
      if (verb === 'bridge') bridgeStep(what, ending);
      if (verb === 'trust') trustStep(what, ending);
      if (verb === 'pupil') pupilStep(what, ending);
      if (verb === 'twist') twistStep(what, ending);
      if (verb === 'heir') heirStep(what, ending);
      if (verb === 'late') lateStep(what, ending);
      // the clerk and his book (thread.ts): three parts after the verb for the year after
      // an evening at the inn: children take a few coins and the experience, grown heroes the practice and the goods
      if (verb === 'inn') innStep(s, what, ending, { warm: npc => { if (s.npcs[npc]) bond(npc, 5); }, give: g => {
        if (g.gold) fx({ op: 'gold', amount: child ? Math.ceil(g.gold / 8) : g.gold });
        if (child) xp(10); else {
          if (g.potion) fx({ op: 'potion', id: 'healing_draught', qty: g.potion });
          if (g.silverleaf) fx({ op: 'ingredient', id: 'silverleaf', qty: g.silverleaf });
          if (g.pearl) fx({ op: 'item', id: 'pearl', qty: 1 });
          if (g.practice) learn(g.practice, 'once');
          grow(20);
        }
      } });
      // what training lets a grown hero see (eye.ts): practice each time, something to keep at the end of a trail
      if (verb === 'eye') eyeStep(s, what, ending, { find: (n, key, who) => {
        learn([key, [20, 35, 50][n - 1]], 'once'); grow([15, 30, 60][n - 1]);
        if (n === 2) fx(key === 'alchemy' ? { op: 'ingredient', id: 'silverleaf', qty: 3 } : { op: 'potion', id: 'healing_draught', qty: 1 });
        if (n === 3) { if (here(s, who)) bond(who, 10); fx({ op: 'gold', amount: 60 }); }
      } });
      // an afternoon with the child who stays behind (school.ts); what they bring back grown is a real thing
      if (verb === 'school') schoolStep(s, what, ending, { warm: npc => { if (s.npcs[npc]) bond(npc, 5); }, grow, gift: g => {
        if (g === 'potion') fx({ op: 'potion', id: 'healing_draught', qty: 3 });
        if (g === 'silverleaf') fx({ op: 'ingredient', id: 'silverleaf', qty: 3 });
        if (g === 'gold') fx({ op: 'gold', amount: 45 });
        if (g === 'pearl') fx({ op: 'item', id: 'pearl', qty: 1 });
        if (g === 'practice') learn(['research', 40], 'once');
      } });
      if (verb === 'say') remarkStep(s, what, npc => { if (here(s, npc)) warm(npc); });
      if (verb === 'thread') threadStep(s, what, ending, step.split('.')[3], { bond: (npc, by) => { if (here(s, npc)) bond(npc, by); }, grow, gold: n => { if (n) fx({ op: 'gold', amount: n }); }, note: line => ctx.notes.push(line) });
      if (verb === 'retire') retireStep(ending);
      if (verb === 'work') workStep(what, ending);
      if (verb === 'path') pathStep(what, ending);
      if (verb === 'custom') customStep(what, ending);
      if (verb === 'folk') folkStep(what, ending);
      if (verb === 'lesson') lessonStep(what, ending);
      // said once: remember which year's choice it answered
      if (verb === 'heard' && o.custom?.[what]) s.flags[`outing:heard:${what}`] = o.custom[what].at;
      if (verb === 'little') littleStep(what);
      if (verb === 'story') storyStep(what as StoryKey, ending);
      if (verb === 'chapter' || verb === 'find' || verb === 'work') grownStep(verb, what, ending);
      if (verb === 'stone' && STONES.some(x => x[0] === what) && !o.stones.includes(what)) { xp(5); update(s, u => { u.stones.push(what); }); }
      if (verb === 'see' && SIGHTINGS.some(x => x[0] === what) && !o.seen.includes(what)) { xp(10); update(s, u => { u.seen.push(what); }); }
      if (verb === 'hint' && SIGHTINGS.some(x => x[0] === what) && !o.hints.includes(what)) update(s, u => { u.hints.push(what); });
    }
  }
}
