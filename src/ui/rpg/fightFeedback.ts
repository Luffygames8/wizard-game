/** How a round reads at a glance. Presentation only: the engine's log and figures are shown, never recomputed. */
export type Tone = 'dealt' | 'taken' | 'heal' | 'warn' | 'plain';

/** Which side a log line favours, from the names the engine writes into it. */
export function lineTone(line: string, hero: string, foe: string, beast?: string): Tone {
  const ours = (n: string) => n === hero || (!!beast && n === beast);
  if (/ recovers | takes back | is shielded for /.test(line)) return 'heal';
  if (/staggered|gathering|cuts you off|You fall|cannot|misses|too late/.test(line)) return 'warn';
  const hit = /^(.+?): .+ hits (.+?) for \d+/.exec(line);
  if (hit) return ours(hit[1]) ? 'dealt' : 'taken';
  const back = /^(.+?) answers and strikes back/.exec(line);
  if (back) return ours(back[1]) ? 'dealt' : 'taken';
  return 'plain';
}

/** How many lines at the end of `now` were not on screen before (the view keeps only the last few, so match the overlap). */
export function newLines(before: string[] | undefined, now: string[]): number {
  if (!before) return 0;
  for (let k = Math.min(before.length, now.length); k > 0; k--) {
    if (before.slice(-k).every((l, i) => l === now[i])) return now.length - k;
  }
  return now.length;
}
