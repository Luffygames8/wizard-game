/**
 * The townspeople's own stories: ask, go and see, come back. Rules only; the words are in src/data/outings/stories.content.ts.
 * One per life each, never drawn, never expiring, and reachable only on foot, so no amount of passing time produces one.
 */
import { calendar, type RunState } from '../../core';
import { read, type OutingState, type StoryKey } from './state';

export interface Story {
  key: StoryKey; npc: string; title: string; keepsake: string; ask: string;
  /** the second scene: the spot, and the hours it happens (from, to; may run past midnight) */
  spot: string; hours?: readonly [number, number];
  unlocked: (o: OutingState) => boolean;
  /** the middle step: what to do, and where that is */
  there: string; place: string;
}
export const STORIES: readonly Story[] = [
  { key: 'odo', npc: 'hl_miller_odo', title: 'The wheel’s bad tooth', keepsake: 'keepsake_millers_weight', ask: 'Ask about the knocking', spot: 'mill_wall', place: 'Behind the mill', there: 'Look at the wheel from the mill wall', unlocked: o => o.round.n >= 1 },
  { key: 'wren', npc: 'hl_herbalist_wren', title: 'The night flower', keepsake: 'keepsake_gathering_gloves', ask: 'Ask what she is watching for', spot: 'willow_bank', hours: [18, 4], place: 'Over the bridge', there: 'Visit the willow from evening (18:00) on', unlocked: o => o.basket.n >= 1 },
  { key: 'bramble', npc: 'hl_tamer_bramble', title: 'The old grey one', keepsake: 'keepsake_goat_bell', ask: 'Sit with him', spot: 'heron_reeds', hours: [5, 9], place: 'The far bank', there: 'Sit by the reeds at dawn (05:00 to 09:00)', unlocked: o => o.wander.stage === 3 },
  { key: 'hollis', npc: 'hl_reeve_hollis', title: 'The missing boundary', keepsake: 'keepsake_reeves_cloak', ask: 'Ask if the town needs eyes', spot: 'orchard_wall', hours: [18, 4], place: 'Below the orchard', there: 'Stand by the orchard wall from evening (18:00) on', unlocked: o => o.round.n + o.basket.n >= 2 },
];
export const ENDINGS: Record<StoryKey, readonly string[]> = { odo: ['stay', 'tell'], wren: ['walk', 'leave'], bramble: ['help', 'watch'], hollis: ['honest', 'asked'] };
export const within = (hour: number, from: number, to: number) => (from <= to ? hour >= from && hour < to : hour >= from || hour < to);
export const stage = (o: OutingState, key: StoryKey) => o.story[key] ?? 0;

/** The person's next story line, if it is their turn to speak. */
export function storyAsk(o: OutingState, npc: string): { id: string; label: string; scene: string } | undefined {
  const t = STORIES.find(x => x.npc === npc); if (!t) return undefined;
  const at = stage(o, t.key);
  if (at === 0 && t.unlocked(o)) return { id: `story_${t.key}`, label: t.ask, scene: `ou_${t.key}_1` };
  return at === 2 ? { id: `story_${t.key}`, label: 'Tell them what you found', scene: `ou_${t.key}_3` } : undefined;
}
/** The story scene waiting at this spot, right now. */
export function storyLook(s: RunState, spot: string): string | undefined {
  const o = read(s);
  const t = STORIES.find(x => x.spot === spot && stage(o, x.key) === 1 && (!x.hours || within(calendar(s).hour, ...x.hours)));
  return t && `ou_${t.key}_2`;
}
