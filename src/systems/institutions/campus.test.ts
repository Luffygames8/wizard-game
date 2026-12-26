/** S13 campus life: whole careers at the Ossuary played through real actions, and the ways they can be interrupted. */
import { describe, expect, it } from 'vitest';
import { boot } from '../../core/boot';
import { newRun } from '../../core/run';
import { doAction } from '../../core/actions';
import { applyEffects, newCtx } from '../../core/effects';
import { choiceViews } from '../../core/events';
import { endSeason } from '../../core/clock';
import { serialize, deserialize } from '../../core/save';
import { all, get } from '../../core';
import type { RunState } from '../../core/state';
import { st } from './state';
import { find } from '../../core';
import { campusOf, campusDef, ensureCampus, campusRank, yearShortfall } from './campus';
import { openParts, planProblem, campusView, eligibleScenes } from './term';
import { student, well, answer, courses, career, beforeCampus } from './campus.testkit';

boot();
const ID = 'ossuary_athenaeum';
const graduated = (s: RunState) => !!s.flags[`graduated:${ID}`];

describe('a career at the Ossuary', () => {
  it('runs four years of terms, examinations and scenes to a degree', () => {
    const s = career(student());
    const C = campusOf(s)!;
    expect(graduated(s)).toBe(true);
    expect(st(s).academy).toBeUndefined();
    expect(Object.keys(C.crafts).length).toBeGreaterThan(0);
    expect(C.seen.length).toBeGreaterThanOrEqual(20);
    expect(C.left).toBe(true);
    expect(s.hero.ageSeasons / 4).toBeGreaterThanOrEqual(19);
    expect(s.hero.ageSeasons / 4).toBeLessThanOrEqual(21);
  });
  for (const path of ['remembrancers', 'archivists']) it(`can be taken along the path of the ${path}`, () => {
    const s = career(student(3), { path });
    expect(campusOf(s)!.path).toBe(path);
    expect(graduated(s)).toBe(true);
    expect(campusDef(ID)!.courses.filter(c => c.path === path && campusOf(s)!.crafts[c.craft] !== undefined).length).toBeGreaterThan(0);
  });
  it('reads the same after reloading at every stop', () => {
    const a = career(student(5)), b = career(student(5), { reload: true });
    const view = (s: RunState) => JSON.stringify([campusOf(s), s.flags[`graduated:${ID}`], s.clock.turn, s.rng]);
    expect(view(b)).toBe(view(a));
  });
  it('every examination and capstone has a way through that needs nothing', () => {
    for (const e of all('event').filter(e => e.decks.includes('campus'))) expect(e.choices.some(c => !c.show && !c.enable && !c.cost), e.id).toBe(true);
    for (const c of campusDef(ID)!.courses) expect(get('event', c.exam)).toBeTruthy();
    for (const x of campusDef(ID)!.scenes) expect(get('event', x.event), x.event).toBeTruthy();
    expect(planProblem(student(), ['nonsense', 'grammar_of_the_dead'], 'library')).toBeTruthy();
  });
});

describe('when it goes badly, or differently', () => {
  const E = (s: RunState) => st(s).academy!;
  const idle = (s: RunState, seasons: number) => { for (let i = 0; i < seasons && st(s).academy; i++) { well(s); s.pending = undefined; s.queue = []; endSeason(s); } };
  const begin = (s: RunState) => doAction(s, 'campus_term', { courses: courses(s), pursuit: 'rest' });
  it('leaves an examination that was never sat as missed: no credit, no strike', () => {
    const s = student(7); expect(begin(s).ok).toBe(true);
    s.pending = undefined; s.queue = []; endSeason(s);
    expect(campusOf(s)!.term).toBeUndefined();
    expect(E(s).credits).toBe(0);
  });
  it('gives a failed examination a resit the next term, sat without planning it', () => {
    const s = student(7, 16, 1);
    career(s, {}, x => (campusOf(x)?.resit.length ?? 0) > 0);
    const C = campusOf(s)!, part = C.resit[0];
    expect(openParts(s).map(o => o.id)).not.toContain(part);
    career(s, {}, x => !!campusOf(x)!.term?.exams?.some(e => e.part === part && e.sitting === 2));
    expect(campusOf(s)!.term!.exams!.some(e => e.part === part && e.sitting === 2)).toBe(true);
  });
  it('warns, holds back and finally dismisses a student who sits nothing, and the life goes on', () => {
    const s = student(8); begin(s);
    idle(s, 4); expect(E(s).year).toBe(1); expect(campusOf(s)!.heldBack).toBe(1);
    idle(s, 4);
    expect(st(s).academy).toBeUndefined();
    expect(s.status).toBe('active');
  });
  it('a warning is posted while there is still a term to recover', () => {
    let s = student(9); let warned = false;
    s = career(s, {}, x => x.clock.turn === 1 && !x.pending);
    E(s).credits = 0;
    career(s, {}, x => { warned ||= x.pending?.id === 'oss_warning'; if (x.clock.turn === 1) E(x).credits = 0; return warned || x.clock.turn > 2; });
    expect(warned).toBe(true);
  });
  it('lets the path be changed from the second year, once, after a course of the new one, keeping what was learned', () => {
    const s = student(10);
    begin(s);
    expect(doAction(s, 'campus_change_path', { path: 'archivists' }).ok).toBe(false);
    career(s, {}, x => (E(x).year ?? 1) === 2 && !campusOf(x)!.term && !x.pending);
    const before = [...E(s).passed];
    expect(doAction(s, 'campus_change_path', { path: 'archivists' }).ok).toBe(false);
    E(s).passed.push('hands_and_seals');
    expect(doAction(s, 'campus_change_path', { path: 'archivists' }).ok).toBe(true);
    expect(E(s).passed).toEqual(expect.arrayContaining(before));
    E(s).passed.push('rites_of_naming');
    expect(doAction(s, 'campus_change_path', { path: 'remembrancers' }).ok).toBe(false);
  });
  it('takes a graduate under sixteen home, still a child, with nothing adult begun', () => {
    for (const age of [10, 11]) {
      const start = student(11, age); start.hero.class = '' as never; st(start).home = 'millbrook';
      const s = career(start);
      expect(graduated(s), `age ${age}`).toBe(true);
      expect(s.hero.ageSeasons / 4).toBeLessThan(16);
      expect(s.location).toBe('millbrook');
      expect(s.hero.class).toBeFalsy();
      expect(st(s).home).toBeUndefined();
    }
  });
  it('keeps an existing student of before on the old rules', () => {
    const s = beforeCampus(student(12)); E(s).credits = 12; E(s).passed = ['grammar_of_the_dead'];
    expect(begin(s).ok).toBe(true);
    expect(campusOf(s)!.legacy).toBe(true);
    expect(E(s).credits).toBe(12);
  });
  it('gives the year’s students different regard for different choices, and they outlive the degree', () => {
    const first = career(student(13), {}, () => false), second = career(student(13), { pursuit: 'friends', pick: s => [...choiceViews(s)].reverse().find(v => v.enabled)!.index });
    const view = (s: RunState) => Object.values(campusOf(s)!.cohort).map(id => s.relations[id].value);
    expect(view(first)).not.toEqual(view(second));
    for (const id of Object.values(campusOf(first)!.cohort)) { expect(first.npcs[id].alive).toBe(true); expect(first.npcs[id].role).not.toBe('student'); }
  });
  it('a failed or abandoned scene never strands the hero', () => {
    const s = student(14); begin(s);
    for (let i = 0; i < 40 && s.pending; i++) answer(s);
    expect(s.pending).toBeUndefined();
  });
});

describe('people and saves', () => {
  it('brings a classmate from home as the same person, and sends them home for the break with the hero', () => {
    const s = student(15);
    const R = st(s).recruiting ??= { apps: {}, places: {}, evidence: {}, log: [] } as never;
    s.npcs.mill_friend = { id: 'mill_friend', name: 'Tam', race: 'human', role: 'child', location: 'millbrook', morality: 0, honor: 0, skills: {}, values: [], personality: [], likes: [], alive: true, generated: true, seed: 1 };
    s.relations.mill_friend = { value: 25, loyalty: 0, lastTurn: 0, tags: [] };
    (R as { places: Record<string, unknown> }).places.mill_friend = { academy: ID };
    st(s).home = 'millbrook';
    doAction(s, 'campus_term', { courses: courses(s), pursuit: 'friends' });
    expect(s.npcs.mill_friend.location).toBe('duskhallow');
    expect(campusOf(s)!.cohort['mill:mill_friend']).toBe('mill_friend');
    expect(s.relations.mill_friend.value).toBeGreaterThanOrEqual(25);
  });
  it('draws nothing from the run’s random stream to write the students in', () => {
    const a = beforeCampus(student(16)), b = beforeCampus(student(16));
    const before = a.rng;
    ensureCampus(a);
    expect(a.rng).toBe(before);
    expect(campusOf(b)).toBeUndefined();
    expect(Object.keys(campusOf(a)!.cohort)).toHaveLength(7);
  });
  it('never offers a later generation scenes about people they did not meet', () => {
    const s = student(17); ensureCampus(s);
    const C = campusOf(s)!, def = campusDef(ID)!;
    for (const p of def.students) C.cohort[p.slot] = 'stranger';
    s.npcs.stranger = { ...s.npcs[`${ID}:wen`], id: 'stranger', name: 'Someone Else' };
    const names = def.students.map(p => p.name.split(' ')[0]);
    for (const when of ['term', 'break', 'home'] as const) for (const x of eligibleScenes(s, C, def, when)) expect(names.some(n => JSON.stringify(get('event', x.event)).includes(n)), x.event).toBe(false);
  });
  it('making the record a second time changes nothing', () => {
    const s = student(18); ensureCampus(s);
    const one = serialize(s, 1); ensureCampus(s); campusView(s);
    expect(serialize(s, 1)).toBe(one);
    expect(serialize(deserialize(one), 1)).toBe(one);
  });
  it('the other academies keep their courses and have no campus', () => {
    const s = newRun({ mode: 'custom', seed: 19, startAge: 16, class: 'wizard', race: 'human' });
    applyEffects(s, [{ op: 'enroll', academy: 'royal_arcanum' }], newCtx());
    expect(campusView(s)).toBeUndefined();
    expect(doAction(s, 'campus_term', { courses: [], pursuit: 'rest' }).ok).toBe(false);
    expect(campusOf(s)).toBeUndefined();
  });
});

describe('after the audit', () => {
  const E = (s: RunState) => st(s).academy!;
  const idle = (s: RunState) => { well(s); s.pending = undefined; s.queue = []; endSeason(s); };
  it('keeps what was learned, and who was met, when the graduate or a leaver studies elsewhere', () => {
    const s = career(student(20));
    const before = JSON.stringify([campusOf(s)!.crafts, campusOf(s)!.keepsakes, campusOf(s)!.cohort]);
    applyEffects(s, [{ op: 'enroll', academy: 'royal_arcanum' }], newCtx());
    expect(JSON.stringify([campusOf(s)!.crafts, campusOf(s)!.keepsakes, campusOf(s)!.cohort])).toBe(before);
  });
  it('takes a returning student up where they were, never on the old rules', () => {
    const s = student(21);
    career(s, {}, x => (E(x).credits >= 9 && !campusOf(x)!.term && !x.pending));
    const cohort = { ...campusOf(s)!.cohort }, seen = [...campusOf(s)!.seen];
    expect(doAction(s, 'academy_drop_out').ok).toBe(true);
    applyEffects(s, [{ op: 'enroll', academy: ID }], newCtx()); s.location = 'duskhallow';
    const C = campusOf(s)!;
    expect([C.legacy, C.cohort, C.seen]).toEqual([undefined, cohort, seen]);
  });
  it('a new student who takes a lesson before the first term is not thereby put on the old rules', () => {
    const s = student(22);
    expect(doAction(s, 'academy_course', { course: 'mortuary_rites' }).ok).toBe(false);
    expect(campusOf(s)!.legacy).toBeUndefined();
  });
  it('lifts probation through examinations passed', () => {
    const s = student(23); E(s).status = 'probation'; E(s).strikes = 1;
    career(s, {}, x => E(x).status === 'good' || x.clock.turn > 6);
    expect(E(s).status).toBe('good');
  });
  it('keeps the year together while the hero still studies, and offers nothing from afterwards meanwhile', () => {
    const s = student(24);
    const C = campusOf(s)!; C.leaves = 1;
    idle(s); idle(s);
    expect(campusOf(s)!.left).toBeUndefined();
    expect(s.queue.filter(e => e.startsWith('oss_after'))).toEqual([]);
  });
  it('lets a young graduate’s classmates stay children until they are sixteen', () => {
    const s = career(student(25, 10));
    const ids = Object.values(campusOf(s)!.cohort);
    const age = (id: string) => (s.clock.turn - s.npcs[id].bornTurn!) / 4;
    for (const id of ids) if (age(id) < 16) expect(s.npcs[id].role).toBe('student');
    for (let i = 0; i < 16; i++) idle(s);
    for (const id of ids) expect(s.npcs[id].role).not.toBe('student');
  });
});

describe('in later years', () => {
  it('brings word from those who became close, and only after the hero has left', () => {
    const s = career(student(26), { pursuit: 'friends' });
    const met = new Set<string>();
    for (let i = 0; i < 80; i++) { well(s); if (s.pending) { met.add(s.pending.id); answer(s); continue; } endSeason(s); }
    for (const id of campusOf(s)!.seen) if (id.startsWith('oss_after')) met.add(id);
    expect([...met].filter(id => id.startsWith('oss_after')).length).toBeGreaterThan(0);
  });
});

describe('the finer rules', () => {
  const idle = (s: RunState) => { well(s); s.pending = undefined; s.queue = []; endSeason(s); };
  it('does not pass a near thing at a first sitting, and does at a resit', () => {
    const s = student(27);
    expect(doAction(s, 'campus_term', { courses: courses(s), pursuit: 'rest' }).ok).toBe(true);
    for (let i = 0; i < 20 && !s.pending?.id.startsWith('oss_ex'); i++) { if (s.pending) answer(s); else doAction(s, 'campus_term', {}); }
    const exam = () => campusOf(s)!.term!.exams!.find(e => e.state === 'open')!;
    const part = exam().part;
    applyEffects(s, [{ op: 'campusExam', tier: 'scrape' }], newCtx());
    expect(campusOf(s)!.resit).toContain(part);
    expect(st(s).academy!.passed).not.toContain(part);
    const e = campusOf(s)!.term!.exams!.find(x => x.part === part)!; e.state = 'open'; e.sitting = 2;
    applyEffects(s, [{ op: 'campusExam', tier: 'scrape' }], newCtx());
    expect(st(s).academy!.passed).toContain(part);
  });
  it('grades the degree on examination marks', () => {
    const C = { marks: [3, 3, 3, 2] } as never;
    expect(campusRank(C)).toBe('honours');
    expect(campusRank({ marks: [1, 1, 2] } as never)).toBe('pass');
  });
  it('lets a year grow up even when no record holds it any longer', () => {
    const s = student(28, 10);
    const ids = Object.values(campusOf(s)!.cohort);
    delete (st(s) as { campus?: unknown }).campus; st(s).academy = undefined;
    for (let i = 0; i < 40; i++) idle(s);
    for (const id of ids) expect(s.npcs[id].role, id).not.toBe('student');
  });
});

describe('S13.1 year requirements and grades', () => {
  const at = (year: number, seed = 40) => { const s = student(seed); st(s).academy!.year = year; st(s).academy!.credits = 30; return s; };
  const short = (s: RunState) => yearShortfall(campusDef(ID)!, campusOf(s)!, st(s).academy!);
  it('asks for the core courses by the end of year two and three of one path by the end of year three', () => {
    expect(short(at(1))).toBeUndefined();
    expect(short(at(2))).toContain('core');
    const s = at(3); st(s).academy!.passed = campusDef(ID)!.courses.filter(c => c.path === 'core').map(c => c.id);
    expect(short(s)).toBe('three courses of one path');
    st(s).academy!.passed.push(...campusDef(ID)!.courses.filter(c => c.path === 'archivists').map(c => c.id));
    expect(short(s)).toBeUndefined();
  });
  it('asks an earlier enrolment only for credits, and grades it as before', () => {
    const s = at(3); delete campusOf(s)!.rules;
    expect(short(s)).toBeUndefined();
    expect(campusRank({ marks: [3, 2, 2], rules: 2 } as never)).toBe('merit');
    expect(campusRank({ marks: [2, 2, 2.5, 3, 2.5], rules: 2 } as never)).toBe('merit');
    expect(campusRank({ marks: [2.5, 2.5, 2.5, 2.5, 3], rules: 2 } as never)).toBe('honours');
    expect(campusRank({ marks: [3, 3, 2, 2, 2] } as never)).toBe('merit');
  });
  it('offers a learned technique only at a paper that builds on it, and it can be learned first', () => {
    const def = campusDef(ID)!;
    for (const c of def.courses) {
      const needs = (find('event', c.exam) as { choices: { show?: { craft?: string } }[] }).choices.map(x => x.show?.craft).filter(Boolean);
      expect(needs, c.id).toHaveLength(1);
      expect(needs[0], `${c.id} would need its own technique, which its last paper teaches`).not.toBe(c.craft);
    }
  });
  it('does not count a paper still waiting for its resit against the year', () => {
    const s = at(2); const core = campusDef(ID)!.courses.filter(c => c.path === 'core').map(c => c.id);
    st(s).academy!.passed = core.slice(1); campusOf(s)!.resit = [core[0]];
    expect(short(s)).toBeUndefined();
  });
  it('gives no honours to somebody who had to repeat a year', () => {
    expect(campusRank({ marks: [3, 3, 3], rules: 2, heldBack: 1 } as never)).toBe('merit');
    expect(campusRank({ marks: [3, 3, 3], heldBack: 1 } as never)).toBe('honours');
  });
});
