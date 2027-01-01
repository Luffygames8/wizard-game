import { describe, expect, it } from 'vitest';
import { overlaps, pennantBox } from './marker';
import { sceneryProps } from '../../world/art/scenery';

describe('the pennant over a waiting place', () => {
  it('is placed where the artwork draws it', () => {
    const [p] = sceneryProps({ id: 'millbrook', byPos: new Map([[0, { id: 'orchard_wall', x: 4, y: 45 }]]) }, ['matter_orchard_wall']);
    expect([p.frame, p.tx, p.ty, p.ox, p.oy]).toEqual(['banner_purple', 4, 45, 13, -12]);
    expect(pennantBox({ x: 4, y: 45 }, { cam: { x: 0, y: 1000 }, tilePx: 32, cssW: 640, logicalW: 320 }, { left: 0, top: 0 })).toEqual({ left: 298, top: 864, right: 332, bottom: 922 });
  });
  it('counts a control as covering it only when they cross', () => {
    const a = { left: 0, top: 0, right: 10, bottom: 10 };
    expect(overlaps(a, { left: 9, top: 9, right: 20, bottom: 20 })).toBe(true);
    expect(overlaps(a, { left: 10, top: 0, right: 20, bottom: 10 })).toBe(false);
  });
});
