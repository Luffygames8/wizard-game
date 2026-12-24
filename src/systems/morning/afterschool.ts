/**
 * S1 "After school" (opening-test lives only; docs/S1_SPEC.md): where the curious and the cheery classmate are in the afternoon, and which scene talking to them opens.
 * Both are pure readings of saved state. Rewards live in the childhood system, behind the `childActivity` effect.
 */
import { ageYears, calendar, COMING_OF_AGE, DAY, isOpeningLife, registerLookProvider, totalMinutes, type RunState } from '../../core';
import { awakeningState } from '../awakening';

export const AFTERNOON_HOURS = [14, 19] as const;
/** The voices who have an afternoon of their own, with where they stand (and a neighbouring tile if the hero is on it). */
export const AFTERNOON_SPOTS = { curious: [[13, 18], [14, 18]], cheery: [[8, 12], [7, 12]] } as const;
export type AfternoonVoice = keyof typeof AFTERNOON_SPOTS;
const ACTIVITIES: Record<AfternoonVoice, string[]> = { curious: ['wheel', 'stone'], cheery: ['game', 'tale'] };

export const isChildTime = (s: RunState) => !s.hero.class && ageYears(s) < COMING_OF_AGE;
export const isAfternoon = (s: RunState) => { const h = calendar(s).hour; return h >= AFTERNOON_HOURS[0] && h < AFTERNOON_HOURS[1] && isChildTime(s); };

/**
 * The afternoon scene for this voice, or `base` (whatever talking would open anyway). A question about the awakening that has not been asked yet comes first;
 * once asked and left open it does not stop the two of you doing things, and the offer carries a way back to it.
 */
export function afternoonScene(s: RunState, npcId: string, voice: string | undefined, base: string | undefined): string | undefined {
  if (!isAfternoon(s) || (voice !== 'curious' && voice !== 'cheery')) return base;
  if (base?.startsWith('m_peer_ask') && s.flags['morning:asked'] !== npcId) return base;
  const found = s.flags['after:stone'];
  if (voice === 'curious' && found && found !== 'asked') return `as_stone_report_${found}`;
  const today = Math.floor(totalMinutes(s) / DAY);
  for (const a of ACTIVITIES[voice]) {
    const done = s.flags[`after:tell:${a}`];
    if (typeof done === 'number' && done < today) return `as_ack_${a}_${s.flags[`after:mem:${a}`]}`;
  }
  return base?.startsWith('m_peer_ask') ? `as_offer_${voice}_${base}` : `as_offer_${voice}`;
}

export function installAfternoons() {
  // the stone is only worth a closer look while someone has asked: otherwise it reads like any other thing on the map
  registerLookProvider('afterschool', (s, spot) => (spot === 'marked_stone' && isOpeningLife(s) && awakeningState(s) && isChildTime(s) && s.flags['after:stone'] === 'asked' ? 'as_look_stone' : undefined));
}
