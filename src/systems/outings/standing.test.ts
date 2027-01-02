/** Nobody the outings put on a map may shut the hero in or out: with any of them standing, every other tile is still reachable. */
import { beforeAll, expect, it } from 'vitest';
import { boot } from '../../core/boot';
import { FOLK } from '../../data/outings/folk.table';
import { mapById } from '../spatial';
import { isSolid } from '../spatial/maps';
import { HALT } from './henna';
import { BY_DEN } from './little';
import { WATCH } from './otter';

beforeAll(() => { expect(boot()).toEqual([]); });
// (Wren’s second otter watch is on the water’s edge, a tile nobody can walk on: it can shut nothing)
const town = [...FOLK.flatMap(f => f.at), ...BY_DEN, ...Object.values(WATCH).flat().filter(([x, y]) => !(x === 30 && y === 34))];
it.each([['millbrook', town, 'east_road'], ['millbrook_road', [...HALT], 'town_end']] as const)('%s', (id, standing, door) => {
  const m = mapById(id)!, from = m.byId.get(door)!;
  // one from each person can be there at once: each pair is where they stand, and where they move to if the hero is on the first
  const reach = (blocked: string[]) => { const seen = new Set([`${from.x},${from.y}`]), q = [[from.x, from.y]];
    while (q.length) { const [x, y] = q.pop()!; for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) { const k = `${a},${b}`; if (!blocked.includes(k) && !isSolid(m, a, b) && !seen.has(k)) { seen.add(k); q.push([a, b]); } } }
    return seen.size; };
  const all = reach([]);
  for (const [x, y] of standing) { expect(isSolid(m, x, y), `${x},${y}`).toBe(false); expect(reach([`${x},${y}`]), `${x},${y}`).toBe(all - 1); }
  const together = standing.filter((_, i) => i % 2 === 0).map(([x, y]) => `${x},${y}`);
  expect(reach(together), 'all at once').toBe(all - together.length);
});
