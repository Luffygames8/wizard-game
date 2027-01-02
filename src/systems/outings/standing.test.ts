/** Nobody the outings put on a map may shut the hero in or out: with any of them standing, every other tile is still reachable. */
import { beforeAll, expect, it } from 'vitest';
import { boot } from '../../core/boot';
import { FOLK } from '../../data/outings/folk.table';
import { mapById } from '../spatial';
import { asBuilt, isSolid } from '../spatial/maps';
import { BUILT } from '../../data/spatial/built';
import { newOpeningRun } from '../awakening/opening';
import { metaFor } from '../../sim/sim';
import { ensureSpatial, reconcile, worldView } from '../spatial';
import { HALT } from './henna';
import { CLERK_AT } from './thread';
import { INN_AT } from './inn';
import { SCHOOL_AT } from './school';
import { BY_DEN } from './little';
import { WATCH } from './otter';

beforeAll(() => { expect(boot()).toEqual([]); });
// (Wren’s second otter watch is on the water’s edge, a tile nobody can walk on: it can shut nothing)
const town = [...FOLK.flatMap(f => f.at), ...BY_DEN, ...Object.values(WATCH).flat().filter(([x, y]) => !(x === 30 && y === 34))];
it.each([['millbrook', town, 'east_road'], ['millbrook_road', [...HALT, ...CLERK_AT], 'town_end'], ['millbrook_inn', [...INN_AT], 'exit'], ['millbrook_school', [...SCHOOL_AT], 'exit']] as const)('%s', (id, standing, door) => {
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

const DIRS4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
/** every combination the town can have built at once (one outcome per work) */
const BUILDS = ['scenery:work_hall_porch', 'scenery:work_hall_shed'].map(hall => Object.fromEntries(['scenery:work_well_deep', 'scenery:work_school_yard', hall].map(f => [f, true])));
it.each(BUILDS)('finished works shut nothing in or out %#', flags => {
  const drawn = mapById('millbrook')!, m = asBuilt(drawn, flags), door = drawn.byId.get('east_road')!;
  const covered = Object.keys(flags).flatMap(f => BUILT[f].tiles);
  const reach = (map: typeof m, blocked: string[] = []) => { const seen = new Set([`${door.x},${door.y}`]), q = [[door.x, door.y]];
    while (q.length) { const [x, y] = q.pop()!; for (const [dx, dy] of DIRS4) { const k = `${x + dx},${y + dy}`; if (!blocked.includes(k) && !isSolid(map, x + dx, y + dy) && !seen.has(k)) { seen.add(k); q.push([x + dx, y + dy]); } } }
    return seen; };
  const before = reach(drawn), after = reach(m);
  expect(after.size).toBe(before.size - covered.filter(([x, y]) => before.has(`${x},${y}`)).length);
  for (const [x, y] of town) { expect(isSolid(m, x, y), `stands at ${x},${y}`).toBe(false); expect(reach(m, [`${x},${y}`]).size, `${x},${y}`).toBe(after.size - 1); }
  for (const k of drawn.marks) {
    if (k.type === 'anchor' || k.type === 'spawn') expect(covered.some(([x, y]) => x === k.x && y === k.y), k.id).toBe(false);
    else if (isSolid(drawn, k.x, k.y) && DIRS4.some(([dx, dy]) => before.has(`${k.x + dx},${k.y + dy}`))) expect(DIRS4.some(([dx, dy]) => after.has(`${k.x + dx},${k.y + dy}`)), k.id).toBe(true);
  }
});
it('a hero already standing where a work goes up is moved out, not shut in', () => {
  for (const [flag, b] of Object.entries(BUILT)) for (const [x, y] of b.tiles) {
    const s = newOpeningRun({ seed: 5 }, metaFor('all')); s.location = 'millbrook'; s.status = 'active'; worldView(s); const st = ensureSpatial(s); st.x = x; st.y = y;
    s.flags[flag] = true; reconcile(s); const now = ensureSpatial(s);
    expect(isSolid(asBuilt(mapById(b.map)!, s.flags), now.x, now.y), `${flag} ${x},${y}`).toBe(false);
  }
});
