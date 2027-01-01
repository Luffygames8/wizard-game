/**
 * Childhood (roadmap Phase 2, spec §10, §12): every life starts at birth. Until coming of age the hero is in
 * childhood mode: only age-appropriate actions are allowed (enforced in core), each a real stretch of time (a year as
 * an infant, half a year in early childhood, a season from 7), so a life reaches 10 with several choices a year.
 * Family, region and race shape the actions, events, schooling and people met; talent is innate and hidden until
 * discovered; the profession (the old class) is chosen at 16 and childhood gains are kept.
 */
import { releaseKit } from '../../core/opening';
import { rollBirthTraits } from '../paths';
import { z } from 'zod';
import {
  registerAction, registerActionOptions, registerCondition, registerEffect, advanceMinutes, registerMode, registerRunStart, registerSeasonHook, registerItemHolder,
  find, all, get, sys, log, chance, rint, weighted, pick, applyEffects, newCtx, addRel, drawEvent, startEvent, gainCharXp,
  character, DISCIPLINES, revealTalent, setNpcAge, applyProfession, ageYears, ageStage, DAY, HOUR, SEASON_MINUTES, SLOT_MINUTES, COMING_OF_AGE, TALENT_LEVELS, isOpeningLife, openingAllows, openingLessonBlock,
  type RunState,
} from '../../core';
import { generateNpc } from '../social/npcs';
import { ATTR_PER_SEASON, LESSON_BASE, LESSONS_PER_ATTR, PRACTICE_BASE, RECOGNISED_AT, TALK_SEASONS, ledgerOf, practiceCredit, routineGain, sessionXp, sharedTime } from './ledger';

void registerItemHolder;
const O = 'childhood';
export { DISCIPLINES };
export type Discipline = (typeof DISCIPLINES)[number];
/** S3: what each interest is called to the child, and how far a practice tally has come. No level and no cap: names only, the top one at 25. */
export const INTEREST_NAMES: Record<Discipline, string> = { research: 'Study', magic: 'Quiet attention', alchemy: 'Herbs', bond: 'Animals', smithing: 'Mill ironwork', exploration: 'Walking the bounds', faith: 'The lamp observance', martial: 'Staff and footwork' };
export const INTEREST_STAGES: [number, string][] = [[25, 'Marked'], [10, 'Practised'], [4, 'Finding the way'], [0, 'Begun']];
export function interestsView(s: RunState): { id: Discipline; name: string; stage: string; focus: boolean }[] {
  // only the child who lived it: a successor keeps the world's flags but never the predecessor's experience
  if (!isOpeningLife(s) || !(s.sys.awakening as { people?: { hero?: unknown } } | undefined)?.people?.hero) return [];
  const practice = (s.sys.childhood as { practice?: Record<string, number> } | undefined)?.practice ?? {};
  // "tried" means a practice session was shared (lesson credit alone is not an interest), even when the season's credit was already spent
  const flags = Object.keys(s.flags); const tried = (d: Discipline) => s.flags['practise:focus'] === d || flags.some(k => k.startsWith('know:') && k.endsWith(`:sessions:${d}`));
  return DISCIPLINES.filter(tried).map(d => ({ id: d, name: INTEREST_NAMES[d], stage: INTEREST_STAGES.find(([n]) => (practice[d] ?? 0) + 1e-6 >= n)![1], focus: s.flags['practise:focus'] === d }));
}
/** Practice sessions shared in one interest, with anyone, ever. */
export const sessionsOf = (s: RunState, d: string) => Object.entries(s.flags).reduce((n, [k, v]) => (k.startsWith('know:') && k.endsWith(`:sessions:${d}`) ? n + Number(v) : n), 0);
/** Which profession each discipline points towards at coming of age. */
const PROFESSION_FOR: Partial<Record<Discipline, string>> = { magic: 'wizard', martial: 'swordsman', alchemy: 'alchemist', smithing: 'blacksmith', bond: 'beast_tamer' };

export interface ChildState {
  lessons: number; /** opening-test lives only: the world day of the last lesson (one a day) */ lessonDay?: number; schooling?: string; friends: string[]; rival?: string; mentor?: string; family: string[];
  /** practice per discipline */
  practice: Record<string, number>;
  omens: number[];
  /** attribute points gained from childhood activities (capped per attribute) */
  attrGains: Record<string, number>;
  /** the family purse set aside for coming of age */
  inheritance: number;
}
export const child = (s: RunState) => sys<ChildState>(s, O, () => ({ lessons: 0, friends: [], family: [], practice: {}, omens: [], attrGains: {}, inheritance: 0 }));
/** Opening-test lives (P1) may take a free lesson, but not the rewards that were sized for season-long steps (chores pay gold, play and wandering give XP): refused with a reason. */
/** A child in the opening may use academy actions once they hold an offer or a place (institutions state, read as plain data). */
const academyOpen = (s: RunState, id: string) => !!(s.sys.institutions as { academy?: unknown; home?: string } | undefined)?.academy
  || ['academy_set_out', 'academy_go_home', 'academy_send_application', 'academy_trial', 'academy_decline'].includes(id);
/** Childhood schooling ends here; a place at an academy that is still running does not. */
function closeSchooling(s: RunState) {
  const at = (s.sys.institutions as { academy?: { id: string } } | undefined)?.academy?.id;
  for (const e of character(s).education) if (!(e.kind === 'academy' && e.place === at)) e.toTurn ??= s.clock.turn;
}
const openingOnlyLessons = (s: RunState, id: string): string | undefined => (s.flags['opening:short_steps'] && id !== 'child_lessons' ? 'Not part of the opening test yet.' : undefined);
/** The running day count of the world calendar (whole days since turn 0). */
const dayNumber = (s: RunState) => Math.floor((s.clock.turn * SEASON_MINUTES + s.clock.slot * SLOT_MINUTES + s.clock.minute) / DAY);
/** An opening child's childhood ends at sixteen whether or not a calling is taken up (S7); every other life ends it by choosing a profession, as before. */
export const inChildhood = (s: RunState) => !s.hero.class && s.status === 'active' && !(isOpeningLife(s) && ageYears(s) >= COMING_OF_AGE);
const fam = (s: RunState) => find('family', s.hero.family)?.socialClass ?? 2;
const realm = (s: RunState) => find('region', find('location', s.location)?.region)?.realm ?? 'surface';

/** Real duration of one childhood step by age stage. */
export function childStepMinutes(s: RunState) {
  // opening-test lives (P1 youth layer): every childhood step is a few hours, never a season; every other life keeps the season-long steps below
  if (s.flags['opening:short_steps']) return 3 * HOUR;
  const st = ageStage(s);
  return st === 'infant' ? 4 * SEASON_MINUTES : st === 'early_child' ? 2 * SEASON_MINUTES : SEASON_MINUTES;
}
/** Basic education kind by family wealth and realm (spec §12). */
export function schoolingFor(s: RunState): { id: string; name: string; teaches: Discipline; quality: number } {
  if (realm(s) === 'underworld') return { id: 'crypt_school', name: 'the crypt-school of the ossuary scribes', teaches: 'research', quality: 2 };
  const c = fam(s);
  if (c >= 4) return { id: 'tutor', name: 'a private tutor', teaches: 'research', quality: 3 };
  if (c >= 2) return { id: 'village_school', name: 'the village school', teaches: 'research', quality: 2 };
  return chance(s, 0.5) ? { id: 'temple_school', name: 'the temple charity school', teaches: 'faith', quality: 1 } : { id: 'home', name: 'whatever your family can teach', teaches: 'exploration', quality: 1 };
}

type Schooling = ReturnType<typeof schoolingFor>;
const SCHOOLING: Record<string, Schooling> = {
  crypt_school: { id: 'crypt_school', name: 'the crypt-school of the ossuary scribes', teaches: 'research', quality: 2 },
  tutor: { id: 'tutor', name: 'a private tutor', teaches: 'research', quality: 3 },
  village_school: { id: 'village_school', name: 'the village school', teaches: 'research', quality: 2 },
  temple_school: { id: 'temple_school', name: 'the temple charity school', teaches: 'faith', quality: 1 },
  home: { id: 'home', name: 'whatever your family can teach', teaches: 'exploration', quality: 1 },
};
/** Most an attribute can grow from childhood activities (events can add more). */
export const CHILD_ATTR_CAP = 3;
function grow(s: RunState, attr: string, p = 1) {
  const ch = child(s);
  if (!chance(s, p) || (ch.attrGains[attr] ?? 0) >= CHILD_ATTR_CAP) return;
  ch.attrGains[attr] = (ch.attrGains[attr] ?? 0) + 1;
  applyEffects(s, [{ op: 'attr', id: attr as never, amount: 1 }], newCtx({ source: 'childhood' }));
}
const TALENT_WEIGHTS = [40, 28, 16, 9, 4.5, 2, 0.5];
/** Birth: innate talent (hidden), affinities from race and heritage, innate traits, family. */
function restoreStanding(s: RunState) {
  const f = find('family', s.hero.family);
  if (f && find('meter', 'social_class')) s.meters.social_class = Math.max(Number(s.meters.social_class ?? 0), f.socialClass);
}
export function birth(s: RunState) {
  const c = character(s);
  const race = find('race', s.hero.race);
  for (const d of DISCIPLINES) {
    let lvl = weighted(s, TALENT_WEIGHTS.map((w, i) => i), i => TALENT_WEIGHTS[i])!;
    if (d === 'magic' && race && Object.values(race.affinities).some(v => v >= 15)) lvl = Math.min(6, lvl + (chance(s, 0.4) ? 1 : 0));
    c.talent[d] = lvl;
  }
  for (const [aff, v] of Object.entries(race?.affinities ?? {})) c.affinities[aff] = Math.max(c.affinities[aff] ?? 0, Math.min(100, 20 + v));
  const schools = all('school' as any) as { id: string }[];
  if (schools.length) { const sc = pick(s, schools).id; c.affinities[sc] = Math.min(100, (c.affinities[sc] ?? 0) + rint(s, 10, 30)); }
  // innate traits from content, by weight (roadmap §6.21; see systems/paths)
  rollBirthTraits(s);
  const ch = child(s);
  const parent = generateNpc(s, { role: fam(s) >= 4 ? 'noble' : fam(s) <= 1 ? 'farmer' : pick(s, ['merchant', 'smith', 'farmer', 'healer']), race: s.hero.race, location: s.location });
  parent.name = `${parent.name} (your parent)`;
  setNpcAge(s, parent, rint(s, 18, 40));
  ch.family.push(parent.id); addRel(s, parent.id, 40);
  c.education.push({ kind: 'home', place: s.location, fromTurn: s.clock.turn });
  // the family's money is not the child's: it is set aside and handed over at coming of age
  ch.inheritance = s.gold; s.gold = 0;
  log(s, `${s.hero.name} is born into a ${find('family', s.hero.family)?.name?.toLowerCase() ?? 'humble'} family.`, 'info');
}

/** Add to the practice tally: talent and mentorship apply here, once. Character XP is the caller's business. */
function addPractice(s: RunState, d: Discipline, amount: number) {
  const ch = child(s); const c = character(s);
  const mult = [1, 1.15, 1.3, 1.5, 1.75, 2.05, 2.4][c.talent[d] ?? 0];
  ch.practice[d] = (ch.practice[d] ?? 0) + amount * mult * (ch.mentor && find('location', s.location) ? 1.25 : 1);
  // an opening child's credit comes in small shares, so a tally of exactly three can sum a hair short (S3 review); ordinary lives compare as before
  if (ch.practice[d] >= 3 - (isOpeningLife(s) ? 1e-6 : 0) && !c.talentKnown.includes(d)) revealTalent(s, d);
}
function practise(s: RunState, d: Discipline, amount: number) {
  addPractice(s, d, amount);
  gainCharXp(s, Math.round(20 * amount), 'training');
}
/** S1: an opening child's lesson, paid once through the ledger (docs/S1_SPEC.md). Returns whether anything was gained. */
function countedLesson(s: RunState, sc: { teaches: Discipline; quality: number }): boolean {
  const ch = child(s); const L = ledgerOf(s, ch);
  const xp = sessionXp(s, L);
  const credit = practiceCredit(L, sc.teaches, LESSON_BASE[sc.quality] ?? LESSON_BASE[2]);
  if (credit > 0) addPractice(s, sc.teaches, credit);
  L.lessons++;
  if (L.attr < ATTR_PER_SEASON && L.lessons >= (5 - sc.quality) * LESSONS_PER_ATTR && (ch.attrGains.intellect ?? 0) < CHILD_ATTR_CAP) { grow(s, 'intellect'); L.attr++; }
  return xp > 0 || credit > 0;
}
function noteSchooling(s: RunState, sc: { id: string }) {
  const ch = child(s);
  if (ch.schooling !== sc.id) { ch.schooling = sc.id; character(s).education.push({ kind: sc.id === 'tutor' ? 'tutor' : sc.id === 'home' ? 'home' : 'school', place: s.location, fromTurn: s.clock.turn }); }
}
/** An opening child's lesson, whether taken by hand or as part of a planned week (S4): one record, one reward path. */
function attendLesson(s: RunState): string {
  const sc = SCHOOLING.village_school; noteSchooling(s, sc); child(s).lessons++;
  return countedLesson(s, sc) ? `A lesson at ${sc.name}.` : `You go over familiar ground at ${sc.name}.`;
}
/** The day an activity was last done (the one-a-day rule). */
const activityDone = (s: RunState, id: string) => (child(s) as { ledger?: { done?: Record<string, number> } }).ledger?.done?.[id];
function maybeEvent(s: RunState, p = 0.35) {
  if (isOpeningLife(s)) return;   // no random childhood event interrupts an opening life's authored scenes (ordinary lives draw exactly as before)
  if (!chance(s, p)) return;
  const id = drawEvent(s, { only: ['childhood'] });
  if (id) startEvent(s, id);
}
const ACT = (o: { id: string; name: string; desc: string | ((s: RunState) => string); minAge: number; maxAge?: number; run: (s: RunState) => string; avail?: (s: RunState) => true | string }) =>
  registerAction({
    id: o.id, name: o.name, desc: o.desc, category: 'childhood', slots: 1, minutes: childStepMinutes, fatigueKey: o.id,
    available: s => (!inChildhood(s) ? 'hidden' : ageYears(s) < o.minAge || (o.maxAge !== undefined && ageYears(s) > o.maxAge) ? 'hidden' : openingOnlyLessons(s, o.id) ?? (o.avail ? o.avail(s) : true)),
    run: s => { const msg = o.run(s); maybeEvent(s); return { ok: true, msg }; },
  });

export function install() {
  registerMode({
    id: 'childhood', name: 'Childhood', priority: 40, active: inChildhood,
    // from 10, children may apply to academies (by letter or referral)
    allows: (s, a) => ((a.id === 'opening_wait_awakening' || a.id === 'opening_go_home') && !isOpeningLife(s) ? 'hidden' : openingAllows(s, a.id) || a.category === 'childhood' || (a.category === 'academy' && ageYears(s) >= 10 && (!s.flags['opening:short_steps'] || academyOpen(s, a.id))) || a.id === 'end_season' || a.id === 'use_item' || a.id === 'allocate_stat' || (isOpeningLife(s) && (a.id === 'smith_equip' || a.id === 'smith_unequip')) || s.flags[`child_exception:${a.id}`]
      ? true : 'Children cannot do that yet.'),
  });
  // S19: a supervised bout, for lives that fight by command. It costs time and pays nothing that could be farmed.
  registerAction({
    id: 'child_spar', name: 'Spar under watch', desc: 'A padded-stick bout with an adult watching: practice at handling a fight. It builds no skill or standing, and losing leaves you sore until you rest.', category: 'childhood', slots: 1, minutes: childStepMinutes, fatigueKey: 'child_spar',
    available: s => (!inChildhood(s) || !s.flags['combat:command'] || ageYears(s) < 12 || s.location !== 'millbrook' ? 'hidden' : s.pending ? 'Finish what is in front of you first.' : true),
    run: (s, _p, ctx) => { applyEffects(s, [{ op: 'combat', enemy: 'spar_partner', context: 'spar' } as never], ctx); return { ok: true, msg: 'The bout is over.' }; },
  });
  registerCondition('family', (s, a: string | string[]) => (Array.isArray(a) ? a : [a]).includes(s.hero.family ?? ''), { owner: O, schema: z.union([z.string(), z.array(z.string())]) });
  registerCondition('familyClass', (s, a: { min?: number; max?: number }) => fam(s) >= (a.min ?? -99) && fam(s) <= (a.max ?? 99), { owner: O, schema: z.object({ min: z.number().optional(), max: z.number().optional() }) });
  // S1: a shared activity with a classmate (docs/S1_SPEC.md). The one place such an activity pays; a limit stops the pay, never the activity.
  registerEffect('childActivity', (s, e, c) => {
    if (!isOpeningLife(s) || !inChildhood(s)) return;
    const L = ledgerOf(s, child(s));
    L.done[e.id] = dayNumber(s);
    s.flags[`after:tell:${e.id}`] = dayNumber(s);   // the classmate brings it up on a later day
    if (c.npc) { const got = sharedTime(s, L, c.npc, e.id); if (got) c.notes.push(`${s.npcs[c.npc]?.name ?? c.npc}: +${got}`); }
    sessionXp(s, L);   // no discipline practice: lessons are the only training until specialised activities exist
    advanceMinutes(s, e.minutes);
  }, { owner: O, schema: z.object({ op: z.literal('childActivity'), id: z.string(), minutes: z.number().int().positive() }).strict() });
  // an ordinary townsperson's old question: the same +amount as before for everyone; for an opening life it is routine time (season limit and ceiling)
  registerEffect('routineRel', (s, e, c) => {
    const id = c.npc; if (!id) return;
    let got = e.amount;
    if (isOpeningLife(s)) got = routineGain(s, ledgerOf(s, child(s)), id, e.amount);
    else addRel(s, id, e.amount);
    if (got) c.notes.push(`${s.npcs[id]?.name ?? id}: +${got}`);
  }, { owner: O, schema: z.object({ op: z.literal('routineRel'), amount: z.number().int().positive() }).strict() });
  // the same question asked inside an S2 scene: it pays when the old event would have been open again (the old event's `seen` mark is the record of it)
  registerEffect('routineTalk', (s, e, c) => {
    const id = c.npc; if (!id || !isOpeningLife(s)) return;
    const last = s.seen[e.event];
    if (last !== undefined && s.clock.turn - last < TALK_SEASONS) return;
    s.seen[e.event] = s.clock.turn;
    const got = routineGain(s, ledgerOf(s, child(s)), id, 1);
    if (got) c.notes.push(`${s.npcs[id]?.name ?? id}: +${got}`);
  }, { owner: O, schema: z.object({ op: z.literal('routineTalk'), event: z.string() }).strict() });
  // S4: the lesson of a planned day (the manual action does the same through attendLesson)
  registerEffect('childLesson', (s, e) => {
    if (!isOpeningLife(s) || !inChildhood(s) || child(s).lessonDay === dayNumber(s)) return;
    child(s).lessonDay = dayNumber(s); attendLesson(s); advanceMinutes(s, e.minutes);
  }, { owner: O, schema: z.object({ op: z.literal('childLesson'), minutes: z.number().int().positive() }).strict() });
  // S3: one practice session a day, with a person, paid once through the ledger (docs/S3_SPEC.md)
  registerEffect('childPractice', (s, e, c) => {
    if (!isOpeningLife(s) || !inChildhood(s)) return;
    const L = ledgerOf(s, child(s));
    L.done.practice = dayNumber(s);
    if (c.npc) {
      const got = sharedTime(s, L, c.npc, `practice:${e.discipline}`); if (got) c.notes.push(`${s.npcs[c.npc]?.name ?? c.npc}: +${got}`);
      const k = `know:${c.npc}:sessions:${e.discipline}`; const n = ((s.flags[k] as number | undefined) ?? 0) + 1; s.flags[k] = n;
      if (RECOGNISED_AT.includes(n)) s.queue.unshift(`pr_rec_${e.discipline}_${n}`);
    }
    sessionXp(s, L);
    const credit = practiceCredit(L, e.discipline, PRACTICE_BASE);
    if (credit > 0) addPractice(s, e.discipline as Discipline, credit);
    advanceMinutes(s, e.minutes);
  }, { owner: O, schema: z.object({ op: z.literal('childPractice'), discipline: z.enum(DISCIPLINES), minutes: z.number().int().positive() }).strict() });
  // S7: what changes on the day an opening child is grown. The purse set aside at birth is handed over; the youth layer's short steps end
  registerEffect('grownUp', s => {
    if (!isOpeningLife(s) || s.hero.class || ageYears(s) < COMING_OF_AGE || s.flags['grown:marked']) return;
    const ch = child(s);
    s.flags['grown:marked'] = s.clock.turn;
    delete s.flags['opening:short_steps'];
    closeSchooling(s);
    restoreStanding(s);
    releaseKit(s);
    s.fatigue = { repeats: 0 };
    if (ch.inheritance > 0) { applyEffects(s, [{ op: 'gold', amount: ch.inheritance }], newCtx({ source: 'inheritance' })); ch.inheritance = 0; }
  }, { owner: O, schema: z.object({ op: z.literal('grownUp') }).strict() });
  // S9: an interest the child has made their own and kept at. Counted in sessions, never in the practice tally, so talent cannot show through it
  registerCondition('practised', (s, a: { discipline: string; min: number }) => isOpeningLife(s) && s.flags['practise:focus'] === a.discipline && sessionsOf(s, a.discipline) >= a.min, { owner: O, schema: z.object({ discipline: z.enum(DISCIPLINES), min: z.number().int().positive() }).strict() });
  /** the activity has not been done yet today */
  registerCondition('childOpen', (s, id: string) => activityDone(s, id) !== dayNumber(s), { owner: O, schema: z.string() });
  registerRunStart('childhood:birth', 50, s => { if (!s.hero.class) birth(s); });

  ACT({ id: 'child_grow', name: 'Grow up at home', desc: 'A year in your family\'s care. What the household is shapes who you become.', minAge: 0, maxAge: 3,
    run: s => {
      const c = fam(s); const ctx = newCtx({ source: 'childhood' });
      if (c >= 4) { grow(s, chance(s, 0.5) ? 'intellect' : 'charisma'); return 'Nursemaids, picture-books and visitors in fine clothes.'; }
      if (c <= 0) { grow(s, 'willpower'); applyEffects(s, [{ op: 'res', id: 'health', amount: -3 }], ctx); return 'Cold nights and thin soup. You learn to endure.'; }
      grow(s, chance(s, 0.5) ? 'might' : 'luck'); return 'A noisy, ordinary, loving house.';
    } });
  ACT({ id: 'child_play', name: 'Play with other children', desc: 'Make friends (and a rival or two).', minAge: 4,
    run: s => {
      const ch = child(s);
      if (ch.friends.length < 3 && chance(s, 0.6)) {
        const f = generateNpc(s, { race: chance(s, 0.7) ? s.hero.race : undefined, location: s.location, young: true }); ch.friends.push(f.id); addRel(s, f.id, 25);
        log(s, `You make a friend: ${f.name}.`, 'good');
      } else if (!ch.rival && chance(s, 0.3)) {
        const r = generateNpc(s, { location: s.location, young: true }); ch.rival = r.id; addRel(s, r.id, -20);
        log(s, `${r.name} becomes your rival.`, 'info');
      } else for (const f of ch.friends) addRel(s, f, 4);
      grow(s, chance(s, 0.5) ? 'agility' : 'charisma', 0.35);
      gainCharXp(s, 15, 'life');
      return 'Games in the lanes until someone\'s mother calls.';
    } });
  ACT({ id: 'child_lessons', name: 'Lessons', desc: s => (isOpeningLife(s) ? 'The free lesson at the village school: the same for every child in the room.' : 'Basic education: what kind depends on your family and where you live.'), minAge: 4,
    // opening-test lives take lessons by the hour, so one lesson a day keeps short steps from becoming a way to farm them
    avail: s => (!s.flags['opening:short_steps'] ? true : (child(s).lessonDay ?? -1) === dayNumber(s) ? 'You have had your lesson today.' : openingLessonBlock(s) ?? true),
    run: s => {
      if (s.flags['opening:short_steps']) child(s).lessonDay = dayNumber(s);
      // S2: an opening life is taught in the Millbrook schoolroom, and everyone in that room gets the same village schooling (ordinary lives are unchanged)
      if (isOpeningLife(s)) return attendLesson(s);
      const ch = child(s); const sc = schoolingFor(s);
      noteSchooling(s, sc);
      ch.lessons++;
      if (ch.lessons % (5 - sc.quality) === 0) grow(s, 'intellect');
      practise(s, sc.teaches, 0.5 + 0.25 * sc.quality);
      gainCharXp(s, 20 + 10 * sc.quality, 'study');
      return `Lessons with ${sc.name}.`;
    } });
  ACT({ id: 'child_chores', name: 'Help the household', desc: 'Work for the family: field, shop or court, by birth.', minAge: 6,
    run: s => {
      const c = fam(s); const ctx = newCtx({ source: 'childhood' });
      if (c >= 4) { grow(s, 'charisma', 0.4); gainCharXp(s, 15, 'work'); return 'Court manners, seating plans and bowing to the right people.'; }
      if (c === 3 || c === 2) { applyEffects(s, [{ op: 'gold', amount: rint(s, 2, 6) }], ctx); practise(s, pick(s, ['smithing', 'alchemy'] as Discipline[]), 0.5); gainCharXp(s, 15, 'work'); return 'Sweeping the shop and learning the trade from the counter.'; }
      grow(s, chance(s, 0.5) ? 'might' : 'willpower', 0.4); applyEffects(s, [{ op: 'gold', amount: rint(s, 1, 3) }], ctx);
      practise(s, 'bond', 0.4); gainCharXp(s, 15, 'work');
      return 'Fields, goats and blisters. Every coin goes into the family pot.';
    } });
  ACT({ id: 'child_wander', name: 'Wander and explore', desc: 'Roam beyond the houses. Discoveries, and trouble.', minAge: 7,
    run: s => { practise(s, 'exploration', 0.8); if (chance(s, 0.15)) applyEffects(s, [{ op: 'res', id: 'health', amount: -4 }], newCtx()); maybeEvent(s, 0.3); return 'Streams, ruins and places you were told not to go.'; } });
  registerAction<{ d: Discipline }>({
    id: 'child_practice', name: 'Practise something', category: 'childhood', slots: 1, minutes: childStepMinutes, fatigueKey: (_s, p) => `child_practice:${p?.d}`,
    desc: 'Spend time on whatever draws you. Talent shows itself through practice.',
    available: (s, p) => (!inChildhood(s) || ageYears(s) < 7 ? 'hidden' : openingOnlyLessons(s, 'child_practice') ?? (!p?.d ? 'Choose what to practise' : DISCIPLINES.includes(p.d) ? true : 'Unknown')),
    run: (s, p) => { practise(s, p!.d, 1); maybeEvent(s, 0.2); return { ok: true, msg: `You practise ${p!.d}.` }; },
  });
  registerActionOptions<{ d: Discipline }>('child_practice', s => DISCIPLINES.map(d => {
    const c = character(s); const known = c.talentKnown.includes(d);
    return { label: d[0].toUpperCase() + d.slice(1), params: { d }, hint: known ? `Talent: ${TALENT_LEVELS[c.talent[d] ?? 0]}` : 'Talent unknown' };
  }));
  ACT({ id: 'child_mentor', name: 'Seek a mentor', desc: 'Find someone who will teach you properly.', minAge: 10,
    avail: s => (child(s).mentor ? 'hidden' : true),
    run: s => {
      const ch = child(s);
      const best = (Object.entries(ch.practice).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'research') as Discipline;
      const role = best === 'magic' || best === 'research' ? 'scholar' : best === 'martial' ? 'knight' : best === 'alchemy' ? 'alchemist' : best === 'smithing' ? 'smith' : best === 'bond' ? 'tamer' : best === 'faith' ? 'priest' : 'adventurer';
      const m = generateNpc(s, { role, location: s.location, age: 30 + (ch.lessons % 35) }); ch.mentor = m.id; addRel(s, m.id, 30);
      character(s).education.push({ kind: 'apprenticeship', place: s.location, fromTurn: s.clock.turn, result: `mentored by ${m.name}` });
      practise(s, best, 1);
      return `${m.name} agrees to teach you ${best}.`;
    } });
  registerAction<{ profession: string }>({
    id: 'come_of_age', name: 'Come of age', category: 'childhood', slots: 0, minutes: DAY,
    desc: 'Choose the life you will lead. Your childhood is not lost: it is who you are.',
    available: (s, p) => (s.hero.class || s.status !== 'active' ? 'hidden' : ageYears(s) < COMING_OF_AGE ? 'hidden' : !p?.profession ? 'Choose a profession' : find('class', p.profession) ? true : 'Unknown profession'),
    run: (s, p) => {
      const ch = child(s);
      closeSchooling(s);
      // a new chapter: the family's standing and purse pass on
      s.fatigue = { repeats: 0 };
      restoreStanding(s);
      applyProfession(s, p!.profession);
      releaseKit(s);
      // choosing a calling is coming of age: the later scene must not be owed as well
      if (isOpeningLife(s)) { s.flags['grown:marked'] = s.clock.turn; delete s.flags['opening:short_steps']; }
      if (ch.inheritance > 0) { applyEffects(s, [{ op: 'gold', amount: ch.inheritance }], newCtx({ source: 'inheritance' })); ch.inheritance = 0; }
      return { ok: true };
    },
  });
  registerActionOptions<{ profession: string }>('come_of_age', s => {
    const ch = child(s);
    const leaning = Object.entries(ch.practice).sort((a, b) => b[1] - a[1]).map(([d]) => PROFESSION_FOR[d as Discipline]).filter(Boolean);
    return all('class').map(c => ({ label: c.name, params: { profession: c.id }, hint: leaning[0] === c.id ? 'Where your childhood points' : c.desc }));
  });
  // the family's social standing is the child's until coming of age (no adult decay)
  registerSeasonHook('childhood:standing', 960, s => { if (inChildhood(s)) restoreStanding(s); });
  // trait awakening runs for every age in systems/paths (once a year, trigger-gated, not farmable)
  void get;
}
