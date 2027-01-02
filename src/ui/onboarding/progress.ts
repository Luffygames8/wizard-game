/** How far each discipline has got, and what an activity just moved. Read from the engine's own track view; decides nothing. */
import { find, type RunState } from '../../core';
import { character } from '../../core/character';
import { progressView, type TrackView } from '../../systems/creation/tracks';
import { schoolName } from '../../systems/magic';

const title = (id: string) => id.replace(/_/g, ' ').replace(/^./, c => c.toUpperCase());
export const disciplineName = (key: string): string => key.startsWith('school:') ? `${schoolName(key.slice(7))} magic`
  : key.startsWith('style:') ? `${(find('martialStyle', key.slice(6)) as { name?: string } | undefined)?.name ?? title(key.slice(6))} style`
    : find('powerSystem', key)?.name ?? title(key);

/** "34 of 90 toward Adept"; a waiting or final rank says so instead. */
export function toNext(t: TrackView): string {
  if (t.ready) return 'Ready for a breakthrough';
  if (t.rank >= t.top) return 'At the highest rank';
  if (t.rank >= t.cap) return `As far as you can go for now (${t.capName})`;
  const next = find('powerSystem', t.system)?.ranks[t.rank + 1] ?? `rank ${t.rank + 1}`;
  return `${Math.floor(t.xp)} of ${Math.ceil(t.need)} toward ${next}`;
}
export const share = (t: TrackView) => (t.ready || t.rank >= t.top || t.need <= 0 ? 1 : Math.max(0, Math.min(1, t.xp / t.need)));

export interface ProgressSnap { level: number; tracks: Record<string, { rank: number; xp: number; ready: boolean }> }
const view = (s: RunState) => { try { return progressView(s); } catch { return []; } };
export function progressSnap(s: RunState): ProgressSnap {
  return { level: character(s).level, tracks: Object.fromEntries(view(s).map(t => [t.key, { rank: t.rank, xp: t.xp, ready: t.ready }])) };
}
/** At most two lines about what moved since `before`: new ranks first, then the discipline that gained most. */
export function progressLines(before: ProgressSnap, s: RunState): string[] {
  const out: string[] = [];
  const level = character(s).level;
  if (level > before.level) out.push(`You are now level ${level}.`);
  const moved = view(s).map(t => ({ t, was: before.tracks[t.key] })).filter(({ t, was }) => t.rank > (was?.rank ?? 0) || (t.ready && !was?.ready) || t.xp > (was?.xp ?? 0))
    .sort((a, b) => Number(b.t.rank > (b.was?.rank ?? 0)) - Number(a.t.rank > (a.was?.rank ?? 0)) || (b.t.xp - (b.was?.xp ?? 0)) - (a.t.xp - (a.was?.xp ?? 0)));
  const top = moved[0];
  if (top) {
    const name = disciplineName(top.t.key);
    out.push(top.was && top.t.rank > top.was.rank ? `${name}: you are now ${top.t.rankName}.` : `${name}: ${toNext(top.t).replace(/^./, c => c.toLowerCase())}.`);
  }
  return out.slice(0, 2);
}
