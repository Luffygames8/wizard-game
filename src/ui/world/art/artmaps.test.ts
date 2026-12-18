/**
 * The art layer against the real map: collision stays with the map's characters; every sprite stands on a footprint that really is blocked; nothing
 * is blocked without a sprite on it (no invisible walls) or walkable under a building; every sprite exists; sizes fit their footprints.
 */
import { describe, it, expect } from 'vitest';
import { boot } from '../../../core/boot';
import { all } from '../../../core';
import { compileMap, isSolid, markAt } from '../../../systems/spatial/maps';
import { artMapFor, ART_MAPS } from './artMaps';
import { ENV_DOC, TERRAIN_DOC, TILE_PX } from './atlas';
import { groundGrid } from './ground';

boot();
const def = all('map').find(m => m.id === 'millbrook_mill')!; const map = compileMap(def); const art = artMapFor('millbrook_mill')!; const props = art.props(map);
const frameOf = (p: { frame: string; atlas?: string }) => (p.atlas === 'terrain' ? TERRAIN_DOC : ENV_DOC).frames[p.frame];
const spans = (p: (typeof props)[number]) => { const w = p.solid!.w, h = p.solid!.h, x0 = p.tx - Math.floor((w - 1) / 2); return { x0, x1: x0 + w - 1, y0: p.ty - h + 1, y1: p.ty }; };

describe('art map definition', () => {
  it('is registered for a map that exists, at the tile size of the atlas', () => { expect(def).toBeTruthy(); expect(art.tilePx).toBe(TILE_PX); expect(Object.keys(ART_MAPS)).toContain(map.id); });
  it('every prop names a real frame and lies inside the map', () => {
    for (const p of props) { expect(frameOf(p), p.frame).toBeTruthy(); expect(p.tx >= 0 && p.ty >= 0 && p.tx < map.width && p.ty < map.height, `${p.frame} ${p.tx},${p.ty}`).toBe(true); }
  });
  it('every solid footprint is really blocked in the map (doors excepted) and ends on the sprite\'s base row', () => {
    for (const p of props.filter(q => q.solid)) {
      const s = spans(p);
      for (let y = s.y0; y <= s.y1; y++) for (let x = s.x0; x <= s.x1; x++) {
        const mk = markAt(map, x, y); if (mk?.def.type === 'door') continue;
        expect(isSolid(map, x, y), `${p.frame} footprint tile ${x},${y} (${map.rows[y]?.[x]})`).toBe(true);
      }
    }
  });
  it('there are no invisible walls: every blocked tile that is not water is under some sprite footprint', () => {
    const covered = new Set<string>(); for (const p of props.filter(q => q.solid)) { const s = spans(p); for (let y = s.y0; y <= s.y1; y++) for (let x = s.x0; x <= s.x1; x++) covered.add(`${x},${y}`); }
    const bare: string[] = []; for (let y = 0; y < map.height; y++) for (let x = 0; x < map.width; x++) if (isSolid(map, x, y) && map.rows[y][x] !== 'w' && !covered.has(`${x},${y}`)) bare.push(`${x},${y}:${map.rows[y][x]}`);
    expect(bare).toEqual([]);
  });
  it('sprites fit their footprints: no wider than the footprint plus a one-tile overhang, and a building base sits on its footprint\'s bottom edge', () => {
    for (const p of props.filter(q => q.solid && ENV_DOC.frames[q.frame]?.group === 'building')) {
      const f = ENV_DOC.frames[p.frame]; const s = spans(p); const w = (s.x1 - s.x0 + 1) * TILE_PX;
      expect(f.w, `${p.frame} width`).toBeLessThanOrEqual(w + TILE_PX); expect(f.w, `${p.frame} not tiny`).toBeGreaterThanOrEqual(w * 0.55);
      expect(f.ax, 'anchored bottom-centre').toBe(Math.floor(f.w / 2)); expect(f.ay).toBe(f.h - 1);
    }
  });
  it('walkable tiles carry only flat decals (flowers, ferns, tufts, the bridge deck) or low crops; anything taller stands on tiles that are blocked', () => {
    for (const p of props.filter(q => !q.solid)) { if (p.layer === 'decal' || p.layer === 'deck') continue; if (ENV_DOC.frames[p.frame]?.group === 'crop') { expect(ENV_DOC.frames[p.frame].h, `${p.frame} is a low crop`).toBeLessThanOrEqual(24); continue; } expect(isSolid(map, p.tx, p.ty), `${p.frame} at ${p.tx},${p.ty} is on a walkable tile`).toBe(true); }
  });
  it('terrain variants and shoreline reservations stay inside the map; flagstone only on stone, furrows only on soil', () => {
    for (const v of art.variants) { expect(v.tx >= 0 && v.ty >= 0 && v.tx < map.width && v.ty < map.height).toBe(true); const g = groundGrid(map.rows, art.ground); const g2 = [...g]; for (const o of art.groundOver) g2[o.ty * map.width + o.tx] = o.ground; const gr = g2[v.ty * map.width + v.tx]; expect(gr === 'stone' || gr === 'soil', `${v.tx},${v.ty} is ${gr}`).toBe(true); if (gr === 'soil') expect([0, 1, 2]).toContain(v.variant); }
    for (const r of art.reserve) { expect(r.x0 <= r.x1 && r.y0 <= r.y1 && r.x1 < map.width && r.y1 < map.height).toBe(true); }
    // the bridge's tiles are reserved so no reed or rock grows through the deck
    for (const [x, y] of [[22, 11], [23, 11], [24, 12]]) expect(art.reserve.some(r => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1), `${x},${y}`).toBe(true);
  });
  it('visual ground changes (forecourt, trail, beds) stay inside the map, off the water and never touch collision', () => {
    for (const o of art.groundOver) { expect(o.tx >= 0 && o.ty >= 0 && o.tx < map.width && o.ty < map.height).toBe(true); expect(map.rows[o.ty][o.tx], `${o.tx},${o.ty}`).not.toBe('w'); }
    // groundOver only ever repaints walkable grass or path (never a blocked or water tile)
    for (const o of art.groundOver) expect('gpP'.includes(map.rows[o.ty][o.tx]), `${o.tx},${o.ty} is ${map.rows[o.ty][o.tx]}`).toBe(true);
  });
  it('the layout is deterministic (scenery never changes between visits or reloads)', () => { expect(JSON.stringify(art.props(map))).toBe(JSON.stringify(art.props(compileMap(def)))); });
  it('ground cover never sits on a track, plaza or bed, and never on a blocked tile', () => {
    for (const p of props.filter(q => q.layer === 'decal' && !q.atlas && ENV_DOC.frames[q.frame].group === 'flower')) { const c = map.rows[p.ty][p.tx]; expect(['g', 'c'], `${p.frame} ${p.tx},${p.ty} on ${c}`).toContain(c); }
  });
  it('the mill\'s wheel is attached to the mill body and sits on the river side', () => {
    const m = props.find(p => p.wheel)!; expect(m.frame).toBe('mill_body'); expect(m.wheel!.dx).toBeGreaterThan(0); expect(m.wheel!.splashDx).toBeGreaterThan(m.wheel!.dx);
    const splashTile = Math.floor((m.tx * TILE_PX + TILE_PX / 2 + (m.ox ?? 0) + m.wheel!.splashDx) / TILE_PX); expect(map.rows[m.ty - 1][splashTile], 'the splash is at the river').toBe('w');
  });
  it('the ground map understands every character of the map, and water and bridge are both water underneath', () => {
    const g = groundGrid(map.rows, art.ground); expect(g).toHaveLength(map.width * map.height);
    for (let y = 0; y < map.height; y++) for (let x = 0; x < map.width; x++) { const c = map.rows[y][x]; if (c === 'w' || c === 'b') expect(g[y * map.width + x], `${x},${y}`).toBe('water'); if (c === 'p') expect(g[y * map.width + x]).toBe('path'); }
  });
  it('the map is tall enough for a portrait phone (24 rows) and wide enough to scroll', () => { expect(map.height).toBeGreaterThanOrEqual(24); expect(map.width).toBeGreaterThanOrEqual(28); });
});

describe('layout: decorative collision never strands or squeezes an important route', () => {
  const walk = (x: number, y: number) => x >= 0 && y >= 0 && x < map.width && y < map.height && !isSolid(map, x, y);
  it('every walkable tile belongs to one connected area (nothing is enclosed, the garden gate and every bank work)', () => {
    const seen = new Set<number>(); const start = map.marks.find(m => m.type === 'spawn')!; const q = [[start.x, start.y]]; let total = 0;
    for (let y = 0; y < map.height; y++) for (let x = 0; x < map.width; x++) if (walk(x, y)) total++;
    while (q.length) { const [x, y] = q.pop()!; const k = y * map.width + x; if (seen.has(k) || !walk(x, y)) continue; seen.add(k); q.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]); }
    expect(seen.size).toBe(total);
  });
  it('the doors, the stall front, the bench front, the sign front, the garden gate and both bridge ends are reachable and have a free tile in front', () => {
    for (const [x, y, why] of [[6, 9, 'inn door'], [12, 15, 'stall front'], [10, 17, 'bench front'], [8, 11, 'sign front'], [19, 13, 'garden gate outside'], [19, 15, 'garden gate inside'], [21, 11, 'bridge west end'], [25, 11, 'bridge east end']] as [number, number, string][]) expect(walk(x, y), why).toBe(true);
    expect(isSolid(map, 19, 14), 'the gate gap is open').toBe(false);
  });
  it('the bridge: the crossing is exactly the declared deck tiles, one row wide, and the planks the feet stand on lie under those tiles (visual alignment of a walkable surface and its artwork)', () => {
    const deckTiles = new Set<string>(); for (let y = 0; y < map.height; y++) for (let x = 0; x < map.width; x++) if (map.rows[y][x] === 'b') deckTiles.add(`${x},${y}`);
    const declared = new Set(art.surfaces.flatMap(s => s.tiles.map(([x, y]) => `${x},${y}`))); expect([...deckTiles].sort()).toEqual([...declared].sort());
    for (const s of art.surfaces) {
      const f = ENV_DOC.frames[s.frame]; const ax = s.tx * TILE_PX + TILE_PX / 2 + (s.ox ?? 0), ay = s.ty * TILE_PX + TILE_PX + (s.oy ?? 0); const left = ax - f.ax, top = ay - f.ay;
      for (const [x, y] of s.tiles) {
        expect(isSolid(map, x, y), `${x},${y} is walkable`).toBe(false);
        const footX = x * TILE_PX + TILE_PX / 2, footY = y * TILE_PX + TILE_PX - 3;   // where the hero's feet are drawn (renderer: tile centre, tile bottom - 3)
        expect(footX - left >= 0 && footX - left < f.w, `${x},${y}: feet inside the sprite horizontally`).toBe(true);
        expect(footY - top, `${x},${y}: feet on the deck planks (sprite rows ${s.band.y0}-${s.band.y1})`).toBeGreaterThanOrEqual(s.band.y0); expect(footY - top).toBeLessThanOrEqual(s.band.y1);
      }
    }
    // rows beside the crossing (the former second row) are water: no walking on thin air next to the deck
    for (const x of [22, 23, 24]) { expect(isSolid(map, x, 12), `${x},12 is water`).toBe(true); expect(isSolid(map, x, 10), `${x},10 is water`).toBe(true); }
  });
  it('the main road keeps two rows of width where it is wide and one where it bends, from the west edge to the bridge', () => {
    for (let x = 1; x <= 21; x++) expect(walk(x, 11), `road row 11 at ${x}`).toBe(true);
    for (const x of [1, 5, 9, 15, 18, 21]) expect(walk(x, 12), `road row 12 at ${x}`).toBe(true);
  });
  it('every furnishing sits on a blocked \'o\' tile (no stray key), and every rock stands on a bank tile next to water', () => {
    const o = props.filter(p => p.solid && ['lamp_post', 'planter_yellow', 'planter_white', 'barrel_water', 'sack_grain', 'woodshed', 'cart', 'rocks_mossy', 'rocks_big', 'rocks'].includes(p.frame));
    expect(o.length).toBe(15); for (const p of o) expect(map.rows[p.ty][p.tx], `${p.frame} ${p.tx},${p.ty}`).toBe('o');
    for (const p of o.filter(q => q.frame.startsWith('rocks'))) expect([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => map.rows[p.ty + dy]?.[p.tx + dx] === 'w'), `rock ${p.tx},${p.ty} touches water`).toBe(true);
  });
});
