import { describe, expect, it } from 'vitest';
import env from '../../../art/millbrook/env.json';
import terrain from '../../../art/millbrook/terrain.json';
import { SCENERY, sceneryProps } from './scenery';

describe('outing scenery', () => {
  it('uses only pieces that are in the approved atlases', () => {
    for (const s of Object.values(SCENERY)) for (const p of s.parts) expect((p.atlas === 'terrain' ? terrain : env).frames, p.frame).toHaveProperty(p.frame);
  });
  it('gives a change only on its own map and ignores names it does not know', () => {
    expect(sceneryProps('millbrook', ['holt', 'den_flag']).length).toBe(SCENERY.holt.parts.length + SCENERY.den_flag.parts.length);
    expect(sceneryProps('millbrook_road', ['holt'])).toEqual([]);
    expect(sceneryProps('millbrook', ['nothing', 'constructor'])).toEqual([]);
  });
});
