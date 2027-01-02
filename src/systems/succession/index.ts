/**
 * Roadmap Phase 11: victory continuation and succession.
 *
 * - A win is *secured* by core `endRun` (RunState.victory) instead of ending the life. While the choice is open the
 *   `victory` mode allows only the two actions here: end the story now, or live on. Either way the win is kept, and
 *   Legacy is awarded once, when the life truly ends (core `finishRun`, credited once by `recordRun`).
 * - Succession: when a life ends, a grown apprentice may take up the work in the same world (`succeed`). They keep
 *   their own name, age, race, skills and traits; they inherit the institution, the businesses, the carried estate
 *   (unique items included: uniques stay where they are), half the gold and part of the mentor's standing. The
 *   mentor's ranks, level, attributes, Marks and personal story do not pass on.
 */
import {
  registerAction, registerMode, finishRun, newRun, find, openTrack, tracks, npcAge, log, DISCIPLINE_OF,
  type RunState, type MetaState, type NpcRuntime,
} from '../../core';
import { SUCCESSION_MIN_AGE } from '../../core/run';
import type { Trait } from '../../core/character';

const O = 'succession';

/** Share of the mentor's gold, standing (meters) and relationships the successor inherits. */
export const GOLD_SHARE = 0.5;
export const STANDING_SHARE = 0.5;
/** System state that belongs to the world (or to the institution) and passes to a successor; the rest is personal. */
export const WORLD_SYS = ['social', 'business', 'merchants', 'uniques', 'dungeons', 'loot'];
/** Flags that describe the dead mentor's own person, not the world. */
export const PERSONAL_FLAGS = ['debt:seen', 'debt:warned', 'plan:held', 'custodian', 'villain', 'heir_of', 'heir_school', 'random_mode', 'legend_completed', 'calamity_averted', 'legend_done:chain_lich', 'legend_done:chain_void', 'legend_done:chain_dragon', 'legend_done:chain_plague'];

/**
 * Schooling is the dead mentor's own. A successor keeps the knowledge of it (`family:…`), never the qualification itself: no degree, capstone, dismissal or
 * withdrawal of someone else's counts as theirs.
 */
export const PERSONAL_SCHOOLING = /^(graduated|capstone|expelled|dropout|misconduct|sponsor|recommendation|restricted_library)(:|$)|^graduation_rank$/;

/** Titles, permissions and things done that were the dead mentor's own. A successor earns their own or goes without. */
export const PERSONAL_DEEDS = /^(guild_leader|guild_trial|guild_trial_failed|guild_expelled|studied|tome_tries|vouch)(:|$)|^magic:(mentor|access|cap):|^(vouched|great_deed|tamed_primordial)$/;

/** Living, grown apprentices of the hero who could take up the work, best first. */
export function successors(s: RunState): NpcRuntime[] {
  return Object.values(s.npcs)
    .filter(n => n.alive && n.mentor === 'hero' && !n.young && npcAge(s, n) >= SUCCESSION_MIN_AGE)
    .sort((a, b) => best(b) - best(a));
}
const best = (n: NpcRuntime) => Math.max(0, ...Object.values(n.skills));

/**
 * Start the next life as `npcId`, an apprentice of the ended life `prev`, in the same world. Returns a new RunState
 * (a new run id, so the successor's Legacy is credited separately); `prev` is not changed.
 */
export function succeed(prev: RunState, npcId: string, meta?: MetaState): RunState {
  if (prev.status !== 'ended') throw new Error('The life has not ended');
  const n = prev.npcs[npcId];
  if (!n || !successors(prev).some(x => x.id === npcId)) throw new Error('They cannot succeed you');
  const old: RunState = structuredClone(prev);
  const cls = n.class && find('class', n.class) ? n.class : prev.hero.class;
  const race = find('race', n.race) ? n.race : prev.hero.race;
  const age = npcAge(old, n);
  // a fresh adult of their own race and calling: their own attributes, resources and starting kit
  const s = newRun({ mode: 'custom', class: cls || undefined, noCalling: !cls, race, name: n.name, seed: `${prev.seed}:succession:${npcId}`, startAge: age, startYear: prev.clock.startYear }, meta);
  s.runId = `${prev.runId}~${npcId}`;
  s.hero.ageSeasons = age * 4;
  s.hero.birthplace = n.location;

  // ---- the world carries on: calendar, map, people, unique items, institution and businesses
  s.clock = { ...old.clock, slot: 0, minute: 0 };
  s.flags = { ...old.flags, ...Object.fromEntries(Object.entries(s.flags).filter(([k]) => k.startsWith('unlock:'))) };
  for (const k of PERSONAL_FLAGS) delete s.flags[k];
  for (const k of Object.keys(s.flags)) if (PERSONAL_SCHOOLING.test(k)) { s.flags[`family:${k}`] = s.flags[k]; delete s.flags[k]; }
  for (const k of Object.keys(s.flags)) if (PERSONAL_DEEDS.test(k)) delete s.flags[k];
  // local help and stories (systems/outings) were given to the mentor; townspeople must not thank or tease the successor for them
  // the same holds for the lasting perks the town gave the mentor (`town:`): prices, a bed and a place among its own are not inherited (D21)
  for (const k of Object.keys(s.flags)) if (/^(outing:(story|chapter|helped|heard)|town):/.test(k) && !k.startsWith("town:pupil:")) delete s.flags[k];   // a town child being taught stays a child of the town
  // the map keeps showing only what is carried below (the otters); the mentor's den flag and waystation go with the progress that made them
  for (const k of Object.keys(s.flags)) if (/^(temper:|scenery:(den_flag|waystation_|matter_|story_|glint_))/.test(k)) delete s.flags[k];
  s.flags.life_from = old.clock.turn;
  s.flags.successor_of = prev.hero.name;
  s.flags.succession = Number(old.flags.succession ?? 0) + 1;
  s.discovered = [...new Set([...old.discovered, ...s.discovered])];
  s.location = n.location;
  s.chains = old.chains; s.seen = old.seen; s.scheduled = old.scheduled;
  s.ascension = old.ascension; s.nextId = old.nextId;
  for (const k of WORLD_SYS) if (old.sys[k] !== undefined) s.sys[k] = old.sys[k];
  // local finds (systems/outings): what was done with the millers' box, how the mill wheel was settled and where the otters went are part of the world; errands, sightings
  // and trails still being followed are the mentor's own
  const found = old.sys.outings as { box?: string; owned?: boolean; wheel?: { step?: number; end?: string }; otter?: { step?: number; pick?: string }; after?: { done?: Record<string, string> } } | undefined;
  const wheel = (found?.wheel?.step ?? 0) >= 5 ? found?.wheel?.end : undefined;
  const otter = (found?.otter?.step ?? 0) >= 2 ? found?.otter?.pick : undefined;
  // what came of things is settled too, and the mentor's otters and letter are never put to the successor
  const after: Record<string, string> = { ...found?.after?.done };
  if (otter) after[`river_${otter}`] ??= 'inherited';
  if (after.apprentice) after.letter ??= 'inherited';
  const came = Object.keys(after).length > 0;
  if (found?.box || wheel || otter || came) s.sys.outings = { v: 1, ...(found?.box ? { box: found.box, ...(found.owned ? { owned: true } : {}) } : {}), ...(wheel ? { wheel: { step: 6, end: wheel } } : {}), ...(otter ? { otter: { step: 3, pick: otter } } : {}), ...(came ? { after: { done: after } } : {}) };
  if (wheel) s.flags['outing:wheel'] = wheel;
  const dun = s.sys.dungeons as { delve?: unknown } | undefined;
  if (dun) delete dun.delve;

  // ---- people: the successor leaves the NPC list; the mentor's other students now look to them
  s.npcs = old.npcs; delete s.npcs[npcId];
  for (const x of Object.values(s.npcs)) { if (x.mentor === npcId) x.mentor = 'hero'; x.name = x.name.replace(/ \(your (parent|guardian)\)$/, ''); }   // the mentor's family is not the successor's
  const soc = s.sys.social as { appr?: Record<string, unknown>; companions?: string[] } | undefined;
  if (soc?.appr) delete soc.appr[npcId];
  if (soc) soc.companions = (soc.companions ?? []).filter(id => id !== npcId);
  s.relations = {};
  for (const [id, r] of Object.entries(old.relations)) {
    if (id === npcId) continue;
    s.relations[id] = { ...r, value: Math.trunc(r.value * STANDING_SHARE), loyalty: Math.trunc(r.loyalty * STANDING_SHARE), tags: r.tags.filter(t => !t.startsWith('romance')) };
  }

  // ---- part of the mentor's advantages: half the gold and standing, the carried estate
  s.gold += Math.floor(Math.max(0, old.gold) * GOLD_SHARE);
  for (const [k, v] of Object.entries(old.meters)) {
    if (typeof v === 'number') { if (s.meters[k] === undefined) continue; s.meters[k] = Math.round(((s.meters[k] as number) + v) / 2); }
    else s.meters[k] = Object.fromEntries(Object.entries(v).map(([kk, vv]) => [kk, Math.trunc(vv * STANDING_SHARE)]));
  }
  s.inventory = [...old.inventory, ...s.inventory];

  // ---- the successor's own identity: their skills (as ranks) and their innate traits
  for (const [key, rank] of Object.entries(n.skills)) {
    if (rank <= 0) continue;
    const sys = (old.sys.progress as Record<string, { system: string }> | undefined)?.[key]?.system;
    const t = openTrack(s, key, sys ?? DISCIPLINE_OF[key.split(':')[0]] ?? key.split(':')[0]);
    t.rank = Math.max(t.rank, rank);
  }
  const traits: Trait[] = (n.traits ?? []).map(id => ({ id, tier: find('innateTrait', id)?.tier ?? 1, awakened: false, believed: find('innateTrait', id)?.apparent ?? 'none' }));
  s.hero.char.traits = traits;

  log(s, `${prev.hero.name}'s story is over. ${n.name}, once their apprentice, takes up the work${instName(s) ? ` and the running of ${instName(s)}` : ''}.`, 'gold');
  return s;
}
const instName = (s: RunState) => (s.sys.social as { institution?: { name: string } } | undefined)?.institution?.name;

/** True once a ranked skill exists: used by tests and the UI to show the successor's own learning. */
export const successorRanks = (s: RunState) => Object.entries(tracks(s)).filter(([, t]) => t.rank > 0).map(([k, t]) => [k, t.rank] as const);

export function install() {
  registerMode({
    id: 'victory', name: 'Victory', priority: 100, active: s => !!s.victoryChoice,
    allows: (_s, a) => (a.category === 'victory' ? true : 'Your victory is secured: choose to end your story or to live on.'),
  });
  registerAction({
    id: 'victory_end', name: 'End your story here', category: 'victory', slots: 0,
    desc: 'Close this life as a legend. Legacy is awarded now, with the victory counted.',
    available: s => (s.victoryChoice ? true : 'hidden'),
    run: s => { finishRun(s); return { ok: true, msg: 'Your story ends in triumph.' }; },
  });
  registerAction({
    id: 'victory_continue', name: 'Live on', category: 'victory', slots: 0,
    desc: 'Keep living. The victory is kept whatever happens; Legacy is awarded when this life truly ends.',
    available: s => (s.victoryChoice ? true : 'hidden'),
    run: s => { s.victoryChoice = undefined; log(s, 'You live on, a legend among the living.', 'gold'); return { ok: true, msg: 'You live on.' }; },
  });
}
