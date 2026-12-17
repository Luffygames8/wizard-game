/**
 * Academies (§10): entrance exam, tuition (age-scaled), scholarships & sponsors, courses competing for time slots,
 * course exams, credits, probation & expulsion (misconduct flags), clubs, capstone, graduation, dropping out.
 * No age caps: older students pay more and get fewer social bonuses, but study with more focus (XP bonus).
 */
import { z } from 'zod';
import type { CheckSource } from '../../data/schemas';
import {
  REG, find, get, applyEffects, newCtx, rollCheck, oddsView, ageYears, log, startEvent,
  registerAction, registerCondition, registerEffect, registerSeasonHook, registerPostAction, registerDeckProvider,
  type RunState, type Ctx,
} from '../../core';
import { st, meter, meterVal, type Enrollment } from './state';
import { readyToGraduate, onLeave } from './academylife';
import { graduationRank } from './grad';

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
/** Older students pay more: +4% tuition per year past 24, up to ×2.5. */
export function ageTuitionMult(s: RunState) { const a = ageYears(s); return a >= OLDER_AGE ? Math.min(2.5, 1 + 0.04 * (a - (OLDER_AGE - 1))) : 1; }
/** Focused study: older students get +25% from course gains. */
export const focusMult = (s: RunState) => (isOlder(s) ? 1.25 : 1);
export const maxClubs = (s: RunState) => (isOlder(s) ? 1 : 2);
export function seasonTuition(s: RunState, a: AcademyDef, scholarship: number) {
  return Math.round(a.tuition * ageTuitionMult(s) * (1 - scholarship));
}
export const enrollment = (s: RunState) => st(s).academy;
/** What can pay a fee: your gold, or for a child, the family purse set aside for them. */
export const purse = (s: RunState) => s.gold + (s.hero.class ? 0 : ((s.sys.childhood as { inheritance?: number } | undefined)?.inheritance ?? 0));
export function payFee(s: RunState, amount: number, ctx: Ctx) {
  const fromGold = Math.min(s.gold, amount);
  if (fromGold > 0) applyEffects(s, [{ op: 'gold', amount: -fromGold }], ctx);
  const rest = amount - fromGold;
  const ch = s.sys.childhood as { inheritance?: number } | undefined;
  if (rest > 0 && ch && !s.hero.class) ch.inheritance = Math.max(0, (ch.inheritance ?? 0) - rest);
}
/** Admission ages (roadmap §6.9): from 10; Tier 4–5 academies take students only up to 18. */
export function admissionAge(s: RunState, a: AcademyDef): true | string {
  const age = ageYears(s);
  if (age < 10) return 'Too young: academies admit students from age 10';
  if (a.tier >= 4 && age > 18) return 'This academy only admits students aged 10 to 18';
  return true;
}
const atAcademy = (s: RunState, a: AcademyDef) => s.location === a.location || !!find('location', s.location)?.services.includes(`academy:${a.id}`);

/** Scholarship fraction from exam result, sponsors, talent and Prestige. Consumes sponsor flags. */
function scholarshipFor(s: RunState, a: AcademyDef, tier: string, margin: number): number {
  let sch = 0;
  if (tier === 'crit') sch += 0.5;
  if (s.flags[`sponsor:${a.id}`] || s.flags.sponsor) { sch += 0.5; delete s.flags[`sponsor:${a.id}`]; delete s.flags.sponsor; }
  if (s.hero.gift && margin >= 5) sch += 0.25;
  if (meterVal(s, 'prestige') >= 100) sch += 0.25;
  return Math.min(0.9, sch);
}

export function doEnroll(s: RunState, id: string, scholarship: number, ctx: Ctx): boolean {
  const S = st(s);
  const a = find('academy', id);
  if (!a) return false;
  if (S.academy) { ctx.notes.push('Already enrolled elsewhere'); return false; }
  if (S.graduated.includes(id) || S.expelled.includes(id)) { ctx.notes.push('Cannot enroll there again'); return false; }
  S.academy = { id, credits: 0, status: 'good', strikes: 0, probationPasses: 0, taken: {}, passed: [], fails: 0, capstone: false, clubs: [], scholarship, enrolledTurn: s.clock.turn, year: 1, yearStart: s.clock.turn, prep: 0, absences: 0 };
  // students live at the academy
  if (s.location !== a.location && find('location', a.location)) { s.location = a.location; if (!s.discovered.includes(a.location)) s.discovered.push(a.location); }
  s.hero.char?.education.push({ kind: 'academy', place: a.id, fromTurn: s.clock.turn });
  delete S.admitted[id];
  ctx.notes.push(`Enrolled at ${a.name}`);
  log(s, `You enroll at ${a.name}.`, 'good');
  return true;
}

export function expel(s: RunState, why: string) {
  const S = st(s); const e = S.academy; if (!e) return;
  const a = find('academy', e.id);
  S.expelled.push(e.id); S.academy = undefined;
  s.flags[`expelled:${e.id}`] = true;
  meter(s, 'prestige', -10 * (a?.tier ?? 1));
  log(s, `Expelled from ${a?.name ?? e.id} (${why}).`, 'bad');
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
  if (e.credits < a.creditsToGraduate || !(e.capstone || s.flags[`capstone:${a.id}`])) return;
  // four academic years: graduation comes in the final term of year 4 (roadmap §6.9)
  if (!readyToGraduate(s, e)) return;
  S.academy = undefined; S.graduated.push(a.id);
  s.flags[`graduated:${a.id}`] = true; s.flags.graduated = true;
  const ctx = newCtx({ source: 'graduation' });
  meter(s, 'prestige', 10 * a.tier);
  if (REG.effects.has('feat')) {
    const feat = [`graduate_${a.id}`, `graduate_${a.type}`, 'academy_graduate'].find(f => find('feat', f));
    if (feat) applyEffects(s, [{ op: 'feat', id: feat }], ctx);
  }
  const rank = graduationRank(e, a.creditsToGraduate);
  s.flags.graduation_rank = rank;
  if (rank === 'honours') meter(s, 'prestige', 5 * a.tier);
  for (const ed of s.hero.char?.education ?? []) if (ed.kind === 'academy' && ed.place === a.id && ed.toTurn === undefined) { ed.toTurn = s.clock.turn; ed.result = rank === 'pass' ? 'graduated' : `graduated with ${rank}`; }
  if (e.mentor) { meter(s, 'prestige', 5); s.flags[`recommendation:${e.mentor}`] = true; }
  log(s, `You graduate from ${a.name}${rank === 'pass' ? '' : ` with ${rank}`}!`, 'gold');
}

export function dropOut(s: RunState) {
  const S = st(s); const e = S.academy; if (!e) return;
  const a = find('academy', e.id);
  S.academy = undefined; S.dropouts.push(e.id);
  s.flags.dropout = true; s.flags[`dropout:${e.id}`] = true;
  meter(s, 'prestige', -5 * (a?.tier ?? 1));
  log(s, `You leave ${a?.name ?? e.id} without a degree.`, 'bad');
}

// ------------------------------------------------------------------- views for the UI
export function academyView(s: RunState, id: string) {
  const a = get('academy', id); const S = st(s); const e = S.academy?.id === id ? S.academy : undefined;
  const ov = oddsView(s, examCheck(a, a.examDc, 'academy_exam'));
  return {
    id, name: a.name, type: a.type, tier: a.tier, here: atAcademy(s, a),
    tuitionPerSeason: seasonTuition(s, a, e?.scholarship ?? S.admitted[id] ?? 0), older: isOlder(s),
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
    en.credits = Math.max(0, en.credits + e.amount);
    ctx.notes.push(`${e.amount >= 0 ? '+' : ''}${e.amount} credits`);
    checkGraduation(s);
  }, { owner: O, schema: z.object({ op: z.literal('credits'), amount: z.number() }).strict() });

  // ---------------------------------------------------------------- actions
  registerAction<{ academy: string }>({
    id: 'academy_apply', name: 'Sit the entrance exam', category: 'academy', slots: 1,
    desc: 'Take an academy’s entrance exam. Tuition depends on tier and age; a great result or a sponsor earns a scholarship.',
    fatigueKey: (_s, p) => `academy_exam:${p?.academy}`,
    available: (s, p) => {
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
      if (S.rejected[a.id] !== undefined && s.clock.turn - S.rejected[a.id] < REAPPLY_COOLDOWN) return 'Rejected recently; try again later';
      if (purse(s) < 5 * a.tier) return `Exam fee: ${5 * a.tier} gold`;
      return true;
    },
    run: (s, p, ctx) => {
      const a = get('academy', p.academy); const S = st(s);
      payFee(s, 5 * a.tier, ctx);
      const r = rollCheck(s, examCheck(a, a.examDc, 'academy_exam'));
      if (r.tier === 'fail' || r.tier === 'partial') {
        S.rejected[a.id] = s.clock.turn;
        return { ok: true, msg: `Rejected by ${a.name}${r.tier === 'partial' ? ' (a near miss)' : ''}.` };
      }
      const sch = scholarshipFor(s, a, r.tier, r.die + r.bonus - r.dc);
      S.admitted[a.id] = sch;
      const fee = seasonTuition(s, a, sch);
      let msg = `Admitted to ${a.name}${sch ? ` with a ${Math.round(sch * 100)}% scholarship` : ''}.`;
      if (purse(s) >= fee) { payFee(s, fee, ctx); doEnroll(s, a.id, sch, ctx); msg += ` First tuition paid (${fee}).`; }
      else msg += ` You cannot pay the first tuition (${fee}) yet.`;
      return { ok: true, msg };
    },
  });
  registerAction<{ academy: string }>({
    id: 'academy_enroll', name: 'Enroll', category: 'academy', slots: 0, desc: 'Pay the first tuition and enroll where you were admitted.',
    available: (s, p) => {
      const S = st(s);
      if (!Object.keys(S.admitted).length) return 'hidden';
      if (!p?.academy || S.admitted[p.academy] === undefined) return 'Choose an academy that admitted you';
      if (S.academy) return 'Already enrolled';
      const a = get('academy', p.academy);
      return purse(s) >= seasonTuition(s, a, S.admitted[a.id]) ? true : 'Cannot afford tuition';
    },
    run: (s, p, ctx) => {
      const a = get('academy', p.academy); const fee = seasonTuition(s, a, st(s).admitted[a.id]);
      payFee(s, fee, ctx);
      doEnroll(s, a.id, st(s).admitted[a.id], ctx);
      return { ok: true, msg: `Enrolled at ${a.name}.` };
    },
  });
  registerAction<{ course: string; cheat?: boolean }>({
    id: 'academy_course', name: 'Take a course', category: 'academy', desc: 'Study a course this season; pass its exam to earn credits.',
    slots: (s, p) => { const e = enrollment(s); return (e && find('academy', e.id)?.courses.find(c => c.id === p?.course)?.slots) ?? 1; },
    fatigueKey: (s, p) => `course:${enrollment(s)?.id}:${p?.course}`,
    available: (s, p) => {
      const e = enrollment(s); if (!e) return 'hidden';
      const a = get('academy', e.id);
      if (!atAcademy(s, a)) return 'You must be at the academy';
      if (!p?.course || !a.courses.some(c => c.id === p.course)) return 'Choose a course';
      return true;
    },
    run: (s, p, ctx) => {
      const e = enrollment(s)!; const a = get('academy', e.id); const c = a.courses.find(x => x.id === p.course)!;
      e.taken[c.id] = (e.taken[c.id] ?? 0) + 1;
      applyEffects(s, c.gains, { ...ctx, scale: ctx.scale * focusMult(s) });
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
      if (e.status === 'probation' && tier !== 'partial' && ++e.probationPasses >= 2) { e.status = 'good'; e.strikes = 0; log(s, 'Probation lifted.', 'good'); }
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
      const e = enrollment(s); if (!e) return 'hidden';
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
  registerSeasonHook('institutions:tuition', 510, s => {
    processMisconduct(s);
    const e = enrollment(s); if (!e) return;
    const a = find('academy', e.id); if (!a) return;
    if (onLeave(s, e)) return; // no tuition while on approved leave
    const fee = seasonTuition(s, a, e.scholarship);
    if (purse(s) >= fee) { payFee(s, fee, newCtx()); return; }
    log(s, `You cannot pay tuition at ${a.name} (${fee} gold).`, 'bad');
    strike(s, 'unpaid tuition');
  });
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
