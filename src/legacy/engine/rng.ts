// Seeded RNG (mulberry32). The state lives inside the save, so a run can be replayed exactly.
export interface RngHolder { rng: number }

export function rand(s: RngHolder): number {
  let t = (s.rng = (s.rng + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const rint = (s: RngHolder, min: number, max: number) => min + Math.floor(rand(s) * (max - min + 1));
export const chance = (s: RngHolder, p: number) => rand(s) < p;
export function pick<T>(s: RngHolder, arr: readonly T[]): T { return arr[Math.floor(rand(s) * arr.length)]; }
export function weighted<T>(s: RngHolder, items: readonly T[], w: (t: T) => number): T | undefined {
  const total = items.reduce((a, t) => a + Math.max(0, w(t)), 0);
  if (total <= 0) return undefined;
  let r = rand(s) * total;
  for (const t of items) { r -= Math.max(0, w(t)); if (r <= 0) return t; }
  return items[items.length - 1];
}
export function shuffle<T>(s: RngHolder, arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand(s) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
/** Stable string hash, used for deterministic art variation. */
export function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export function seedFromString(str: string): number { return hash(str.trim() || String(Date.now())) | 0; }
