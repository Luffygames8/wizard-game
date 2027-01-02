/**
 * Finds that training opens (words in data/outings/eye.table.ts). New Life, grown. Each find needs the trail's rank (1, then 2, then 3) and the find
 * before. Kept in `outing:heard:eye_*`, so a successor learns them afresh. Nothing expires and nothing is drawn by chance.
 */
import { ageYears, COMING_OF_AGE, isOpeningLife, tracks, type RunState } from '../../core';
import { TRAILS, type Discipline, type Trail } from '../../data/outings/eye.table';
import type { Opportunity } from './types';

export const eyeFlag = (key: Discipline, n: number) => `outing:heard:eye_${key}_${n}`;
const may = (s: RunState) => isOpeningLife(s) && ageYears(s) >= COMING_OF_AGE;
const rank = (s: RunState, key: Discipline) => Math.max(0, ...Object.entries(tracks(s)).filter(([k, t]) => t.system === key || k === key).map(([, t]) => t.rank));
/** the next find on this trail, if the hero can see it now */
function next(s: RunState, t: Trail) {
  const n = [1, 2, 3].find(i => !s.flags[eyeFlag(t.key, i)]);
  return n && rank(s, t.key) >= n ? { t, n, find: t.finds[n - 1] } : undefined;
}
const open = (s: RunState) => (may(s) ? TRAILS.flatMap(t => next(s, t) ?? []) : []);

export const eyeLook = (s: RunState, spot: string) => { const f = open(s).find(x => x.find.spot === spot); return f && `ou_eye_${f.t.key}_${f.n}`; };

const ROAD = new Set(['mile_two', 'stream_ford', 'waystation']);
const WHERE: Record<string, string> = { marked_stone: 'the old ward ring', carved_tree: 'the old beech', stone_east: 'the leaning stone', mile_two: 'the second milestone', stream_ford: 'the ford on the east road',
  stone_north: 'the north stone', willow_bank: 'the willow over the river', heron_reeds: 'the heron’s reeds', hollow_log: 'the hollow log', mill_wall: 'behind the mill', bridge_shallows: 'under the bridge',
  waystation: 'the waystation', sage_clearing: 'the sage behind the inn', yarrow_meadow: 'the south meadow', orchard_wall: 'below the orchard' };

/** a nudge only when there is something the hero can now see; it names the place, not the find */
export function eyeRow(s: RunState): Omit<Opportunity, 'place' | 'person'> | undefined {
  const list = open(s), f = list[0]; if (!f) return undefined;
  const spot = f.find.spot;
  return { id: 'eye', kind: 'mystery', title: 'Your training notices something', reward: f.t.name, where: WHERE[spot], state: 'open',
    hint: list.length > 1 ? `Something ${WHERE[spot]}, and elsewhere` : `Something ${WHERE[spot]}`,
    ...(s.location === 'millbrook' ? { lead: `Look again at ${WHERE[spot]}`, at: { map: ROAD.has(spot) ? 'millbrook_road' : 'millbrook', mark: spot } } : {}) };
}

export interface EyeKit { find: (n: 1 | 2 | 3, key: Discipline, who: string) => void }
export function eyeStep(s: RunState, key: string, pick: string | undefined, kit: EyeKit) {
  const t = TRAILS.find(x => x.key === key); if (!t || !may(s)) return;
  const due = next(s, t); if (!due || String(due.n) !== pick) return;
  s.flags[eyeFlag(t.key, due.n)] = true; kit.find(due.n as 1 | 2 | 3, t.key, t.who);
}
