/**
 * What Millbrook holds for someone of sixteen or older: a later chapter of each townsperson's story, a find that depends on the hero's calling,
 * and town work that changes from season to season. Rules only; the words are in src/data/outings/grown.content.ts.
 * Chapters and finds pay once a life, work once a season, all on foot. Nothing expires.
 */
import { twisted } from './twist';
import { ageYears, calendar, COMING_OF_AGE, type RunState } from '../../core';
import type { OutingState, StoryKey } from './state';
import { STORIES, within } from './stories';

type Hours = readonly [number, number];
export interface Chapter { key: StoryKey; title: string; ask: string; spot: string; hours?: Hours; place: string; there: string }
export const CHAPTERS: readonly Chapter[] = [
  { key: 'odo', title: 'The second wheel', ask: 'Ask about the old footing', spot: 'bridge_shallows', place: 'Under the bridge', there: 'Look for the second wheel’s footing below the bridge' },
  { key: 'wren', title: 'The walk she owes', ask: 'Ask after the garden', spot: 'yarrow_meadow', hours: [5, 10], place: 'The south meadow', there: 'Walk the meadow in the early morning (05:00 to 10:00)' },
  { key: 'bramble', title: 'The young heron', ask: 'Ask after his old friend', spot: 'heron_reeds', hours: [5, 10], place: 'The far bank', there: 'Go to the reeds in the early morning (05:00 to 10:00)' },
  { key: 'hollis', title: 'The other side of the line', ask: 'Ask about the neighbour', spot: 'stone_west', place: 'The west road', there: 'Look at the old stone by the west road' },
];

/** One find per life, shaped by the calling held when it is first noticed; a hero with no calling has one too. */
export interface Find { key: string; calling: string; title: string; first: string; second: string; hours?: Hours; keepsake: string; places: readonly [string, string] }
export const FINDS: readonly Find[] = [
  { key: 'wizard', calling: 'wizard', title: 'The writing that moves', first: 'stone_east', second: 'carved_tree', hours: [18, 4], keepsake: 'keepsake_reading_lens', places: ['The stone beside the east road', 'The old tree, from evening on'] },
  { key: 'alchemist', calling: 'alchemist', title: 'The blue silt', first: 'tracks_bank', second: 'bridge_shallows', keepsake: 'keepsake_silt_gloves', places: ['The soft bank of the river', 'Under the bridge'] },
  { key: 'beast_tamer', calling: 'beast_tamer', title: 'The den under the green', first: 'tracks_green', second: 'hollow_log', hours: [18, 4], keepsake: 'keepsake_fox_cord', places: ['The soft edge of the green', 'The hollow log, from evening on'] },
  { key: 'swordsman', calling: 'swordsman', title: 'The practice posts', first: 'orchard_wall', second: 'sage_clearing', hours: [5, 10], keepsake: 'keepsake_wrist_wrap', places: ['The orchard wall', 'The clearing behind the inn, early morning'] },
  { key: 'blacksmith', calling: 'blacksmith', title: 'The millers’ iron', first: 'mill_wall', second: 'stone_north', keepsake: 'keepsake_forge_apron', places: ['Behind the mill', 'The stone by the north road'] },
  { key: 'none', calling: '', title: 'The walker’s mark', first: 'carved_tree', second: 'stone_north', keepsake: 'keepsake_walking_cord', places: ['The old tree', 'The stone by the north road'] },
];

/** Town work: six different errands, one a season, in turn. */
export interface Work { id: string; spot: string; hours?: Hours; place: string; there: string }
export const WORK: readonly Work[] = [
  { id: 'stone', spot: 'stone_north', place: 'The north road', there: 'Set the fallen marker straight' },
  { id: 'coop', spot: 'tracks_green', place: 'The green', there: 'Find what is getting at the hens' },
  { id: 'plank', spot: 'bridge_shallows', place: 'The bridge', there: 'Check the planks from underneath' },
  { id: 'sluice', spot: 'mill_wall', place: 'Behind the mill', there: 'Clear the mill sluice' },
  { id: 'sage', spot: 'sage_clearing', place: 'Behind the inn', there: 'Gather sweetening sage for the schoolroom' },
  { id: 'lamps', spot: 'orchard_wall', hours: [18, 4], place: 'Below the orchard', there: 'Walk the boundary lamps from evening on' },
];
export const WORK_PAY = 8, WORK_BONUS = 2;

export const isGrown = (s: RunState) => ageYears(s) >= COMING_OF_AGE;
export const chapterStage = (o: OutingState, key: StoryKey) => o.grown.ch[key] ?? 0;
export const findOf = (s: RunState, o: OutingState) => FINDS.find(f => (o.grown.find ? f.key === o.grown.find.key : f.calling === (s.hero.class ?? '')));
export const workNow = (o: OutingState) => WORK[o.grown.work.n % WORK.length];
export const npcOf = (key: StoryKey) => STORIES.find(t => t.key === key)!.npc;
const HOLLIS = 'hl_reeve_hollis';
const open = (s: RunState, hours?: Hours) => !hours || within(calendar(s).hour, ...hours);

/** Things to say to this person that only a grown hero has. */
export function grownAsks(s: RunState, o: OutingState, npc: string): { id: string; label: string; scene: string }[] {
  if (!isGrown(s)) return [];
  const out: { id: string; label: string; scene: string }[] = [];
  const c = CHAPTERS.find(x => npcOf(x.key) === npc);
  // the later chapter follows the childhood story, whenever that was finished
  if (c && o.story[c.key] === 3 && !(chapterStage(o, c.key) === 0 && s.flags[`outing:heard:new_${c.key}`])) {
    const at = chapterStage(o, c.key); const ending = String(s.flags[`outing:story:${c.key}`]);
    if (at === 0) out.push({ id: `chapter_${c.key}`, label: c.ask, scene: `ou_ch_${c.key}_${ending}` });
    if (at === 2) out.push({ id: `chapter_${c.key}`, label: 'Tell them what you found', scene: `ou_ch_${c.key}_end` });
  }
  if (npc === HOLLIS) {
    const w = o.grown.work;
    if (!w.stage && w.paid !== s.clock.turn) out.push({ id: 'work', label: 'Ask for town work', scene: `ou_work_${workNow(o).id}` });
    if (w.stage === 2) out.push({ id: 'work_report', label: 'Report the work done', scene: 'ou_work_done' });
  }
  return out;
}

/** An errand the hero has taken on (a chapter or town work) waiting at this spot, right now. */
export function errandLook(s: RunState, o: OutingState, spot: string): string | undefined {
  if (!isGrown(s)) return undefined;
  const c = CHAPTERS.find(x => x.spot === spot && chapterStage(o, x.key) === 1 && open(s, x.hours));
  if (c) return `ou_ch_${c.key}_there`;
  const w = workNow(o);
  return o.grown.work.stage === 1 && w.spot === spot && open(s, w.hours) ? twisted(s, `work_${w.id}`, `ou_work_${w.id}_there`) : undefined;
}
/** The calling's find is noticed once the hero has walked the town as a grown person (one piece of town work done), or if there is no Reeve to give any. */
export const findOpen = (s: RunState, o: OutingState) => !!o.grown.find || o.grown.work.n >= 1 || !s.npcs[HOLLIS]?.alive || s.npcs[HOLLIS].location !== 'millbrook';
export function findLook(s: RunState, o: OutingState, spot: string): string | undefined {
  if (!isGrown(s) || !findOpen(s, o)) return undefined;
  const f = findOf(s, o);
  if (!f || o.grown.find?.done) return undefined;
  if (!o.grown.find && f.first === spot) return `ou_find_${f.key}_1`;
  return o.grown.find && f.second === spot && open(s, f.hours) ? `ou_find_${f.key}_2` : undefined;
}
