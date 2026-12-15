import type { RunState } from '../../core';

/**
 * Graduation rank (roadmap §6.9): credits beyond the requirement, less years repeated and misconduct strikes, plus a
 * faculty mentor's word. It changes later opportunities: guild entry fees, contract pay and mentors' fees (see
 * GRAD_RANK_EFFECTS and its users in guilds, contracts and magic).
 */
export type GradRank = 'pass' | 'merit' | 'honours';
export function graduationRank(e: { credits: number; heldBack?: number; strikes: number; mentor?: string }, required: number): GradRank {
  const score = (e.credits - required) / Math.max(1, required) - 0.3 * (e.heldBack ?? 0) - 0.15 * e.strikes + (e.mentor ? 0.1 : 0);
  return score >= 0.3 && !e.heldBack ? 'honours' : score >= 0.1 ? 'merit' : 'pass';
}
/** What a graduation rank changes afterwards: guild entry fee, contract pay, mentor fees (multipliers). */
export const GRAD_RANK_EFFECTS: Record<GradRank, { guildFee: number; pay: number; mentorFee: number }> = {
  pass: { guildFee: 0.75, pay: 1, mentorFee: 1 },
  merit: { guildFee: 0.6, pay: 1.08, mentorFee: 0.9 },
  honours: { guildFee: 0.5, pay: 1.15, mentorFee: 0.75 },
};
export const gradEffects = (s: RunState) => (typeof s.flags.graduation_rank === 'string' ? GRAD_RANK_EFFECTS[s.flags.graduation_rank as GradRank] : s.flags.graduated ? GRAD_RANK_EFFECTS.pass : undefined);

