/**
 * S12 admission scoring (docs/S12_SPEC.md). Pure: an applicant's observable record in, a score out, the same for the hero and everyone competing with them.
 * Nothing here can see talent, wealth, household class or ancestry: a Record has no field for them.
 */
export const DISC = ['research', 'magic', 'alchemy', 'martial', 'smithing', 'bond', 'faith', 'exploration'] as const;
export type Disc = (typeof DISC)[number];
export type Route = 'open' | 'portfolio' | 'invitation';

export interface Profile {
  route: Route; threshold: number;
  /** ability, growth, trial, curriculum, background, reputation */
  selection: [number, number, number, number, number, number];
  /** in DISC order */
  disciplines: number[];
  places: number; field: number;
  /** the season the academy decides */
  season: 'spring' | 'summer' | 'autumn' | 'winter';
  /** other ways in (S12.1): each has its own few places and its own rivals, and weighs other disciplines; everything else is the academy's */
  doors?: Door[];
}
/** Every academy asks to see this many sessions of the applicant's own work in something it chiefly teaches: the lessons every child gets do not count. */
export const OWN_SESSIONS = 30;
export interface Door { id: string; name: string; disciplines: number[]; threshold: number; places: number; field: number }
/** The academy as seen through one of its doors (the main one when none is named). */
export function doorOf(academy: string, door?: string): Profile {
  const a = ACADEMIES[academy], d = door ? a.doors?.find(x => x.id === door) : undefined;
  return d ? { ...a, disciplines: d.disciplines, threshold: d.threshold, places: d.places, field: d.field, doors: undefined } : a;
}
export const ACADEMIES: Record<string, Profile> = {
  royal_arcanum: { route: 'open', threshold: 65, selection: [25, 25, 20, 15, 10, 5], disciplines: [20, 50, 10, 10, 0, 0, 5, 5], places: 14, field: 1500, season: 'autumn',
    doors: [{ id: 'war_mages', name: 'the war-mages', disciplines: [0, 55, 0, 45, 0, 0, 0, 0], threshold: 68, places: 4, field: 180 }] },
  skald_dojo: { route: 'open', threshold: 48, selection: [35, 20, 10, 25, 2, 8], disciplines: [5, 0, 0, 65, 0, 0, 15, 15], places: 24, field: 160, season: 'winter' },
  starlight_conservatory: { route: 'open', threshold: 50, selection: [15, 35, 10, 30, 5, 5], disciplines: [10, 5, 5, 0, 0, 60, 0, 20], places: 16, field: 90, season: 'winter',
    doors: [
      { id: 'wardens', name: 'the wild wardens', disciplines: [10, 0, 0, 0, 0, 20, 0, 70], threshold: 58, places: 6, field: 30 },
      { id: 'herd_physic', name: 'the herd physicians', disciplines: [0, 0, 50, 0, 0, 50, 0, 0], threshold: 70, places: 4, field: 80 },
    ] },
  anvil_college: { route: 'open', threshold: 48, selection: [35, 20, 10, 20, 10, 5], disciplines: [10, 0, 10, 5, 70, 0, 0, 5], places: 24, field: 160, season: 'winter' },
  tidewright_college: { route: 'open', threshold: 53, selection: [25, 25, 20, 20, 5, 5], disciplines: [20, 5, 60, 0, 5, 0, 0, 10], places: 12, field: 240, season: 'autumn',
    doors: [{ id: 'surveyors', name: 'the coast surveyors', disciplines: [60, 0, 0, 0, 0, 0, 0, 40], threshold: 73, places: 4, field: 40 }] },
  ossuary_athenaeum: { route: 'portfolio', threshold: 65, selection: [15, 35, 10, 30, 5, 5], disciplines: [25, 40, 10, 0, 0, 0, 20, 5], places: 12, field: 120, season: 'autumn',
    doors: [
      { id: 'remembrancers', name: 'the remembrancers', disciplines: [30, 0, 0, 0, 0, 0, 70, 0], threshold: 60, places: 6, field: 30 },
      { id: 'archive', name: 'the bone archive', disciplines: [90, 0, 0, 0, 0, 0, 10, 0], threshold: 70, places: 4, field: 50 },
    ] },
  concordium_arcanum: { route: 'invitation', threshold: 66, selection: [20, 35, 25, 15, 0, 5], disciplines: [35, 45, 10, 0, 0, 0, 0, 10], places: 8, field: 240, season: 'winter' },
  grand_forge_collegium: { route: 'invitation', threshold: 59, selection: [30, 30, 15, 15, 5, 5], disciplines: [15, 10, 15, 0, 60, 0, 0, 0], places: 8, field: 80, season: 'spring' },
};

/** What an academy can see of an applicant. A discipline absent from `prof` was never shown. */
export interface Record_ {
  prof: Partial<Record<Disc, number>>;
  attr: Partial<Record<Disc, number>>;
  /** noisy observed learning rates, one per observer, discipline and season */
  rates: { d: Disc; rate: number }[];
  appraisal: Partial<Record<Disc, number>>;
  /** independent observations per discipline */
  seen: Partial<Record<Disc, number>>;
  /** marks from published Assessment letters */
  letters: Partial<Record<Disc, number>>;
  /** this application's trial */
  trial?: number;
  varied: number;
  background: Partial<Record<Disc, number>>;
  reputation: number;
}
export interface Score { total: number; growth: number; primary: number; confidence: number; parts: Record<'ability' | 'growth' | 'trial' | 'curriculum' | 'background' | 'reputation', number | undefined> }

const clamp = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));
const mean = (v: number[]) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : undefined);
/** Weighted mean over the parts that exist: a missing part's weight is spread over the others. */
function blend(parts: [number | undefined, number][]): number | undefined {
  const have = parts.filter((p): p is [number, number] => p[0] !== undefined && p[1] > 0);
  const w = have.reduce((n, p) => n + p[1], 0);
  return w ? have.reduce((n, p) => n + p[0] * p[1], 0) / w : undefined;
}
const weight = (a: Profile, d: Disc) => a.disciplines[DISC.indexOf(d)];
const over = (a: Profile, f: (d: Disc) => number) => DISC.reduce((n, d) => n + weight(a, d) * f(d), 0) / a.disciplines.reduce((x, y) => x + y, 0);

export const confidenceOf = (r: Record_, d: Disc) => Math.min(1, (r.seen[d] ?? 0) / 6 + (r.appraisal[d] !== undefined ? 0.25 : 0));
/** Estimated growth = 50 + confidence x (observed - 50). What the academy believes, not what is true. */
export function estimatedGrowth(r: Record_, d: Disc): number {
  const own = mean(r.rates.filter(x => x.d === d).map(x => x.rate));
  const transfer = mean(r.rates.filter(x => x.d !== d).map(x => x.rate));
  const observed = blend([[own, 60], [transfer, 25], [r.appraisal[d], 15]]) ?? 50;
  return clamp(50 + confidenceOf(r, d) * (observed - 50));
}
/** Current ability in one discipline. Mastered techniques and accomplishments have no data an academy can read yet: their weight is redistributed. */
export function ability(r: Record_, d: Disc): number {
  const prof = r.prof[d] ?? 0;
  if (!prof) return 0;
  const shown = blend([[r.attr[d], 25], [prof, 25], [r.varied, 15]])!;
  // a published letter is demonstrated performance when it adds to what is already seen; a modest one never counts against, or sitting would be a mistake
  return Math.max(shown, blend([[r.attr[d], 25], [prof, 25], [r.varied, 15], [r.letters[d], 10]])!);
}
/** The disciplines an academy is chiefly about: proficiency there is what a specialist place asks for. */
const chief = (a: Profile) => { const top = Math.max(...a.disciplines); return DISC.filter(d => weight(a, d) >= Math.min(35, top)); };

export function score(r: Record_, academy: string, door?: string): Score {
  const a = doorOf(academy, door);
  const shown = DISC.filter(d => (r.prof[d] ?? 0) > 0);
  const top = Math.max(...a.disciplines);
  const total = shown.reduce((n, d) => n + r.prof[d]!, 0);
  const best = chief(a).reduce((x, d) => ((r.prof[d] ?? 0) > (r.prof[x] ?? 0) ? d : x), chief(a)[0]);
  const letters = DISC.filter(d => weight(a, d) >= 15 && r.letters[d] !== undefined).map(d => r.letters[d]!);
  // everyone is schooled, so time at lessons never makes someone look less fitted to a trade
  const fit = (ds: Disc[]) => { const all = ds.reduce((n, d) => n + r.prof[d]!, 0); return all ? (100 * ds.reduce((n, d) => n + r.prof[d]! * Math.sqrt(weight(a, d) / top), 0)) / all : 0; };
  const marks = [...letters, ...(r.trial !== undefined ? [r.trial] : [])];
  const parts: Score['parts'] = {
    ability: over(a, d => ability(r, d)),
    growth: over(a, d => estimatedGrowth(r, d)),
    trial: marks.length ? Math.max(...marks) : undefined,
    // how much of what they can do is what is taught here; the root keeps a side subject from counting for nothing
    curriculum: total ? Math.max(fit(shown), fit(shown.filter(d => d !== 'research'))) : undefined,
    background: over(a, d => r.background[d] ?? 0),
    reputation: r.reputation,
  };
  const s = a.selection;
  const sum = (trial: number | undefined) => blend([[parts.ability, s[0]], [parts.growth, s[1]], [trial, s[2]], [parts.curriculum, s[3]], [parts.background, s[4]], [parts.reputation, s[5]]])!;
  // with no trial, a published letter counts only when it helps: sitting the Assessment is never a mistake
  const value = r.trial === undefined ? Math.max(sum(parts.trial), sum(undefined)) : sum(parts.trial);
  return { total: Math.round(value * 10) / 10, growth: parts.growth!, primary: r.prof[best] ?? 0, confidence: confidenceOf(r, best), parts };
}

export interface Entry { id: string; total: number; growth: number; primary: number; confidence: number; tie: number }
/** 70% standard places, 20% specialist, 10% discretionary; unfilled reserved places go back to qualified standard applicants. */
export function select(entries: Entry[], places: number, threshold: number): Set<string> {
  const ranked = [...entries].sort((a, b) => b.total - a.total || b.growth - a.growth || a.tie - b.tie || (a.id < b.id ? -1 : 1));
  // rounding must never leave a small academy with no place for potential
  const discretionary = places >= 3 ? Math.max(1, Math.round(places * 0.1)) : 0;
  const specialist = Math.min(places - discretionary, Math.round(places * 0.2)), standard = places - discretionary - specialist;
  const got = new Set<string>();
  const fill = (n: number, ok: (e: Entry) => boolean) => { for (const e of ranked) { if (n <= 0) return; if (!got.has(e.id) && ok(e)) { got.add(e.id); n--; } } };
  fill(standard, e => e.total >= threshold);
  fill(specialist, e => e.primary >= 75 && e.total >= threshold - 8);
  fill(discretionary, e => e.growth >= 70 && e.confidence >= 0.6 && e.total >= threshold - 10);
  fill(places - got.size, e => e.total >= threshold);
  return got;
}
