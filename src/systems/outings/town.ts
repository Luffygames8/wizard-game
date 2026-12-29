/**
 * What Millbrook needs this season: one small job from one person, different each season and in turn over three years, for a child or a grown hero.
 * Once a season at most; one taken on stays until it is done; nothing is missed for good, since the year comes round. Words in src/data/outings/town.content.ts.
 */
import { seasonName, type RunState } from '../../core';
import type { OutingState } from './state';
import type { Opportunity } from './types';

export interface TownJob { id: string; season: string; giver: string; spot: string; system: string; title: string; ask: string }
export const TOWN_JOBS: readonly TownJob[] = [
  { id: "lambing", season: "spring", giver: "hl_tamer_bramble", spot: "tracks_green", system: "bond", title: "A lamb out", ask: "Ask about the early lamb" },
  { id: "floodwrack", season: "spring", giver: "hl_miller_odo", spot: "bridge_shallows", system: "research", title: "Flood wrack", ask: "Ask what the flood left" },
  { id: "seedbeds", season: "spring", giver: "hl_herbalist_wren", spot: "sage_clearing", system: "alchemy", title: "Seedlings", ask: "Offer to thin the seedlings" },
  { id: "fair", season: "summer", giver: "hl_reeve_hollis", spot: "orchard_wall", system: "exploration", title: "Fair lines", ask: "Ask what the fair needs" },
  { id: "drywell", season: "summer", giver: "hl_herbalist_wren", spot: "willow_bank", system: "alchemy", title: "Dry beds", ask: "Ask why the garden droops" },
  { id: "shearing", season: "summer", giver: "hl_tamer_bramble", spot: "hollow_log", system: "bond", title: "Clipping day", ask: "Offer to help with the clip" },
  { id: "harvest", season: "autumn", giver: "hl_miller_odo", spot: "mill_wall", system: "smithing", title: "Harvest at the mill", ask: "Ask about the harvest rush" },
  { id: "mushrooms", season: "autumn", giver: "hl_herbalist_wren", spot: "carved_tree", system: "alchemy", title: "Under the beech", ask: "Ask about the autumn basket" },
  { id: "boundary", season: "autumn", giver: "hl_reeve_hollis", spot: "stone_west", system: "research", title: "Autumn bounds", ask: "Offer to walk the boundary" },
  { id: "frost", season: "winter", giver: "hl_tamer_bramble", spot: "heron_reeds", system: "bond", title: "Hard frost", ask: "Ask after the old heron" },
  { id: "woodpile", season: "winter", giver: "hl_reeve_hollis", spot: "stone_north", system: "martial", title: "Cold houses", ask: "Ask who is short of wood" },
  { id: "icewheel", season: "winter", giver: "hl_miller_odo", spot: "bridge_shallows", system: "smithing", title: "Ice on the wheel", ask: "Ask why the wheel groans" },
];
/** the jobs whose third choice mends something for good: unpaid then, paid double every time after */
export const MENDS = ['drywell', 'icewheel'];
/** how many different ones make an almanac */
export const ALMANAC_AT = 8;
export const ALMANAC = 'keepsake_almanac';
export const TOWN_PAY = { child: 2, grown: 7 } as const;

/** The job in hand, or this season's. */
export function townJob(s: RunState, o: OutingState): TownJob {
  const held = TOWN_JOBS.find(j => j.id === o.town.cur); if (held) return held;
  const pool = TOWN_JOBS.filter(j => j.season === seasonName(s));
  return pool[Math.floor(s.clock.turn / 4) % pool.length];
}
/** Only once the hero has done the town a turn of some kind, so a first morning is not crowded. */
const known = (s: RunState) => !!s.sys.outings;
const free = (s: RunState, o: OutingState) => !o.town.cur && o.town.done !== s.clock.turn;

export function townAsk(s: RunState, o: OutingState, npc: string) {
  if (!known(s) || !free(s, o)) return undefined;
  const j = townJob(s, o);
  return j.giver === npc ? { id: 'town', label: j.ask, scene: `ou_town_${j.id}${o.town.seen.includes(j.id) ? '_again' : ''}` } : undefined;   // the year comes round; the words need not
}
export const townLook = (s: RunState, o: OutingState, spot: string) => (o.town.cur && townJob(s, o).spot === spot ? `ou_town_${o.town.cur}_do${o.town.mended?.includes(o.town.cur) ? '_mended' : ''}` : undefined);

export function townRow(s: RunState, o: OutingState, where: (spot: string) => string): { row: Omit<Opportunity, 'place'>; npc?: string } | undefined {
  if (!known(s)) return undefined;
  const j = townJob(s, o), held = !!o.town.cur, done = !held && o.town.done === s.clock.turn;
  // a finished season names nobody and no job: the next one is not announced early, and the one done may be from the season before
  if (done) return { row: { id: 'town_job', kind: 'job', title: 'This season in Millbrook', reward: o.town.seen.length < ALMANAC_AT ? `${o.town.seen.length} of ${ALMANAC_AT} for the almanac` : 'Almanac complete', where: 'Around the town', state: 'waiting', hint: 'Your turn is done. Something else will come up next season' } };
  return { npc: j.giver, row: { id: 'town_job', kind: 'job', title: held ? j.title : 'This season in Millbrook', reward: o.town.seen.length < ALMANAC_AT ? `Coin or goodwill; ${o.town.seen.length} of ${ALMANAC_AT} for the almanac` : 'Coin or goodwill; almanac complete',
    where: held ? where(j.spot) : 'Ask around the town', state: held ? 'active' : 'open',
    hint: held ? 'Go and see to it' : j.ask } };
}
