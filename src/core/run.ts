/**
 * Run lifecycle (§2, §3): creation (preset / custom / random), calamity roll, echoes, heirs; loss checks; run end + Legacy.
 */
import { ATTRS, CORE_RESOURCES, type Attr } from '../data/schemas';
import { all, find, get } from './db';
import { REG } from './registry';
import { chance, pick, rint, seedFromString, shuffle, weighted } from './rng';
import { log, type RunState, type RunResult, type NpcRuntime } from './state';
import { applyEffects, newCtx } from './effects';
import { initMeters, getMeter } from './meters';
import { newCharacter } from './character';
import { placeUniques } from './uniques';
import { isUnlocked, type MetaState, newMeta } from './meta';

export const CREATION_BUDGET = 10;      // custom-mode points (§2.1)
export const ATTR_POINT_COST = 1;       // per +1 attribute
export const MAX_ATTR_BUY = 3;          // per attribute in custom mode
export const RANDOM_LEGACY_BONUS = 0.15;
export const START_AGE_YEARS = 16;
export const LIMITED_RES = ['corruption', 'toxicity', 'stagnation'] as const; // start 0, lose/penalize at 100

export interface NewRunOpts {
  mode: 'preset' | 'custom' | 'random';
  seed?: number | string;
  name?: string;
  /** preset mode */
  preset?: string;
  /** custom mode (random mode ignores these) */
  class?: string; race?: string; lineage?: string; background?: string; family?: string; gift?: string; flaw?: string;
  attrBuy?: Partial<Record<Attr, number>>;
  ascension?: number;
  /** continue the family of a previous character (EchoRecord.runId) */
  heirOf?: string;
  startYear?: number;
}

const NAMES = ['Aldric', 'Brea', 'Corwin', 'Dara', 'Eamon', 'Fenna', 'Galen', 'Hesper', 'Ilsa', 'Joren', 'Kestrel', 'Lio', 'Maren', 'Nym', 'Orrin', 'Pell', 'Quill', 'Rhea', 'Soren', 'Tamsin', 'Ulric', 'Vesna', 'Wren', 'Yara', 'Zev'];

export function creationCost(o: NewRunOpts): { cost: number; budget: number; parts: Record<string, number> } {
  const parts: Record<string, number> = {};
  if (o.background) parts.background = find('background', o.background)?.cost ?? 0;
  if (o.family) parts.family = find('family', o.family)?.cost ?? 0;
  if (o.gift) parts.gift = find('gift', o.gift)?.cost ?? 0;
  if (o.flaw) parts.flaw = -(find('flaw', o.flaw)?.refund ?? 0);
  parts.attributes = Object.values(o.attrBuy ?? {}).reduce((a, b) => a + (b ?? 0), 0) * ATTR_POINT_COST;
  return { cost: Object.values(parts).reduce((a, b) => a + b, 0), budget: CREATION_BUDGET, parts };
}

/** Resolve the final creation choices for any mode. Throws with a readable message if invalid. */
export function resolveCreation(o: NewRunOpts, meta: MetaState, rngHolder: { rng: number }) {
  const ok = <T extends { unlock?: string }>(x: T) => isUnlocked(meta, x.unlock);
  let c = { ...o };
  if (o.mode === 'preset') {
    const p = get('background', o.preset ?? '');
    if (p.kind !== 'preset') throw new Error(`${p.id} is not a preset`);
    if (!ok(p)) throw new Error(`${p.name} is locked`);
    c = { ...c, background: p.id, race: p.race ?? c.race, lineage: p.lineage ?? c.lineage, class: p.class ?? c.class, family: p.family ?? c.family, gift: p.gift ?? c.gift, attrBuy: {} };
  } else if (o.mode === 'random') {
    const r = rngHolder;
    const race = pick(r, all('race').filter(ok));
    const lins = race.lineages ?? [];
    const talents = all('gift').filter(ok);
    c = {
      ...c, class: pick(r, all('class').filter(ok)).id, race: race.id, lineage: lins.length ? pick(r, lins).id : undefined,
      background: pick(r, all('background').filter(b => b.kind === 'upbringing' && ok(b)))?.id,
      family: all('family').length ? pick(r, all('family')).id : undefined,
      gift: talents.length ? pick(r, talents).id : undefined,
      flaw: all('flaw').length && rint(r, 0, 1) ? pick(r, all('flaw')).id : undefined,
      attrBuy: {},
    };
  }
  if (!c.class || !find('class', c.class)) throw new Error('Choose a class');
  if (!c.race || !find('race', c.race)) throw new Error('Choose a race');
  for (const [type, id] of [['class', c.class], ['race', c.race], ['background', c.background], ['gift', c.gift]] as const) {
    const d = id ? find(type, id) : undefined;
    if (d && !ok(d)) throw new Error(`${d.name} is locked`);
  }
  if (c.lineage && !find('race', c.race)!.lineages?.some(l => l.id === c.lineage)) throw new Error(`Unknown lineage ${c.lineage}`);
  if (o.mode === 'custom') {
    const { cost, budget } = creationCost(c);
    if (cost > budget) throw new Error(`Over budget: ${cost}/${budget}`);
    for (const v of Object.values(c.attrBuy ?? {})) if ((v ?? 0) > MAX_ATTR_BUY || (v ?? 0) < 0) throw new Error(`Attribute purchases must be 0..${MAX_ATTR_BUY}`);
  }
  return c;
}

export function newRun(o: NewRunOpts, meta: MetaState = newMeta()): RunState {
  const seed = o.seed === undefined ? (Date.now() ^ Math.floor(Math.random() * 1e9)) | 0 : typeof o.seed === 'number' ? o.seed | 0 : seedFromString(o.seed);
  const holder = { rng: seed };
  const c = resolveCreation(o, meta, holder);
  const cls = get('class', c.class!), race = get('race', c.race!);
  const lineage = race.lineages?.find(l => l.id === c.lineage);

  const attrs = {} as Record<Attr, number>;
  for (const a of ATTRS) attrs[a] = Math.max(1, (cls.attrs[a] ?? 5) + (race.attrs[a] ?? 0) + (lineage?.attrs[a] ?? 0) + (c.attrBuy?.[a] ?? 0));

  const res: RunState['res'] = {};
  for (const [id, max] of Object.entries(cls.resources)) res[id] = { cur: max, max };
  for (const id of CORE_RESOURCES) if (!res[id]) res[id] = (LIMITED_RES as readonly string[]).includes(id) ? { cur: 0, max: 100 } : { cur: 50, max: 50 };

  // birthplace: background region > race realm > any surface settlement
  const bg = find('background', c.background);
  const settlements = all('location').filter(l => (l.kind === 'city' || l.kind === 'town') && !l.hidden);
  const realmOf = (l: { region: string }) => find('region', l.region)?.realm ?? 'surface';
  const wantRealm = race.realm === 'underworld' ? 'underworld' : 'surface';
  let homes = settlements.filter(l => (bg?.region ? l.region === bg.region : realmOf(l) === wantRealm));
  if (!homes.length) homes = settlements.filter(l => realmOf(l) === wantRealm);
  if (!homes.length) homes = settlements;
  if (!homes.length) throw new Error('No starting settlement in content');
  const home = pick(holder, homes);

  const asc = Math.max(0, Math.min(o.ascension ?? 0, meta.ascension.unlocked));
  const s: RunState = {
    version: 4, runId: `r${(seed >>> 0).toString(36)}${Date.now().toString(36)}`, seed, rng: holder.rng, mode: o.mode, status: 'active',
    clock: { turn: 0, slot: 0, minute: 0, startYear: o.startYear ?? 1200 + rint(holder, 0, 300) }, gameMode: 'world',
    hero: {
      name: o.name?.trim() || pick(holder, NAMES), class: cls.id, race: race.id, lineage: lineage?.id, background: c.background, family: c.family,
      gift: c.gift, flaw: c.flaw, birthplace: home.id, ageSeasons: START_AGE_YEARS * 4, attrs,
      beastSlots: Math.min(6, cls.beastSlots + race.beastSlots + (lineage?.beastSlots ?? 0)),
      char: newCharacter(),
    },
    res, gold: 0, debt: { amount: 0, overdue: 0 }, location: home.id, discovered: [home.id], meters: {},
    calamity: { id: '', doom: 0, stage: 0, started: false, triggerAge: 0, pace: 0 }, ascension: asc, inventory: [], injuries: [], flags: {}, chains: {}, npcs: {}, relations: {},
    scheduled: [], seen: {}, fatigue: { repeats: 0 }, caps: {}, queue: [], sys: {}, log: [], stats: {}, nextId: 1,
  };
  s.rng = holder.rng;
  if (o.mode === 'random') s.flags.random_mode = true;
  initMeters(s);
  for (const [id, conn] of Object.entries(home.connections)) if (conn >= 0 && !find('location', id)?.hidden) s.discovered.push(id);

  const ctx = newCtx({ source: 'creation' });
  applyEffects(s, race.startEffects, ctx);
  applyEffects(s, bg?.startEffects, ctx);
  applyEffects(s, find('family', c.family)?.startEffects, ctx);
  if (find('family', c.family) && find('meter', 'social_class')) s.meters.social_class = find('family', c.family)!.socialClass;
  applyEffects(s, find('gift', c.gift)?.startEffects, ctx);
  applyEffects(s, find('flaw', c.flaw)?.startEffects, ctx);
  applyEffects(s, cls.startEffects, ctx);

  rollCalamity(s, meta);
  placeUniques(s);
  spawnEchoes(s, meta);
  if (o.heirOf) applyHeir(s, meta, o.heirOf);
  for (const h of REG.runStart) h.fn(s);
  log(s, `${s.hero.name}, a ${race.name} ${cls.name}, sets out from ${home.name}.`, 'info');
  return s;
}

/** §3.1: every run rolls a calamity with a doom clock. Ascension shortens the clock by 6% per level. */
export function rollCalamity(s: RunState, meta: MetaState) {
  const pool = all('calamity').filter(c => isUnlocked(meta, c.unlock));
  if (!pool.length) return;
  const cal = pick(s, pool);
  s.calamity = { id: cal.id, doom: 0, stage: -1, started: false, triggerAge: rollTriggerAge(s), pace: 0 };
  s.flags.doom_max = Math.round(cal.doomMax * (1 - 0.06 * s.ascension));
}
/**
 * Owner decision: the Calamity is rolled at birth but its doom clock starts only when world events trigger it,
 * in an age window of about 15 to 22, peaking in the late academy years (19-20); early triggers are rare.
 */
export function rollTriggerAge(s: RunState) {
  // drawn from its own stream (derived from the seed) so the run's main RNG sequence is untouched
  const h = { rng: seedFromString(`${s.seed}:calamity-trigger`) };
  if (chance(h, 0.06)) return rint(h, 15, 16);
  return Math.min(22, 17 + rint(h, 0, 2) + rint(h, 0, 2) + (chance(h, 0.25) ? 1 : 0));
}
/** Fire the trigger chain: the doom clock starts running. */
export function startCalamity(s: RunState, why?: string) {
  const cal = find('calamity', s.calamity.id);
  if (!cal || s.calamity.started) return;
  s.calamity.started = true;
  s.flags.calamity_trigger_age = Math.floor(s.hero.ageSeasons / 4);
  log(s, why ?? `Word spreads of strange omens. ${cal.name} has begun, and the world will not wait.`, 'bad');
  updateCalamityStage(s);
}
export function doomMax(s: RunState) { return (s.flags.doom_max as number) || find('calamity', s.calamity.id)?.doomMax || 100; }
export function updateCalamityStage(s: RunState) {
  const cal = find('calamity', s.calamity.id);
  if (!cal) return;
  const pct = (s.calamity.doom / doomMax(s)) * 100;
  let stage = -1;
  cal.stages.forEach((st, i) => { if (pct >= st.at) stage = i; });
  while (s.calamity.stage < stage) {
    s.calamity.stage++;
    const st = cal.stages[s.calamity.stage];
    log(s, `${cal.name}: ${st.name}. ${st.text}`, 'bad');
    applyEffects(s, st.effects, newCtx({ source: `calamity:${cal.id}` }));
  }
}

/** §3.5: former characters return — winners as legends, the fallen as ghosts, villains as villains. */
export function spawnEchoes(s: RunState, meta: MetaState) {
  const past = shuffle(s, meta.runs).slice(0, 2);
  for (const e of past) {
    if (rint(s, 1, 100) > 60) continue;
    const kind: NpcRuntime['echo'] = e.villain ? 'villain' : e.outcome === 'win' ? 'legend' : 'ghost';
    const locs = all('location').filter(l => l.kind !== 'dungeon' && (kind !== 'ghost' || l.kind === 'wild' || l.kind === 'special'));
    const loc = locs.length ? pick(s, locs).id : s.location;
    const id = `echo_${e.runId}`;
    s.npcs[id] = {
      id, name: kind === 'ghost' ? `Ghost of ${e.name}` : e.name, race: e.race, class: e.class, role: `echo_${kind}`, location: loc,
      morality: kind === 'villain' ? -60 : 20, honor: 0, skills: {}, values: [], personality: [], likes: [], alive: true, generated: true, seed: rint(s, 0, 1e9), echo: kind,
    };
    s.relations[id] = { value: kind === 'villain' ? -40 : 0, loyalty: 0, lastTurn: 0, tags: ['echo'] };
  }
}

/**
 * Heir option (§3): start as a student/apprentice of an academy, dojo or smithy a former character founded.
 * A small bonus, never a family or romance link. Each founding can sponsor one heir.
 */
export function applyHeir(s: RunState, meta: MetaState, runId: string) {
  const e = meta.runs.find(r => r.runId === runId);
  if (!e || !e.founded || e.heirTaken) throw new Error('No institution of theirs can take you in');
  e.heirTaken = true;
  s.gold += 25;
  s.flags.heir_of = e.name;
  s.flags.heir_school = e.founded;
  log(s, `You begin as a student of ${e.founded}, founded by ${e.name}.`, 'gold');
}

// ---------------------------------------------------------------- ending
export function runLossChecks(s: RunState) {
  if (s.status !== 'active') return;
  for (const { fn } of REG.lossChecks) {
    const r = fn(s);
    if (r) { endRun(s, 'loss', r.cause, r.text); return; }
  }
}

/** Legacy formula (§3.4). Visible to the player on the end screen as an itemized list. */
export function computeLegacy(s: RunState, kind: 'win' | 'loss', path?: string): RunResult['legacy'] {
  const parts: Record<string, number> = {};
  parts.years = Math.floor(s.clock.turn / 4) * 2;
  parts.discoveries = Math.max(0, s.discovered.length - 1);
  parts.fame = Math.floor(Math.max(0, s.stats.peak_fame ?? 0) / 25);
  parts.depth = s.stats.depth_legacy ?? 0; // dungeons, mastery and martial depth (systems add to this stat)
  parts.chains = (s.stats.chainsDone ?? 0) * 5;
  // feats, titles and other deeds feed the in-run Legacy meter (systems write it); without that meter, use the feat stat
  parts.deeds = find('meter', 'legacy') ? Math.floor(getMeter(s, 'legacy')) : (s.stats.feat_legacy ?? 0);
  if (s.calamity.id) parts.calamity = Math.max(0, s.calamity.stage) * 3;
  if (kind === 'win') parts.victory = find('winPath', path)?.legacy ?? 50;
  const base = Object.values(parts).reduce((a, b) => a + b, 0);
  let mult = 1 + 0.15 * s.ascension;
  if (s.flags.random_mode) mult += RANDOM_LEGACY_BONUS;
  if (mult !== 1) parts.multiplier = Math.round(base * mult) - base;
  return { total: Math.max(1, Math.round(base * mult)), parts };
}

export function endRun(s: RunState, kind: 'win' | 'loss', causeOrPath: string, text?: string) {
  if (s.status === 'ended') return;
  const legacy = computeLegacy(s, kind, kind === 'win' ? causeOrPath : undefined);
  s.status = 'ended';
  s.pending = undefined; s.queue = [];
  s.result = {
    kind, path: kind === 'win' ? causeOrPath : undefined, cause: kind === 'loss' ? causeOrPath : undefined,
    text: text ?? (kind === 'win' ? `Victory: ${find('winPath', causeOrPath)?.name ?? causeOrPath}.` : `Your story ends (${causeOrPath}).`),
    turn: s.clock.turn, ageYears: Math.floor(s.hero.ageSeasons / 4), legacy,
  };
  log(s, s.result.text, kind === 'win' ? 'gold' : 'bad');
}
export { weighted };
