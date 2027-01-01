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
    expect(s.npcs[id].name).toBe(f.name); expect(Object.values(s.npcs).filter(n => n.name === f.name && n.role === f.role).length).toBe(1);
    expect(s.flags[`scenery:end_${f.thread}_${f.endings[0]}`]).toBe(true);
    expect(npcsOnMap(s, 'millbrook').some(n => n.id === id)).toBe(!f.summers?.includes(f.endings[0]));
    at(s, 22); expect(folkStanding(s)).toEqual([]); at(s, 10);
    const exists = (scene?: string) => expect(all('event').some(e => e.id === scene), scene).toBe(true);
    exists(folkTalk(s, id)); expect(folkTalk(s, id)).not.toContain('_ask');
    s.clock.turn += 2; expect(folkTalk(s, id)).toBe(`ou_folk_${f.key}_ask`); exists(folkTalk(s, id));
    s.sys.outings = { v: 1 } as never;
    const c = f.ask.choices[0], before = s.relations[c.also[0]]?.value ?? 0;
    apply(s, `folk.${f.key}.${c.id}`, newCtx({ source: 'test' }));
    expect(s.flags[`folk:${f.key}:said`]).toBe(c.id); expect(s.relations[c.also[0]].value).toBeGreaterThan(before);
    apply(s, `folk.${f.key}.${f.ask.choices[1].id}`, newCtx({ source: 'test' })); expect(s.flags[`folk:${f.key}:said`]).toBe(c.id);
    s = deserialize(serialize(s, 0));
    const seen = new Set<string>(); for (let i = 0; i < 4; i++) { s.clock.turn += 1; const scene = folkTalk(s, id)!; exists(scene); seen.add(scene); }
    expect([...seen].some(x => x.includes(`_said_${c.id}`))).toBe(true);
  });
});
