/** Terrain baking off the main thread: the same pure bakeRegion, one chunk per request, results transferred back (all water flow phases). */
import { bakeRegion, repaintWater, type BakeInput } from './ground';

let inp: BakeInput | null = null;
export interface BakeRequest { type: 'init'; input: BakeInput } 
export interface BakeJob { type: 'bake'; cx: number; cy: number; tx0: number; ty0: number; size: number; phases: number }
(self as unknown as { onmessage: (e: MessageEvent<BakeRequest | BakeJob>) => void }).onmessage = e => {
  const m = e.data;
  if (m.type === 'init') { inp = m.input; return; }
  if (!inp) return;
  const base = bakeRegion(inp, m.tx0, m.ty0, m.size, m.size, 0); const hasWater = base.kind.some(k => k === 4); const phases: Uint8ClampedArray[] = [base.d];
  if (hasWater) for (let p = 1; p < m.phases; p++) { const copy = { ...base, d: new Uint8ClampedArray(base.d) }; repaintWater(copy, inp, m.tx0, m.ty0, p); phases.push(copy.d); }
  (self as unknown as { postMessage: (x: unknown, t: Transferable[]) => void }).postMessage({ type: 'chunk', cx: m.cx, cy: m.cy, w: base.w, h: base.h, phases }, phases.map(p => p.buffer));
};
