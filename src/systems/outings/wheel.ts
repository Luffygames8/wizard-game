/**
 * "The night the wheel ran backwards": a grown-up mystery across several outings. Something old lives in the millrace; how the hero comes at it depends on what
 * they can do (magic, arms, beasts, or plain asking), and how it ends stays. Nothing expires. Rules only; words in src/data/outings/wheel.content.ts.
 */
import { calendar, isOpeningLife, tracks, type RunState } from '../../core';
import type { OutingState, WheelPath } from './state';
import { isGrown } from './grown';
import { within } from './stories';
import type { Opportunity } from './types';

/** can this hero come at it this way? Asking around is open to anyone. */
export function canTake(s: RunState, path: WheelPath): boolean {
  if (path === 'town') return true;
  const has = (system: string) => Object.entries(tracks(s)).some(([key, t]) => (t.system === system || key === system) && (t.rank > 0 || system !== 'martial'));
  if (path === 'arcane') return s.hero.class === 'wizard' || has('magic');
  if (path === 'arms') return s.hero.class === 'swordsman' || has('martial');
  return s.hero.class === 'beast_tamer' || has('bond');
}

type Step = { spot: string; hours?: readonly [number, number]; place: string; there: string };
const NIGHT = [18, 4] as const, DAWN = [5, 9] as const;
export const WHEEL_MILL: Step = { spot: 'mill_wall', hours: NIGHT, place: 'Behind the mill', there: 'Watch the wheel after dark (from 18:00)' };
export const WHEEL_TRAIL: Record<WheelPath, readonly [Step, Step]> = {
  arcane: [{ spot: 'stone_west', place: 'The west road', there: 'Read the old stone for a ward-mark' }, { spot: 'orchard_wall', hours: NIGHT, place: 'Below the orchard', there: 'Follow the ward-line there after dark' }],
  arms: [{ spot: 'bridge_shallows', hours: NIGHT, place: 'The bridge', there: 'Stand watch at the bridge after dark' }, { spot: 'stone_north', place: 'The north road', there: 'Find where it came ashore' }],
  beast: [{ spot: 'heron_reeds', hours: DAWN, place: 'The far bank', there: 'Look for its track in the reeds at dawn (05:00 to 09:00)' }, { spot: 'bridge_shallows', hours: NIGHT, place: 'The bridge', there: 'Wait with it in the shallows after dark' }],
  town: [{ spot: 'stone_east', place: 'The far bank', there: 'Find the stone the town book names' }, { spot: 'willow_bank', place: 'Over the bridge', there: 'Sound the old race by the willow' }],
};
export const WHEEL_KEEPSAKE: Record<WheelPath, string> = { arcane: 'keepsake_ward_chalk', arms: 'keepsake_race_hook', beast: 'keepsake_keeper_scale', town: 'keepsake_town_page' };

/** Whether the mystery has reached this hero: grown, in a life where the town knows them. */
export const wheelOpen = (s: RunState) => isGrown(s) && (isOpeningLife(s) || !!s.sys.outings);

const step = (o: OutingState): Step | undefined => {
  const w = o.wheel;
  if (w.step === 1) return WHEEL_MILL;
  if ((w.step === 2 || w.step === 3) && w.path) return WHEEL_TRAIL[w.path][w.step - 2];
  return w.step === 4 ? WHEEL_MILL : undefined;
};

export function wheelAsk(s: RunState, o: OutingState, npc: string) {
  if (npc !== 'hl_miller_odo' || !wheelOpen(s)) return undefined;
  if (o.wheel.step === 0) return { id: 'wheel', label: 'Ask why he looks unslept', scene: 'ou_wheel_start' };
  return o.wheel.step === 5 && o.wheel.path ? { id: 'wheel', label: 'Tell him how it ended', scene: `ou_wheel_end_${o.wheel.end}` } : undefined;
}
export function wheelLook(s: RunState, o: OutingState, spot: string): string | undefined {
  if (!wheelOpen(s)) return undefined;
  const w = o.wheel;
  if (w.step === 6) return w.end === 'freed' && spot === 'bridge_shallows' && w.gift !== s.clock.turn ? 'ou_wheel_visit' : undefined;
  const at = step(o); if (!at || at.spot !== spot || (at.hours && !within(calendar(s).hour, ...at.hours))) return undefined;
  if (w.step === 1) return 'ou_wheel_night';
  return w.step === 4 ? `ou_wheel_last_${w.path}` : `ou_wheel_${w.path}_${w.step - 1}`;
}
export function wheelRow(s: RunState, o: OutingState): Omit<Opportunity, 'place'> | undefined {
  const w = o.wheel; if (!w.step || !wheelOpen(s)) return undefined;
  const at = step(o), gift = w.step === 6 && w.end === 'freed' && w.gift !== s.clock.turn;
  return { id: 'wheel', kind: 'mystery', title: 'The night the wheel ran backwards', reward: w.step === 6 ? (w.end === 'bound' ? 'Better pay on Odo’s rounds' : 'What the river leaves') : 'An answer, and something of it to keep',
    where: at ? at.place : w.step === 5 ? 'At his stall' : gift ? 'The bridge' : 'Done',
    state: w.step < 6 ? 'active' : gift ? 'open' : w.end === 'freed' ? 'waiting' : 'done',
    hint: at ? at.there : w.step === 5 ? 'Tell Odo how it ended' : w.end === 'bound' ? 'The wheel runs true' : gift ? 'Look in the shallows' : 'The river has its keeper again' };
}
