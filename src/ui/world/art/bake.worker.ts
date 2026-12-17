/** Terrain baking off the main thread: the same pure bakeRegion and shoreDecor, one chunk per request, results transferred back. */
import { bakeRegion, type BakeInput } from './ground';
import { shoreDecor, type DecorSpot } from './shore';

let inp: BakeInput | null = null;
export interface BakeRequest { type: 'init'; input: BakeInput }
export interface BakeJob { type: 'bake'; cx: number; cy: number; tx0: number; ty0: number; size: number }
export interface BakeResult { type: 'chunk'; cx: number; cy: number; w: number; h: number; d: Uint8ClampedArray; kind: Uint8Array; spots: DecorSpot[] }
(self as unknown as { onmessage: (e: MessageEvent<BakeRequest | BakeJob>) => void }).onmessage = e => {
  const m = e.data;
  if (m.type === 'init') { inp = m.input; return; }
  if (!inp) return;
  const out = bakeRegion(inp, m.tx0, m.ty0, m.size, m.size); const spots = shoreDecor(out, inp, m.tx0, m.ty0);
  const res: BakeResult = { type: 'chunk', cx: m.cx, cy: m.cy, w: out.w, h: out.h, d: out.d, kind: out.kind, spots };
  (self as unknown as { postMessage: (x: unknown, t: Transferable[]) => void }).postMessage(res, [out.d.buffer, out.kind.buffer]);
};
