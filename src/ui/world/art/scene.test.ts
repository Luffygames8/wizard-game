/** Layer order and animation selection (pure parts of the art scene). */
import { describe, it, expect } from 'vitest';
import { drawOrder, heroFrameId } from './scene';
import { HERO_ANIMS } from './atlas';

describe('hero animation', () => {
  it('standing shows the neutral pose in every direction', () => { for (const d of ['s', 'w', 'e', 'n']) expect(heroFrameId(d, null)).toBe(`hero_${d}_idle`); });
  it('walking east over four tiles gives idle-less step frames A, B, A, B on the first half of each tile and neutral on the second half', () => {
    const seq: string[] = []; for (let step = 1; step <= 4; step++) { seq.push(heroFrameId('e', { f: 0.2, step })); seq.push(heroFrameId('e', { f: 0.8, step })); }
    expect(seq).toEqual(['hero_e_stepB', 'hero_e_idle', 'hero_e_stepA', 'hero_e_idle', 'hero_e_stepB', 'hero_e_idle', 'hero_e_stepA', 'hero_e_idle']);
  });
  it('the cycle visits idle, step A, idle, step B and uses only frames that exist in the walk table', () => {
    const used = new Set<string>(); for (let step = 0; step < 4; step++) for (const f of [0, 0.49, 0.5, 0.99]) used.add(heroFrameId('n', { f, step }));
    expect([...used].sort()).toEqual([...HERO_ANIMS.walk.n].filter((v, i, a) => a.indexOf(v) === i).sort());
  });
  it('an unknown facing falls back to south instead of failing', () => { expect(heroFrameId('x', null)).toBe('hero_s_idle'); });
});

describe('layer order', () => {
  const o = (id: string, sortY: number) => ({ id, sortY });
  it('a hero north of a sprite base is drawn before it (walks behind); south of it, after it (in front)', () => {
    const tree = o('tree', 100);
    expect(drawOrder([tree], [{ sortY: 90 }]).map(e => e.kind)).toEqual(['actor', 'object']);
    expect(drawOrder([tree], [{ sortY: 110 }]).map(e => e.kind)).toEqual(['object', 'actor']);
  });
  it('at equal y the actor is drawn after the object; objects keep their own back-to-front order', () => {
    expect(drawOrder([o('a', 100)], [{ sortY: 100 }]).map(e => e.kind)).toEqual(['object', 'actor']);
    const order = drawOrder([o('far', 50), o('near', 150), o('mid', 100)], [{ sortY: 120 }]).map(e => (e.kind === 'object' ? e.item.id : 'hero'));
    expect(order).toEqual(['far', 'mid', 'hero', 'near']);
  });
  it('every object is drawn exactly once, with any number of actors', () => {
    const objs = Array.from({ length: 20 }, (_, i) => o(`o${i}`, (i * 37) % 200)); const acts = [{ sortY: 10 }, { sortY: 95 }, { sortY: 500 }];
    const out = drawOrder(objs, acts); expect(out.filter(e => e.kind === 'object')).toHaveLength(20); expect(out.filter(e => e.kind === 'actor')).toHaveLength(3);
  });
});
