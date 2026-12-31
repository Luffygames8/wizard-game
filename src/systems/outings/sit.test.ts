import { beforeAll, describe, expect, it } from 'vitest';
import { all, advanceMinutes, calendar, evalCond, choiceViews, choose, closeEvent, HOUR, newCtx, newRun, type RunState } from '../../core';
import { boot } from '../../core/boot';
import { deserialize, serialize } from '../../core/save';
import { metaFor } from '../../sim/sim';
import { newOpeningRun } from '../awakening/opening';
import { mapById } from '../spatial';
import { THREADS } from '../../data/outings/sit.table';
import { opportunities } from './list';
import { apply, lookScene } from './rules';
import { read } from './state';
import { beatById, gate, pool, sitScene } from './sit';

beforeAll(() => { expect(boot()).toEqual([]); });
type S = RunState;
const finish = (s: S) => { while (s.pending) { if (s.pending.result) closeEvent(s); else choose(s, choiceViews(s).find(c => c.enabled)!.index); } };
const season = (s: S) => { const t = s.clock.turn; while (s.clock.turn === t && s.status === 'active') advanceMinutes(s, 24 * HOUR); advanceMinutes(s, ((10 - calendar(s).hour + 24) % 24) * HOUR); finish(s); };   // go out by day
const beats = THREADS.flatMap(t => t.beats);

describe('the matters table', () => {
  it('is whole: ids once, marks real, three open answers, every final answer remembered', () => {
    expect(new Set(beats.map(b => b.id)).size).toBe(36);
    for (const b of beats) {
      expect(mapById(b.map ?? 'millbrook')!.byId.has(b.mark), `${b.id} ${b.mark}`).toBe(true);
      for (const who of ['child', 'grown'] as const) expect(b.choices.filter(c => !c.if || c.if[who]).length, `${b.id} ${who}`).toBeGreaterThanOrEqual(b.when?.child && who === 'grown' ? 0 : 3);
      expect(new Set(b.choices.map(c => c.id)).size, b.id).toBe(b.choices.length);
      for (const [g] of b.alt ?? []) for (const [id, picks] of Object.entries(g.did ?? {})) for (const p of picks) expect(beatById(id)!.beat.choices.map(c => c.id), `${b.id} reads ${id}.${p}`).toContain(p);
    }
    for (const t of THREADS) for (const c of t.beats[2].choices) expect(c.trace, `${t.key}.${c.id}`).toBeTruthy();
    const words = beats.flatMap(b => [b.text, ...b.choices.map(c => c.reply)]); expect(new Set(words).size).toBe(words.length);
  });
});

interface Run { s: S; seen: string[]; newSeasons: number[] }
/** live `seasons`, going to whatever matter is in front and answering it */
function live(s: S, seasons: number, salt: number, reload = false): Run {
  s.location = 'millbrook'; s.sys.outings = { v: 1 } as never; const seen: string[] = [], newSeasons: number[] = [];
  for (let i = 0; i < seasons; i++) {
    season(s); if (reload) s = deserialize(serialize(s, 0));
    s.location = 'millbrook'; s.status = 'active';
    const cur = read(s).sit?.cur; if (!cur) continue;
    const { beat } = beatById(cur)!;
    const scene = sitScene(s, read(s)); if (!scene) continue;
    expect(all('event').some(e => e.id === scene), scene).toBe(true);
    if (lookScene(s, beat.mark) !== scene) continue;
    const open = beat.choices.filter(c => gate(s, read(s), c.if)); apply(s, `sit.${cur}.${open[(i + salt) % open.length].id}`, newCtx({ source: 'test' }));
    expect(read(s).sit!.done[cur], cur).toBeTruthy(); seen.push(cur); newSeasons.push(i);
  }
  return { s, seen, newSeasons };
}
const dry = (r: Run, seasons: number) => r.newSeasons.concat(seasons).reduce((a, n) => ({ last: n, gap: Math.max(a.gap, n - a.last - 1) }), { last: -1, gap: 0 }).gap;
const child = (seed: number) => newOpeningRun({ seed }, metaFor('all'));
const adult = (seed: number, cls: string) => newRun({ mode: 'custom', seed, class: cls, race: 'human', startAge: 16 }, metaFor('all'));

describe('ten years in Millbrook', () => {
  const lives: [string, () => S][] = [['child', () => child(7)], ['another child', () => child(23)], ['wizard', () => adult(7, 'wizard')], ['swordsman', () => adult(11, 'swordsman')], ['tamer', () => adult(3, 'beast_tamer')]];
  it.each(lives)('%s: something new in most of forty seasons, no long silence, nothing twice', (name, make) => {
    const r = live(make(), 40, name.length);
    process.stdout.write(`${name}: ${r.seen.length} of 40 seasons new, longest quiet ${dry(r, 40)}, in the last ten ${r.newSeasons.filter(n => n >= 30).length}\n`);
    expect(new Set(r.seen).size).toBe(r.seen.length);
    expect(r.seen.length).toBeGreaterThanOrEqual(24);
    expect(dry(r, 40)).toBeLessThanOrEqual(4);
  }, 60000);
  it('a reload never changes what comes, and different lives get different runs', () => {
    const a = live(child(7), 16, 1), b = live(child(7), 16, 1, true); expect(b.seen).toEqual(a.seen);
    expect(live(child(8), 16, 2).seen).not.toEqual(a.seen);
  }, 60000);
  it('waits for a hero who stays away, and a damaged block reads as nothing', () => {
    const s = adult(7, 'wizard'); s.location = 'millbrook'; s.sys.outings = { v: 1 } as never; season(s);
    const cur = read(s).sit!.cur!; for (let i = 0; i < 6; i++) season(s);
    if (!beatById(cur)!.beat.when) expect(read(s).sit!.cur).toBe(cur);
    s.sys.outings = { v: 1, sit: { done: 'x', cur: 4 } } as never; expect(read(s).sit).toEqual({ done: {} });
  });
  it('a finished matter is spoken of afterwards, and the diary only leads where going would open it', () => {
    const r = live(adult(7, 'wizard'), 24, 0), o = read(r.s), over = THREADS.filter(t => o.sit!.done[t.beats[2].id]);
    expect(over.length).toBeGreaterThan(2);
    for (const t of over) expect(all('event').some(e => e.id === `sp_sit_${t.key}_${o.sit!.done[t.beats[2].id].pick}`)).toBe(true);
    for (let i = 0; i < 12; i++) { season(r.s); r.s.location = 'millbrook'; const cur = read(r.s).sit?.cur; if (!cur) continue;
      const row = opportunities(r.s).find(x => x.id === 'sit')!; expect(row, cur).toBeTruthy(); expect(!!row.at).toBe(lookScene(r.s, beatById(cur)!.beat.mark) === sitScene(r.s, read(r.s))); }
  }, 60000);
  it('a hero the town does not know gets nothing made for them', () => {
    const s = adult(7, 'wizard'); season(s); expect(s.sys.outings).toBeUndefined();
  });
});

describe('leaving a matter, and coming after someone', () => {
  it('an ignored matter steps back so others come forward, and is still there later', () => {
    const s = adult(7, 'wizard'); s.location = 'millbrook'; s.sys.outings = { v: 1 } as never;
    const front: string[] = []; for (let i = 0; i < 40; i++) { season(s); s.location = 'millbrook'; front.push(read(s).sit!.cur!); }
    expect(new Set(front).size).toBeGreaterThan(6);
    expect(front.every(Boolean)).toBe(true);
    expect(read(s).sit!.done).toEqual({});
    expect(front.slice(3).includes(front[0])).toBe(true);   // set aside, not dropped
  }, 60000);
  it('an apprentice hears it as the predecessor’s deed and is not told the story again', () => {
    const r = live(adult(7, 'wizard'), 40, 0), over = THREADS.find(t => read(r.s).sit!.done[t.beats[2].id])!, pick = read(r.s).sit!.done[over.beats[2].id].pick;
    const ev = (k: string) => all('event').find(e => e.id === `sp_sit_${k}${over.key}_${pick}`)!;
    expect(evalCond(r.s, ev('').cond)).toBe(true); expect(evalCond(r.s, ev('before_').cond)).toBe(false);
    r.s.sys.outings = { v: 1 } as never;   // what succession carries: the flag, none of the mentor's record
    expect(evalCond(r.s, ev('').cond)).toBe(false); expect(evalCond(r.s, ev('before_').cond)).toBe(true);
    expect(pool(r.s, read(r.s)).some(p => beatById(p.beat.id)!.thread.key === over.key)).toBe(false);
  }, 60000);
  it('the map is told where a matter waits, only while it does', () => {
    const s = adult(7, 'wizard'); s.location = 'millbrook'; s.sys.outings = { v: 1 } as never; season(s);
    const marks = () => Object.keys(s.flags).filter(k => k.startsWith('scenery:matter_') || k.startsWith('scenery:story_'));
    const b = beatById(read(s).sit!.cur!)!.beat; expect(marks().sort()).toEqual([`scenery:matter_${b.mark}`, `scenery:story_${beatById(b.id)!.thread.key}`].sort());
    apply(s, `sit.${b.id}.${b.choices.find(c => !c.if)!.id}`, newCtx({ source: 'test' })); expect(marks()).toEqual([]);
  });
  it('the friend story opens one way for a child and another for a grown hero, and only once', () => {
    const b = beatById('friend1')!.beat, open = (s: S) => b.choices.filter(c => gate(s, read(s), c.if)).map(c => c.id);
    expect(open(child(7))).toEqual(['nan', 'peter', 'make', 'sit']);
    const grown = adult(7, 'wizard'); expect(open(grown)).toEqual(['story', 'mend', 'mother']);
    grown.location = 'millbrook'; grown.sys.outings = { v: 1, sit: { cur: 'friend1', done: {} } } as never;
    expect(sitScene(grown, read(grown))).toBe('ou_sit_friend1_0');
    apply(grown, 'sit.friend1.make', newCtx({ source: 'test' })); expect(read(grown).sit!.done.friend1).toBeUndefined();
    apply(grown, 'sit.friend1.mend', newCtx({ source: 'test' })); apply(grown, 'sit.friend1.story', newCtx({ source: 'test' }));
    expect(read(grown).sit!.done.friend1.pick).toBe('mend');
  });
  it('every ending has both tellings', () => {
    for (const t of THREADS) for (const c of t.beats[2].choices) expect(c.before, `${t.key}.${c.id}`).toBeTruthy();
  });
});
