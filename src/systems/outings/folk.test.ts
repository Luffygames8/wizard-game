import { beforeAll, describe, expect, it } from 'vitest';
import { advanceMinutes, all, calendar, HOUR, newCtx, newRun } from '../../core';
import { boot } from '../../core/boot';
import { deserialize, serialize } from '../../core/save';
import { metaFor } from '../../sim/sim';
import { FOLK } from '../../data/outings/folk.table';
import { OUTCOMES } from '../../data/outings/outcomes';
import { THREADS } from '../../data/outings/sit.table';
import { mapById, npcsOnMap } from '../spatial';
import { isSolid } from '../spatial/maps';
import { folkStanding, folkTalk } from './folk';
import { apply } from './rules';
import { LESSONS } from '../../data/outings/lessons.table';
import { opportunities } from './list';
import { read } from './state';
import { showSit } from './sit';

beforeAll(() => { expect(boot()).toEqual([]); });
const at = (s: ReturnType<typeof newRun>, h: number) => advanceMinutes(s, (((h - calendar(s).hour + 24) % 24) || 24) * HOUR);
const hero = () => { const s = newRun({ mode: 'custom', seed: 9, class: 'wizard', race: 'human', startAge: 16 }, metaFor('all')); s.location = 'millbrook'; at(s, 10); return s; };

describe('people a matter leaves behind', () => {
  it('every ending has a sentence, every person a free tile and every scene they can ask for', () => {
    for (const t of THREADS) for (const c of t.beats[2].choices) expect(OUTCOMES[t.key][c.id], `${t.key}.${c.id}`).toBeTruthy();
    const m = mapById('millbrook')!;
    for (const f of FOLK) {
      for (const [x, y] of f.at) expect(isSolid(m, x, y), `${f.key} ${x},${y}`).toBe(false);
      const t = THREADS.find(x => x.key === f.thread)!;
      for (const e of f.endings) { expect(t.beats[2].choices.map(c => c.id)).toContain(e); expect(f.endingLine[e]).toBeTruthy(); }
    }
  });
  it('nobody standing there cuts the way to anywhere', () => {
    const m = mapById('millbrook')!, reach = (blocked: string) => { const seen = new Set(['20,22']), q = [[20, 22]];
      while (q.length) { const [x, y] = q.pop()!; for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) { const k = `${a},${b}`; if (k !== blocked && !isSolid(m, a, b) && !seen.has(k)) { seen.add(k); q.push([a, b]); } } }
      return seen.size; };
    const all = reach('none');
    for (const f of FOLK) for (const [x, y] of f.at) expect(reach(`${x},${y}`), `${f.key} at ${x},${y}`).toBe(all - 1);
  });
  it.each(FOLK.map(f => [f.key, f] as const))('%s settles after their ending, is on the map by day, asks once, and talks differently for the answer', (_k, f) => {
    let s = hero(); showSit(s); expect(folkStanding(s)).toEqual([]);
    s.flags[`outing:sit:${f.thread}`] = f.endings[0]; showSit(s); showSit(s);
    const id = s.flags[`folk:${f.key}`] as string;
    expect(s.npcs[id].name).toBe(f.name); expect(s.relations[id].value).toBeGreaterThanOrEqual(15); expect(Object.values(s.npcs).filter(n => n.name === f.name && n.role === f.role).length).toBe(1);
    expect(s.flags[`scenery:end_${f.thread}_${f.endings[0]}`]).toBe(true);
    expect(npcsOnMap(s, 'millbrook').some(n => n.id === id)).toBe(!f.summers?.includes(f.endings[0]));
    at(s, 22); expect(folkStanding(s)).toEqual([]); at(s, 10);
    const exists = (scene?: string) => expect(all('event').some(e => e.id === scene), scene).toBe(true);
    exists(folkTalk(s, read(s), id)); expect(folkTalk(s, read(s), id)).not.toContain('_ask');
    s.clock.turn += 2; expect(folkTalk(s, read(s), id)).toBe(`ou_folk_${f.key}_ask`); exists(folkTalk(s, read(s), id));
    s.sys.outings = { v: 1 } as never;
    const c = f.ask.choices[0], before = s.relations[c.also[0]]?.value ?? 0;
    apply(s, `folk.${f.key}.${c.id}`, newCtx({ source: 'test' }));
    expect(s.flags[`folk:${f.key}:said`]).toBe(c.id); expect(s.relations[c.also[0]].value).toBeGreaterThan(before);
    apply(s, `folk.${f.key}.${f.ask.choices[1].id}`, newCtx({ source: 'test' })); expect(s.flags[`folk:${f.key}:said`]).toBe(c.id);
    s = deserialize(serialize(s, 0));
    // (a grown hero is offered lessons first; once those are had, the talk is about what was answered)
    s.sys.outings = { v: 1, train: { [f.key]: { n: 3, way: LESSONS.find(x => x.key === f.key)!.ways[0].id, at: 0 } } } as never;
    const seen = new Set<string>(); for (let i = 0; i < 4; i++) { s.clock.turn += 1; const scene = folkTalk(s, read(s), id)!; exists(scene); seen.add(scene); }
    expect([...seen].some(x => x.includes(`_said_${c.id}`))).toBe(true);
  });
});

describe('lessons from the people who stayed', () => {
  it.each(LESSONS.flatMap(t => t.ways.map(w => [t.key, w.id] as const)))('%s, %s: three lessons seasons apart, the other way closed, then something to say', (key, wayId) => {
    const t = LESSONS.find(x => x.key === key)!, way = t.ways.find(w => w.id === wayId)!, f = FOLK.find(x => x.key === key)!, other = t.ways.find(w => w.id !== wayId)!;
    let s = hero(); s.sys.outings = { v: 1 } as never; s.flags[`outing:sit:${f.thread}`] = f.endings[0]; showSit(s);
    const id = s.flags[`folk:${key}`] as string, talk = () => folkTalk(s, read(s), id)!, go = (c: string) => apply(s, `lesson.${key}.${c}`, newCtx({ source: 'test' }));
    go(wayId); expect(read(s).train).toBeUndefined();   // their question comes first
    s.flags[`folk:${key}:said`] = f.ask.choices[0].id;
    expect(talk()).toBe(`ou_lesson_${key}_offer`); expect(opportunities(s).find(r => r.id === `folk_${key}`)!.at).toEqual(f.summers?.includes(f.endings[0]) ? undefined : { npc: id });
    go(wayId); expect(read(s).train![key]).toMatchObject({ n: 1, way: wayId });
    for (const n of [2, 3]) {
      go(way.second.choices[0][0]); expect(read(s).train![key].n).toBe(n - 1);   // too soon
      s.clock.turn += 2; s = deserialize(serialize(s, 0)); expect(talk()).toBe(`ou_lesson_${key}_${wayId}_${n}`);
      expect(all('event').some(e => e.id === talk())).toBe(true);
      go(other.id); expect(read(s).train![key].n).toBe(n - 1);
      go((n === 2 ? way.second : way.third).choices[1][0]); expect(read(s).train![key]).toMatchObject({ n, way: wayId });
    }
    s.clock.turn += 8; const seen = new Set<string>(); for (let i = 0; i < 4; i++) { s.clock.turn += 1; seen.add(talk()); }
    expect(seen.has(`ou_folk_${key}_way_${wayId}`)).toBe(true); expect([...seen].some(x => x.startsWith('ou_lesson'))).toBe(false);
  });
  it('a grown opening hero gains practice; a child is not offered any', () => {
    const s = hero(); s.sys.outings = { v: 1 } as never; s.flags['outing:sit:friend'] = 'here'; showSit(s); s.flags['folk:nan:said'] = 'one';
    s.hero.ageSeasons = 12 * 4; expect(folkTalk(s, read(s), s.flags['folk:nan'] as string)).not.toContain('lesson');
  });
});
