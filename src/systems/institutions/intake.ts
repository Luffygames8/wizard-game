/**
 * S12 competitive intake (docs/S12_SPEC.md), opening-test lives only: what academies get to see (gathered each season), applications and trials, one intake a year per
 * academy against a field drawn from the world's seed, and the letters that follow. Other systems' state is read as plain data; every draw is derived, so a reload changes nothing.
 */
import { SEASONS } from '../../data/schemas';
import {
  ageYears, chance, find, get, isOpeningLife, log, pick, registerAction, registerActionOptions, registerPostAction, registerSeasonHook, rint, seasonName,
  startEvent, weighted, withDerivedRng, xpToNext, COMING_OF_AGE, HOUR, SEASON_MINUTES, type RunState,
} from '../../core';
import { st } from './state';
import { REAPPLY_COOLDOWN } from './academy';
import { ACADEMIES, DISC, OWN_SESSIONS, doorOf, score, select, type Disc, type Entry, type Record_ } from './admission';

export const OFFER_SEASONS = 8;
export const MAX_OFFERS = 3;
export const APPROACH = { steady: [11, 19], careful: [7, 23], ambitious: [3, 27] } as const;
export type Approach = keyof typeof APPROACH;
export const LETTER_MARK: Record<string, number> = { S: 95, A: 84, B: 72, C: 58, D: 43, E: 28, F: 10 };
const ATTR: Record<Disc, string> = { research: 'intellect', magic: 'intellect', alchemy: 'intellect', martial: 'might', smithing: 'might', bond: 'charisma', faith: 'willpower', exploration: 'agility' };
const TRACKS: Record<string, Disc> = { magic: 'magic', martial: 'martial', style: 'martial', alchemy: 'alchemy', smithing: 'smithing', bond: 'bond', faith: 'faith', exploration: 'exploration', research: 'research' };
/** who can judge aptitude in what; the guardian keeps the lamp */
const SPECIALIST: Partial<Record<Disc, string>> = { smithing: 'hl_miller_odo', alchemy: 'hl_herbalist_wren', bond: 'hl_tamer_bramble', exploration: 'hl_reeve_hollis' };
const TRADE: Record<string, Disc[]> = { farmer: ['bond', 'exploration'], smith: ['smithing'], healer: ['alchemy'], merchant: ['research', 'exploration'] };
/** how long the unnamed applicants have been at it, in seasons */
const FIELD_SEASONS = [6, 24] as const as unknown as [number, number];
const TALENT_WEIGHTS = [40, 28, 16, 9, 4.5, 2, 0.5], TALENT_RATE = [1, 1.15, 1.3, 1.5, 1.75, 2.05, 2.4];

export interface Evidence { last: Partial<Record<Disc, number>>; obs: { d: Disc; by: string; turn: number; rate: number }[]; appraisals: { d: Disc; by: string; turn: number; score: number }[] }
export interface Intake { places: number; reserved: number; applicants: number; hero?: 'offered' | 'standard' | 'full' | 'no_trial' | 'unpractised'; /** the side door that took the hero, if it was not the main one */ door?: string; /** the hero's score when it was decided: kept for balance work, never shown */ score?: number }
export interface Recruiting {
  v: 1; ev: Evidence;
  apps: Record<string, { turn: number; trial?: number; /** the same sitting as each side door will mark it */ side?: Record<string, number> }>;
  invited: Record<string, number>;
  waiting: { academy: string; turn: number; door?: string }[];
  places: Record<string, { academy: string; turn: number; /** gone up to it: said once, never again */ left?: boolean }>;
  intakes: Record<string, Intake>;
}
export interface Letter { academy: string; turn: number; until: number; door?: string }

type Child = { practice?: Record<string, number>; lessons?: number; ledger?: { season: number; base: Record<string, number>; ever: string[] } };
type Awake = { household?: string[]; peers?: string[]; people?: Record<string, unknown>; cohorts?: Record<string, { atMinute: number; members: string[] }> };
type Assessed = { results?: { turn: number; letters: Record<string, string>; place: number; of: number; published: boolean }[] };
const childOf = (s: RunState) => (s.sys.childhood ?? {}) as Child;
const awake = (s: RunState) => (s.sys.awakening ?? {}) as Awake;
/** The child who lived the opening: a successor keeps the world's flags but never this record. */
export const applicantHero = (s: RunState) => isOpeningLife(s) && !!awake(s).people?.hero && s.status === 'active';
const awakenTurn = (s: RunState) => {
  const c = Object.values(awake(s).cohorts ?? {}).find(c => c.members.includes('hero'));
  return c ? Math.round(c.atMinute / SEASON_MINUTES) : 0;
};
export const recruiting = (s: RunState) => (st(s).recruiting ??= { v: 1, ev: { last: {}, obs: [], appraisals: [] }, apps: {}, invited: {}, waiting: [], places: {}, intakes: {} });
/** Offers that still stand. */
export const openLetters = (s: RunState) => ((s.sys.institutions as { letters?: Letter[] } | undefined)?.letters ?? []).filter(l => s.clock.turn < l.until && !!find('academy', l.academy));

const clamp = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));
const reference = (n: number) => 8 * Math.pow(n, 0.85);
const profOf = (practice: number, n: number) => (practice > 0 ? 100 * (1 - Math.exp((-1.1 * practice) / reference(n))) : 0);
const attrMark = (value: number, age: number) => clamp(50 + 12 * (value - 5 - 0.25 * (Math.min(20, age) - 10)));
const published = (s: RunState) => ((s.sys.assessment as Assessed | undefined)?.results ?? []).filter(r => r.published);
const sessionsWith = (s: RunState, npc: string, d: Disc) => Number(s.flags[`know:${npc}:sessions:${d}`] ?? 0);
const teacherId = (s: RunState) => s.flags['morning:teacher'] as string | undefined;

const shared = (s: RunState, d: Disc) => Object.entries(s.flags).reduce((n, [k, v]) => (k.startsWith('know:') && k.endsWith(`:sessions:${d}`) ? n + Number(v) : n), 0);
/** A place is for those who have done the work themselves (or, grown, hold a rank in it): talent and schooling alone open nothing. */
export const dedicated = (s: RunState, academy: string, door?: string) => {
  const d = doorOf(academy, door), tracks = Object.values((s.sys.progress ?? {}) as Record<string, { system: string; rank: number }>);
  const taught = DISC.filter((_, n) => d.disciplines[n] >= 35);
  // work in either half of a pair counts towards the month; a rank counts once it is more than the one a calling starts with
  return taught.reduce((n, x) => n + shared(s, x), 0) >= OWN_SESSIONS || tracks.some(t => taught.includes(TRACKS[t.system]) && t.rank >= 2);
};

/** What an academy can see of the hero today. */
export function heroRecord(s: RunState, academy?: string, door?: string): Record_ {
  const c = childOf(s), ev = (st(s).recruiting?.ev ?? { obs: [], appraisals: [] }) as Evidence;
  const n = clamp(s.clock.turn - awakenTurn(s), 2, 24);
  const race = find('race', s.hero.race) as { attrs?: Record<string, number> } | undefined;
  const r: Record_ = { prof: {}, attr: {}, rates: ev.obs.map(o => ({ d: o.d, rate: o.rate })), appraisal: {}, seen: {}, letters: {}, varied: 0, background: {}, reputation: 0 };
  const tracks = (s.sys.progress ?? {}) as Record<string, { system: string; rank: number; xp: number; mult: number; capBonus: number; ready: boolean; maxRank?: number }>;
  for (const d of DISC) {
    let prof = profOf(c.practice?.[d] ?? 0, n);
    for (const t of Object.values(tracks)) if (TRACKS[t.system] === d) {
      const age = ageYears(s), ref = age >= 30 ? 4 : age >= 25 ? 3 : age >= 20 ? 2 : 1;
      prof = Math.max(prof, 100 * (1 - Math.exp((-1.1 * (t.rank + Math.min(1, t.xp / Math.max(1, xpToNext(s, t as never))))) / ref)));
    }
    if (prof > 0) r.prof[d] = prof;
    r.attr[d] = attrMark(((s.hero.attrs as Record<string, number>)[ATTR[d]] ?? 0) - (race?.attrs?.[ATTR[d]] ?? 0), ageYears(s));
  }
  for (const a of ev.appraisals) r.appraisal[a.d] = a.score;
  for (const o of ev.obs) r.seen[o.d] = (r.seen[o.d] ?? 0) + 1;
  for (const res of published(s)) for (const [d, l] of Object.entries(res.letters) as [Disc, string][]) {
    r.seen[d] = (r.seen[d] ?? 0) + 1; r.letters[d] = Math.max(r.letters[d] ?? 0, LETTER_MARK[l] ?? 0);
  }
  const breadth = DISC.filter(d => (c.practice?.[d] ?? 0) >= 4).length;
  r.varied = 60 * Math.min(1, new Set(ev.obs.map(o => o.turn)).size / 6) + 40 * Math.min(1, Math.max(0, breadth - 1) / 3);
  // the guardian's work, time beside someone who does it, and preparation: never what the household owns or ranks
  const guardian = awake(s).household?.[0], trade = guardian ? TRADE[s.npcs[guardian]?.role ?? ''] ?? [] : [];
  for (const d of DISC) {
    const beside = shared(s, d);
    r.background[d] = clamp((trade.includes(d) ? 15 + (c.ledger?.ever.includes(`${guardian}:home_trade`) ? 20 : 0) : 0) + Math.min(40, 2 * beside) + (d === 'research' ? Math.min(25, c.lessons ?? 0) : 0));
  }
  const household = awake(s).household ?? [];
  const known = Object.entries(s.relations).filter(([id, v]) => v.value >= 25 && !household.includes(id)).length;
  r.reputation = clamp(20 + 10 * Math.min(5, known) + (s.flags['orchard:report'] ? 15 : 0) + (DISC.some(d => (r.letters[d] ?? 0) >= LETTER_MARK.B) ? 15 : 0));
  if (academy) r.trial = st(s).recruiting?.apps[academy]?.trial;
  // a side door marks the same sitting in its own work
  const side = door ? st(s).recruiting?.apps[academy!]?.side?.[door] : undefined;
  if (side !== undefined) r.trial = side;
  return r;
}

/**
 * A competitor's observable record, drawn the way a childhood is lived: one main interest (from what this academy teaches), some schooling, a learning rate of their own
 * and only so many people watching. Used for the unnamed field and for the named children of the hero's cohort, and scored by the same function as the hero.
 */
function drawRecord(s: RunState, academy: string, n: number, door?: string): Record_ {
  const a = doorOf(academy, door);
  const d = weighted(s, [...DISC], x => a.disciplines[DISC.indexOf(x)] + 3)!;
  const talent = () => TALENT_RATE[weighted(s, TALENT_WEIGHTS.map((_, i) => i), i => TALENT_WEIGHTS[i])!];
  const diligence = 0.55 + rint(s, 0, 45) / 100, age = 10 + n / 4;
  const r: Record_ = { prof: {}, attr: {}, rates: [], appraisal: {}, seen: {}, letters: {}, varied: 0, background: {}, reputation: rint(s, 20, 65) };
  const interests: [Disc, number][] = [[d, 1], ['research', 0.7]];
  // a side door that asks for two things draws people who have done both, or a pair applicant would have no one to be measured against
  const second = door ? DISC.find(x => x !== d && a.disciplines[DISC.indexOf(x)] >= 35) : undefined;
  if (second && chance(s, 0.6)) interests.push([second, 1]);
  if (chance(s, 0.3)) interests.push([pick(s, DISC.filter(x => x !== d && x !== 'research')), 0.4]);
  for (const x of DISC) r.attr[x] = clamp(50 + rint(s, -18, 18));
  // every trait of the person is drawn before anything that depends on how long they have been at it
  const traits = interests.map(() => ({ rate: talent(), background: rint(s, 0, 60), appraised: chance(s, 0.3), eye: rint(s, -8, 8), looks: Array.from({ length: 6 }, () => rint(s, -12, 12)) }));
  interests.forEach(([x, share], i) => {
    const p = traits[i], believed = 50 + 42 * Math.log2(p.rate);
    r.prof[x] = Math.max(r.prof[x] ?? 0, profOf(8 * n * diligence * share * p.rate, n));
    const looks = Math.min(6, Math.round(n * diligence * share));
    r.seen[x] = looks;
    for (const w of p.looks.slice(0, looks)) r.rates.push({ d: x, rate: clamp(believed + w) });
    if (looks >= 6 && p.appraised) r.appraisal[x] = clamp(believed + p.eye);
    r.background[x] = p.background;
  });
  r.varied = 60 * Math.min(1, n / 8) + 40 * Math.min(1, (interests.length - 1) / 3);
  if (n >= 4 && chance(s, 0.5)) r.letters[d] = LETTER_MARK[['F', 'E', 'D', 'C', 'B'][clamp(Math.floor((r.prof[d] ?? 0) / 20), 0, 4)]];
  if (a.route === 'open') { const x = bestSubject(r, academy, door); r.trial = clamp(0.6 * (r.prof[x] ?? 0) + 0.25 * r.attr[x]! + rint(s, ...(APPROACH.steady as unknown as [number, number]))); }
  return r;
}
const entry = (s: RunState, id: string, r: Record_, academy: string, shift = 0, door?: string): Entry => {
  const v = score(r, academy, door);
  return { id, total: v.total + shift, growth: v.growth, primary: v.primary, confidence: v.confidence, tie: rint(s, 0, 1_000_000) };
};

/** Which academy a named child applies to this year: the one they stand best with. */
function peerChoice(s: RunState, npc: string, year: number): { academy: string; rec: Record_ } {
  return withDerivedRng(s, `recruit:peer:${npc}:${year}`, () => {
    const n = clamp(s.clock.turn - awakenTurn(s), 2, 24);
    // the person is the same from year to year; only their years of practice grow
    const lean = withDerivedRng(s, `recruit:peer:${npc}`, () => pick(s, Object.keys(ACADEMIES).filter(a => ACADEMIES[a].route !== 'invitation')));
    const rec = withDerivedRng(s, `recruit:peer:${npc}:record`, () => drawRecord(s, lean, n));
    return { academy: lean, rec };
  });
}

/** The unnamed field's scores for one intake, for balance work. */
export const fieldScores = (s: RunState, academy: string, door?: string) => withDerivedRng(s, `recruit:field:${academy}${door ? `:${door}` : ''}:${s.clock.turn}`, () =>
  Array.from({ length: doorOf(academy, door).field }, (_, i) => entry(s, `f${i}`, drawRecord(s, academy, rint(s, ...FIELD_SEASONS), door), academy, 0, door).total));

/** One academy decides, once. */
export function holdIntake(s: RunState, academy: string, strength = 0) {
  const a = ACADEMIES[academy], key = `${academy}:${s.clock.turn}`;
  if (!a || !find('academy', academy)) return;
  const R = recruiting(s);
  if (R.intakes[key]) return;
  const S = st(s), name = find('academy', academy)!.name;
  // an answer that waited for room in a full hand lapses when the academy decides again
  if (R.waiting.some(w => w.academy === academy)) { R.waiting = R.waiting.filter(w => w.academy !== academy); log(s, `The place ${name} kept for you has gone to another.`, 'info'); }
  // a place kept for a letter is kept at the door that wrote it; nobody already studying somewhere holds one open
  const kept = (door?: string) => (S.academy ? 0 : openLetters(s).filter(l => l.academy === academy && l.door === door).length);
  const reserved = kept();
  const places = Math.max(0, a.places - reserved);
  const app = R.apps[academy];
  let heroState: Intake['hero'];
  if (app && a.route === 'open' && app.trial === undefined) heroState = 'no_trial';
  const applying = !!app && !heroState && !S.academy;
  const year = Math.floor(s.clock.turn / 4);
  const peers = (awake(s).peers ?? []).filter(npc => !R.places[npc] && s.npcs[npc]?.alive).map(npc => ({ npc, ...peerChoice(s, npc, year) })).filter(c => c.academy === academy);
  /** One door's decision: the hero if they are still looking, the classmates still looking, and a field of its own. Every door scores everyone the same way. */
  const hold = (door: string | undefined, seats: number) => withDerivedRng(s, `recruit:field:${door ? `${academy}:${door}:${s.clock.turn}` : key}`, () => {
    const d = doorOf(academy, door);
    const entries: Entry[] = [];
    if (applying && !heroGot && dedicated(s, academy, door)) entries.push(entry(s, 'hero', heroRecord(s, academy, door), academy, 0, door));
    // classmates apply at the main door, whether or not the hero applies at all
    const named = door ? [] : peers.map(c => c.npc);
    if (!door) for (const c of peers) entries.push(entry(s, c.npc, c.rec, academy));
    // a strong or a weak year
    const shift = rint(s, -4, 4) + strength;
    for (let i = named.length; i < d.field; i++) entries.push(entry(s, `f${i}`, drawRecord(s, academy, rint(s, ...FIELD_SEASONS), door), academy, shift, door));
    const got = select(entries, seats, d.threshold);
    for (const npc of named) if (got.has(npc)) { R.places[npc] = { academy, turn: s.clock.turn }; log(s, `Word goes round Millbrook: ${s.npcs[npc].name} has a place at ${name}${ageYears(s) < COMING_OF_AGE ? ', to take up at sixteen' : ''}.`, 'info'); }
    return { got, seats };
  });
  let heroGot = false, heroDoor: string | undefined, filled = false, worked = false, mine: number | undefined;
  for (const door of [undefined, ...(a.doors ?? []).map(d => d.id)]) {
    if (door && (!applying || heroGot)) break;
    const d = doorOf(academy, door), seats = Math.max(0, d.places - kept(door));
    const { got } = hold(door, seats);
    if (!applying) continue;
    const total = score(heroRecord(s, academy, door), academy, door).total;
    mine = Math.max(mine ?? 0, total);
    if (!dedicated(s, academy, door)) continue;
    worked = true;
    if (got.has('hero')) { heroGot = true; heroDoor = door; }
    // "full" only when the places really were filled; anyone else who missed out missed the standard
    else if (got.size >= seats && total >= d.threshold - 8) filled = true;
  }
  if (applying) heroState = heroGot ? 'offered' : !worked ? 'unpractised' : filled ? 'full' : 'standard';
  R.intakes[key] = { places, reserved, applicants: a.field + (applying ? 1 : 0), ...(heroState ? { hero: heroState } : {}), ...(heroDoor ? { door: heroDoor } : {}), ...(mine !== undefined ? { score: mine } : {}) };
  for (const k of Object.keys(R.intakes)) if (s.clock.turn - Number(k.split(':')[1]) > 8) delete R.intakes[k];
  if (!heroState) return;
  delete R.apps[academy];
  if (heroState === 'offered') { delete R.invited[academy]; deliver(s, academy, heroDoor); return; }
  if (heroState === 'no_trial') { log(s, `${name} decided without you: you never sent your trial. You may apply again.`, 'info'); return; }
  const again = a.route === 'invitation' ? 'Their invitation stands while it lasts, and you may answer it again.' : 'You may apply again.';
  log(s, heroState === 'unpractised' ? `${name} has not offered you a place: they ask to see about a month of your own work in what they chiefly teach, beyond lessons, or a second rank earned in it. ${again}` : heroState === 'full' ? `${name} has filled its places. Yours was close. ${again}` : `${name} has not offered you a place: the standard was not met this year. ${again}`, 'info');
  scene(s, 'rc_none');
}

function scene(s: RunState, id: string) {
  if (!find('event', id) || s.queue.includes(id) || s.pending?.id === id) return;
  if (s.pending) s.queue.push(id); else startEvent(s, id);
}
/** A letter of place: into the hand if there is room, otherwise the answer waits. */
export function deliver(s: RunState, academy: string, door?: string) {
  const S = st(s), R = recruiting(s), name = find('academy', academy)!.name, held = openLetters(s);
  if (held.some(l => l.academy === academy)) return;
  if (held.length >= MAX_OFFERS) {
    R.waiting.push({ academy, turn: s.clock.turn, ...(door ? { door } : {}) });
    log(s, `${name} has a place for you, but you already hold ${MAX_OFFERS} letters. Turn one down to take theirs.`, 'gold');
    return;
  }
  S.letters = [...held, { academy, turn: s.clock.turn, until: s.clock.turn + OFFER_SEASONS, ...(door ? { door } : {}) }];
  log(s, `A letter offering a place has come from ${name}${door ? `, sent by ${ACADEMIES[academy].doors!.find(d => d.id === door)!.name}` : ''}.`, 'gold');
  scene(s, 'rc_letters');
}
function fillHand(s: RunState) {
  const R = st(s).recruiting; if (!R) return;
  while (!st(s).academy && R.waiting.length && openLetters(s).length < MAX_OFFERS) { const w = R.waiting.shift()!; deliver(s, w.academy, w.door); }
}

function invite(s: RunState, academy: string, why: string) {
  const R = recruiting(s), S = st(s);
  if (R.invited[academy] !== undefined || S.academy?.id === academy || S.graduated.includes(academy) || S.expelled.includes(academy) || openLetters(s).some(l => l.academy === academy)) return;
  R.invited[academy] = s.clock.turn;
  log(s, `${find('academy', academy)!.name} invites you to apply, having heard of ${why}. There is nothing to pay and no trial to sit.`, 'gold');
  scene(s, 'rc_invite');
}
const chiefIn = (academy: string, d: Disc) => ACADEMIES[academy].disciplines[DISC.indexOf(d)] >= 35;
const invitational = () => Object.keys(ACADEMIES).filter(a => ACADEMIES[a].route === 'invitation' && find('academy', a));

/** An outstanding published Assessment draws the academies that write first. Once for each sitting. */
export function judgeResults(s: RunState) {
  if (!applicantHero(s)) return;
  const r = [...published(s)].reverse()[0];
  if (!r) return;
  const S = st(s);
  if (r.turn <= (S.judged ?? -1)) return;
  S.judged = r.turn;
  if (r.place / r.of > 0.02) return;
  for (const a of invitational()) if (Object.entries(r.letters).some(([d, l]) => chiefIn(a, d as Disc) && LETTER_MARK[l] >= LETTER_MARK.A)) invite(s, a, 'your Assessment');
}

/** At each season's end: one observation per discipline from whoever watched, and a specialist's opinion once they have watched long enough. */
export function gather(s: RunState) {
  if (!applicantHero(s)) return;
  const c = childOf(s), R = recruiting(s), ev = R.ev;
  const fresh = !Object.keys(ev.last).length && !ev.obs.length && s.clock.turn > awakenTurn(s) + 1;   // a save from before this: do not read years of practice as one season
  const teacher = teacherId(s);
  for (const d of DISC) {
    const now = c.practice?.[d] ?? 0, before = ev.last[d] ?? 0, base = c.ledger?.season === s.clock.turn - 1 ? c.ledger.base[d] ?? 0 : 0;
    ev.last[d] = now;
    if (fresh || base < 1 || now <= before) continue;
    const by = d === 'research' ? teacher : Object.keys(s.flags).filter(k => k.startsWith('know:') && k.endsWith(`:sessions:${d}`)).sort((a, b) => Number(s.flags[b]) - Number(s.flags[a]) || (a < b ? -1 : 1))[0]?.split(':')[1];
    if (!by) continue;
    const ratio = clamp((now - before) / base, 0.5, 3);
    // each observer leans their own way, and no single look is exact
    const bias = withDerivedRng(s, `recruit:eye:${by}:${d}`, () => rint(s, -6, 6) + rint(s, -6, 6));
    const wobble = withDerivedRng(s, `recruit:look:${by}:${d}:${s.clock.turn}`, () => rint(s, -6, 6) + rint(s, -6, 6));
    ev.obs.push({ d, by, turn: s.clock.turn - 1, rate: clamp(50 + 42 * Math.log2(ratio) + bias + wobble) });
  }
  for (const d of DISC) {
    const rates = ev.obs.filter(o => o.d === d).map(o => o.rate);
    if (!rates.length || ev.appraisals.some(a => a.d === d)) continue;
    const by = d === 'research' || d === 'magic' ? teacher : d === 'faith' ? awake(s).household?.[0] : SPECIALIST[d];
    if (!by || !s.npcs[by]?.alive) continue;
    const watched = d === 'research' ? rates.length >= 6 : sessionsWith(s, by, d) >= 10;
    if (!watched) continue;
    const value = clamp(rates.reduce((a, b) => a + b, 0) / rates.length + withDerivedRng(s, `recruit:appraise:${by}:${d}`, () => rint(s, -8, 8)));
    ev.appraisals.push({ d, by, turn: s.clock.turn, score: value });
    if (value >= 80) for (const a of invitational()) if (chiefIn(a, d)) invite(s, a, `what ${s.npcs[by].name} has seen`);
  }
}

/** A classmate who won a place stays in Millbrook through childhood and goes up to it at sixteen: the smallest true change of circumstances the world can hold today. */
function classmatesLeave(s: RunState) {
  if (ageYears(s) < COMING_OF_AGE) return;
  const town = s.npcs[awake(s).household?.[0] ?? '']?.location;
  const company = (s.sys.social as { companions?: string[] } | undefined)?.companions ?? [];
  for (const [npc, p] of Object.entries(st(s).recruiting?.places ?? {})) {
    const n = s.npcs[npc], a = find('academy', p.academy);
    // someone travelling with the hero, or learning from them, has chosen otherwise for now
    if (p.left || !n?.alive || !a || n.location !== town || a.location === town || company.includes(npc) || n.mentor === 'hero') continue;
    n.location = a.location; p.left = true;
    log(s, `${n.name} leaves Millbrook for ${a.name}.`, 'info');
  }
}

/** What an academy is about to close: kept as a flag (a routine stops for it) and said once. */
export function markDue(s: RunState) {
  const R = st(s).recruiting; if (!R) return;
  const next = SEASONS[(SEASONS.indexOf(seasonName(s)) + 1) % 4];
  const due: [string, string][] = [
    ...Object.entries(R.apps).filter(([id, a]) => ACADEMIES[id]?.route === 'open' && a.trial === undefined && ACADEMIES[id].season === next).map(([id]) => [`trial:${id}`, `${find('academy', id)!.name} decides next season and you have not sent your trial.`] as [string, string]),
    ...openLetters(s).filter(l => l.until === s.clock.turn + 1).map(l => [`offer:${l.academy}:${l.turn}`, `The offer from ${find('academy', l.academy)!.name} lapses when this season ends.`] as [string, string]),
    ...Object.entries(R.invited).filter(([id, t]) => !st(s).academy && !R.apps[id] && find('academy', id) && s.clock.turn - t === OFFER_SEASONS - 1).map(([id]) => [`invite:${id}`, `The invitation from ${find('academy', id)!.name} runs out when this season ends.`] as [string, string]),
  ];
  const before = String(s.flags['recruit:due'] ?? '').split(' ');
  for (const [key, text] of due) if (!before.includes(key)) log(s, text, 'gold');
  if (due.length) { s.flags['recruit:due'] = due.map(d => d[0]).join(' '); s.flags['recruit:due_text'] = due.map(d => d[1]).join(' '); } else { delete s.flags['recruit:due']; delete s.flags['recruit:due_text']; }
}

export function intakeSeason(s: RunState) {
  if (!applicantHero(s)) return;
  classmatesLeave(s);
  const R = recruiting(s);
  for (const [a, turn] of Object.entries(R.invited)) {
    if (st(s).academy) R.invited[a] = s.clock.turn;   // it cannot be answered from another academy, so it does not run out there
    else if (s.clock.turn - turn >= OFFER_SEASONS && !R.apps[a]) delete R.invited[a];
  }
  for (const [id, a] of Object.entries(ACADEMIES)) if (a.season === seasonName(s)) holdIntake(s, id);
  fillHand(s);
  markDue(s);
}

/** Why the hero cannot apply there now, or true. */
export function mayApply(s: RunState, id: string): true | string {
  const a = ACADEMIES[id]; if (!a || !find('academy', id)) return 'Unknown academy';
  const S = st(s), R = S.recruiting;
  if (ageYears(s) < 10) return 'Too young';
  if (S.academy) return 'You already have a place';
  if (S.graduated.includes(id)) return 'Already graduated';
  if (S.expelled.includes(id)) return 'They will not have you back';
  if (openLetters(s).some(l => l.academy === id) || R?.waiting.some(w => w.academy === id)) return 'They have already offered you a place';
  if (R?.apps[id]) return 'You have applied; they decide in ' + a.season;
  if (S.rejected[id] !== undefined && s.clock.turn - S.rejected[id] < REAPPLY_COOLDOWN) return 'You left there recently; try again later';
  if (a.route === 'invitation' && R?.invited[id] === undefined) return 'They write first: an outstanding Assessment, or a specialist who has seen something rare in you';
  return true;
}
const ROUTE = { open: 'Open: apply and send a trial', portfolio: 'Portfolio: they read what you have done', invitation: 'By invitation' } as const;
const DISC_NAME: Record<Disc, string> = { research: 'study', magic: 'quiet attention', alchemy: 'herbs', martial: 'staff and footwork', smithing: 'ironwork', bond: 'animals', faith: 'the lamp observance', exploration: 'walking the bounds' };
/**
 * What a trial is shown in, for the hero and every rival alike: of what that door teaches (weight 15 or more), the one likely to be marked highest, so that doing more
 * never lowers the mark. Something never practised is never chosen while anything practised can be.
 */
function bestSubject(r: Record_, id: string, door?: string): Disc {
  const a = doorOf(id, door), taught = DISC.filter(d => a.disciplines[DISC.indexOf(d)] >= 15);
  const likely = (d: Disc) => (r.prof[d] ? 0.6 * r.prof[d]! + 0.25 * r.attr[d]! : 0);
  return taught.reduce((x, d) => (likely(d) > likely(x) ? d : x), taught[0]);
}
const trialSubject = (s: RunState, id: string, door?: string) => bestSubject(heroRecord(s), id, door);
/** "Shows study, and staff and footwork to the war-mages": every mark the one sitting will make. */
function shown(s: RunState, id: string) {
  const main = trialSubject(s, id);
  const others = (ACADEMIES[id].doors ?? []).flatMap(x => { const d = trialSubject(s, id, x.id); return d === main ? [] : [`${DISC_NAME[d]} to ${x.name}`]; });
  return [DISC_NAME[main], ...others].join(', and ');
}

export function installIntake() {
  registerSeasonHook('institutions:evidence', 505, gather);
  registerSeasonHook('institutions:intake', 508, intakeSeason);
  registerPostAction('recruit', judgeResults);
  const hero = (s: RunState) => applicantHero(s) && !st(s).academy;

  registerAction<{ academy: string }>({
    id: 'academy_send_application', name: 'Apply to an academy', category: 'academy', slots: 0, minutes: () => HOUR,
    desc: 'Free. Each asks to see a month’s work of your own beyond lessons in what it chiefly teaches (or a second rank earned in it), and decides once a year. The Concordium and the Grand Forge write first.',
    available: (s, p) => (!hero(s) ? 'hidden' : p?.academy ? mayApply(s, p.academy) : 'Choose an academy'),
    run: (s, p) => {
      recruiting(s).apps[p.academy] = { turn: s.clock.turn };
      const a = ACADEMIES[p.academy], name = get('academy', p.academy).name;
      markDue(s);
      return { ok: true, msg: `Your letter goes to ${name}. ${a.route === 'open' ? 'Send your trial before they decide' : 'Nothing more is needed'}; they decide in ${a.season}.` };
    },
  });
  registerActionOptions<{ academy: string }>('academy_send_application', s => Object.keys(ACADEMIES).filter(id => find('academy', id) && mayApply(s, id) === true)
    .map(id => ({ label: get('academy', id).name, params: { academy: id }, hint: `${ROUTE[ACADEMIES[id].route]}${ACADEMIES[id].doors ? `. Also heard by ${ACADEMIES[id].doors!.map(d => d.name).join(' and ')}` : ''} · ${ACADEMIES[id].places} places · decides in ${ACADEMIES[id].season} · no charge` })));

  const awaiting = (s: RunState) => Object.entries(st(s).recruiting?.apps ?? {}).filter(([id, a]) => ACADEMIES[id]?.route === 'open' && a.trial === undefined).map(([id]) => id);
  registerAction<{ academy: string; approach: Approach }>({
    id: 'academy_trial', name: 'Sit an academy’s trial', category: 'academy', slots: 0, minutes: () => 3 * HOUR,
    desc: 'A sealed task you can do where you are. Free, and once for each application.',
    available: (s, p) => (!hero(s) || !awaiting(s).length ? 'hidden' : p?.academy && awaiting(s).includes(p.academy) && p.approach in APPROACH ? true : 'Choose a trial'),
    run: (s, p) => {
      const app = recruiting(s).apps[p.academy], d = trialSubject(s, p.academy), r = heroRecord(s);
      // one draw for each application, whatever is shown; the way you go about it changes how wide it can fall
      const form = withDerivedRng(s, `recruit:trial:${p.academy}:${app.turn}`, () => rint(s, ...(APPROACH[p.approach] as unknown as [number, number])));
      // one sitting, one performance: every door adds the same to what it came to see
      const mark = (x: Disc) => clamp(Math.round(0.6 * (r.prof[x] ?? 0) + 0.25 * r.attr[x]! + form));
      app.trial = mark(d);
      const doors = ACADEMIES[p.academy].doors;
      if (doors) app.side = Object.fromEntries(doors.map(x => [x.id, mark(trialSubject(s, p.academy, x.id))]));
      markDue(s);
      return { ok: true, msg: `You seal your answer for ${get('academy', p.academy).name}. You showed them ${shown(s, p.academy)}.` };
    },
  });
  registerActionOptions<{ academy: string; approach: Approach }>('academy_trial', s => awaiting(s).flatMap(id => (Object.keys(APPROACH) as Approach[])
    .map(approach => ({ label: `${get('academy', id).name}: ${approach === 'steady' ? 'work steadily' : approach === 'careful' ? 'work carefully' : 'attempt something ambitious'}`, params: { academy: id, approach }, hint: `Shows ${shown(s, id)}` }))));

  registerAction<{ academy: string }>({
    id: 'academy_decline', name: 'Turn down an offer', category: 'academy', slots: 0, minutes: () => 0,
    desc: 'Give the place back. It costs nothing and you may apply again.',
    available: (s, p) => (!applicantHero(s) || !openLetters(s).length ? 'hidden' : p?.academy && openLetters(s).some(l => l.academy === p.academy) ? true : 'Choose an offer'),
    run: (s, p) => {
      st(s).letters = openLetters(s).filter(l => l.academy !== p.academy);
      fillHand(s);
      markDue(s);
      return { ok: true, msg: `You write back to ${get('academy', p.academy).name}: not this time.` };
    },
  });
  registerActionOptions<{ academy: string }>('academy_decline', s => openLetters(s).map(l => ({ label: get('academy', l.academy).name, params: { academy: l.academy }, hint: 'The place goes back to them' })));
}
