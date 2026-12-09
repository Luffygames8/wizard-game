/**
 * NPC population (§13): content NPCs are instantiated at run start, every settlement gets a few generated
 * residents, and event selectors can ask for a fresh NPC (`create: true`).
 */
import { all, find, rint, rand, pick, weighted, relation, newId, type RunState, type NpcRuntime, type RngHolder } from '../../core';
import type { NpcDef } from '../../data/schemas';
import { npcName } from './names';
import { soc } from './state';
import { TRANSIENT_TTL } from './config';

export interface RoleDef {
  values: string[];
  skills: (s: RngHolder, school: () => string) => Record<string, number>;
  classes: string[];
  /** location services that make this role more common there */
  services: string[];
  weight: number;
}
const r = (s: RngHolder, a: number, b: number) => rint(s, a, b);
export const ROLES: Record<string, RoleDef> = {
  merchant: { values: ['social_class', 'reputation'], skills: s => ({ trade: r(s, 3, 7) }), classes: [], services: ['market'], weight: 10 },
  smith: { values: ['prestige', 'honor'], skills: s => ({ smith: r(s, 2, 6), martial: r(s, 1, 3) }), classes: ['blacksmith'], services: ['forge'], weight: 6 },
  scholar: { values: ['prestige'], skills: (s, sc) => ({ [`school:${sc()}`]: r(s, 2, 6) }), classes: ['wizard'], services: ['academy', 'library'], weight: 6 },
  knight: { values: ['honor', 'noble_rank'], skills: s => ({ martial: r(s, 3, 7) }), classes: ['swordsman'], services: ['court'], weight: 4 },
  priest: { values: ['morality', '-infamy'], skills: s => ({ faith: r(s, 2, 6) }), classes: ['cleric'], services: ['temple'], weight: 5 },
  thief: { values: ['infamy', '-honor'], skills: s => ({ martial: r(s, 1, 4), stealth: r(s, 3, 7) }), classes: ['rogue'], services: ['guild:shadowhand', 'docks'], weight: 4 },
  guard: { values: ['honor', '-infamy'], skills: s => ({ martial: r(s, 2, 5) }), classes: ['swordsman'], services: ['court', 'market'], weight: 6 },
  noble: { values: ['social_class', 'noble_rank', 'prestige'], skills: s => ({ intrigue: r(s, 3, 7) }), classes: [], services: ['court'], weight: 3 },
  adventurer: { values: ['fame'], skills: (s, sc) => (rand(s) < 0.5 ? { martial: r(s, 2, 6) } : { [`school:${sc()}`]: r(s, 2, 5), martial: r(s, 1, 3) }), classes: ['swordsman', 'wizard'], services: ['guild', 'arena', 'inn'], weight: 6 },
  healer: { values: ['morality'], skills: s => ({ alchemy: r(s, 2, 5) }), classes: ['alchemist'], services: ['temple'], weight: 4 },
  alchemist: { values: ['prestige', 'fame'], skills: s => ({ alchemy: r(s, 3, 6) }), classes: ['alchemist'], services: ['lab', 'market'], weight: 3 },
  tamer: { values: ['fame', 'morality'], skills: s => ({ tamer: r(s, 2, 6) }), classes: ['beast_tamer'], services: ['stables', 'arena'], weight: 3 },
  farmer: { values: ['morality', 'honor'], skills: s => ({ farming: r(s, 3, 6) }), classes: [], services: [], weight: 6 },
  sailor: { values: ['fame', 'honor'], skills: s => ({ martial: r(s, 1, 4), sailing: r(s, 3, 6) }), classes: [], services: ['docks', 'harbor'], weight: 3 },
  bard: { values: ['fame'], skills: s => ({ performance: r(s, 3, 7) }), classes: [], services: ['inn', 'arena'], weight: 3 },
  gladiator: { values: ['fame', 'honor'], skills: s => ({ martial: r(s, 3, 7) }), classes: ['swordsman'], services: ['arena'], weight: 2 },
};
export const PERSONALITIES = ['loyal', 'greedy', 'proud', 'kind', 'ambitious', 'cautious', 'reckless', 'honest', 'scheming', 'pious', 'cheerful', 'grim', 'curious', 'vengeful'] as const;
const OPPOSED: Record<string, string> = { loyal: 'scheming', scheming: 'loyal', kind: 'grim', grim: 'cheerful', cheerful: 'grim', honest: 'scheming', cautious: 'reckless', reckless: 'cautious' };

function schoolPicker(s: RngHolder) {
  const ids = all('school').filter(x => x.tier <= 3).map(x => x.id);
  return () => pick(s, ids.length ? ids : ['fire', 'water', 'earth', 'air']);
}
function personality(s: RngHolder): string[] {
  const out: string[] = [];
  while (out.length < 2) {
    const p = pick(s, PERSONALITIES);
    if (!out.includes(p) && !out.some(o => OPPOSED[o] === p)) out.push(p);
  }
  return out;
}
function raceFor(s: RngHolder, location: string): string {
  const loc = find('location', location);
  const region = find('region', loc?.region);
  const realm = region?.realm ?? 'surface';
  const races = all('race').filter(x => !x.unlock && (x.realm === 'any' || x.realm === realm));
  const pickd = weighted(s, races, x => (x.id === 'human' ? 4 : 1) + Math.max(-1, x.welcome[region?.id ?? ''] ?? 0));
  return pickd?.id ?? 'human';
}
function roleFor(s: RngHolder, location: string): string {
  const services = find('location', location)?.services ?? [];
  const has = (sv: string) => services.some(x => x === sv || x.startsWith(`${sv}:`) || sv.startsWith(`${x}:`));
  return weighted(s, Object.entries(ROLES), ([, d]) => d.weight * (d.services.some(has) ? 3 : 1))![0];
}

export interface GenOpts { role?: string; race?: string; faction?: string; location?: string; mentor?: string; generation?: number; young?: boolean; /** age in years (default: young = the hero's age ±2, else adult 18..60) */ age?: number }
/** Generate a fresh NPC into s.npcs (seeded by the run RNG). */
export function generateNpc(s: RunState, o: GenOpts = {}): NpcRuntime {
  const location = o.location ?? s.location;
  const role = o.role ?? roleFor(s, location);
  const def = ROLES[role];
  const race = o.race ?? raceFor(s, location);
  const region = find('region', find('location', location)?.region);
  let skills = def ? def.skills(s, schoolPicker(s)) : {};
  if (o.young) skills = Object.fromEntries(Object.entries(skills).map(([k, v]) => [k, Math.max(0, Math.min(1, v - 3))]));
  const pers = personality(s);
  const id = newId(s, 'npc_');
  const n: NpcRuntime = {
    id, name: npcName(s, race), race, class: def?.classes.length ? pick(s, def.classes) : undefined, role, location,
    faction: o.faction ?? (region?.factions.length && rand(s) < 0.35 ? pick(s, region.factions) : undefined),
    morality: rint(s, -30, 40) + (pers.includes('kind') ? 20 : 0) - (pers.includes('scheming') ? 20 : 0),
    honor: rint(s, -20, 40) + (pers.includes('honest') ? 20 : 0) - (pers.includes('scheming') ? 15 : 0),
    skills, values: [...(def?.values ?? [])], personality: pers, likes: [], alive: true, generated: true, seed: rint(s, 0, 1e9),
    mentor: o.mentor, generation: o.generation,
  };
  const heroAge = Math.floor(s.hero.ageSeasons / 4);
  // derived from the NPC's own seed so ageing does not disturb the run's random stream
  const age = o.age ?? (o.young ? Math.max(0, heroAge + (n.seed % 5) - 2) : 18 + (n.seed % 43));
  n.bornTurn = s.clock.turn - age * 4;
  if (age < 16) n.young = true;
  s.npcs[id] = n;
  return n;
}

/** Instantiate a content NPC (idempotent). */
export function instantiateDef(s: RunState, def: NpcDef): NpcRuntime {
  if (s.npcs[def.id]) return s.npcs[def.id];
  const n: NpcRuntime = {
    id: def.id, defId: def.id, name: def.name, race: def.race, class: def.class, role: def.role, location: def.location, faction: def.faction,
    morality: def.morality, honor: def.honor, skills: { ...def.skills }, values: [...def.values], personality: [...def.personality], likes: [...def.likes],
    alive: true, generated: false, seed: rint(s, 0, 1e9),
  };
  s.npcs[def.id] = n;
  if (def.startRel) { const rel = relation(s, def.id); rel.value = def.startRel; rel.loyalty = baseLoyalty(n); }
  return n;
}

/** Run-start hook: content NPCs + generated residents per settlement (cities 3, towns 2). */
export function populate(s: RunState) {
  for (const d of all('npc')) instantiateDef(s, d);
  for (const loc of all('location')) {
    if (loc.kind !== 'city' && loc.kind !== 'town') continue;
    const n = loc.kind === 'city' ? 3 : 2;
    for (let i = 0; i < n; i++) generateNpc(s, { location: loc.id });
  }
}

export function baseLoyalty(n: NpcRuntime): number {
  let l = 30;
  if (n.personality.includes('loyal')) l += 20;
  if (n.personality.includes('honest')) l += 5;
  if (n.personality.includes('scheming')) l -= 15;
  if (n.personality.includes('greedy')) l -= 5;
  return l;
}

/** Mark an NPC as met: creates the relation, nudges a stranger up to Acquaintance. */
export function meet(s: RunState, id: string) {
  const n = s.npcs[id];
  if (!n) return;
  const rel = relation(s, id);
  if (!rel.tags.includes('met')) {
    rel.tags.push('met');
    if (rel.loyalty === 0) rel.loyalty = baseLoyalty(n);
    if (rel.value >= -5 && rel.value < 6) rel.value = 6;
    s.stats.npcsMet = (s.stats.npcsMet ?? 0) + 1;
  }
  rel.lastTurn = s.clock.turn;
}
export const isMet = (s: RunState, id: string) => !!s.relations[id]?.tags.includes('met');

export interface Selector { id?: string; role?: string; faction?: string; here?: boolean; minRel?: number; maxRel?: number; create?: boolean; race?: string }
/** NPC resolver installed into the event engine (setNpcResolver). */
export function resolveSelector(s: RunState, sel: Selector): string | undefined {
  if (sel.id) {
    if (!s.npcs[sel.id]) { const d = find('npc', sel.id); if (d) instantiateDef(s, d); }
    return s.npcs[sel.id]?.alive ? sel.id : undefined;
  }
  if (sel.create) return createFor(s, sel).id;
  const lineage = soc(s).appr;
  const cands = Object.values(s.npcs).filter(n => n.alive
    && (!sel.role || n.role === sel.role) && (!sel.faction || n.faction === sel.faction) && (!sel.race || n.race === sel.race)
    && (!sel.here || n.location === s.location)
    && (sel.minRel === undefined || (s.relations[n.id]?.value ?? 0) >= sel.minRel)
    && (sel.maxRel === undefined || (s.relations[n.id]?.value ?? 0) <= sel.maxRel)
    // apprentices only show up in events that ask for them by id or relation
    && (!lineage[n.id] || sel.minRel !== undefined));
  if (!cands.length) return undefined;
  // prefer people nearby
  return weighted(s, cands, n => (n.location === s.location ? 3 : 1))!.id;
}
function createFor(s: RunState, sel: Selector): NpcRuntime {
  const n = generateNpc(s, { role: sel.role, race: sel.race, faction: sel.faction, location: s.location });
  soc(s).transient[n.id] = s.clock.turn;
  if (sel.minRel !== undefined || sel.maxRel !== undefined) {
    const lo = sel.minRel ?? -100, hi = sel.maxRel ?? 100;
    const v = sel.minRel !== undefined && sel.maxRel !== undefined ? Math.round((lo + hi) / 2) : sel.minRel !== undefined ? lo : hi;
    const rel = relation(s, n.id);
    rel.value = Math.max(-100, Math.min(100, v));
    if (Math.abs(rel.value) > 5) { rel.tags.push('met'); rel.loyalty = baseLoyalty(n); }
  }
  return n;
}
/** Season hook: forget generated one-off NPCs you never dealt with. */
export function pruneTransient(s: RunState) {
  const st = soc(s);
  for (const [id, t] of Object.entries(st.transient)) {
    if (s.relations[id] || st.appr[id]) { delete st.transient[id]; continue; }
    if (s.clock.turn - t >= TRANSIENT_TTL) { delete s.npcs[id]; delete st.transient[id]; }
  }
}
