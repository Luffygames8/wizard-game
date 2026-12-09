import type { GameState, ItemInstance } from './types';
import { ITEM } from '../data/items';

export const MINUTES_PER_DAY = 1440;
export const MODE_DOOM_PACE: Record<string, number> = {
  childhood: 0.25,
  academy: 0.35,
  world: 1,
  dungeon: 0.5,
  event: 0.7,
  ended: 0,
};

export function syncMode(s: GameState) {
  if (s.phase === 'ended') s.mode = 'ended';
  else if (s.combat) s.mode = 'dungeon';
  else if (s.phase === 'childhood') s.mode = 'childhood';
  else if (s.phase === 'academy') s.mode = 'academy';
  else s.mode = s.pending ? 'event' : 'world';
  s.calamity.paceMultiplier = MODE_DOOM_PACE[s.mode] ?? 1;
}

export function isDungeonMode(s: GameState) {
  return s.mode === 'dungeon' || !!s.combat;
}

export function advanceMinutes(s: GameState, minutes: number) {
  if (!Number.isFinite(minutes) || minutes <= 0) return;
  s.calendar ??= { minuteOfDay: 480, dayOfYear: 0, year: 0 };
  s.calendar.minuteOfDay += minutes;
  while (s.calendar.minuteOfDay >= MINUTES_PER_DAY) {
    s.calendar.minuteOfDay -= MINUTES_PER_DAY;
    s.calendar.dayOfYear++;
    s.day++;
    s.ageDays++;
  }
  if (s.calendar.dayOfYear >= 365) {
    s.calendar.year += Math.floor(s.calendar.dayOfYear / 365);
    s.calendar.dayOfYear %= 365;
  }
  advanceDoom(s, minutes);
}

export function advanceDoom(s: GameState, minutes: number) {
  if (!s.calamity.started) return;
  syncMode(s);
  s.calamity.progress = Math.min(100, s.calamity.progress +
    (minutes / MINUTES_PER_DAY) * s.calamity.paceMultiplier);
}

export function ageStage(ageYears: number): 'birth' | 'childhood' | 'academy' | 'adult' {
  if (ageYears < 6) return 'birth';
  if (ageYears < 13) return 'childhood';
  if (ageYears < 18) return 'academy';
  return 'adult';
}

export function ensureItemInstances(s: GameState) {
  s.player.itemInstances ??= [];
  const seen = new Set(s.player.itemInstances.map(x => x.instanceId));
  for (const stack of s.player.inventory) {
    if (!stack?.id || seen.has(`${stack.id}:${stack.qty}`)) continue;
    const def = ITEM[stack.id];
    if (!def) continue;
    const instanceId = `item-${s.nextId++}-${stack.id}`;
    s.player.itemInstances.push({
      instanceId,
      itemId: stack.id,
      qty: stack.qty,
      provenance: 'migrated-v2',
      acquiredAt: s.day,
      uniqueScope: def.rarity === 'legendary' ? 'life' : undefined,
    });
    seen.add(instanceId);
  }
}
