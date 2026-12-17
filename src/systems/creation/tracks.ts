/**
 * Primary progress tracks and the player-facing progress view.
 * Track keys (fixed conventions): 'school:<id>' (magic, opened by B's learnSchool), 'martial', 'style:<id>' (C),
 * 'alchemy', 'smithing', 'tamer' (bond system), 'faith:<deity>'.
 */
import { all, find, openTrack, rankCap, tracks, xpToNext, isPrimary, type RunState } from '../../core';

/** power system id -> the single track key that system uses (systems not listed are per-school/style/deity). */
export const SYSTEM_TRACK: Record<string, string> = { martial: 'martial', alchemy: 'alchemy', smithing: 'smithing', bond: 'tamer' };

/** Run start: open the class's primary track at rank 1 (and any single-track secondary system at rank 1 too). */
export function openClassTracks(s: RunState) {
  const cls = find('class', s.hero.class);
  if (!cls) return;
  for (const sysId of [cls.powerSystem, ...cls.secondary]) {
    const key = SYSTEM_TRACK[sysId];
    if (!key || !find('powerSystem', sysId)) continue;
    const t = openTrack(s, key, sysId, { rank: 1 });
    if (t.rank < 1) { t.rank = 1; t.xp = 0; }
  }
}

export type TrackRole = 'primary' | 'secondary' | 'cross';
export function roleOf(s: RunState, system: string): TrackRole {
  const cls = find('class', s.hero.class);
  if (!cls || cls.powerSystem === system) return 'primary';
  return cls.secondary.includes(system) ? 'secondary' : isPrimary(s, system) ? 'secondary' : 'cross';
}

export interface TrackView {
  key: string; system: string; systemName: string; role: TrackRole;
  rank: number; rankName: string; xp: number; need: number; cap: number; capName: string; top: number; ready: boolean;
}
/** Everything the UI shows on the Progress screen, primary first. */
export function progressView(s: RunState): TrackView[] {
  const order: Record<TrackRole, number> = { primary: 0, secondary: 1, cross: 2 };
  return Object.entries(tracks(s)).map(([key, t]) => {
    const ps = find('powerSystem', t.system);
    const cap = rankCap(s, t);
    return {
      key, system: t.system, systemName: ps?.name ?? t.system, role: roleOf(s, t.system), rank: t.rank,
      rankName: ps?.ranks[t.rank] ?? `${t.rank}`, xp: t.xp, need: xpToNext(s, t), cap, capName: ps?.ranks[cap] ?? `${cap}`,
      top: (ps?.ranks.length ?? 1) - 1, ready: t.ready,
    };
  }).sort((a, b) => order[a.role] - order[b.role] || a.key.localeCompare(b.key));
}

/** The class's power resource id (mana / vigor / focus / heat / bond / devotion). */
export function classResource(classId: string): string | undefined {
  const cls = find('class', classId);
  return cls ? find('powerSystem', cls.powerSystem)?.resource.id : undefined;
}
export const powerSystems = () => all('powerSystem');
