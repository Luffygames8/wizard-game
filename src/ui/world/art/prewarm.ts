/**
 * Bake-worker pool policy and pre-warming (P0B performance experiment). Kept in its own small module so the title screen can pre-warm without importing the world renderer.
 */
import type { WorkerLike } from './scene';

const defaultWorkerCtor = async (): Promise<new () => WorkerLike> => (await import('./bake.worker?worker&inline')).default as unknown as new () => WorkerLike;
/**
 * Dev overrides for performance experiments: ?workers=N fixes the pool size, ?prewarm=1 enables pre-warming.
 * RESULT OF THE P0B EXPERIMENT (docs/P0B_REPORT.md): neither is on by default. On this 4-core host a third worker made first view 10-20% SLOWER and pre-warming
 * changed nothing beyond noise, so the defaults are the previous behaviour (2 workers on 4+ cores, 1 below, no pre-warming). The hooks stay so a real device can be A/B tested.
 */
const qp = (k: string) => { try { return new URLSearchParams(globalThis.location?.search ?? '').get(k); } catch { return null; } };
/** Bake pool size: 1 worker below 4 cores, 2 from 4 cores (3 only by ?workers=3, see above). */
export function bakePoolSize(hc: number | undefined = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency : undefined): number {
  const o = Number(qp('workers')); if (o >= 1 && o <= 8) return o;
  const n = hc ?? 2; return n >= 4 ? 2 : 1;
}
/** Workers created ahead of the first scene (their module load and start-up overlap the art and atlas loading); handed to the first scene that starts, released if unused. */
const warm: WorkerLike[] = []; let warmTimer: ReturnType<typeof setTimeout> | null = null;
export async function prewarmBakeWorkers(): Promise<void> {
  if (qp('prewarm') !== '1' || typeof Worker === 'undefined' || warm.length) return;
  try {
    const Ctor = await defaultWorkerCtor(); if (warm.length) return;
    for (let i = 0; i < bakePoolSize(); i++) warm.push(new Ctor());
    if (warmTimer) clearTimeout(warmTimer);
    warmTimer = setTimeout(() => { for (const w of warm.splice(0)) w.terminate(); }, 30000);   // never keep idle workers: unused ones are released after 30 s
  } catch { /* pre-warming is an optimisation only */ }
}
export const takeWarmWorker = (): WorkerLike | undefined => warm.pop();
export const warmWorkerCount = () => warm.length;
