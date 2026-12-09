/**
 * Combat balance knobs (§3). Phase 4 tunes these numbers; nothing else in the resolver hard-codes balance.
 *
 * Calibration target: a level-appropriate fight (enemy.level ≈ heroLevel) is usually won but costs health,
 * stamina and option costs; an enemy TIER_LEVELS*2 levels above (two tiers) is usually lost.
 */

// ---------------------------------------------------------------- hero base stats (from attributes)
export const HERO_ATK_BASE = 2;
export const HERO_ATK_PER_MIGHT = 1;
export const HERO_ATK_PER_AGILITY = 0.5;
export const HERO_DEF_BASE = 1;
export const HERO_DEF_PER_MIGHT = 0.3;
export const HERO_DEF_PER_WILLPOWER = 0.3;
export const HERO_SPD_PER_AGILITY = 1;
export const HERO_SPD_PER_LUCK = 0.2;
export const HERO_CRIT_BASE = 0.05;
export const HERO_CRIT_PER_LUCK = 0.005;
export const CRIT_MULT = 1.5;
/** fighting while stamina is 0 */
export const EXHAUSTED_ATK_MULT = 0.8;

// ---------------------------------------------------------------- enemy scaling (guide for Phase 3 content)
/** Reference stats for an enemy of a given level. Content should stay within ±25% of these. */
export function enemyStatsForLevel(level: number) {
  return { hp: 14 + 12 * level, atk: 5 + 3 * level, def: 3 + 1.5 * level, spd: 6 + level };
}
/** Levels per tier. "Two tiers above" = 2 × TIER_LEVELS levels above the hero's combat level. */
export const TIER_LEVELS = 2;
/** Enemies get this much stronger per Ascension level. */
export const ASCENSION_ENEMY_MULT = 0.03;

// ---------------------------------------------------------------- resolution
export const MAX_ROUNDS = 20;
export const DAMAGE_VARIANCE = 0.3;           // ±15%
export const WEAK_MULT = 1.5;
export const RESIST_MULT = 0.6;
/** option kind effects, per point of (modified) power */
export const HEAL_PER_POWER = 1;
export const BUFF_ATK_PER_POWER = 0.4;
export const BUFF_DEF_PER_POWER = 0.2;
export const DEBUFF_ATK_PER_POWER = 0.3;
export const DEBUFF_DEF_PER_POWER = 0.4;
export const SHIELD_PER_POWER = 1;
export const UTILITY_ATK_PER_POWER = 0.2;
export const SUMMON_HP_PER_POWER = 3;
/** control: base success chance, adjusted by (power − 2×enemy level)/CONTROL_SPREAD */
export const CONTROL_BASE = 0.5;
export const CONTROL_SPREAD = 30;
export const CONTROL_MIN = 0.15;
export const CONTROL_MAX = 0.95;
/** tactics */
export const HEAL_BELOW_PCT = 0.45;
export const DEFEND_BELOW_PCT = 0.35;
export const AUTO_FLEE_BELOW_PCT = 0.25;
/** flee chance = FLEE_BASE + (heroSpd − enemySpd)/FLEE_SPD_SPREAD + power/50, clamped */
export const FLEE_BASE = 0.4;
export const FLEE_SPD_SPREAD = 20;
export const FLEE_MIN = 0.1;
export const FLEE_MAX = 0.95;
export const FLEE_DEADLY_MULT = 0.5;
/** allies */
export const ALLY_TARGET_SHARE = 0.4;         // chance the enemy targets an ally instead of the hero (if any stand)
export const ALLY_GUARD_INTERCEPT = 0.5;
export const ALLY_HEAL_PCT = 0.12;
export const ALLY_STUN_CHANCE = 0.1;

// ---------------------------------------------------------------- tactical plan
export const PLAN_BASE_PICKS = 2;
export const PLAN_MAX_PICKS = 4;
/** +1 pick per this many ranks in the hero's best progress track */
export const PLAN_RANKS_PER_PICK = 3;
/** Monte-Carlo samples for the win estimate (run on a forked RNG; never advances the run) */
export const ESTIMATE_SAMPLES = 60;

// ---------------------------------------------------------------- aftermath
export const STAMINA_PER_ROUND = 1;
export const STAMINA_MAX_DRAIN = 12;
export const SANITY_EVIL = 3;
export const CORRUPTION_DARK_USE = 2;
export const CORRUPTION_DARK_VS_EVIL = 2;    // extra when the enemy is evil
/** non-deadly defeat leaves you at this fraction of max health (at least 1) */
export const LOSS_HEALTH_PCT = 0.1;
export const INJURY_CHANCE_LOSS = 0.45;
export const INJURY_CHANCE_KO = 0.7;         // non-deadly loss where health actually hit 0
export const INJURY_CHANCE_CLOSE_WIN = 0.1;  // won with < 20% health
export const INJURY_CHANCE_DEADLY_SURVIVE = 0.8;
export const FAME_NAMED_BASE = 5;
export const FAME_NAMED_PER_LEVEL = 2;
/** non-permanent injuries heal on their own with this chance per season */
export const INJURY_SELF_HEAL_CHANCE = 0.25;
export const TREAT_INJURY_SLOTS = 2;

// ---------------------------------------------------------------- assassination & sworn allies
export const SWORN_ALLY_MIN_REL = 80;
/** chance a present Sworn Ally turns a deadly ambush into a survivable fight */
export const SWORN_SAVE_CHANCE = 0.5;
/** chance per season that a pending assassin contract (flag "assassin_contract") strikes */
export const ASSASSIN_STRIKE_CHANCE = 0.35;
