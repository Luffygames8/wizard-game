/** Roadmap Phase 3: every discipline progresses through study, practice and accomplishment, open to any character. */
import { it, expect, describe } from 'vitest';
import { boot } from '../../core/boot';
import { newRun } from '../../core/run';
import { doAction } from '../../core/actions';
import { all } from '../../core/db';
import { openTrack, gainXp, rankOf, track, tracks } from '../../core/progress';
import { endSeason } from '../../core/clock';
import { character } from '../../core/character';
import { effectiveHours, studyValue } from './index';
import type { RunState } from '../../core/state';

boot();
const adult = (seed = 1, cls = 'swordsman') => {
  const s = newRun({ mode: 'custom', seed, startAge: 16, class: cls, race: 'human' });
  s.location = all('location').find(l => (l.tier ?? 1) < 5 && l.services.some(x => x.startsWith('library') || x.startsWith('academy')))?.id ?? s.location;
  return s;
};

describe('study model', () => {
  it('longer study helps, with diminishing returns', () => {
    const h3 = effectiveHours(180), day = effectiveHours(1440), week = effectiveHours(7 * 1440);
    expect(day).toBeGreaterThan(h3); expect(week).toBeGreaterThan(day);
    expect(week).toBeLessThan(day * 7);
    expect(day / 24).toBeLessThan(h3 / 3);
  });
  it('mastery slows study, a teacher speeds it', () => {
    const s = adult();
    const t = openTrack(s, 'research', 'research');
    const v0 = studyValue(s, t, 1440).xp;
    t.rank = 4; expect(studyValue(s, t, 1440).xp).toBeLessThan(v0); t.rank = 0;
    const n = Object.values(s.npcs)[0] ?? { id: 'tutor' } as never;
    s.npcs[n.id] = { ...(s.npcs[n.id] ?? { id: 'tutor', name: 'Tutor', race: 'human', role: 'scholar', morality: 0, honor: 0, skills: {}, values: [], personality: [], likes: [], generated: true, seed: 1 }), alive: true, location: s.location } as never;
    s.relations[n.id] = { value: 50, loyalty: 0, lastTurn: 0, tags: [] };
    expect(studyValue(s, t, 1440).xp).toBeGreaterThan(v0);
  });
});

describe('ranks need accomplishments', () => {
  it('no rank above the first is reachable by XP alone, in any discipline', () => {
    const s = adult(2);
    for (const ps of all('powerSystem')) {
      const key = `test:${ps.id}`;
      openTrack(s, key, ps.id);
      for (let i = 0; i < 30; i++) { gainXp(s, key, 100000, 'self_study'); gainXp(s, key, 100000, 'study'); gainXp(s, key, 100000, 'practice'); endSeason(s); }
      expect(rankOf(s, key)).toBeLessThanOrEqual(1);
    }
  });
  it('a character can be Master in one discipline and untrained in another', () => {
    const s = adult(3);
    const t = openTrack(s, 'research', 'research');
    for (let i = 0; i < 4000 && t.rank < 5 && s.status === 'active'; i++) {
      const r = doAction(s, 'study', { key: 'research', span: 'week' });
      if (t.ready) doAction(s, 'take_examination', { key: 'research' });
      if (r.msg?.includes('prove it')) gainXp(s, 'research', 5, 'mentor'); // an accomplishment: a mentor's commission
      if (!r.ok || r.msg?.includes('nothing new')) endSeason(s);
      s.res.stamina.cur = s.res.stamina.max; s.res.sanity.cur = s.res.sanity.max; s.res.health.cur = s.res.health.max;
    }
    expect(t.rank).toBeGreaterThanOrEqual(5);
    expect(rankOf(s, 'smithing')).toBe(0);
  });
});

describe('talent', () => {
  /** Seasons a character needs to reach rank 4 in Research by persistent study and examinations. */
  function seasonsToRank(talent: number) {
    const s = adult(7);
    character(s).talent.research = talent;
    const t = openTrack(s, 'research', 'research');
    const turn0 = s.clock.turn;
    for (let i = 0; i < 2000 && t.rank < 4; i++) {
      const r = doAction(s, 'study', { key: 'research', span: 'week' });
      if (t.ready) doAction(s, 'take_examination', { key: 'research' });
      if (!r.ok || r.msg?.includes('nothing new')) endSeason(s);
      s.res.stamina.cur = s.res.stamina.max; s.res.sanity.cur = s.res.sanity.max; s.res.health.cur = s.res.health.max;
    }
    expect(t.rank).toBe(4);
    return s.clock.turn - turn0;
  }
  it('Ordinary talent reaches high rank by persistence, more slowly than Gifted', () => {
    const ordinary = seasonsToRank(0), gifted = seasonsToRank(2);
    expect(gifted).toBeLessThan(ordinary);
  });
});

describe('disciplines open to anyone', () => {
  it('exploration is trained by journeys and proven by discoveries', () => {
    const s = adult(4);
    const opt = Object.keys(s.discovered);
    void opt;
    for (let i = 0; i < 6; i++) {
      const loc = all('location').find(l => l.id === s.location)!;
      const next = Object.keys(loc.connections).find(id => s.discovered.includes(id));
      if (next) doAction(s, 'travel', { to: next });
      if (s.pending) s.pending = undefined;
      doAction(s, 'explore'); if (s.pending) s.pending = undefined;
    }
    expect(track(s, 'exploration')).toBeDefined();
    expect(tracks(s).exploration.rank + tracks(s).exploration.xp).toBeGreaterThan(0);
  });
});
void ({} as RunState);
