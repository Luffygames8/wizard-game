import { describe, it, expect } from 'vitest';
import { lookFor, villagerPixels, type Villager } from './villagers';

const npc = (id: string, role: string, young?: boolean): Villager => ({ id, name: id, role, x: 0, y: 0, facing: 's', young });

describe('villager stand-ins', () => {
  it('gives the four named villagers four different looks', () => {
    const ids = ['hl_reeve_hollis', 'hl_miller_odo', 'hl_herbalist_wren', 'hl_tamer_bramble'];
    expect(new Set(ids.map(i => JSON.stringify(lookFor(npc(i, 'merchant'))))).size).toBe(4);
  });
  it('draws a teacher or other grown-up taller than a child, the same way every time', () => {
    expect(lookFor(npc('t', 'scholar')).tall).toBeGreaterThan(lookFor(npc('c', 'farmer', true)).tall);
    expect(lookFor(npc('g', 'farmer', false)).tall).toBeGreaterThan(0);
    expect(lookFor(npc('g', 'farmer', false))).toEqual(lookFor(npc('g', 'farmer', false)));
  });
  it('repeats whole rows and columns and never invents a colour in the shape', () => {
    const d = new Uint8ClampedArray(32 * 48 * 4); for (let y = 10; y < 47; y++) for (let x = 8; x < 24; x++) d.set([20, 20, 20, 255], (y * 32 + x) * 4);
    const out = villagerPixels(d, 32, 48, { dye: '#ff0000', hair: '#00ff00', tall: 5, wide: 6 });
    expect([out.w, out.h]).toEqual([38, 53]);
    for (let i = 0; i < out.d.length; i += 4) if (out.d[i + 3]) expect([out.d[i], out.d[i + 1], out.d[i + 2]]).toEqual([20, 20, 20]);
  });
});
