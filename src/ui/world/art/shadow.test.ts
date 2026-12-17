/** Shadows: upper-left light (shadows fall lower-right), projected from each sprite's own silhouette, parameterised by lighting, deterministic, subtle. */
import { describe, it, expect } from 'vitest';
import { DEFAULT_LIGHT, actorShadow, paintShadow, shadowMask, type Lighting } from './shadow';
import { rowKey, drawOrder } from './scene';

const box = (w: number, h: number) => { const d = new Uint8ClampedArray(w * h * 4); for (let i = 0; i < w * h; i++) { d[i * 4 + 3] = 255; } return { w, h, d }; };
const on = (m: ReturnType<typeof shadowMask>) => { const pts: [number, number][] = []; for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (m.a[y * m.w + x]) pts.push([m.x + x, m.y + y]); return pts; };

describe('shadow masks', () => {
  it('fall to the lower right of a tall sprite (upper-left light), and stay on or below the ground line', () => {
    const s = box(20, 60); const m = shadowMask(s, 10, 59, 'tree', DEFAULT_LIGHT, 20); const pts = on(m);
    const maxX = Math.max(...pts.map(p => p[0])), minX = Math.min(...pts.map(p => p[0]));
    expect(maxX).toBeGreaterThan(10 + 4); expect(minX).toBeGreaterThanOrEqual(-12); expect(Math.min(...pts.map(p => p[1]))).toBeGreaterThanOrEqual(-4); expect(Math.max(...pts.map(p => p[1]))).toBeGreaterThan(4);
  });
  it('the shadow is the sprite\'s own silhouette: a wide low sprite casts a wide low shadow, a tall thin one a long one, an empty sprite none beyond the contact ellipse', () => {
    const wide = on(shadowMask(box(60, 10), 30, 9, 'prop', DEFAULT_LIGHT, 40)), tall = on(shadowMask(box(8, 70), 4, 69, 'tree', DEFAULT_LIGHT, 8));
    const ext = (p: [number, number][]) => Math.max(...p.map(q => q[0])) - Math.min(...p.map(q => q[0]));
    expect(ext(wide)).toBeGreaterThan(ext(tall) * 1.2); expect(Math.max(...tall.map(p => p[0]))).toBeGreaterThan(5);
    const empty = { w: 10, h: 10, d: new Uint8ClampedArray(400) }; expect(on(shadowMask(empty, 5, 9, 'prop', DEFAULT_LIGHT, 10)).length).toBeGreaterThan(0);   // the contact ellipse
    expect(on(shadowMask(box(10, 40), 5, 39, 'none', DEFAULT_LIGHT, 10)).length).toBeLessThan(10 * 40 / 4);
  });
  it('lighting is a parameter: a light from the right puts the shadow on the left, and the strength follows alpha (future time of day, weather, local lights)', () => {
    const s = box(16, 50); const right: Lighting = { ...DEFAULT_LIGHT, dir: { x: -0.8, y: 0.38 } };
    const a = on(shadowMask(s, 8, 49, 'tree', DEFAULT_LIGHT, 16)), b = on(shadowMask(s, 8, 49, 'tree', right, 16));
    expect(Math.max(...a.map(p => p[0]))).toBeGreaterThan(Math.max(...b.map(p => p[0]))); expect(Math.min(...b.map(p => p[0]))).toBeLessThan(Math.min(...a.map(p => p[0])));
    const buf = new Uint8ClampedArray(60 * 60 * 4); paintShadow(buf, 60, 60, shadowMask(s, 8, 49, 'tree', DEFAULT_LIGHT, 16), 20, 5, { ...DEFAULT_LIGHT, alpha: 0.2 });
    const als = new Set<number>(); for (let i = 3; i < buf.length; i += 4) if (buf[i]) als.add(buf[i]); expect([...als]).toEqual([51]);   // one flat alpha
  });
  it('is deterministic, hard-edged (a single alpha, no blended pixels) and subtle', () => {
    const s = box(20, 40); const a = shadowMask(s, 10, 39, 'building', DEFAULT_LIGHT, 20), b = shadowMask(s, 10, 39, 'building', DEFAULT_LIGHT, 20); expect(Buffer.from(a.a).equals(Buffer.from(b.a))).toBe(true);
    expect(DEFAULT_LIGHT.alpha).toBeLessThanOrEqual(0.4); expect(DEFAULT_LIGHT.dir.x).toBeGreaterThan(0); expect(DEFAULT_LIGHT.dir.y).toBeGreaterThan(0);
  });
  it('an actor has a small ellipse contact shadow, wider than tall', () => { const m = actorShadow(7, 3); const p = on(m); expect(Math.max(...p.map(q => q[0])) - Math.min(...p.map(q => q[0]))).toBeGreaterThan((Math.max(...p.map(q => q[1])) - Math.min(...p.map(q => q[1]))) * 2); });
});

describe('depth sorting by tile row (the wide-object fix)', () => {
  it('a hero standing BESIDE a wide sprite (same row) is drawn in front of it, never hidden by its overhang', () => {
    const crates = { sortY: rowKey(14) }; expect(drawOrder([crates], [{ sortY: rowKey(14) }]).map(e => e.kind)).toEqual(['object', 'actor']);
  });
  it('one row north the hero is behind the sprite; one row south in front; the order changes exactly when the hero crosses into the sprite\'s row', () => {
    const tree = { sortY: rowKey(10) };
    for (const [y, want] of [[8, 'actor'], [9, 'actor'], [9.9, 'actor'], [10, 'object'], [10.5, 'object'], [11, 'object']] as [number, string][]) expect(drawOrder([tree], [{ sortY: rowKey(y) }])[0].kind, `row ${y}`).toBe(want);
  });
});

describe('other light directions', () => {
  it('a light from the south casts the shadow north of the ground point instead of dropping it', () => {
    const s = { w: 16, h: 50, d: new Uint8ClampedArray(16 * 50 * 4).fill(255) }; const south: Lighting = { ...DEFAULT_LIGHT, dir: { x: 0.2, y: -0.9 } };
    const m = shadowMask(s, 8, 49, 'tree', south, 16); let minY = 99; for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (m.a[y * m.w + x]) minY = Math.min(minY, m.y + y);
    expect(minY).toBeLessThan(-6);
  });
});

describe('subtle, foundation-following building shadows', () => {
  it('a building casts only from its foundation: no tall dark block, the shadow is a thin strip along the base and a short step to the right', () => {
    const house = box(100, 120); const m = shadowMask(house, 50, 119, 'building', DEFAULT_LIGHT, 100); const pts = on(m);
    expect(Math.max(...pts.map(p => p[1]))).toBeLessThanOrEqual(8); expect(Math.max(...pts.map(p => p[0]))).toBeLessThanOrEqual(50 + 14); expect(Math.min(...pts.map(p => p[1]))).toBeGreaterThanOrEqual(-4);
  });
  it('the rim is half-tone (checker) while the inside is flat, and the default strength is subtle', () => {
    const m = shadowMask(box(30, 30), 15, 29, 'prop', DEFAULT_LIGHT, 30); expect(Array.from(m.a).includes(2)).toBe(true); expect(Array.from(m.a).includes(1)).toBe(true);
    const buf = new Uint8ClampedArray(80 * 80 * 4); paintShadow(buf, 80, 80, m, 30, 10, DEFAULT_LIGHT); let full = 0, rim = 0; for (let i = 3; i < buf.length; i += 4) if (buf[i]) full++; for (let i = 0; i < m.a.length; i++) if (m.a[i] === 2) rim++;
    expect(full).toBeLessThan(m.a.filter(v => v).length); expect(rim).toBeGreaterThan(0); expect(DEFAULT_LIGHT.alpha).toBeLessThanOrEqual(0.26);
  });
});

describe('shadows painted per chunk', () => {
  it('painting masks into chunk-sized windows equals the same area of one whole-map paint (even chunk origins keep the half-tone rim parity), including masks that straddle a border', () => {
    const light = DEFAULT_LIGHT; const sprite = { w: 40, h: 56, d: new Uint8ClampedArray(40 * 56 * 4) }; for (let y = 8; y < 56; y++) for (let x = 6; x < 34; x++) sprite.d[(y * 40 + x) * 4 + 3] = 255;
    const m = shadowMask(sprite, 20, 55, 'tree', light, 28); const W = 512, H = 512; const whole = new Uint8ClampedArray(W * H * 4);
    const spots = [[100, 120], [250, 250], [256, 256], [510, 300], [60, 500]]; for (const [x, y] of spots) paintShadow(whole, W, H, m, x, y, light);
    for (const [ox, oy] of [[0, 0], [256, 0], [0, 256], [256, 256]]) {
      const part = new Uint8ClampedArray(256 * 256 * 4); for (const [x, y] of spots) paintShadow(part, 256, 256, m, x - ox, y - oy, light);
      for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) for (let k = 0; k < 4; k++) if (part[(y * 256 + x) * 4 + k] !== whole[((y + oy) * W + x + ox) * 4 + k]) throw new Error(`chunk ${ox},${oy} differs at ${x},${y}`);
    }
  });
});
