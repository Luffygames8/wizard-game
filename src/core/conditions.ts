import type { Cond } from '../data/schemas';
import { REG, type Ctx } from './registry';
import type { RunState } from './state';

/** Evaluate a condition object: every key must hold. Unknown keys throw (content validation catches them first). */
export function evalCond(s: RunState, cond: Cond | undefined, ctx: Ctx = { scale: 1, notes: [] }): boolean {
  if (!cond) return true;
  for (const [k, arg] of Object.entries(cond)) {
    if (arg === undefined) continue;
    const reg = REG.conditions.get(k);
    if (!reg) throw new Error(`unknown condition "${k}"`);
    if (!reg.fn(s, arg, ctx)) return false;
  }
  return true;
}
export const inRange = (v: number, r: { min?: number; max?: number }) => (r.min === undefined || v >= r.min) && (r.max === undefined || v <= r.max);
export const oneOf = (v: string | undefined, want: string | string[]) => v !== undefined && (Array.isArray(want) ? want.includes(v) : want === v);
