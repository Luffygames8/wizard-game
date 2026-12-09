/** Generic Meter framework (§11). Every standing meter is content (`meter` type); this file gives them behavior. */
import type { MeterDef } from '../data/schemas';
import { find, all } from './db';
import { REG } from './registry';
import { log, type RunState } from './state';
import { modded } from './mods';

export function meterDef(id: string): MeterDef { const d = find('meter', id); if (!d) throw new Error(`unknown meter "${id}"`); return d; }

/** Resolve placeholder keys: "$region" (current region), "$location". */
export function resolveKey(s: RunState, key?: string): string | undefined {
  if (!key) return key;
  if (key === '$region') return find('location', s.location)?.region ?? 'none';
  if (key === '$location') return s.location;
  return key;
}

export function getMeter(s: RunState, id: string, key?: string): number {
  const d = meterDef(id);
  const v = s.meters[id];
  if (d.scope === 'global') return typeof v === 'number' ? v : d.start;
  const k = resolveKey(s, key);
  if (!k) return d.start;
  return (v && typeof v === 'object' ? v[k] : undefined) ?? d.start;
}

export function setMeter(s: RunState, id: string, value: number, key?: string) {
  const d = meterDef(id);
  const prev = getMeter(s, id, key);
  let next = Math.max(d.min, Math.min(d.max, value));
  if (d.ladder) next = Math.round(next);
  if (d.scope === 'global') s.meters[id] = next;
  else {
    const k = resolveKey(s, key);
    if (!k) throw new Error(`meter "${id}" is keyed; a key is required`);
    const obj = (s.meters[id] && typeof s.meters[id] === 'object' ? s.meters[id] : (s.meters[id] = {})) as Record<string, number>;
    obj[k] = next;
  }
  if (next === prev) return;
  const statKey = d.scope === 'global' ? `peak_${id}` : `peak_${id}:${resolveKey(s, key)}`;
  if (next > (s.stats[statKey] ?? -Infinity)) s.stats[statKey] = next;
  // threshold crossings are announced once each time they're crossed
  for (const t of d.thresholds) {
    if (prev < t.at && next >= t.at) log(s, `${d.name}${key ? ` (${resolveKey(s, key)})` : ''}: ${t.label} — ${t.desc}`, 'good');
    else if (prev >= t.at && next < t.at) log(s, `${d.name}${key ? ` (${resolveKey(s, key)})` : ''} fell below ${t.label}.`, 'bad');
  }
  for (const h of REG.meterHooks) if (h.meter === id || h.meter === '*') h.fn(s, prev, next, resolveKey(s, key), id);
}

/** Gains (positive amounts) are scaled by `meter:<id>` modifiers; losses are not. */
export function addMeter(s: RunState, id: string, amount: number, key?: string): number {
  const amt = amount > 0 ? modded(s, `meter:${id}`, amount) : amount;
  const before = getMeter(s, id, key);
  setMeter(s, id, before + amt, key);
  return getMeter(s, id, key) - before;
}

export function ladderLabel(id: string, value: number): string {
  const d = meterDef(id);
  if (!d.ladder) return String(Math.round(value));
  return d.ladder[Math.max(0, Math.min(d.ladder.length - 1, Math.round(value) - d.min))];
}
/** Highest threshold reached, if any. */
export function meterTier(id: string, value: number) {
  const d = meterDef(id);
  return [...d.thresholds].sort((a, b) => b.at - a.at).find(t => value >= t.at);
}

export function initMeters(s: RunState) {
  for (const d of all('meter')) if (s.meters[d.id] === undefined) s.meters[d.id] = d.scope === 'global' ? d.start : {};
}

/** Season decay: each value moves `perSeason` toward `toward`. */
export function decayMeters(s: RunState) {
  for (const d of all('meter')) {
    if (!d.decay) continue;
    const step = (v: number) => v > d.decay!.toward ? Math.max(d.decay!.toward, v - d.decay!.perSeason) : Math.min(d.decay!.toward, v + d.decay!.perSeason);
    if (d.scope === 'global') setMeter(s, d.id, step(getMeter(s, d.id)));
    else for (const k of Object.keys((s.meters[d.id] as Record<string, number>) ?? {})) setMeter(s, d.id, step(getMeter(s, d.id, k)), k);
  }
}
