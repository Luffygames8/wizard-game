/** Day/night tint as a pure function of the hour (0-24). Presentation only. */
export interface Tint { r: number; g: number; b: number; a: number }
const KEYS: [number, Tint][] = [
  [0, { r: 10, g: 18, b: 64, a: 0.55 }],
  [5, { r: 14, g: 22, b: 72, a: 0.5 }],
  [6.25, { r: 255, g: 150, b: 100, a: 0.2 }],
  [7.75, { r: 255, g: 210, b: 160, a: 0.05 }],
  [9, { r: 255, g: 255, b: 255, a: 0 }],
  [16.5, { r: 255, g: 255, b: 255, a: 0 }],
  [18, { r: 255, g: 140, b: 70, a: 0.2 }],
  [19.75, { r: 60, g: 50, b: 120, a: 0.42 }],
  [21.5, { r: 10, g: 18, b: 64, a: 0.55 }],
  [24, { r: 10, g: 18, b: 64, a: 0.55 }],
];
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function dayTint(hour: number): Tint {
  const h = ((hour % 24) + 24) % 24;
  for (let i = 1; i < KEYS.length; i++) {
    const [h1, t1] = KEYS[i];
    if (h <= h1) {
      const [h0, t0] = KEYS[i - 1]; const f = h1 === h0 ? 0 : (h - h0) / (h1 - h0);
      return { r: lerp(t0.r, t1.r, f), g: lerp(t0.g, t1.g, f), b: lerp(t0.b, t1.b, f), a: lerp(t0.a, t1.a, f) };
    }
  }
  return KEYS[KEYS.length - 1][1];
}
/** Indoors the sun matters less: the tint is softened. */
export function tintFor(hour: number, indoor: boolean): Tint {
  const t = dayTint(hour);
  return indoor ? { ...t, a: t.a * 0.35 } : t;
}
export const tintCss = (t: Tint) => `rgba(${Math.round(t.r)},${Math.round(t.g)},${Math.round(t.b)},${t.a.toFixed(3)})`;
