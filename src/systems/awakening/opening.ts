/**
 * Opening creation (P1): a life at age ten, on the final evening of the year, with a generated guardian and a small deterministic cohort of peers.
 * Behind the `?opening=1` test entry only. Uses the ordinary `newRun` (so the main random stream is consumed exactly as `newRun({startAge: 10})` consumes it) and then
 * adjusts with DERIVED streams only. No save-format change: everything it adds is under `s.sys.awakening` and a few flags.
 */
import { find, newRun, rint, weighted, withDerivedRng, type MetaState, type NewRunOpts, type RunState } from '../../core';
import { generateNpc } from '../social/npcs';
import { ALLOWANCE_BY_CLASS, AWAKENING_AGE, CEREMONY_START_MINUTE_OF_LAST_SLOT, CEREMONY_SITE, OPENING_PEERS } from './constants';
import type { AwakeningState } from './index';

/** The actions a ten-year-old of an opening life may use besides the childhood actions: sleep, wait on the bench, buy and sell at a stall. */
export const OPENING_ALLOWED_ACTIONS = ['sleep', 'spatial_wait', 'merchant_buy', 'sell_to_merchant', 'opening_wait_awakening'] as const;
export const OPENING_SHORT_STEPS_FLAG = 'opening:short_steps';

export interface OpeningOpts { seed?: number | string; name?: string; race?: string; family?: string; startYear?: number; /** tests and development: fix the hero's birth season (0 spring .. 3 winter) instead of deriving it */ birthSeason?: 0 | 1 | 2 | 3 }

/** A believable household, chosen from a stream keyed by the seed alone (so it never touches the run's own stream): mostly ordinary families, few destitute, none noble. */
const HOUSEHOLDS: [string, number][] = [['destitute', 1], ['peasant', 3], ['commoner', 4], ['burgher', 2]];
function pickHousehold(seed: number | string | undefined): string {
  const holder = { rng: 0, seed: typeof seed === 'number' ? seed : hashSeed(String(seed ?? 'opening')) };
  return withDerivedRng(holder, 'opening:household', () => weighted(holder, HOUSEHOLDS, h => h[1])![0]);
}
const hashSeed = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h | 0; };

export function newOpeningRun(o: OpeningOpts = {}, meta?: MetaState): RunState {
  const opts: NewRunOpts = { mode: 'custom', seed: o.seed, name: o.name, race: o.race ?? 'human', family: o.family ?? pickHousehold(o.seed), startAge: AWAKENING_AGE, startYear: o.startYear };
  const s = newRun(opts, meta);   // draws from the main stream exactly like an ordinary age-ten life
  // the final evening of the year: winter, day 90, 18:00 (turn 3); nothing is replayed to get there
  s.clock.turn = 3; s.clock.slot = 3; s.clock.minute = CEREMONY_START_MINUTE_OF_LAST_SLOT;
  // the hero's birth season is deterministic: born in season b of the cohort year, so `ageSeasons` is 43 - b (40 to 43)
  const b = o.birthSeason ?? withDerivedRng(s, 'opening:hero:birth', () => rint(s, 0, 3));
  s.hero.ageSeasons = 43 - b;
  s.location = CEREMONY_SITE.location; if (!s.discovered.includes(s.location)) s.discovered.push(s.location);
    // the guardian: the parent the birth step generated, re-aged from a derived stream so a ten-year-old never gets an 18-year-old parent (the household record is the childhood system's `family` list)
  const household = ((s.sys.childhood as { family?: string[] } | undefined)?.family ?? []).filter(id => s.npcs[id]);
  for (const id of household) { const g = s.npcs[id]; g.location = s.location; const extra = withDerivedRng(s, `opening:guardian:${id}`, () => rint(s, 0, 22)); g.bornTurn = (s.clock.turn - s.hero.ageSeasons) - 4 * (18 + extra); g.young = false; }   // at least 18 years older than the hero
  // the cohort: peers born in the same year, each with a derived birth season
  const peers: string[] = [];
  for (let i = 0; i < OPENING_PEERS; i++) {
    const n = withDerivedRng(s, `opening:peer:${i}`, () => { const p = generateNpc(s, { location: s.location, young: true, age: AWAKENING_AGE }); const bs = rint(s, 0, 3); p.bornTurn = -40 + bs; p.young = true; return p; });
    peers.push(n.id);
  }
  // personal money is separate from household wealth (`birth()` set the family's money aside); an allowance fits the household, zero stays viable
  const cls = Math.max(0, Math.min(ALLOWANCE_BY_CLASS.length - 1, find('family', s.hero.family)?.socialClass ?? 2));
  s.gold = ALLOWANCE_BY_CLASS[cls];
  // the youth layer, for this life only: a few actions a child may use, and short steps instead of season-long ones
  for (const a of OPENING_ALLOWED_ACTIONS) s.flags[`child_exception:${a}`] = true;
  s.flags[OPENING_SHORT_STEPS_FLAG] = true; s.flags['opening:life'] = true;
  const st: AwakeningState = { v: 1, opening: true, household, peers, cohorts: {}, people: {} };
  s.sys.awakening = st;
  return s;
}
