/** Private run state for the institutions system (academies §10, guilds §16, contracts §17). Plain JSON only. */
import { find, getMeter, addMeter, sys, type RunState } from '../../core';

export const SYS = 'institutions';

export interface Enrollment {
  id: string;
  /** v13: which division of the institution; only the academy exists today */
  division?: string;
  credits: number;
  status: 'good' | 'probation';
  /** misconduct / failure strikes; 2 = expulsion */
  strikes: number;
  /** course exams passed while on probation (2 clears probation) */
  probationPasses: number;
  /** course id -> times taken */
  taken: Record<string, number>;
  /** course ids passed (credits are awarded once per course) */
  passed: string[];
  /** consecutive failed course exams */
  fails: number;
  capstone: boolean;
  clubs: string[];
  scholarship: number;
  enrolledTurn: number;
  /** academic year 1..4 (roadmap Phase 4); missing on older saves, derived from credits on first access */
  year?: number;
  /** turn the current academic year began (moved forward while on leave) */
  yearStart?: number;
  /** approved leave of absence until this turn */
  leaveUntil?: number;
  /** faculty mentor (NPC id) */
  mentor?: string;
  /** exam preparation from lectures, spent on the next course exam */
  prep?: number;
  /** term seasons missed without leave */
  absences?: number;
  /** years repeated */
  heldBack?: number;
  /** S13: the door a place was offered through */
  door?: string;
}
export interface FacultyMember { npc: string; position: string; specialty: string; research: number; teaching: number }
export interface GuildMembership {
  id: string;
  /** progress toward the next promotion (guildRep op, guild contracts) */
  progress: number;
  /** guild contracts completed at the current rank */
  contracts: number;
  /** consecutive seasons of unpaid dues */
  unpaid: number;
  joinedTurn: number;
  leader: boolean;
  /** rank a promotion trial event is running for (set while the trial event is pending) */
  trialFor?: number;
  lastTrialTurn?: number;
  /** reputation with the organisation's officials (roadmap Phase 5), -100..100 */
  officials?: number;
  /** special assignments completed */
  assignments?: number;
  lastAssignmentTurn?: number;
  /** last turn of service (guild contract or assignment), for obligations */
  lastServiceTurn?: number;
  /** adventuring party: NPC ids */
  party?: string[];
}
/** Another adventurer of the guild: a rival or a possible party member. Ranks follow the guild's scale. */
export interface Peer { npc: string; guild: string; rank: number; progress: number; skill: number; rival: boolean; party?: boolean }
export interface ActiveContract { id: string; assignments: Record<string, string>; acceptedTurn: number; deadline: number }
export interface InstState {
  academy?: Enrollment;
  /** academy id -> legacy scholarship fraction, no longer used (kept for the v13 downgrade) granted on admission (not yet enrolled) */
  admitted: Record<string, number>;
  /** academy id -> turn of rejection (retry after REAPPLY_COOLDOWN seasons) */
  rejected: Record<string, number>;
  graduated: string[];
  /** v13: what each graduation qualifies the holder as; absent until the first one */
  qualifications?: { academy: string; division: string; rank: string; turn?: number }[];
  /** what was passed at a place that was left, by academy */
  records?: Record<string, { credits: number; passed: string[] }>;
  /** S11 recruitment: offers of a place, the last sitting they were judged on, and where home is while away. All lazy. */
  letters?: { academy: string; turn: number; until: number; door?: string }[];
  judged?: number;
  /** S12: applications, what academies have seen, and past intakes (intake.ts). Lazy. */
  recruiting?: import('./intake').Recruiting;
  home?: string;
  expelled: string[];
  dropouts: string[];
  guild?: GuildMembership;
  /** guild id -> turn expelled */
  guildExpelled: Record<string, number>;
  war?: { guild: string; enemy: string; until: number };
  /** contract boards per location, refreshed each season */
  boards: Record<string, { turn: number; ids: string[] }>;
  /** contracts done (removed from the board) this season: location -> ids */
  doneThisSeason: string[];
  /** offered via offerContract: id -> expiry turn */
  offers: Record<string, number>;
  active?: ActiveContract;
  /** contract type -> turns it was completed (anti-grind) */
  history: Record<string, number[]>;
  /** adventurers of the guild you know (rivals, hall-mates, party members) */
  peers?: Peer[];
}
export const st = (s: RunState) => sys<InstState>(s, SYS, () => ({
  admitted: {}, rejected: {}, graduated: [], expelled: [], dropouts: [], guildExpelled: {}, boards: {}, doneThisSeason: [], offers: {}, history: {},
}));

/** Change a meter only if that meter exists in content (tests and partial content may lack some). */
export function meter(s: RunState, id: string, amount: number, key?: string): number {
  if (!find('meter', id) || !amount) return 0;
  return addMeter(s, id, amount, key);
}
export function meterVal(s: RunState, id: string, key?: string): number {
  return find('meter', id) ? getMeter(s, id, key) : 0;
}
