/**
 * Academies (§10): entrance exam (no fee, no tuition: owner decision D9), recommendations, courses competing for time slots,
 * course exams, credits, probation & expulsion (misconduct flags), clubs, capstone, graduation, dropping out.
 * No age caps: older students get fewer social bonuses, but study with more focus (XP bonus).
 */
import { z } from 'zod';
import type { CheckSource } from '../../data/schemas';
import {
  REG, find, get, applyEffects, newCtx, rollCheck, oddsView, ageYears, log, startEvent,
  registerAction, registerCondition, registerEffect, registerSeasonHook, registerPostAction, registerDeckProvider,
  type RunState, type Ctx,
  withoutProof,
} from '../../core';
import { st, meter, meterVal, type Enrollment } from './state';
import { readyToGraduate } from './academylife';
import { graduationRank } from './grad';
import { applicantHero } from './intake';
import { campusBlocks, campusRank, campusRules, campusOf, campusEnrolled, releaseCohort, probationPass } from './campus';

const O = 'institutions';
export const OLDER_AGE = 25;
export const REAPPLY_COOLDOWN = 4;
export const MISCONDUCT = { cheating: 1, dueling: 1, forbidden_magic: 2 } as const;

type AcademyDef = ReturnType<typeof get<'academy'>>;
type AcademyType = AcademyDef['type'];

/** Check sources per academy type: the relevant power track, else the relevant attribute. */
export const EXAM_SOURCES: Record<AcademyType, CheckSource[]> = {
  magic: [{ school: '*' }, { attr: 'intellect' }],
  martial: [{ martial: true }, { attr: 'might' }],
  alchemy: [{ alchemy: true }, { attr: 'intellect' }],
  smithing: [{ smithing: true }, { attr: 'might' }],
  beast: [{ tamer: true }, { attr: 'charisma' }],
  faith: [{ attr: 'willpower' }],
  general: [{ attr: 'intellect' }, { attr: 'charisma' }],
};
const examCheck = (a: AcademyDef, dc: number, label: string) => ({ dc, using: EXAM_SOURCES[a.type], label });

export const isOlder = (s: RunState) => ageYears(s) >= OLDER_AGE;
/** Focused study: older students get +25% from course gains. */
export const focusMult = (s: RunState) => (isOlder(s) ? 1.25 : 1);
export const maxClubs = (s: RunState) => (isOlder(s) ? 1 : 2);
export const enrollment = (s: RunState) => st(s).academy;
/** Admission is open from 10 at every academy; talent and the exam decide, not age or money. */
export function admissionAge(s: RunState, _a: AcademyDef): true | string {
  return ageYears(s) < 10 ? 'Too young: academies admit students from age 10' : true;
}
const atAcademy = (s: RunState, a: AcademyDef) => s.location === a.location || !!find('location', s.location)?.services.includes(`academy:${a.id}`);

/** A master's or patron's word makes the entrance exam a little easier, once. */
export const RECOMMENDATION = 2;
const recommended = (s: RunState, a: AcademyDef) => !!(s.flags[`sponsor:${a.id}`] || s.flags.sponsor);
function useRecommendation(s: RunState, a: AcademyDef) { delete s.flags[`sponsor:${a.id}`]; delete s.flags.sponsor; }

export function doEnroll(s: RunState, id: string, scholarship: number, ctx: Ctx): boolean {
  const S = st(s);
  const a = find('academy', id);
  if (!a) return false;
  if (S.academy) { ctx.notes.push('Already enrolled elsewhere'); return false; }
  if (S.graduated.includes(id) || S.expelled.includes(id)) { ctx.notes.push('Cannot enroll there again'); return false; }
  S.academy = { id, division: 'academy', credits: 0, status: 'good', strikes: 0, probationPasses: 0, taken: {}, passed: [], fails: 0, capstone: false, clubs: [], scholarship, enrolledTurn: s.clock.turn, year: 1, yearStart: s.clock.turn, prep: 0, absences: 0 };
  // what was passed before leaving stays passed, so nothing is earned twice
  const before = S.records?.[id];
  if (before) { S.academy.credits = before.credits; S.academy.passed = [...before.passed]; }
  // students live at the academy
  if (!s.hero.class && !S.home && s.location !== a.location) S.home = s.location;
  if (s.location !== a.location && find('location', a.location)) { s.location = a.location; if (!s.discovered.includes(a.location)) s.discovered.push(a.location); }
  s.hero.char?.education.push({ kind: 'academy', place: a.id, fromTurn: s.clock.turn });
  delete S.admitted[id];
  campusEnrolled(s);
  if (S.recruiting) { S.recruiting.apps = {}; S.recruiting.waiting = []; }   // a place taken up ends every application and waiting answer
  ctx.notes.push(`Enrolled at ${a.name}`);
  log(s, `You enroll at ${a.name}.`, 'good');
  return true;
}

export function expel(s: RunState, why: string) {
  const S = st(s); const e = S.academy; if (!e) return;
  const a = find('academy', e.id);
  S.expelled.push(e.id); S.academy = undefined;
  closeRecord(s, e.id, 'expelled');
  s.flags[`expelled:${e.id}`] = true;
  meter(s, 'prestige', -10 * (a?.tier ?? 1));
  log(s, `Expelled from ${a?.name ?? e.id} (${why}).`, 'bad');
  takeHome(s);
}
/** A strike: first puts you on probation, a second (or a severe one) expels you. */
export function strike(s: RunState, why: string, severity = 1) {
  const e = enrollment(s); if (!e) return;
  e.strikes += severity;
  if (e.strikes >= 2) { expel(s, why); return; }
  e.status = 'probation'; e.probationPasses = 0;
  log(s, `Academic probation: ${why}.`, 'bad');
}
/** Misconduct flags set by events or other systems: misconduct:cheating | misconduct:dueling | misconduct:forbidden_magic. */
export function processMisconduct(s: RunState) {
  for (const [k, sev] of Object.entries(MISCONDUCT)) {
    const f = `misconduct:${k}`;
    if (!s.flags[f]) continue;
    delete s.flags[f];
    if (enrollment(s)) { meter(s, 'honor', k === 'cheating' ? -5 : 0); strike(s, k.replace('_', ' '), sev); }
  }
}

export function checkGraduation(s: RunState) {
  const S = st(s); const e = S.academy; if (!e) return;
  const a = find('academy', e.id); if (!a) return;
  // a student of a campus keeps the capstone on their own record (a flag would pass to a successor) and finishes their last term first
  const campus = campusRules(s);
  if (e.credits < a.creditsToGraduate || !(e.capstone || (!campus && s.flags[`capstone:${a.id}`]))) return;
  // four academic years: graduation comes in the final term of year 4 (roadmap §6.9)
  if (!readyToGraduate(s, e) || campusBlocks(s)) return;
  S.academy = undefined; S.graduated.push(a.id);
  s.flags[`graduated:${a.id}`] = true; s.flags.graduated = true;
  const ctx = newCtx({ source: 'graduation' });
  meter(s, 'prestige', 10 * a.tier);
  if (REG.effects.has('feat')) {
    const feat = [`graduate_${a.id}`, `graduate_${a.type}`, 'academy_graduate'].find(f => find('feat', f));
    if (feat) applyEffects(s, [{ op: 'feat', id: feat }], ctx);
  }
  const rank = campus ? campusRank(campus.C) : graduationRank(e, a.creditsToGraduate);
  (S.qualifications ??= []).push({ academy: a.id, division: e.division ?? 'academy', rank, turn: s.clock.turn });
  // a later, lesser degree never takes away what an earlier one opened
  const RANK_ORDER = ['pass', 'merit', 'honours'];
  s.flags.graduation_rank = [String(s.flags.graduation_rank ?? ''), rank].sort((x, y) => RANK_ORDER.indexOf(y) - RANK_ORDER.indexOf(x))[0];
  if (rank === 'honours') meter(s, 'prestige', 5 * a.tier);
  for (const ed of s.hero.char?.education ?? []) if (ed.kind === 'academy' && ed.place === a.id && ed.toTurn === undefined) { ed.toTurn = s.clock.turn; ed.result = rank === 'pass' ? 'graduated' : `graduated with ${rank}`; }
  if (e.mentor) { meter(s, 'prestige', 5); s.flags[`recommendation:${e.mentor}`] = true; }
  log(s, `You graduate from ${a.name}${rank === 'pass' ? '' : ` with ${rank}`}!`, 'gold');
  const C = campusOf(s);
  if (C?.academy === a.id) {
    releaseCohort(s, C);
    // a graduate who is still a child goes home a child, in every kind of life
    if (ageYears(s) < 16) takeHome(s);
    delete S.home;
  }
}

export function dropOut(s: RunState) {
  const S = st(s); const e = S.academy; if (!e) return;
  const a = find('academy', e.id);
  S.academy = undefined; S.dropouts.push(e.id);
  closeRecord(s, e.id, 'left');
  S.rejected[e.id] = s.clock.turn;   // the same wait as after a refused exam
  (S.records ??= {})[e.id] = { credits: e.credits, passed: [...e.passed] };
  s.flags.dropout = true; s.flags[`dropout:${e.id}`] = true;
  meter(s, 'prestige', -5 * (a?.tier ?? 1));
  log(s, `You leave ${a?.name ?? e.id} without a degree.`, 'bad');
  takeHome(s);
}
/** The schooling record of a place that has ended without a degree. */
function closeRecord(s: RunState, id: string, result: 'left' | 'expelled') {
  for (const ed of s.hero.char?.education ?? []) if (ed.kind === 'academy' && ed.place === id && ed.toTurn === undefined) { ed.toTurn = s.clock.turn; ed.result = result; }
}
/** A child who leaves an academy is taken back where they came from. */
function takeHome(s: RunState) {
  const home = st(s).home;
  if (!s.hero.class && ageYears(s) < 16 && home && s.location !== home) { s.location = home; log(s, 'You are taken home.', 'info'); }
}

// ------------------------------------------------------------------- views for the UI
export function academyView(s: RunState, id: string) {
  const a = get('academy', id); const S = st(s); const e = S.academy?.id === id ? S.academy : undefined;
  const ov = oddsView(s, examCheck(a, a.examDc - (recommended(s, a) ? RECOMMENDATION : 0), 'academy_exam'));
  return {
    id, name: a.name, type: a.type, tier: a.tier, here: atAcademy(s, a),
    older: isOlder(s), recommended: recommended(s, a),
    examOdds: ov.text, admitted: S.admitted[id] !== undefined, enrolled: e, graduated: S.graduated.includes(id), expelled: S.expelled.includes(id),
    courses: a.courses.map(c => ({ ...c, taken: e?.taken[c.id] ?? 0, passed: e?.passed.includes(c.id) ?? false,
      examOdds: c.examDc !== undefined ? oddsView(s, examCheck(a, c.examDc, 'course_exam')).text : undefined })),
    clubs: a.clubs, creditsToGraduate: a.creditsToGraduate,
  };
}

export function installAcademy() {
  registerCondition('enrolled', (s, a: string | boolean) => {
    const e = enrollment(s);
    return typeof a === 'boolean' ? !!e === a : e?.id === a;
  }, { owner: O, schema: z.union([z.string(), z.boolean()]) });

  registerEffect('enroll', (s, e, ctx) => { doEnroll(s, e.academy, st(s).admitted[e.academy] ?? 0, ctx); },
    { owner: O, schema: z.object({ op: z.literal('enroll'), academy: z.string() }).strict() });
  registerEffect('credits', (s, e, ctx) => {
    const en = enrollment(s); if (!en) return;
    const campus = campusRules(s);
    // for a campus student, help from outside the term is preparation, not credit
    if (campus && e.amount > 0) {
      // with a term running it is for those courses; otherwise it is held for the next examination
      if (campus.C.term) for (const p of campus.C.term.courses) campus.C.prep[p] = (campus.C.prep[p] ?? 0) + 2; else en.prep = (en.prep ?? 0) + 2;
      ctx.notes.push('Better prepared'); return;
    }
    en.credits = Math.max(0, en.credits + e.amount);
    ctx.notes.push(`${e.amount >= 0 ? '+' : ''}${e.amount} credits`);
    checkGraduation(s);
  }, { owner: O, schema: z.object({ op: z.literal('credits'), amount: z.number() }).strict() });

  // ---------------------------------------------------------------- actions
  registerAction<{ academy: string }>({
    id: 'academy_apply', name: 'Sit the entrance exam', category: 'academy', slots: 1,
    desc: 'Take an academy’s entrance exam. It costs nothing, and nothing is charged to study there; a recommendation helps.',
    fatigueKey: (_s, p) => `academy_exam:${p?.academy}`,
    available: (s, p) => {
      // the child who lived the opening applies through the yearly intake instead (S12)
      if (applicantHero(s)) return 'hidden';
      if (!p?.academy) return 'Choose an academy';
      const a = find('academy', p.academy); if (!a) return 'Unknown academy';
      const S = st(s);
      const age = admissionAge(s, a); if (age !== true) return age;
      // a child applies by letter or referral; adults sit the exam in person
      if (s.hero.class && !atAcademy(s, a)) return 'You must be at the academy';
      if (S.academy) return 'Already enrolled';
      if (S.graduated.includes(a.id)) return 'Already graduated';
      if (S.expelled.includes(a.id)) return 'Expelled; they will not have you back';
      if (S.admitted[a.id] !== undefined) return 'Already admitted';
      if (S.rejected[a.id] !== undefined && s.clock.turn - S.rejected[a.id] < REAPPLY_COOLDOWN) return S.dropouts.includes(a.id) ? 'You left recently; try again later' : 'Rejected recently; try again later';
      return true;
    },
    run: (s, p, ctx) => {
      const a = get('academy', p.academy); const S = st(s);
      const r = rollCheck(s, examCheck(a, a.examDc - (recommended(s, a) ? RECOMMENDATION : 0), 'academy_exam'));
      if (r.tier === 'fail' || r.tier === 'partial') {
        S.rejected[a.id] = s.clock.turn;
        return { ok: true, msg: `Rejected by ${a.name}${r.tier === 'partial' ? ' (a near miss)' : ''}.` };
      }
      useRecommendation(s, a);
      S.admitted[a.id] = 0;
      const msg = `Admitted to ${a.name}.`;
      doEnroll(s, a.id, 0, ctx);
      return { ok: true, msg };
    },
  });
  registerAction<{ academy: string }>({
    id: 'academy_enroll', name: 'Enroll', category: 'academy', slots: 0, desc: 'Take up your place where you were admitted.',
    available: (s, p) => {
      const S = st(s);
      if (!Object.keys(S.admitted).length) return 'hidden';
      if (!p?.academy || S.admitted[p.academy] === undefined) return 'Choose an academy that admitted you';
      if (S.academy) return 'Already enrolled';
      return true;
    },
    run: (s, p, ctx) => {
      const a = get('academy', p.academy);
      doEnroll(s, a.id, st(s).admitted[a.id], ctx);
      return { ok: true, msg: `Enrolled at ${a.name}.` };
    },
  });
  registerAction<{ course: string; cheat?: boolean }>({
    id: 'academy_course', name: 'Take a course', category: 'academy', desc: 'Study a course this season; pass its exam to earn credits.',
    slots: (s, p) => { const e = enrollment(s); return (e && find('academy', e.id)?.courses.find(c => c.id === p?.course)?.slots) ?? 1; },
    fatigueKey: (s, p) => `course:${enrollment(s)?.id}:${p?.course}`,
    available: (s, p) => {
      // a campus student sits courses by the term (S13)
      const e = enrollment(s); if (!e || campusRules(s)) return 'hidden';
      const a = get('academy', e.id);
      if (!atAcademy(s, a)) return 'You must be at the academy';
      if (!p?.course || !a.courses.some(c => c.id === p.course)) return 'Choose a course';
      return true;
    },
    run: (s, p, ctx) => {
      const e = enrollment(s)!; const a = get('academy', e.id); const c = a.courses.find(x => x.id === p.course)!;
      e.taken[c.id] = (e.taken[c.id] ?? 0) + 1;
      // a passed course revisited still teaches (under the same season limits), but proves nothing new: with no fee it could otherwise be repeated for rank
      const teach = () => applyEffects(s, c.gains, { ...ctx, scale: ctx.scale * focusMult(s) });
      if (e.passed.includes(c.id)) withoutProof(teach); else teach();
      if (e.passed.includes(c.id)) return { ok: true, msg: `You revisit ${c.name}. No new credits.` };
      let tier: string = 'success';
      if (c.examDc !== undefined) {
        const prep = Math.floor((e.prep ?? 0) / 2); e.prep = 0;
        const check = examCheck(a, c.examDc - (p.cheat ? 5 : 0) - prep, 'course_exam');
        tier = rollCheck(s, check).tier;
        if (p.cheat && rollCheck(s, { dc: 12, using: [{ attr: 'agility' }, { attr: 'luck' }], label: 'cheat' }).tier === 'fail') {
          s.flags['misconduct:cheating'] = true; processMisconduct(s);
          return { ok: true, msg: 'Caught cheating!' };
        }
      }
      if (tier === 'fail') {
        e.fails++;
        if (e.status === 'probation') strike(s, 'failed exams on probation');
        else if (e.fails >= 3) { e.fails = 0; strike(s, 'repeated exam failures'); }
        return { ok: true, msg: `You fail the ${c.name} exam.` };
      }
      e.fails = 0;
      const credits = tier === 'partial' ? Math.ceil(c.credits / 2) : c.credits;
      e.credits += credits;
      if (tier !== 'partial') e.passed.push(c.id);
      if (tier === 'crit') meter(s, 'prestige', 1);
      if (tier !== 'partial') probationPass(s, e);
      ctx.notes.push(`+${credits} credits`);
      checkGraduation(s);
      return { ok: true, msg: tier === 'partial' ? `You scrape through ${c.name} (+${credits} credits; retake for full marks).` : `You pass ${c.name} (+${credits} credits).` };
    },
  });
  registerAction<{ club: string }>({
    id: 'academy_join_club', name: 'Join a club', category: 'academy', slots: 1, desc: 'Clubs bring their own events, rivals and friends.',
    available: (s, p) => {
      const e = enrollment(s); if (!e) return 'hidden';
      const a = get('academy', e.id);
      if (!p?.club || !a.clubs.includes(p.club)) return 'Choose a club';
      if (e.clubs.includes(p.club)) return 'Already a member';
      if (e.clubs.length >= maxClubs(s)) return isOlder(s) ? 'Older students have time for one club' : 'You are in enough clubs';
      return true;
    },
    run: (s, p) => { enrollment(s)!.clubs.push(p.club); return { ok: true, msg: `You join the ${p.club.replace(/_/g, ' ')} club.` }; },
  });
  registerAction<{ club: string }>({
    id: 'academy_leave_club', name: 'Leave a club', category: 'academy', slots: 0,
    available: (s, p) => { const e = enrollment(s); if (!e?.clubs.length) return 'hidden'; return p?.club && e.clubs.includes(p.club) ? true : 'Choose a club'; },
    run: (s, p) => { const e = enrollment(s)!; e.clubs = e.clubs.filter(c => c !== p.club); return { ok: true, msg: 'You leave the club.' }; },
  });
  registerAction({
    id: 'academy_capstone', name: 'Capstone project', category: 'academy',
    desc: 'A season-long project (or the academy’s capstone event). Needed to graduate.',
    slots: s => { const e = enrollment(s); const a = e && find('academy', e.id); return a?.capstone && find('event', a.capstone) ? 1 : 4; },
    fatigueKey: s => `capstone:${enrollment(s)?.id}`,
    available: s => {
      const e = enrollment(s); if (!e || campusRules(s)) return 'hidden';
      const a = get('academy', e.id);
      if (e.capstone || s.flags[`capstone:${a.id}`]) return 'Capstone complete';
      if (!atAcademy(s, a)) return 'You must be at the academy';
      if (e.credits < Math.ceil(a.creditsToGraduate * 0.75)) return `Needs ${Math.ceil(a.creditsToGraduate * 0.75)} credits`;
      return true;
    },
    run: (s, _p, ctx) => {
      const e = enrollment(s)!; const a = get('academy', e.id);
      if (a.capstone && find('event', a.capstone)) { startEvent(s, a.capstone); return { ok: true, msg: 'You begin your capstone.' }; }
      const r = rollCheck(s, examCheck(a, a.examDc + 2, 'capstone'));
      if (r.tier === 'crit' || r.tier === 'success') {
        e.capstone = true; meter(s, 'prestige', r.tier === 'crit' ? 6 : 3);
        checkGraduation(s);
        return { ok: true, msg: 'Your capstone is accepted.' };
      }
      applyEffects(s, [{ op: 'res', id: 'sanity', amount: r.tier === 'fail' ? -5 : -2 }], ctx);
      return { ok: true, msg: 'Your capstone is sent back for revision.' };
    },
  });
  registerAction({
    id: 'academy_drop_out', name: 'Drop out', category: 'academy', slots: 0,
    desc: 'Leave without a degree: keep your time, lose Prestige. Dropouts take cheaper contracts and get worse guild entry.',
    available: s => (enrollment(s) ? true : 'hidden'),
    run: s => { dropOut(s); return { ok: true, msg: 'You drop out.' }; },
  });

  // ---------------------------------------------------------------- hooks
  registerSeasonHook('institutions:misconduct', 510, s => processMisconduct(s));
  registerPostAction('institutions:academy', s => { processMisconduct(s); checkGraduation(s); });
  registerDeckProvider(s => {
    const e = enrollment(s); if (!e) return [];
    const a = find('academy', e.id); if (!a || !atAcademy(s, a)) return [];
    const keys = [`academy:${a.id}`, ...e.clubs.map(c => `club:${c}`)];
    if (!isOlder(s)) keys.push(`academy:${a.id}:social`);
    if (e.status === 'probation') keys.push(`academy:${a.id}:probation`);
    return keys;
  });
}
