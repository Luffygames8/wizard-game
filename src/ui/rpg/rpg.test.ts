import { describe, it, expect, beforeEach } from 'vitest';
import { ICONS, iconSize } from './pixicons';
import { hasInputHandler, padKeyFor, pushInputHandler, resetInputHandlers, routeInput, type PadKey } from './input';

describe('placeholder pixel icons', () => {
  it('every icon is a clean 12x12 bitmap using only palette colours', () => {
    for (const [name, d] of Object.entries(ICONS)) {
      expect(iconSize(d), name).toEqual({ w: 12, h: 12 });
      for (const row of d.rows) expect(row.length, `${name}: ${row}`).toBe(12);
      for (const ch of d.rows.join('')) if (ch !== '.') expect(d.palette[ch], `${name} uses undefined '${ch}'`).toBeTruthy();
    }
  });
});

describe('pad input routing', () => {
  beforeEach(resetInputHandlers);
  it('goes to the newest handler, falls back to the previous one when it closes, and to the world when none is left', () => {
    const got: string[] = [];
    expect(routeInput('a')).toBe(false); expect(hasInputHandler()).toBe(false);
    const off1 = pushInputHandler(k => got.push('menu:' + k));
    const off2 = pushInputHandler(k => got.push('page:' + k));
    routeInput('n'); off2(); routeInput('s'); off1();
    expect(got).toEqual(['page:n', 'menu:s']); expect(routeInput('b')).toBe(false);
  });
  it('maps the keyboard to the same keys the on-screen pad sends', () => {
    const m = (k: string): PadKey | undefined => padKeyFor(k);
    expect([m('ArrowUp'), m('s'), m('Enter'), m(' '), m('Escape'), m('Backspace'), m('x'), m('m'), m('q')]).toEqual(['n', 's', 'a', 'a', 'b', 'b', 'b', 'start', undefined]);
  });
});
