import { describe, it, expect } from 'vitest';
import { plazaTown, validate, ringRoad, blankGrid, building, reachable, SOLID, toRows } from './mapkit';

describe('map construction kit: circular plaza and ring road', () => {
  it('the default plaza town validates clean: spawn open, every door reachable, one connected ring, no islands, no overlaps', () => {
    const f = plazaTown(); expect(f.footprints.length).toBeGreaterThanOrEqual(6); expect(validate(f)).toEqual([]);
  });
  it('is deterministic and the plaza is a true disc (symmetric about its centre)', () => {
    const a = plazaTown(), b = plazaTown(); expect(a.rows).toEqual(b.rows);
    const c = { x: a.width / 2, y: a.height / 2 }; const stone = a.rows.flatMap((r, y) => [...r].map((ch, x) => (ch === 's' ? [x, y] : null))).filter(Boolean) as number[][];
    for (const [x, y] of stone) expect(a.rows[Math.round(2 * c.y - 1 - y)][Math.round(2 * c.x - 1 - x)]).toBe('s');
  });
  it('rings of any radius and width stay one connected loop (diagonal gaps are widened)', () => {
    for (const r of [3, 4, 6, 9, 14]) for (const w of [1, 1.5, 2, 3]) {
      const g = blankGrid(60, 60); const ring = ringRoad(g, 30, 30, r, r + w); const f = { rows: toRows(g), spawn: { x: ring[0].x, y: ring[0].y }, doors: {}, footprints: [], ring };
      expect(validate(f), `r=${r} w=${w}`).toEqual([]);
    }
  });
  it('map sizes scale: 40 to 200 tiles validate', () => { for (const [w, h] of [[40, 32], [80, 60], [200, 160]]) expect(validate(plazaTown({ width: w, height: h })), `${w}x${h}`).toEqual([]); });
});
describe('the validator catches damaged maps', () => {
  const edit = (f: ReturnType<typeof plazaTown>, fn: (g: string[][]) => void) => { const g = f.rows.map(r => r.split('')); fn(g); return { ...f, rows: toRows(g) }; };
  it('a blocked ring tile', () => { const f = plazaTown(); const p = f.ring[f.ring.length >> 1]; expect(validate(edit(f, g => { g[p.y][p.x] = 'w'; })).some(x => x.kind === 'ring-broken')).toBe(true); });
  it('a ring cut in two places splits into pieces', () => {
    const f = plazaTown(); const cx = f.width / 2, cy = f.height / 2; const cut = (g: string[][], right: boolean) => { for (const p of f.ring) if (Math.abs(p.y + 0.5 - cy) < 3 && (p.x + 0.5 > cx) === right) g[p.y][p.x] = 'w'; };
    expect(validate(edit(f, g => { cut(g, true); cut(g, false); })).some(x => x.kind === 'ring-broken')).toBe(true);
  });
  it('a sealed door and an unreachable door', () => {
    const f = plazaTown(); const [id, d] = Object.entries(f.doors)[0];
    expect(validate(edit(f, g => { g[d.y][d.x] = 'h'; })).some(x => x.kind === 'door-blocked' && x.detail.startsWith(id))).toBe(true);
    const r = validate(edit(f, g => { for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) if (g[d.y + dy][d.x + dx] !== 'h') g[d.y + dy][d.x + dx] = 'w'; }));
    expect(r.some(x => x.kind === 'door-unreachable' && x.detail.startsWith(id))).toBe(true);
  });
  it('a blocked spawn, an island and overlapping footprints', () => {
    const f = plazaTown(); expect(validate({ ...f, spawn: { x: 0, y: 0 } }).some(x => x.kind === 'spawn-blocked')).toBe(true);
    expect(validate(edit(f, g => { for (let y = 6; y < 9; y++) for (let x = 6; x < 9; x++) g[y][x] = 'g'; for (let y = 5; y < 10; y++) for (let x = 5; x < 10; x++) if (y === 5 || y === 9 || x === 5 || x === 9) g[y][x] = 't'; })).some(x => x.kind === 'island')).toBe(true);
    expect(validate({ ...f, footprints: [...f.footprints, { ...f.footprints[0], id: 'dup' }] }).some(x => x.kind === 'footprint-overlap')).toBe(true);
  });
  it('building() refuses to overlap roads or other buildings, and solid tiles stay solid', () => {
    const g = blankGrid(20, 20); expect(building(g, 'a', 5, 5, 4, 3)).not.toBeNull(); expect(building(g, 'b', 6, 6, 4, 3)).toBeNull(); expect(SOLID.has(g[5][5])).toBe(true); expect(reachable(g, { x: 0, y: 0 }).size).toBeGreaterThan(300);
  });
});
