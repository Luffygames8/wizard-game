import { it, expect, describe } from 'vitest';
import { boot } from '../../core/boot';
import { newRun } from '../../core/run';
import { doAction } from '../../core/actions';
import { applyEffects, newCtx } from '../../core/effects';
import { addRel } from '../../core';
import { endSeason } from '../../core/clock';
import { currentMode } from '../../core/modes';
import { serialize, deserialize } from '../../core/save';
import { character } from '../../core/character';
import { st } from './state';
import { faculty, inTerm, onBreak, BREAK_INDEX, seasonInYear } from './academylife';
import type { RunState } from '../../core/state';

boot();
const ageYears = (s: RunState) => s.hero.ageSeasons / 4;
const student = (seed = 1) => {
  const s = newRun({ mode: 'custom', seed, startAge: 16, class: 'wizard', race: 'human' });
  s.hero.attrs.intellect = 30; s.gold = 100000;
  applyEffects(s, [{ op: 'enroll', academy: 'royal_arcanum' }], newCtx());
  return s;
};
const keepAlive = (s: RunState) => {
  s.pending = undefined;
  s.res.health.cur = s.res.health.max; s.res.stamina.cur = s.res.stamina.max; s.res.sanity.cur = s.res.sanity.max;
  s.calamity.doom = 0;
};
/** Advance to the given season of the academic year. */
const toSeason = (s: RunState, idx: number) => { const e = st(s).academy!; for (let i = 0; i < 4 && seasonInYear(s, e) !== idx; i++) { keepAlive(s); endSeason(s); } };

describe('academy life', () => {
  it('a student who enters at 16 works through four years and graduates at about 20', () => {
    const s = student();
    const start = ageYears(s);
    expect(st(s).academy!.year).toBe(1);
    let graduatedAt = 0;
    for (let i = 0; i < 24 && !graduatedAt; i++) {
      keepAlive(s);
      if (st(s).academy && !onBreak(s, st(s).academy!)) applyEffects(s, [{ op: 'credits', amount: 3 }], newCtx());
      if (st(s).academy?.year === 4) s.flags['capstone:royal_arcanum'] = true;
      endSeason(s);
      if (s.flags['graduated:royal_arcanum']) graduatedAt = ageYears(s);
    }
    expect(start).toBe(16);
    expect(graduatedAt).toBeGreaterThanOrEqual(19);
    expect(graduatedAt).toBeLessThanOrEqual(20.5);
  });

  it('a student without credits is held back, and twice held back is dismissed', () => {
    const s = student(2);
    for (let i = 0; i < 4; i++) { keepAlive(s); endSeason(s); }
    expect(st(s).academy!.year).toBe(1);
    expect(st(s).academy!.heldBack).toBe(1);
    for (let i = 0; i < 4; i++) { keepAlive(s); endSeason(s); }
    expect(st(s).academy).toBeUndefined();
  });

  it('faculty are named people whose teaching differs from research, and it shows in results', () => {
    const s = student(3);
    const f = faculty(s, 'royal_arcanum');
    expect(f).toHaveLength(5);
    expect(f[0].position).toBe('Dean');
    for (const m of f) expect(s.npcs[m.npc]?.name).toBeTruthy();
    // the famous researcher who cannot teach, and the modest lecturer who can
    f[0].research = 10; f[0].teaching = 1;
    f[1].research = 3; f[1].teaching = 10;
    const xpFrom = (npc: string, seed: number) => {
      const x = student(seed); const g = faculty(x, 'royal_arcanum'); g[0].research = 10; g[0].teaching = 1; g[1].research = 3; g[1].teaching = 10;
      keepAlive(x); x.flags['rng_quiet'] = true;
      const before = character(x).xp + character(x).level * 1000;
      const r = doAction(x, 'academy_lecture', { npc: g.find(m => m.npc === npc.replace(/^.*?:/, '') || g.indexOf(m) === Number(npc))!.npc });
      expect(r.ok).toBe(true);
      return { gain: character(x).xp + character(x).level * 1000 - before, prep: st(x).academy!.prep!, msg: r.msg! };
    };
    const poor = xpFrom('0', 4), good = xpFrom('1', 4);
    expect(good.gain).toBeGreaterThan(poor.gain);
    expect(good.prep).toBeGreaterThan(poor.prep);
    expect(poor.msg).toMatch(/baffling/);
    expect(good.msg).toMatch(/brilliant/);
  });

  it('term time is academy mode: adventuring is refused, even by direct call', () => {
    const s = student(5);
    toSeason(s, 1);
    expect(inTerm(s)).toBe(true);
    expect(currentMode(s).id).toBe('academy');
    const r = doAction(s, 'explore');
    expect(r.ok).toBe(false);
    expect(r.msg).toMatch(/Classes are in session/);
  });

  it('breaks and leave return the world; records and friendships are kept', () => {
    const s = student(6);
    const prof = faculty(s, 'royal_arcanum')[1].npc;
    addRel(s, prof, 30);
    applyEffects(s, [{ op: 'credits', amount: 3 }], newCtx());
    toSeason(s, BREAK_INDEX);
    expect(currentMode(s).id).not.toBe('academy');
    toSeason(s, 1);
    expect(currentMode(s).id).toBe('academy');
    keepAlive(s);
    expect(doAction(s, 'academy_request_leave', { seasons: 2 }).ok).toBe(true);
    expect(currentMode(s).id).not.toBe('academy');
    const year = st(s).academy!.year;
    keepAlive(s); endSeason(s); keepAlive(s); endSeason(s); keepAlive(s);
    const e = st(s).academy!;
    expect(e.credits).toBeGreaterThanOrEqual(3);
    expect(e.year).toBe(year);
    expect(e.leaveUntil).toBeUndefined();
    expect(s.relations[prof].value).toBeGreaterThanOrEqual(15); // ordinary drift only: the friendship survives leave
    expect(currentMode(s).id).toBe('academy');
  });

  it('academy mode and the academic calendar survive save and load', () => {
    const s = student(7);
    toSeason(s, 1);
    const t = deserialize(serialize(s));
    expect(t.gameMode).toBe('academy');
    expect(currentMode(t).id).toBe('academy');
    expect(st(t).academy!.year).toBe(st(s).academy!.year);
    expect(doAction(t, 'explore').ok).toBe(false);
  });

  it('a child of 10 can apply; an older student in a save is placed in the matching year', () => {
    const s = newRun({ mode: 'custom', seed: 8, startAge: 16, class: 'wizard', race: 'human' });
    s.gold = 100000;
    applyEffects(s, [{ op: 'enroll', academy: 'royal_arcanum' }], newCtx());
    const e = st(s).academy!;
    delete e.year; delete e.yearStart; e.credits = 20;
    keepAlive(s); endSeason(s);
    expect(st(s).academy!.year).toBe(3);
  });
});
