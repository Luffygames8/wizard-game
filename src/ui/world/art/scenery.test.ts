import { describe, expect, it } from 'vitest';
import env from '../../../art/millbrook/env.json';
import terrain from '../../../art/millbrook/terrain.json';
import interior from '../../../art/millbrook/interior.json';
import { GLINT_EVERY, GLINT_FOR, SCENERY, glintSize, glintSpots, sceneryProps } from './scenery';

describe('outing scenery', () => {
  const map = (id: string, marks: string[]) => ({ id, byPos: new Map(marks.map((m, i) => [i, { id: m, x: 3 + i, y: 4 }])) });
  const atlases = { env, terrain, interior };
  it('uses only pieces that are in the approved atlases', () => {
    for (const s of Object.values(SCENERY)) for (const p of s.parts) expect(atlases[p.atlas ?? 'env'].frames, p.frame).toHaveProperty(p.frame);
  });
  it('gives a change only on its own map and ignores names it does not know', () => {
    expect(sceneryProps(map('millbrook', []), ['holt', 'den_flag']).length).toBe(SCENERY.holt.parts.length + SCENERY.den_flag.parts.length);
    expect(sceneryProps(map('millbrook_road', []), ['holt', 'matter_mill_wall'])).toEqual([]);
    expect(sceneryProps(map('millbrook', []), ['nothing', 'constructor', 'story_pies'])).toEqual([]);
  });
  it('glints only at named marks of this map, briefly and now and then', () => {
    const m = map('millbrook', ['mill_wall']);
    expect(glintSpots(m, ['glint_mill_wall', 'glint_old_steps', 'holt'])).toEqual([{ x: 3, y: 4 }]);
    const sizes = Array.from({ length: GLINT_EVERY / 40 }, (_, i) => glintSize(i * 40, 3, 4));
    expect(sizes.filter(n => n).length).toBe(GLINT_FOR / 40);
    expect(new Set(sizes)).toEqual(new Set([0, 1, 2]));
    expect(sceneryProps(m, ['glint_mill_wall'])).toEqual([]);
  });
  it('stands a marker, and the pie trestle, at the named mark of the map', () => {
    const m = map('millbrook', ['mill_wall', 'orchard_wall']);
    expect(sceneryProps(m, ['matter_mill_wall'])).toMatchObject([{ frame: 'banner_purple', tx: 3, ty: 4 }]);
    expect(sceneryProps(m, ['story_pies']).map(p => [p.frame, p.tx])).toEqual([['table_round', 4], ['goods_bread', 4]]);
  });
});
