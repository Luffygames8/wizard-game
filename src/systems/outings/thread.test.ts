import { beforeAll, describe, expect, it } from 'vitest';
import { advanceMinutes, all, choiceViews, choose, newCtx, newRun, startEvent, type RunState } from '../../core';
import { succeed, successors } from '../succession';
import { boot } from '../../core/boot';
import { deserialize, serialize } from '../../core/save';
import { metaFor } from '../../sim/sim';
import { newOpeningRun } from '../awakening/opening';
import { CLUES, ENDINGS } from '../../data/outings/thread.table';
import { opportunities } from './list';
import { apply, asks, lookScene } from './rules';
import { keepClerk, threadLook, threadStanding } from './thread';

beforeAll(() => { expect(boot()).toEqual([]); });
const hero = (age = 20) => { const s = newOpeningRun({ seed: 5 }, metaFor('all')); s.location = 'millbrook'; s.status = 'active'; s.hero.ageSeasons = age * 4; return s; };
const step = (s: RunState, t: string) => apply(s, t, newCtx({ source: 'test' }));
const season = (s: RunState, n = 1) => { for (let i = 0; i < n; i++) { const t = s.clock.turn; while (s.clock.turn === t) advanceMinutes(s, 24 * 60); } s.location = 'millbrook'; s.status = 'active'; s.pending = undefined as never; };
const clerk = (s: RunState) => s.flags['org:agent'] as string;
const org = (s: RunState) => Object.keys(s.flags).filter(k => /^org:|thread_/.test(k));
const meet = (age?: number) => { const s = hero(age); for (const c of ['receipt', 'chalk', 'watch']) step(s, `thread.clue.${c}`); return s; };
const settle = (e: string) => { const s = meet(); step(s, 'thread.way.ask'); step(s, 'thread.way.read'); step(s, `thread.end.${e}`); return s; };
/** a successor inherits the world, not the hero's own hearing of it (systems/succession) */
const heir = (s: RunState) => { for (const k of Object.keys(s.flags)) if (k.startsWith('outing:heard:')) delete s.flags[k]; return s; };

describe('a careful hand', () => {
  it('stays wholly quiet when nobody looks', () => {
    const s = hero(); season(s, 12); keepClerk(s);
    expect(org(s)).toEqual([]); expect(opportunities(s).some(r => r.id === 'thread')).toBe(false); expect(threadStanding(s)).toBeUndefined();
  });
  it('has a scene for everything it offers', () => {
    for (const id of [...CLUES.map(c => `ou_thread_${c}`), ...ENDINGS.flatMap(e => [`ou_thread_later_${e}`, `ou_thread_before_${e}`]), 'ou_thread_settle', 'ou_thread_talk_open', 'ou_thread_talk_asked', 'ou_thread_talk_turned', 'ou_thread_later_turned_gone', 'hl_al_thread']) expect(all('event').some(e => e.id === id), id).toBe(true);
  });
  it('any three clues bring the clerk, once, with townspeople only after something seen', () => {
    const s = hero(); expect(asks(s, 'hl_miller_odo').some(a => a.id === 'thread_slate')).toBe(false);
    step(s, 'thread.clue.watch'); expect(asks(s, 'hl_miller_odo').some(a => a.id === 'thread_slate')).toBe(true);
    step(s, 'thread.clue.slate'); expect(clerk(s)).toBeUndefined(); step(s, 'thread.clue.asked'); const id = clerk(s);
    expect(s.npcs[id].name).toBe('Tobiah Lisle'); step(s, 'thread.clue.receipt'); step(s, 'thread.clue.asked'); expect(clerk(s)).toBe(id);
    expect(threadStanding(s)?.id).toBe(id); expect(asks(s, id).map(a => a.id)).not.toContain('thread_settle');
  });
  it('is not found by a child under eleven or an ordinary life', () => {
    expect(threadLook(hero(10), 'stone_west')).toBeUndefined(); expect(threadLook(hero(11), 'stone_west')).toBe('ou_thread_chalk_child');
    const old = newRun({ mode: 'custom', seed: 5, class: 'wizard', race: 'human', startAge: 16 }, metaFor('all')); old.location = 'millbrook'; expect(lookScene(old, 'road_lookout')).not.toMatch(/thread/);
  });
  it('reaches every ending once, and the gated ones only by their way', () => {
    const bare = meet(); step(bare, 'thread.end.exposed'); expect(bare.flags['org:millbrook']).toBeUndefined();
    step(bare, 'thread.way.read'); step(bare, 'thread.end.turned'); expect(bare.flags['org:millbrook']).toBeUndefined();
    const asked = meet(); step(asked, 'thread.way.ask'); step(asked, 'thread.end.blind'); expect(asked.flags['org:millbrook']).toBeUndefined();
    for (const e of ENDINGS) {
      const s = settle(e); expect(s.flags['org:millbrook']).toBe(e);
      const gold = s.gold; step(s, `thread.end.${e}`); step(s, 'thread.end.placed'); expect(s.gold).toBe(gold);
      expect(opportunities(s).find(r => r.id === 'thread')?.state).toBe('done'); expect(deserialize(serialize(s, 0)).flags['org:millbrook']).toBe(e);
    }
  });
  it('brings one matter a year later, and only once', () => {
    for (const e of ENDINGS) {
      const s = settle(e); expect(threadLook(s, 'road_lookout')).toBeUndefined(); season(s, 4);
      expect(threadLook(s, 'road_lookout')).toBe(`ou_thread_later_${e}`); step(s, `thread.later.${e}.a`);
      expect(s.flags['org:millbrook:later']).toBe('a'); expect(threadLook(s, 'road_lookout')).toBeUndefined();
    }
  });
  it('a successor hears what was done without credit or reward, and a new one can start fresh', () => {
    const s = heir(settle('asked')); const gold = s.gold;
    expect(opportunities(s).some(r => r.id === 'thread')).toBe(false); expect(threadLook(s, 'road_lookout')).toBe('ou_thread_before_asked');
    step(s, 'thread.before'); expect(threadLook(s, 'road_lookout')).toBeUndefined(); expect(s.gold).toBe(gold); expect(s.flags['outing:heard:thread_known']).toBe(true);
    const open = heir(meet()); expect(threadLook(open, 'stone_west')).toMatch(/chalk/);
  });
  it('fills the post again when the clerk dies, while it is open', () => {
    const s = meet(); const first = clerk(s); s.npcs[first].alive = false; s.npcs[first].diedTurn = s.clock.turn;
    keepClerk(s); expect(clerk(s)).toBe(first); s.clock.turn += 2; keepClerk(s);
    expect(clerk(s)).not.toBe(first); expect(s.npcs[clerk(s)].name).toBe('Matthias Lisle');
    const t = settle('turned'); const kept = clerk(t); t.npcs[kept].alive = false; t.npcs[kept].diedTurn = t.clock.turn - 8; keepClerk(t); expect(clerk(t)).toBe(kept);
  });
  it('leaves a travelling clerk in the post, and keeps him from being sent off while he is with the hero', () => {
    const s = meet(); const id = clerk(s); step(s, 'thread.way.ask'); s.sys.social = { ...(s.sys.social as object), companions: [id] } as never; s.npcs[id].location = 'solmere';
    season(s); keepClerk(s); expect(clerk(s)).toBe(id); s.npcs[id].location = 'millbrook';
    expect(asks(s, id).map(a => a.id)).not.toContain('thread_settle'); step(s, 'thread.end.exposed'); expect(s.flags['org:millbrook']).toBeUndefined();
  });
  it('asks nothing of a new clerk’s on the strength of the old one, and a gone letter-writer is not made to speak', () => {
    const s = meet(); step(s, 'thread.way.ask'); s.npcs[clerk(s)].alive = false; s.npcs[clerk(s)].diedTurn = s.clock.turn - 2; keepClerk(s);
    expect(asks(s, clerk(s)).map(a => a.id)).toContain('thread_way_ask'); expect(asks(s, clerk(s)).map(a => a.id)).not.toContain('thread_settle');
    const t = settle('turned'); season(t, 4); t.npcs[clerk(t)].alive = false; expect(threadLook(t, 'road_lookout')).toBe('ou_thread_later_turned_gone');
  });
  it('passes through a real succession: the town keeps it, the heir starts clean', () => {
    for (const e of [undefined, 'asked']) {
      const s = newOpeningRun({ seed: 5 }, metaFor('all')); s.location = 'millbrook'; s.status = 'active'; s.hero.ageSeasons = 120; s.gold = 50; s.sys.outings = { v: 1, round: { n: 10 } } as never;
      season(s); startEvent(s, 'ou_pupil_take'); choose(s, choiceViews(s)[0].index); s.pending = undefined as never;
      for (let i = 0; i < 24; i++) season(s);
      for (const c of ['receipt', 'chalk', 'watch']) step(s, `thread.clue.${c}`); step(s, 'thread.way.ask'); if (e) step(s, `thread.end.${e}`);
      const child = successors(s)[0]; s.status = 'ended'; const n = succeed(s, child.id); n.location = 'millbrook';
      expect(n.flags['org:agent']).toBe(s.flags['org:agent']); expect(n.flags['org:millbrook']).toBe(e); expect(Object.keys(n.flags).filter(k => k.startsWith('outing:heard:thread_'))).toEqual([]);
      if (e) expect(threadLook(n, 'road_lookout')).toBe('ou_thread_before_asked'); else expect(threadLook(n, 'mile_three')).toBe('ou_thread_receipt');
    }
  });
  it('does not move the run’s own dice', () => {
    const s = hero(); const rng = JSON.stringify(s.rng); for (const c of ['receipt', 'chalk', 'watch']) step(s, `thread.clue.${c}`);
    expect(JSON.stringify(s.rng)).toBe(rng);
  });
});
