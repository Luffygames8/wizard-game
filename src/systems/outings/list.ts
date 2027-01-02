/** The list the interface shows: only what the hero has come across, with the next thing to do. Pure. */
import { find, isOpeningLife, seasonName, type RunState } from '../../core';
import { ventureReady, BRAMBLE, ODO, paidThisSeason, ROUND_PAY, roundFor, carrying, SIGHTINGS, STONES, WREN, isChild } from './rules';
import { bringer, caseDue, workDue } from './roles';
import { trustDue } from './trust';
import { bringerOf, lateDue } from './late';
import { innRow } from './inn';
import { schoolRow } from './school';
import { eyeRow } from './eye';
import { threadRow } from './thread';
import { lying, WHEN, WHERE } from './wild';
import { WILD } from '../../data/outings/wild.table';
import { read, type OutingState } from './state';
import { MILES } from './road';
import { PRACTICE } from './practice';
import { denRow } from './den';
import { wheelRow } from './wheel';
import { townRow } from './town';
import { tieRows } from './ties';
import { otterRow } from './otter';
import { hennaRow } from './henna';
import { littleOpen } from './little';
import { customScene } from './custom';
import { FOLK } from '../../data/outings/folk.table';
import { folkAsking, folkStanding, lessonDue } from './folk';
import { CUSTOMS } from '../../data/outings/custom.table';
import { beatById, sitScene } from './sit';
import { lookScene } from './rules';
import { afterRow } from './after';
import { EARNED, holds, PERKS, PERK_FROM, PERK_GIVES, regardAsks } from './regard';
import { CHAPTERS, chapterStage, findOf, findOpen, isGrown, npcOf, WORK_PAY, workNow } from './grown';
import { stage, STORIES } from './stories';
import type { Opportunity } from './types';

const HERB_PLACE: Record<string, string> = { sage: 'Sage: the clearing behind the inn', yarrow: 'Yarrow: the south meadow', willow: 'Willow bark: the far bank, over the bridge' };
/** where each person is usually found; the row already shows their name */
const SPOT_OF: Record<string, string> = { hl_miller_odo: 'At his stall', hl_reeve_hollis: 'On the square', hl_herbalist_wren: 'In her garden', hl_tamer_bramble: 'On the green' };
const SPOT_NAMES: Record<string, string> = { marked_stone: 'The old ward ring', tracks_bank: 'The near bank of the river', stone_east: 'The far bank', yarrow_meadow: 'The south meadow', tracks_green: 'The green', bridge_shallows: 'The bridge', sage_clearing: 'Behind the inn', orchard_wall: 'Below the orchard',
  willow_bank: 'Over the bridge', hollow_log: 'The south meadow', mill_wall: 'Behind the mill', carved_tree: 'The old beech', stone_west: 'The west road', heron_reeds: 'The far bank', stone_north: 'The north road' };
const HOURS: Record<string, string> = { heron: 'early morning, on the far bank', frogs: 'evening, under the bridge', fireflies: 'night, below the orchard' };

export function opportunities(s: RunState): Opportunity[] {
  if (s.location !== 'millbrook' && !s.sys.outings) return [];
  const o = read(s); const out: Opportunity[] = [];
  const person = (id: string) => ({ id, name: s.npcs[id]?.name ?? find('npc', id)?.name ?? id });
  const add = (x: Omit<Opportunity, 'place' | 'person'>, npc?: string) => {
    const n = npc ? s.npcs[npc] : undefined;
    const gone = npc && (!n || !n.alive || n.location !== 'millbrook');
    // someone who is not here has nothing to offer: only what was already begun with them still shows
    if (gone && x.state === 'open') return;
    out.push({ place: 'millbrook', ...(npc ? { person: person(npc) } : {}), ...x, ...(gone && x.state !== 'done' ? { state: 'locked' as const, requirement: `${person(npc).name} is no longer in Millbrook` } : {}) });
  };
  const { round, basket, wander } = o;
  const late = lateDue(s); if (late) { const who = bringerOf(s, late)!; add({ id: 'late', kind: 'errand', title: late.title, reward: 'Your say in what lasts', where: SPOT_OF[who], state: 'open', hint: 'Hear it when you are ready' }, who); }
  for (const { tie, side } of trustDue(s, o)) add({ id: `trust_${tie.key}`, kind: 'errand', title: tie[side].title, where: SPOT_OF[tie.npc], state: 'open', hint: tie[side].label,
    reward: side === 'warm' ? 'Something kept for those they trust' : 'A chance to have it out' }, tie.npc);
  // a grown New Life character is told who has work, taken before or not: a planned childhood can pass without meeting any of it
  const openly = isGrown(s) && isOpeningLife(s);
  const next = carrying(s, o) ?? roundFor(s, o);
  if ((round.n || round.to || openly) && next) {
    const to = next, held = !!carrying(s, o);
    add({ id: 'round', kind: 'job', title: 'Odo’s rounds', reward: `${isChild(s) ? `${ROUND_PAY.child} gold and goodwill` : `${ROUND_PAY.grown} gold, goodwill${isOpeningLife(s) ? ' and exploration practice' : ''}`}, once a season`,
      where: held && !round.given ? `Take the parcel to ${person(to).name}` : 'At his stall',
      state: held ? 'active' : paidThisSeason(s, round.paid) ? 'waiting' : 'open',
      hint: held ? (round.given ? 'Tell Odo it is delivered' : `Carry it to ${person(to).name}`) : paidThisSeason(s, round.paid) ? 'Nothing more to carry this season' : 'Ask Odo for something to carry' }, ODO);
  }
  if (basket.n || basket.want || openly) {
    add({ id: 'basket', kind: 'gathering', title: 'Wren’s basket', reward: isChild(s) ? 'Wren’s goodwill, once a season' : `Silverleaf${isOpeningLife(s) ? ', alchemy practice' : ''} and goodwill, once a season`,
      where: basket.want && !basket.got ? HERB_PLACE[basket.want] : 'In her garden',
      state: basket.want ? 'active' : paidThisSeason(s, basket.paid) ? 'waiting' : 'open',
      hint: basket.want ? (basket.got ? 'Take the herbs to Wren' : 'Find the herb and cut it') : paidThisSeason(s, basket.paid) ? 'Her basket is full for this season' : 'Offer to gather for her' }, WREN);
  }
  if (openly && !wander.stage) add({ id: 'wanderer', kind: 'errand', title: 'Bramble is looking for someone', reward: 'Bramble’s trust', where: SPOT_OF[BRAMBLE], state: 'open', hint: 'Ask him who' }, BRAMBLE);
  if (wander.stage > 0) {
    add({ id: 'wanderer', kind: 'errand', title: 'The kid with one white ear', reward: 'Bramble’s trust',
      where: wander.stage === 1 ? (wander.bank ? 'The trees behind the inn' : wander.green ? 'The near bank of the river' : 'The edge of the green') : 'The south meadow',
      state: wander.stage === 3 ? 'done' : 'active',
      hint: wander.stage === 1 ? 'Follow her tracks' : wander.stage === 2 ? 'Tell Bramble she is home' : wander.how === 'coaxed' ? 'She likes a visit at the hollow log' : 'Burdock is home' }, BRAMBLE);
  }
  if (o.stones.length || o.box) {
    const left = STONES.length - o.stones.length;
    add({ id: 'stones', kind: 'mystery', title: 'The millers’ stones', reward: 'Whatever the millers hid',
      where: o.box ? 'The mill wall' : left ? 'Old stones beside the roads and across the river, and an old tree' : 'The back of the mill, by the water',
      state: o.box ? 'done' : 'active',
      hint: o.box ? (o.box === 'odo' ? 'Odo has the tally box' : o.box === 'hollis' ? 'The tallies are in the town book' : 'You kept the silver') : left ? `${o.stones.length} of ${STONES.length} lines read` : 'The wall remembers: look behind the mill' });
  }
  if (o.seen.length || o.hints.length) {
    const next = SIGHTINGS.find(x => !o.seen.includes(x[0]) && o.hints.includes(x[0]));
    add({ id: 'sightings', kind: 'sighting', title: 'Who else lives here', reward: 'Something to tell Bramble',
      where: next ? `Try ${HOURS[next[0]]}` : o.seen.length === SIGHTINGS.length ? 'The south meadow' : 'Quiet places, at different hours',
      state: o.told ? 'done' : 'active',
      hint: o.told ? 'You know this town’s other residents' : `${o.seen.length} of ${SIGHTINGS.length} seen` }, o.seen.length === SIGHTINGS.length ? BRAMBLE : undefined);
  }
  for (const t of STORIES) {
    const at = stage(o, t.key); if (!at) continue;
    add({ id: `story_${t.key}`, kind: 'errand', title: t.title, reward: 'Something of theirs to keep',
      where: at === 1 ? t.place : at === 2 ? SPOT_OF[t.npc] : 'Done', state: at === 3 ? 'done' : 'active',
      hint: at === 1 ? t.there : at === 2 ? `Tell ${person(t.npc).name} what you found` : 'You have their keepsake' }, t.npc);
  }
  for (const c of CHAPTERS) {
    const at = chapterStage(o, c.key), npc = npcOf(c.key);
    if (!at) {   // a finished childhood story points the grown hero back to its person
      if (isGrown(s) && o.story[c.key] === 3) add({ id: `chapter_${c.key}`, kind: 'errand', title: c.title, reward: 'Friendship, and something for your trouble',
        where: SPOT_OF[npc], state: 'open', hint: `Call on ${person(npc).name}` }, npc);
      continue;
    }
    add({ id: `chapter_${c.key}`, kind: 'errand', title: c.title, reward: 'Friendship, and something for your trouble',
      where: at === 1 ? c.place : at === 2 ? SPOT_OF[npc] : 'Done', state: at === 3 ? 'done' : 'active',
      hint: at === 1 ? c.there : at === 2 ? `Tell ${person(npc).name} what you found` : 'Settled between you' }, npc);
  }
  // the Reeve's work is posted openly to grown New Life characters and to anyone who has done something for the town
  if (isGrown(s) && (isOpeningLife(s) || s.sys.outings)) {
    const w = o.grown.work, job = workNow(o), hollis = 'hl_reeve_hollis';
    add({ id: 'work', kind: 'job', title: 'Town work', reward: `${WORK_PAY} gold or more${isOpeningLife(s) ? ` and ${find('powerSystem', PRACTICE.work[job.id as keyof typeof PRACTICE.work][0])?.name ?? 'skill'} practice` : ''}, once a season`,
      where: w.stage === 1 ? job.place : 'On the square',
      state: w.stage ? 'active' : w.paid === s.clock.turn ? 'waiting' : 'open',
      hint: w.stage === 1 ? job.there : w.stage === 2 ? 'Report to the Reeve' : w.paid === s.clock.turn ? 'Nothing more this season' : 'Ask the Reeve for work' }, hollis);
    const f = findOf(s, o);
    if (f && findOpen(s, o)) {
      const found = o.grown.find;
      add({ id: 'find', kind: 'mystery', title: found ? f.title : 'Something your eye would catch', reward: 'Something to wear',
        where: found?.done ? 'Done' : found ? f.places[1] : f.places[0], state: found?.done ? 'done' : found ? 'active' : 'open',
        hint: found?.done ? 'You have what was left there' : found ? 'Follow it up' : 'Take a closer look' });
    }
  }
  const den = denRow(s, o);
  if (den) {
    const little = littleOpen(s, o), at = { map: 'millbrook', mark: 'den' };
    add(little ? { ...den, state: 'open', where: 'Under the willow', hint: 'The little one has a problem', lead: 'The little one at your old den has a problem', at }
      : { ...den, ...(o.den.step === 6 && o.den.let && !o.den.little ? { later: 'The little one may want you in a season or two' } : {}) });
  }
  if (PERKS.some(k => holds(s, k) || EARNED[k](o))) {
    const held = PERKS.filter(k => holds(s, k)), waiting = Object.values(PERK_FROM).find(npc => regardAsks(s, o, npc).some(a => a.id.startsWith('regard_')));
    add({ id: 'regard', kind: 'errand', title: 'How Millbrook sees you', reward: held.length ? held.map(k => PERK_GIVES[k]).join(', ') : 'Something from the people you helped',
      where: waiting ? SPOT_OF[waiting] : 'Around town', state: holds(s, 'own') ? 'done' : waiting ? 'open' : 'active',
      hint: waiting ? `${person(waiting).name} wants a word` : holds(s, 'own') ? 'You are one of the town’s own' : 'They are still making up their minds' });
  }
  const eye = eyeRow(s); if (eye) add(eye);
  const school = schoolRow(s); if (school) add(school);
  const inn = innRow(s); if (inn) add(inn);
  const thread = threadRow(s); if (thread) add(thread);
  const wheel = wheelRow(s, o); if (wheel) add(wheel, wheel.where === 'At his stall' ? 'hl_miller_odo' : undefined);
  const job = townRow(s, o, spot => SPOT_NAMES[spot] ?? 'Around town'); if (job) add(job.row, job.npc);
  const wild = wildRow(s, o); if (wild) add(wild);
  const asked = caseDue(s, o), from = asked && bringer(s, asked.by);
  if (asked && from) add({ id: 'case', kind: 'errand', title: asked.title, reward: 'Your ruling', where: SPOT_OF[from] ?? 'Around town', state: 'open', hint: `${person(from).name} wants your ruling`, ...(s.location === 'millbrook' ? { lead: `${person(from).name} wants your ruling`, at: { npc: from } } : {}) }, from);
  const work = workDue(s, o), reeve = bringer(s, 'hl_reeve_hollis');
  if (work && reeve) add({ id: 'works', kind: 'job', title: work.work.title, reward: 'Something that stays', where: SPOT_OF[reeve] ?? 'Around town', state: work.ready ? 'open' : 'active', hint: work.ready ? `${person(reeve).name} is waiting on you` : 'Wait for the season to turn', ...(work.ready && s.location === 'millbrook' ? { lead: `About ${work.work.title.toLowerCase()}`, at: { npc: reeve } } : {}) }, reeve);
  const pool = otterRow(s, o); if (pool) add(pool.row, pool.npc);
  // a matter of the town's: led to only when going there would really open it (something in hand at the same spot comes first)
  const matter = o.sit?.cur ? beatById(o.sit.cur)?.beat : undefined;
  if (matter && sitScene(s, o)) {
    const line = isGrown(s) ? matter.grownLead ?? matter.lead : matter.lead;
    const opens = lookScene(s, matter.mark) === sitScene(s, o), map = matter.map ?? 'millbrook';
    out.unshift({ place: 'millbrook', id: 'sit', kind: 'mystery', title: matter.title, reward: 'Your say in it', where: SPOT_NAMES[matter.mark] ?? (map === 'millbrook_road' ? 'The waystation on the east road' : 'Around town'), state: 'open', hint: line,
      ...(opens && s.location === 'millbrook' ? { lead: line, at: { map, mark: matter.mark } } : {}) });
  }
  for (const u of CUSTOMS) {
    const scene = customScene(s, o, u); if (!scene) continue;
    const opens = lookScene(s, u.mark) === scene;
    out.unshift({ place: 'millbrook', id: `custom_${u.key}`, kind: 'mystery', title: u.title, reward: 'Goodwill, once a year', where: SPOT_NAMES[u.mark] ?? (u.map === 'millbrook_road' ? 'The waystation on the east road' : 'Around town'), state: 'open', hint: u.lead,
      ...(opens && s.location === 'millbrook' ? { lead: u.lead, at: { map: u.map ?? 'millbrook', mark: u.mark } } : {}) });
  }
  // someone who stayed has something for this hero: led to only while they are out and about
  const standing = new Set(folkStanding(s).map(w => w.id));
  for (const f of FOLK) {
    const id = s.flags[`folk:${f.key}`]; if (typeof id !== 'string' || !s.npcs[id]?.alive) continue;
    const due = lessonDue(s, o, f), asking = standing.has(id) && folkAsking(s, f);
    if (!due && !asking) continue;
    const lead = asking ? `${f.name} wants to ask you something` : due!.lead, out_ = standing.has(id) && s.location === 'millbrook';
    out.unshift({ place: 'millbrook', id: `folk_${f.key}`, kind: 'job', title: asking ? f.ask.title : due!.title, reward: asking ? 'Your say in it' : 'Practice and goodwill', where: `${f.name}, by day`, state: 'open', hint: lead,
      person: { id, name: f.name }, ...(out_ ? { lead, at: { npc: id } } : {}) });
  }
  const follows = afterRow(s, o); if (follows) out.unshift({ place: 'millbrook', ...follows });   // what follows from the hero's own choices leads the list
  for (const t of tieRows(o, isChild(s), ventureReady(s, o), s.clock.turn, npc => SPOT_OF[npc])) add(t.row, t.npc);
  const road = o.road;
  if (road.miles.length) add({ id: 'road_miles', kind: 'mystery', title: 'What the milestones say', reward: 'Whatever was left behind',
    where: road.cache ? 'Done' : road.miles.length === MILES.length ? 'The waystation on the east road' : 'Along the east road',
    state: road.cache ? 'done' : 'active', hint: road.cache ? 'You have what was left' : road.miles.length === MILES.length ? 'Look where travellers sleep' : `${road.miles.length} of ${MILES.length} stones read` });
  const henna = hennaRow(s, o); if (henna) add(henna);
  else if (road.cart) add({ id: 'road_cart', kind: road.cart === 3 ? 'gathering' : 'errand', title: road.cart === 3 ? 'Left at the waystation' : 'A cart down', reward: road.cart === 3 ? 'A small something, once a season' : 'Coin, and a carter’s goodwill',
    where: road.cart === 1 ? 'The ford on the east road' : road.cart === 2 ? 'The cart on the east road' : 'The waystation on the east road',
    state: road.cart < 3 ? 'active' : road.gift === s.clock.turn ? 'waiting' : 'open',
    hint: road.cart === 1 ? 'Find a flat stone' : road.cart === 2 ? 'Wedge the wheel' : road.gift === s.clock.turn ? 'Nothing more this season' : 'Look on the hearth' });
  return out;
}

/** Seasonal finds: a word about one lying somewhere now. No marker: the going and looking is the point. */
function wildRow(s: RunState, o: OutingState): Omit<Opportunity, 'person'> | undefined {
  const got = Object.keys(o.wild?.got ?? {}).length;
  if (!isOpeningLife(s) || (!got && !Object.keys(s.flags).some(k => k.startsWith('outing:helped:')))) return undefined;
  const now = WILD.find(w => lying(s, o, w)), later = WILD.find(w => !o.wild?.got[w.id] && w.season === seasonName(s));
  return { place: 'millbrook', id: 'wild', kind: 'mystery', title: 'Things the seasons leave', reward: `${got} of ${WILD.length} found`, where: now ? WHERE[now.mark] : 'Around town',
    state: got === WILD.length ? 'done' : now ? 'open' : 'active',
    hint: got === WILD.length ? 'You have turned up every one' : now ? `Something ${WHERE[now.mark]}` : later ? `Something ${WHERE[later.mark]}, ${WHEN[later.time!]}` : 'Nothing more this season' };
}
