/**
 * Living in an academy (roadmap Phase 4, spec §12, §15–17):
 *  - four academic years (Foundations, Specialisation, Advanced Practice, Mastery & Capstone); each year is three
 *    terms and a break; you advance with enough credits or are held back; graduation in the final term of year 4,
 *    so a student who enters at 16 graduates at about 20
 *  - academy mode during term at the academy: only academy life (lectures, courses, clubs, study, childhood play)
 *    is allowed, enforced in core; breaks and approved leave restore world mode with records intact
 *  - named faculty with position, specialty, research skill and teaching quality (independent: a great researcher
 *    can be a poor teacher), lectures whose results depend on the lecturer, and faculty mentorship
 *  - absences in term without leave are strikes; withdrawal and dismissal restore world mode (academy.ts)
 *  - lectures draw academy, club and Calamity events: the Calamity reaches the academy
 */
import {
  registerAction, registerActionOptions, registerMode, registerSeasonHook, find, get, applyEffects, newCtx, addRel, log, chance,
  drawEvent, startEvent, seedFromString, withDerivedRng, rint, pick, gainCharXp, WEEK, ageYears, isOpeningLife, withoutProof, type RunState,
} from '../../core';
import { generateNpc } from '../social/npcs';
import { st, type Enrollment, type FacultyMember } from './state';
import { enrollment, checkGraduation, strike, expel } from './academy';
import { campusRules, campusDef, yearShortfall } from './campus';

export const YEAR_NAMES = ['Foundations', 'Specialisation', 'Advanced Practice', 'Mastery and Capstone'];
export const SEASONS_PER_YEAR = 4;
/** Season index (0..3) within the academic year; 3 is the break. */
export const BREAK_INDEX = 3;

/** Normalise an enrollment from an older save: place it in the academic year that matches its credits. */
export function ensureYear(s: RunState, e: Enrollment) {
  if (e.year === undefined) {
    const a = find('academy', e.id);
    const per = (a?.creditsToGraduate ?? 24) / 4;
    e.year = Math.min(4, 1 + Math.floor(e.credits / Math.max(1, per)));
    e.yearStart = s.clock.turn;
  }
  e.yearStart ??= e.enrolledTurn;
  e.prep ??= 0; e.absences ??= 0;
  return e;
}
export const seasonInYear = (s: RunState, e: Enrollment) => Math.max(0, s.clock.turn - (ensureYear(s, e).yearStart ?? s.clock.turn)) % SEASONS_PER_YEAR;
export const onLeave = (s: RunState, e: Enrollment) => e.leaveUntil !== undefined && s.clock.turn < e.leaveUntil;
export const onBreak = (s: RunState, e: Enrollment) => seasonInYear(s, e) === BREAK_INDEX;
export const atAcademyLoc = (s: RunState, e: Enrollment) => s.location === find('academy', e.id)?.location;
/** Final term of year 4. */
export function readyToGraduate(s: RunState, e: Enrollment) { ensureYear(s, e); return (e.year ?? 1) >= 4 && seasonInYear(s, e) >= 2; }
/** Term time at the academy: academy mode. */
export function inTerm(s: RunState) {
  const e = enrollment(s);
  return !!e && !onLeave(s, e) && !onBreak(s, e) && atAcademyLoc(s, e) && s.status === 'active';
}
export function creditsForYear(a: { creditsToGraduate: number }, year: number) { return Math.floor((a.creditsToGraduate * year) / 4 * 0.6); }

// ------------------------------------------------------------------ faculty
const POSITIONS = ['Dean', 'Professor', 'Professor', 'Lecturer', 'Lecturer'];
const ROLE_FOR: Record<string, string> = { magic: 'scholar', martial: 'knight', alchemy: 'alchemist', smithing: 'smith', beast: 'tamer', faith: 'priest', general: 'scholar' };
const SPECIALTIES: Record<string, string[]> = {
  magic: ['elemental theory', 'warding', 'divination', 'spellcraft', 'arcane history'], martial: ['sword forms', 'footwork', 'strategy', 'endurance', 'saga lore'],
  alchemy: ['tinctures', 'toxicology', 'transmutation', 'herb lore', 'apothecary trade'], smithing: ['metallurgy', 'runic inlay', 'armoury', 'forge craft', 'alloys'],
  beast: ['beast lore', 'husbandry', 'riding', 'taming', 'eggs'], faith: ['scripture', 'liturgy', 'healing', 'pilgrimage', 'theology'], general: ['letters', 'history', 'law', 'mathematics', 'rhetoric'],
};
/** The faculty of an academy: created once per life, named NPCs who live at the academy and age with the world. */
export function faculty(s: RunState, academyId: string): FacultyMember[] {
  const S = st(s) as ReturnType<typeof st> & { faculty?: Record<string, FacultyMember[]> };
  S.faculty ??= {};
  if (S.faculty[academyId]) return S.faculty[academyId];
  const a = get('academy', academyId);
  const h = { rng: seedFromString(`${s.seed}:faculty:${academyId}`) };
  const list: FacultyMember[] = POSITIONS.map((position, i) => {
    const age = 30 + rint(h, 0, 40) + (i === 0 ? 10 : 0);
    const n = withDerivedRng(s, `faculty:${academyId}:${i}`, () => generateNpc(s, { role: ROLE_FOR[a.type] ?? 'scholar', location: a.location, age }));
    // research skill and teaching quality are independent: a great researcher can be a poor teacher
    const research = Math.min(10, rint(h, 3, 8) + Math.floor(a.tier / 2) + (i === 0 ? 1 : 0));
    const teaching = rint(h, 1, 10);
    return { npc: n.id, position, specialty: pick(h, SPECIALTIES[a.type] ?? SPECIALTIES.general), research, teaching };
  });
  S.faculty[academyId] = list;
  return list;
}
const facultyName = (s: RunState, f: FacultyMember) => s.npcs[f.npc]?.name ?? f.npc;

/** Academy-type discipline gains of a lecture: the academy's first course's XP effects, scaled. */
function lectureGains(a: ReturnType<typeof get<'academy'>>, scale: number) {
  return a.courses[0].gains.filter(g => /Xp$/.test(g.op)).map(g => ({ ...g, amount: Math.max(1, Math.round(((g as { amount: number }).amount ?? 10) * scale)) }));
}

export function installAcademyLife() {
  registerMode({
    id: 'academy', name: 'Academy', priority: 45, active: inTerm,
    allows: (s, a) => (['academy', 'study', 'childhood', 'self'].includes(a.category) || a.id === 'end_season' || s.flags[`academy_exception:${a.id}`]
      ? true : 'Classes are in session: wait for the break or ask for leave.'),
  });

  registerAction<{ npc: string }>({
    id: 'academy_lecture', name: 'Attend lectures', category: 'academy', slots: 0, minutes: WEEK, fatigueKey: (_s, p) => `lecture:${p?.npc}`,
    desc: 'A week of lectures. What you get out of them depends on who is teaching.',
    available: (s, p) => {
      const e = enrollment(s); if (!e || !inTerm(s)) return 'hidden';
      if (!p?.npc) return 'Choose a lecturer';
      return faculty(s, e.id).some(f => f.npc === p.npc && s.npcs[f.npc]?.alive) ? true : 'Not on the faculty';
    },
    run: (s, p, ctx) => {
      const e = enrollment(s)!; const a = get('academy', e.id);
      const f = faculty(s, e.id).find(x => x.npc === p!.npc)!;
      const mentorBonus = e.mentor === f.npc ? 1.5 : 1;
      const scale = (f.teaching / 5) * mentorBonus;
      // lectures teach; proof of mastery comes from examinations and real work, never from attending
      withoutProof(() => applyEffects(s, lectureGains(a, scale), { ...ctx, scale: ctx.scale }));
      e.prep = Math.min(8, (e.prep ?? 0) + Math.max(0, Math.round(f.teaching / 3)));
      addRel(s, f.npc, 2);
      gainCharXp(s, Math.round(10 + 3 * f.teaching), 'study');
      applyEffects(s, [{ op: 'res', id: 'stamina', amount: -3 }], ctx);
      // an opening child's lectures bring only the academy's and its clubs' happenings, never the city's
      const own = isOpeningLife(s) && ageYears(s) < 16 ? { only: [`academy:${a.id}`, `academy:${a.id}:social`, ...e.clubs.map(c => `club:${c}`)] } : {};
      if (chance(s, 0.25)) { const id = drawEvent(s, own); if (id) startEvent(s, id); }
      const q = f.teaching >= 8 ? 'brilliant' : f.teaching >= 5 ? 'solid' : f.teaching >= 3 ? 'dry' : 'baffling';
      return { ok: true, msg: `${f.position} ${facultyName(s, f)}'s lectures on ${f.specialty} are ${q}.` };
    },
  });
  registerActionOptions<{ npc: string }>('academy_lecture', s => {
    const e = enrollment(s); if (!e) return [];
    return faculty(s, e.id).filter(f => s.npcs[f.npc]?.alive).map(f => ({
      label: `${f.position} ${facultyName(s, f)} (${f.specialty})`, params: { npc: f.npc },
      hint: `research ${f.research}/10 · teaching ${f.teaching >= 8 ? 'excellent' : f.teaching >= 5 ? 'good' : f.teaching >= 3 ? 'poor' : 'dreadful'}${e.mentor === f.npc ? ' · your mentor' : ''}`,
    }));
  });

  registerAction<{ npc: string }>({
    id: 'academy_seek_mentor', name: 'Ask a professor to mentor you', category: 'academy', slots: 0, minutes: 2 * 60,
    desc: 'A mentor teaches you more, examines you, opens restricted collections and writes you a recommendation.',
    available: (s, p) => {
      const e = enrollment(s); if (!e || e.mentor || !inTerm(s)) return 'hidden';
      if (!p?.npc) return 'Choose a professor';
      const f = faculty(s, e.id).find(x => x.npc === p.npc); if (!f) return 'Not on the faculty';
      return (s.relations[f.npc]?.value ?? 0) >= 10 || e.credits >= 8 ? true : 'They barely know you: attend their lectures first';
    },
    run: (s, p) => {
      const e = enrollment(s)!;
      e.mentor = p!.npc; addRel(s, p!.npc, 25);
      s.flags[`restricted_library:${e.id}`] = true;
      return { ok: true, msg: `${s.npcs[p!.npc]?.name ?? 'The professor'} agrees to mentor you.` };
    },
  });
  registerActionOptions<{ npc: string }>('academy_seek_mentor', s => {
    const e = enrollment(s); if (!e) return [];
    return faculty(s, e.id).map(f => ({ label: `${f.position} ${facultyName(s, f)}`, params: { npc: f.npc }, hint: `${f.specialty}, teaching ${f.teaching}/10` }));
  });

  registerAction<{ seasons: number }>({
    id: 'academy_request_leave', name: 'Request leave of absence', category: 'academy', slots: 0, minutes: 60,
    desc: 'Leave the academy for a while with permission. Your records, year and friendships are kept; your place is held.',
    available: (s, p) => {
      const e = enrollment(s); if (!e || onLeave(s, e)) return 'hidden';
      if (e.status !== 'good') return 'Not while on probation';
      return p?.seasons && [1, 2, 4].includes(p.seasons) ? true : 'Choose how long';
    },
    run: (s, p) => { const e = enrollment(s)!; e.leaveUntil = s.clock.turn + p!.seasons; return { ok: true, msg: `Leave granted for ${p!.seasons} season${p!.seasons > 1 ? 's' : ''}.` }; },
  });
  registerActionOptions<{ seasons: number }>('academy_request_leave', () => [1, 2, 4].map(n => ({ label: `${n} season${n > 1 ? 's' : ''}`, params: { seasons: n } })));
  registerAction({
    id: 'academy_return', name: 'Return to the academy', category: 'academy', slots: 0, minutes: 60,
    desc: 'End your leave early and rejoin your classes.',
    available: s => { const e = enrollment(s); if (!e || !onLeave(s, e)) return 'hidden'; return atAcademyLoc(s, e) ? true : 'Travel back to the academy first'; },
    run: s => { enrollment(s)!.leaveUntil = undefined; return { ok: true, msg: 'You return to your classes.' }; },
  });

  // the academic calendar: years, breaks, leave, absences
  registerSeasonHook('institutions:academic_year', 515, s => {
    const e = enrollment(s); if (!e) return;
    ensureYear(s, e);
    const a = find('academy', e.id); if (!a) return;
    if (onLeave(s, e)) { e.yearStart = (e.yearStart ?? s.clock.turn) + 1; return; } // the academic clock pauses on leave
    let leaveJustEnded = false;   // the road back takes weeks: the season in which leave ends is not held against anyone
    if (e.leaveUntil !== undefined && s.clock.turn >= e.leaveUntil) { leaveJustEnded = true; e.leaveUntil = undefined; log(s, `Your leave from ${a.name} ends. Classes resume.`, 'info'); }
    const idx = seasonInYear(s, e);
    if (idx === 0 && s.clock.turn > (e.yearStart ?? 0)) {
      // a year just ended
      const campus = campusRules(s);
      if (campus && (e.year ?? 1) >= 4) {
        // the fourth year does not go on for ever: unfinished, it is repeated once; a capstone alone is given one more year first
        checkGraduation(s);
        if (!st(s).academy) return;
        const onlyCapstone = e.credits >= a.creditsToGraduate && !e.capstone && !campus.C.grace;
        if (onlyCapstone) { campus.C.grace = 1; log(s, `Your capstone is still owing. ${a.name} gives you one more year.`, 'bad'); }
        else {
          campus.C.heldBack = (campus.C.heldBack ?? 0) + 1;
          if (campus.C.heldBack >= 2) { expel(s, 'held back twice'); return; }
          log(s, `You have not finished: you must repeat year 4 at ${a.name}.`, 'bad');
        }
        campus.C.finalSat = false;
      }
      if ((e.year ?? 1) < 4) {
        const short = campus ? yearShortfall(campusDef(e.id)!, campus.C, e) : e.credits < creditsForYear(a, e.year ?? 1) ? 'credits' : undefined;
        if (!short) { e.year = (e.year ?? 1) + 1; log(s, `You begin year ${e.year} at ${a.name}: ${YEAR_NAMES[e.year - 1]}.`, 'good'); }
        else {
          // the campus keeps its own count, so leaving and coming back does not wipe it
          if (campus) campus.C.heldBack = (campus.C.heldBack ?? 0) + 1;
          e.heldBack = campus ? campus.C.heldBack! : (e.heldBack ?? 0) + 1;
          if (e.heldBack >= 2) { expel(s, 'held back twice'); return; }
          log(s, `${campus ? `Still owing ${short}` : 'Too few credits'}: you must repeat year ${e.year} at ${a.name}.`, 'bad');
        }
      }
      e.yearStart = s.clock.turn;
    }
    if (idx === BREAK_INDEX) log(s, `The break begins at ${a.name}. You are free to leave until next term.`, 'info');
    else if (idx !== 0 && !leaveJustEnded && !atAcademyLoc(s, e)) {
      e.absences = (e.absences ?? 0) + 1;
      if (e.absences >= 2) { e.absences = 0; strike(s, 'absent from term without leave'); }
      else log(s, `You missed a term at ${a.name} without leave.`, 'bad');
    }
    checkGraduation(s);
  });
}

void newCtx;
