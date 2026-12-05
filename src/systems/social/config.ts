/** Tunables for the social system (Phase 4 balances these). */
/** Expert thresholds per progress track (§14). Matched against core/progress track keys. */
export const EXPERT_RULES: { match: (key: string) => boolean; min: number; skill: (key: string) => string }[] = [
  { match: k => k.startsWith('school:'), min: 4, skill: k => k },
  { match: k => k === 'martial', min: 5, skill: () => 'martial' },
  { match: k => k === 'smith' || k === 'smithing', min: 4, skill: () => 'smith' },
  { match: k => k === 'alchemy', min: 4, skill: () => 'alchemy' },
  { match: k => k === 'tamer', min: 4, skill: () => 'tamer' },
];
/** Seasons a relation may go untouched before it starts to drift toward 0. */
export const NEGLECT_SEASONS = 4;
export const DECAY_POS = 2;
export const DECAY_NEG = 1;
/** Betrayal: only NPCs with loyalty below this are tempted. */
export const BETRAY_LOYALTY = 25;
export const BETRAY_MAX_P = 0.2;
export const STIPEND = 4;               // gold per direct apprentice per season
export const INSTITUTION_UPKEEP = 8;    // gold × location tier per season
export const COMPANION_UPKEEP = 3;      // gold per companion per season
export const MAX_COMPANIONS = 2;
export const SKILL_XP = (skill: number) => 20 * (skill + 1);
export const EXPERT_SKILL = 4;          // an apprentice at this skill may take apprentices of their own
export const FAMOUS_SKILL = 6;
export const LINEAGE_WIN_DEPTH = 3;
/** §3: "Found an academy or order whose lineage tree reaches 3 generations" — founding is required. */
export const LINEAGE_WIN_REQUIRES_FOUNDING = true;
export const TRANSIENT_TTL = 12;
export const DEBT_GRACE = 8;
