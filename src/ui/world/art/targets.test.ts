/** Touch target regions: placement from the sprite, sub-regions, opaque-pixel gating, overlaps, and the real map's targets against its real marks. */
import { describe, it, expect } from 'vitest';
import { targetAt, targetRect, type ArtTarget, type TargetEnv } from './targets';
import { boot } from '../../../core/boot';
import { all } from '../../../core';
import { compileMap } from '../../../systems/spatial/maps';
import { artMapFor } from './artMaps';
import { ENV_DOC } from './atlas';

/** a 10 x 8 sprite anchored bottom-centre: fully opaque except its top-left 3x3 corner */
const env = (over: Partial<TargetEnv> = {}): TargetEnv => ({ tilePx: 32, frame: id => (id === 'box' ? { w: 10, h: 8, ax: 5, ay: 7 } : id === 'wide' ? { w: 40, h: 20, ax: 20, ay: 19 } : undefined), alpha: (id, _a, x, y) => (id === 'box' && x < 3 && y < 3 ? 0 : 255), ...over });
const T = (over: Partial<ArtTarget> = {}): ArtTarget => ({ id: 't', mark: 'm', prop: { frame: 'box', tx: 2, ty: 3 }, region: 'all', ...over });

describe('target placement', () => {
  it('the sprite sits bottom-centre of its tile plus offsets, like every prop, and the rectangle is in map pixels', () => {
    // tile (2,3): anchor x = 2*32+16 = 80, y = 3*32+32 = 128; frame anchor (5,7): left 75, top 121
    expect(targetRect(T(), env())).toMatchObject({ left: 75, top: 121, x0: 75, y0: 121, x1: 85, y1: 129 });
    expect(targetRect(T({ prop: { frame: 'box', tx: 2, ty: 3, ox: 10, oy: -4 } }), env())).toMatchObject({ left: 85, top: 117 });
    expect(targetRect(T({ prop: { frame: 'nope', tx: 0, ty: 0 } }), env())).toBeNull();
  });
  it('a sub-region is in sprite pixels (x1 and y1 exclusive) and is clipped to the sprite', () => {
    const r = targetRect(T({ region: { x0: 4, y0: 2, x1: 99, y1: 99 } }), env())!; expect([r.x0, r.y0, r.x1, r.y1]).toEqual([79, 123, 85, 129]);
  });
});

describe('hit testing', () => {
  it('inside the region responds, just outside does not (edges: inclusive start, exclusive end)', () => {
    const t = [T({ region: { x0: 4, y0: 2, x1: 8, y1: 8 } })]; const e = env();
    expect(targetAt(t, e, 79, 123)?.id).toBe('t'); expect(targetAt(t, e, 82.9, 128.9)?.id).toBe('t'); expect(targetAt(t, e, 78.9, 125)).toBeNull(); expect(targetAt(t, e, 83, 125)).toBeNull(); expect(targetAt(t, e, 80, 122.9)).toBeNull(); expect(targetAt(t, e, 80, 129)).toBeNull();
  });
  it('transparent sprite pixels inside the region do not respond, opaque ones do; opaque:false disables the gate', () => {
    const e = env(); expect(targetAt([T()], e, 76, 122)).toBeNull();   // sprite pixel (1,1): the transparent corner
    expect(targetAt([T()], e, 80, 125)?.id).toBe('t'); expect(targetAt([T({ opaque: false })], e, 76, 122)?.id).toBe('t');
  });
  it('overlapping targets: the later one wins where both apply, the earlier one still responds elsewhere', () => {
    const a = T({ id: 'a', mark: 'ma' }), b = T({ id: 'b', mark: 'mb', prop: { frame: 'wide', tx: 2, ty: 3 }, region: { x0: 15, y0: 0, x1: 25, y1: 20 } }); const e = env();
    expect(targetAt([a, b], e, 80, 125)?.id).toBe('b'); expect(targetAt([b, a], e, 80, 125)?.id).toBe('a'); expect(targetAt([a, b], e, 61, 115)).toBeNull();
  });
  it('nothing responds away from every region; an empty list never responds', () => { expect(targetAt([T()], env(), 500, 500)).toBeNull(); expect(targetAt([], env(), 80, 125)).toBeNull(); });
});

describe('the mill quarter targets', () => {
  boot(); const map = compileMap(all('map').find(m => m.id === 'millbrook_mill')!); const art = artMapFor('millbrook_mill')!;
  it('every target names an existing mark and an existing sprite, on tiles the map really has', () => {
    expect(art.targets.length).toBeGreaterThanOrEqual(4);
    for (const t of art.targets) { if (t.unsupported) { expect(map.solid[t.unsupported.tile.y * map.width + t.unsupported.tile.x], `${t.id}: the tile in front is walkable`).toBe(0); expect(t.mark).toBeUndefined(); } else expect(map.byId.has(t.mark!), `${t.id}: mark ${t.mark}`).toBe(true); expect(ENV_DOC.frames[t.prop.frame], `${t.id}: frame`).toBeTruthy(); expect(t.prop.tx >= 0 && t.prop.ty >= 0 && t.prop.tx < map.width && t.prop.ty < map.height).toBe(true); }
    expect(new Set(art.targets.map(t => t.id)).size).toBe(art.targets.length);
  });
  it('the inn doorway region covers the door and the steps and nothing else: a tap on the roof, a wall tile or a window is not the door', () => {
    const f = ENV_DOC.frames.inn; const e: TargetEnv = { tilePx: 32, frame: id => ENV_DOC.frames[id], alpha: () => 255 }; const t = art.targets.find(q => q.id === 'inn-door')!; const r = targetRect(t, e)!;
    const door = map.byId.get('inn_door')!; const doorTilePx = { x: door.x * 32 + 16, y: door.y * 32 + 16 };
    expect(doorTilePx.x).toBeGreaterThanOrEqual(r.x0); expect(doorTilePx.x).toBeLessThan(r.x1); expect(doorTilePx.y).toBeGreaterThanOrEqual(r.y0); expect(doorTilePx.y).toBeLessThan(r.y1);   // the door tile itself
    const sprite = (sx: number, sy: number) => targetAt([t], e, r.left + sx, r.top + sy)?.id;
    expect(sprite(92, 150), 'door panel').toBe('inn-door'); expect(sprite(92, 178), 'entrance steps').toBe('inn-door');
    for (const [name, sx, sy] of [['roof', 92, 50], ['chimney', 130, 30], ['left window', 45, 140], ['right window', 140, 140], ['sign board', 92, 105], ['left flower box', 50, 155], ['wall left of the door', 60, 150], ['wall right of the door', 125, 150]] as [string, number, number][]) expect(sprite(sx, sy), name).toBeUndefined();
    expect(r.x1 - r.x0).toBeLessThanOrEqual(48); expect(f.w).toBe(184);   // under two tiles wide: a doorway, not a facade
  });
  it('the stall target covers its whole sprite (canopy, counter, goods) and the bench, sign and stall resolve to the facility and sign marks that exist', () => {
    const e: TargetEnv = { tilePx: 32, frame: id => ENV_DOC.frames[id], alpha: () => 255 }; const st = art.targets.find(q => q.id === 'stall')!; const r = targetRect(st, e)!;
    for (const [sx, sy] of [[36, 8], [36, 30], [36, 55], [10, 40], [65, 40]]) expect(targetAt([st], e, r.left + sx, r.top + sy)?.id).toBe('stall');
    expect(map.byId.get('stall')!.type).toBe('facility'); expect(map.byId.get('bench')!.type).toBe('facility'); expect(map.byId.get('sign')!.type).toBe('sign'); expect(map.byId.get('inn_door')!.type).toBe('door');
  });
  it('targets are independent of collision: changing a target changes no solid tile, and none of them needs to lie on a walkable tile', () => {
    const before = Array.from(map.solid).join(''); for (const t of art.targets) targetRect(t, { tilePx: 32, frame: id => ENV_DOC.frames[id], alpha: () => 255 }); expect(Array.from(map.solid).join('')).toBe(before);
  });
});
