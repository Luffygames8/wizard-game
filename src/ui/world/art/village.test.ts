/** The dressed village maps obey the same rules as the art test map: art follows collision, never the other way round. */
import { describe, it, expect } from 'vitest';
import { boot } from '../../../core/boot';
import { isSolid, mapById, markAt } from '../../../systems/spatial/maps';
import { artMapFor, type ArtProp } from './artMaps';
import { ENV_DOC, TERRAIN_DOC } from './atlas';
import { groundGrid } from './ground';

boot();
const spans = (p: ArtProp) => { const w = p.solid!.w, x0 = p.tx - Math.floor((w - 1) / 2); return { x0, x1: x0 + w - 1, y0: p.ty - p.solid!.h + 1, y1: p.ty }; };

describe.each(['millbrook', 'millbrook_orchard', 'millbrook_road'])('village art: %s', id => {
  const map = mapById(id)!; const art = artMapFor(id)!; const props = art.props(map);
  it('names real frames, inside the map, the same every time', () => {
    for (const p of props) expect((p.atlas === 'terrain' ? TERRAIN_DOC : ENV_DOC).frames[p.frame], p.frame).toBeTruthy();
    for (const p of props) expect(p.tx >= 0 && p.ty >= 0 && p.tx < map.width && p.ty < map.height, `${p.frame} ${p.tx},${p.ty}`).toBe(true);
    expect(JSON.stringify(art.props(map))).toBe(JSON.stringify(props));
  });
  it('has no invisible walls and no solid sprite on walkable ground', () => {
    const covered = new Set<string>();
    for (const p of props.filter(q => q.solid)) {
      const s = spans(p);
      for (let y = s.y0; y <= s.y1; y++) for (let x = s.x0; x <= s.x1; x++) { covered.add(`${x},${y}`); if (markAt(map, x, y)?.def.type !== 'door') expect(isSolid(map, x, y), `${p.frame} ${x},${y}`).toBe(true); }
    }
    const bare: string[] = [];
    for (let y = 0; y < map.height; y++) for (let x = 0; x < map.width; x++) if (isSolid(map, x, y) && map.rows[y][x] !== 'w' && !covered.has(`${x},${y}`)) bare.push(`${x},${y}:${map.rows[y][x]}`);
    expect(bare).toEqual([]);
  });
  it('puts nothing but flat decals and low crops on walkable tiles', () => {
    for (const p of props.filter(q => !q.solid && q.layer !== 'decal')) {
      if (ENV_DOC.frames[p.frame].group === 'crop') continue;
      expect(isSolid(map, p.tx, p.ty), `${p.frame} at ${p.tx},${p.ty}`).toBe(true);
    }
  });
  it('keeps its flat dressing to walkable ground, and lays a deck under every bridge tile', () => {
    for (const o of art.groundOver) expect(isSolid(map, o.tx, o.ty), `${o.tx},${o.ty}`).toBe(false);
    for (const r of art.reserve) expect(r.x0 >= 0 && r.y0 >= 0 && r.x1 < map.width && r.y1 < map.height).toBe(true);
    const deck = art.surfaces.flatMap(q => q.tiles.map(([x, y]) => `${x},${y}`));
    const bridge = map.rows.flatMap((row, y) => [...row].flatMap((c, x) => (c === 'b' ? [`${x},${y}`] : [])));
    expect(deck.sort()).toEqual(bridge.sort());
  });
  it('gives every mark a tap target only where it exists, and understands every tile', () => {
    for (const t of art.targets) expect(map.byId.has(t.mark!), t.id).toBe(true);
    expect(groundGrid(map.rows, art.ground)).toHaveLength(map.width * map.height);
  });
});

describe('the east road', () => {
  it('draws the roofless waystation as walls, never as a house, and dresses the road marks', () => {
    const m = mapById('millbrook_road')!; const P: ArtProp[] = artMapFor(m.id)!.props(m);
    expect(P.some(p => p.frame === 'cottage')).toBe(false);
    expect(P.filter(p => p.frame === 'stone_wall_a').length).toBeGreaterThan(8);
    for (const id of ['mile_one', 'broken_cart', 'waystation', 'road_lookout']) {
      const mk = m.marks.find(k => k.id === id)!; const here = P.filter(p => p.tx === mk.x && p.ty === mk.y);
      expect(here.length, id).toBeGreaterThan(0); expect(here.every(p => p.frame !== 'rocks'), id).toBe(true);
    }
  });
});
