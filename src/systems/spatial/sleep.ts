/**
 * Sleeping (calendar phase A). A bed in a facility offers `sleep`: you go to bed in the evening and wake at 06:00, never less than six
 * hours later. Recovery is partial on purpose so healing items, medicine and healing magic keep their value; the numbers are initial and
 * live in SLEEP (documented in docs/SLEEP_AND_RECOVERY.md for review). Registered here, hidden from the menu and the bots unless a bed is in front of the hero.
 * Adds no saved state: the hour comes from the clock.
 */
import { all, applyEffects, calendar, find, HOUR, minutesUntilHour, registerAction, registerActionOptions, resMax, type RunState } from '../../core';
import { hasMap, markAt, mapById } from './maps';
import { DIRS } from './types';

export const SLEEP = {
  /** you may go to bed from this hour until (not including) the wake hour */
  bedtimeFrom: 18, wakeHour: 6, minHours: 6,
  /** shares of the maximum restored by a night in a proper bed */
  health: 0.6, sanity: 0.4, stamina: 1, mana: 1,
  /** each injury cuts health recovery by this much (never below the floor): rest alone does not cure what needs a physician */
  injuryPenalty: 0.25, healthFloor: 0.25,
  /** a common-room floor (the free alternative): every recovery is scaled by this. A balancing parameter, not a rule (owner: about half a proper bed) */
  floorQuality: 0.5,
  /** toxicity: a mild dose clears a little overnight; a severe one barely moves (its source decides the rest) */
  toxicityMildMax: 30, toxicityMildClears: 10, toxicitySevereClears: 3,
  /** corruption is never touched by sleep */
} as const;

export function sleepFacilityAhead(s: RunState) {
  const st = s.sys.spatial as { map?: string; x?: number; y?: number; facing?: keyof typeof DIRS } | undefined;
  if (!st || !hasMap(s.location) || !st.facing || st.x === undefined || st.y === undefined) return undefined;
  const m = st.map ? mapById(st.map) : undefined; if (!m || m.location !== s.location) return undefined;
  const d = DIRS[st.facing]; const mk = markAt(m, st.x + d.dx, st.y + d.dy);
  if (mk?.def.type !== 'facility') return undefined;
  const f = find('facility', mk.def.facility);
  // the Reeve may have put this hero's bed on the town (flag set by the townspeople's regard)
  return f && f.actions.includes('sleep') ? (s.flags['town:hollis'] && m.location === 'millbrook' ? { ...f, fee: 0 } : f) : undefined;
}

export const sleepMinutes = (s: RunState) => Math.max(minutesUntilHour(s, SLEEP.wakeHour), SLEEP.minHours * HOUR);
const canSleepNow = (s: RunState) => { const h = calendar(s).hour; return h >= SLEEP.bedtimeFrom || h < SLEEP.wakeHour; };

/** The recovery itself, separate so tests and the doc can pin it. `quality` scales every recovery (1 = bed, floorQuality = common-room floor). */
export function applySleepRecovery(s: RunState, quality: number) {
  const gain = (id: string, share: number) => { const r = s.res[id]; if (r) r.cur = Math.min(resMax(s, id), r.cur + Math.round(resMax(s, id) * share * quality)); };
  const healthShare = Math.max(SLEEP.healthFloor, SLEEP.health - SLEEP.injuryPenalty * s.injuries.length);
  gain('health', healthShare);
  gain('stamina', SLEEP.stamina); gain('sanity', SLEEP.sanity);
  for (const ps of all('powerSystem')) {
    if (ps.resource.id === 'mana') gain('mana', SLEEP.mana);
    else { const r = s.res[ps.resource.id]; if (r) r.cur = Math.min(resMax(s, ps.resource.id), r.cur + Math.round(ps.resource.regenOnRest * quality)); }
  }
  const tox = s.res.toxicity;
  if (tox && tox.cur > 0) tox.cur = Math.max(0, tox.cur - (tox.cur <= SLEEP.toxicityMildMax ? SLEEP.toxicityMildClears : SLEEP.toxicitySevereClears));
}

export function installSleep() {
  registerAction<{ tier?: 'room' | 'floor' }>({
    id: 'sleep', name: 'Sleep', category: 'self', slots: 0,
    desc: 'Go to bed and sleep until morning. You wake at 06:00 at the earliest six hours from now, rested but not cured.',
    minutes: s => sleepMinutes(s),
    fatigueKey: 'sleep',
    available: (s, p) => {
      const f = sleepFacilityAhead(s);
      if (!f) return 'hidden';                                          // only with a bed in front of the hero: menu-only play and the bots never see it
      if (!canSleepNow(s)) return 'You are not tired enough to sleep until morning. A bench is a place to wait.';
      if (p?.tier !== 'room' && p?.tier !== 'floor') return 'Choose where to sleep';
      if (p.tier === 'room' && (f.fee ?? 0) > s.gold) return `A room costs ${f.fee} gold`;
      return true;
    },
    run: (s, p) => {
      const f = sleepFacilityAhead(s)!;
      const fee = p?.tier === 'room' ? f.fee ?? 0 : 0;
      if (fee > 0) applyEffects(s, [{ op: 'gold', amount: -fee }]);
      applySleepRecovery(s, p?.tier === 'floor' ? SLEEP.floorQuality : 1);
      return { ok: true, msg: p?.tier === 'floor' ? 'You sleep on the common-room floor and wake stiff.' : 'You sleep soundly and wake at dawn.' };
    },
  });
  registerActionOptions<{ tier: 'room' | 'floor' }>('sleep', s => {
    const fee = sleepFacilityAhead(s)?.fee ?? 0;
    return fee > 0
      ? [{ label: `Take a room (${fee} gold)`, params: { tier: 'room' }, hint: 'A proper bed: the full rest.' },
         { label: 'Sleep on the common-room floor (free)', params: { tier: 'floor' }, hint: 'Cold and noisy: a lighter rest.' }]
      : [{ label: 'Sleep until morning', params: { tier: 'room' } }];
  });
}
