/**
 * Cross-training (§2.2). Any class may train a non-primary power system through play, but only up to a low cap:
 *   cap = class.crossTrainCaps[system] ?? powerSystem.crossTrainCap, + track.capBonus   (core/progress.ts rankCap)
 * Raising the cap needs a rare event or feat: the `crossTrain` effect adds to the cap of every track of that system
 * (present and future). For magic, non-wizard classes are also limited to ONE Tier 1 school (crossLimits.magic,
 * read by the magic system); each crossTrain on magic also allows one more school and one higher tier.
 */
import { find, tracks, type RunState } from '../../core';
import { cs } from './state';
import { roleOf } from './tracks';

export const CROSS_MAGIC_DEFAULT = { maxSchools: 1, maxTier: 1 };

/** Run start: set magic cross-training limits for classes whose primary/secondary isn't magic. */
export function initCrossLimits(s: RunState) {
  const st = cs(s);
  st.crossLimits.magic = roleOf(s, 'magic') === 'cross' ? { ...CROSS_MAGIC_DEFAULT } : null;
}

/** Push crossBonus into each matching track's capBonus (idempotent; also catches tracks opened later). */
export function syncCrossBonus(s: RunState) {
  const st = cs(s);
  for (const [key, t] of Object.entries(tracks(s))) {
    const want = st.crossBonus[t.system] ?? 0;
    const have = st.crossApplied[key] ?? 0;
    if (want !== have) { t.capBonus += want - have; st.crossApplied[key] = want; }
  }
}

export function raiseCrossTrain(s: RunState, system: string, amount: number) {
  const st = cs(s);
  st.crossBonus[system] = (st.crossBonus[system] ?? 0) + amount;
  if (system === 'magic' && st.crossLimits.magic) {
    st.crossLimits.magic.maxSchools += amount;
    st.crossLimits.magic.maxTier = Math.min(5, st.crossLimits.magic.maxTier + amount);
  }
  syncCrossBonus(s);
}

/** Cap (max rank index) a cross-trained system would have right now for this hero, before per-track bonuses. */
export function crossTrainCap(s: RunState, system: string): number {
  const ps = find('powerSystem', system);
  const top = (ps?.ranks.length ?? 2) - 1;
  if (roleOf(s, system) !== 'cross') return top;
  const cls = find('class', s.hero.class);
  return Math.min(top, (cls?.crossTrainCaps[system] ?? ps?.crossTrainCap ?? top) + (cs(s).crossBonus[system] ?? 0));
}

export interface CrossTrainView { system: string; name: string; role: ReturnType<typeof roleOf>; cap: number; capName: string; top: number }
/** For the UI: what each power system can reach for this hero. */
export function crossTrainView(s: RunState): CrossTrainView[] {
  return ['magic', 'martial', 'style', 'alchemy', 'smithing', 'bond', 'faith'].map(id => find('powerSystem', id)).filter(Boolean).map(ps => {
    const cap = crossTrainCap(s, ps!.id);
    return { system: ps!.id, name: ps!.name, role: roleOf(s, ps!.id), cap, capName: ps!.ranks[cap], top: ps!.ranks.length - 1 };
  });
}
