/**
 * The year-end awakening (P1 opening foundation; docs/P1_OPENING_SPEC.md, DIRECTION_PLAN D25).
 *
 * Everyone who turned ten during the calendar year awakens on its final night. The system is OPT-IN: it acts only for a life that carries `s.sys.awakening` (created
 * by `newOpeningRun`); every other life and every existing save is untouched (no record, no RNG, no state). Resolution happens in a season hook at the year boundary.
 *
 * Design rules enforced here:
 *  - Eligibility is computed from each person's BIRTH TURN (the hero's is the invariant `turn - ageSeasons`) and the year that is ending, never from age at hook time:
 *    `seasonTick` increments `turn` and `ageSeasons` before it calls the season hooks.
 *  - The hook draws NOTHING from the run's main random stream; the only random value (ceremonial spectacle) comes from a stream keyed by the event id.
 *  - The innate result is copied from the birth roll; attendance, witnesses and spectacle never change it.
 *  - Witnesses are only people actually present at the resolved place; a solitary awakening has none.
 *  - Reserved, empty in P1 (no final formulas): measured energy and estimated potential, exceptional or divine phenomena, public recognition.
 */
import { SEASON_MINUTES, actionInFlight, character, find, log, registerSeasonHook, rint, withDerivedRng, type RunState } from '../../core';
import { CEREMONY_SITE, TURNS_PER_YEAR, AWAKENING_AGE } from './constants';

export * from './constants';
export { newOpeningRun } from './opening';
export { ceremonyActive } from './ceremony';
import { installCeremony } from './ceremony';

export type PlaceKind = 'plaza' | 'indoors' | 'outdoors' | 'road' | 'away';
export interface Place { kind: PlaceKind; key: string; loc?: string; map?: string; from?: string; to?: string }
export type Ceremony = 'attended' | 'missed' | 'transit' | 'away';
export interface AwakeningRecord {
  eventId: string; cohortYear: number; atMinute: number; place: Place; ceremony: Ceremony; witnesses: string[];
  /** copied from the birth roll (the hero only; NPCs have no talent model yet, so null) */
  innate: { talent: Record<string, number>; affinities: Record<string, number> } | null;
  /** how spectacular the ceremony looked (0-2): presentation only, drawn from a stream keyed by the event id */
  presentation: { spectacle: number };
  /** reserved for the later power system; null or empty in P1 */
  measured: null; phenomena: string[]; recognition: null;
}
export interface AwakeningState { v: 1; opening: boolean; /** the guardian(s) and the generated cohort peers registered at creation */ household: string[]; peers: string[]; cohorts: Record<string, { atMinute: number; members: string[] }>; people: Record<string, AwakeningRecord> }

export const awakeningState = (s: RunState): AwakeningState | null => {
  const raw = s.sys.awakening as Partial<AwakeningState> | undefined;
  return raw && raw.v === 1 && raw.people && raw.cohorts ? (raw as AwakeningState) : null;
};

/** The hero's birth turn: invariant under the season tick (both terms increase by one). Negative values are valid (born before the run began). */
export const heroBornTurn = (s: RunState) => s.clock.turn - s.hero.ageSeasons;
/** The birth year index of a birth turn (floor, so negative turns work). */
export const birthYearOf = (bornTurn: number) => Math.floor(bornTurn / TURNS_PER_YEAR);

/** Where the hero physically is right now. Reads the spatial state as plain JSON (no import of another system). */
export function heroPlace(s: RunState): Place {
  const f = actionInFlight();
  if (f && f.id === 'travel' && f.from !== s.location) return { kind: 'road', key: `road:${f.from}>${s.location}`, from: f.from, to: s.location };   // travel moves `location` before its time passes
  if (s.location !== CEREMONY_SITE.location) return { kind: 'away', key: `loc:${s.location}`, loc: s.location };
  const sp = s.sys.spatial as { map?: string; x?: number; y?: number } | undefined;
  const def = sp?.map ? find('map', sp.map) : undefined;
  if (!def || def.location !== CEREMONY_SITE.location || typeof sp?.x !== 'number' || typeof sp?.y !== 'number') return { kind: 'outdoors', key: 'outdoors:town', loc: s.location };
  const kind = def.kind ?? find('mapTemplate', def.template ?? '')?.kind;   // an interior is usually a template instance
  if (kind === 'interior') return { kind: 'indoors', key: `indoors:${def.id}`, map: def.id, loc: s.location };
  const tiles = find('tileset', def.tileset)?.tiles; const rows = (def as { rows?: string[] }).rows;
  for (let dy = -CEREMONY_SITE.reach; dy <= CEREMONY_SITE.reach; dy++) for (let dx = -CEREMONY_SITE.reach; dx <= CEREMONY_SITE.reach; dx++) {
    const ch = rows?.[sp.y + dy]?.[sp.x + dx]; if (ch && tiles?.[ch]?.kind === CEREMONY_SITE.tileKind) return { kind: 'plaza', key: 'plaza', map: def.id, loc: s.location };
  }
  return { kind: 'outdoors', key: `outdoors:${def.id}`, map: def.id, loc: s.location };
}

const PLAZA: Place = { kind: 'plaza', key: 'plaza', loc: CEREMONY_SITE.location };
/** Where a named non-player person is at the boundary. Only the ceremony's own people are modelled: those in the town are at the plaza; others are away. */
function npcPlace(s: RunState, id: string): Place {
  const n = s.npcs[id]; return n && n.location === CEREMONY_SITE.location ? PLAZA : { kind: 'away', key: `loc:${n?.location ?? '?'}`, loc: n?.location };
}
const ceremonyOf = (p: Place): Ceremony => (p.kind === 'plaza' ? 'attended' : p.kind === 'road' ? 'transit' : p.kind === 'away' ? 'away' : 'missed');

/** The people the ceremony knows about: the opening's guardian and cohort peers (registered at creation). */
const attendeesOf = (st: AwakeningState) => [...(st.household ?? []), ...(st.peers ?? [])];

/** Resolve the cohort whose year is ending. Idempotent: a person with a record is never processed again. */
export function resolveCohort(s: RunState, st: AwakeningState, Y: number, atMinute: number) {
  const eligible: string[] = [];
  if (!st.people.hero && birthYearOf(heroBornTurn(s)) === Y - AWAKENING_AGE) eligible.push('hero');
  for (const id of Object.keys(s.npcs).sort()) {
    const n = s.npcs[id];
    if (!n.alive || n.bornTurn === undefined || st.people[id]) continue;   // the dead do not awaken; people without a recorded birth are not in any cohort
    if (birthYearOf(n.bornTurn) === Y - AWAKENING_AGE) eligible.push(id);
  }
  if (!eligible.length) { st.cohorts[String(Y)] ??= { atMinute, members: [] }; return; }
  // everyone's place at the boundary first, so witnesses are exactly the living people at the same place
  const where: Record<string, Place> = {}; const known = new Set([...eligible, ...attendeesOf(st)]);
  where.hero = heroPlace(s);   // the hero is a person even when not in this cohort: others can witness them
  for (const id of known) if (id !== 'hero' && s.npcs[id]?.alive) where[id] = npcPlace(s, id);
  for (const id of eligible) {
    const place = where[id] ?? where.hero; const eventId = `aw:${s.seed}:${Y}:${id}`;
    const witnesses = Object.keys(where).filter(o => o !== id && where[o].key === place.key && (o === 'hero' || s.npcs[o]?.alive)).sort();
    const spectacle = withDerivedRng(s, `${eventId}:spectacle`, () => rint(s, 0, 2));
    let innate: AwakeningRecord['innate'] = null;
    if (id === 'hero') { const c = character(s); innate = { talent: { ...c.talent }, affinities: { ...c.affinities } }; for (const d of Object.keys(c.talent)) if (!c.talentKnown.includes(d)) c.talentKnown.push(d); }   // reveals; never rerolls
    st.people[id] = { eventId, cohortYear: Y, atMinute, place, ceremony: ceremonyOf(place), witnesses, innate, presentation: { spectacle }, measured: null, phenomena: [], recognition: null };
    if (id === 'hero') {
      const r = st.people[id]; const who = witnesses.length ? `${witnesses.length} ${witnesses.length === 1 ? 'person' : 'people'} with you` : 'alone';
      log(s, r.ceremony === 'attended' ? `Under the two moons, on the last night of the year, the awakening comes to you in the square, ${who}.`
        : r.ceremony === 'transit' ? 'On the road, on the last night of the year, the awakening comes to you under the moons. No one sees it.'
        : `On the last night of the year, away from the square, the awakening comes to you, ${who}.`, 'good');
    }
  }
  st.cohorts[String(Y)] = { atMinute, members: eligible };
}

export function install() {
  installCeremony();
  registerSeasonHook('awakening', 55, s => {
    const st = awakeningState(s); if (!st) return;                  // opt-in: no record of any kind for any other life
    if (s.clock.turn % TURNS_PER_YEAR !== 0) return;                // only the boundary into a new year
    const Y = s.clock.turn / TURNS_PER_YEAR - 1;                    // the year that has just ended (the pre-rollover cohort year)
    resolveCohort(s, st, Y, s.clock.turn * SEASON_MINUTES);
  });
}
