/**
 * The three ages are SEPARATE constants and none is derived from another (P1 spec, section 1): the year-end awakening, the adult game (coming of age) and who may
 * succeed. `ADULT_AGE` and `SUCCESSION_MIN_AGE` equal today's value (16) so existing behaviour is unchanged; the owner can move them independently.
 */
import { COMING_OF_AGE, DAY, HOUR, SEASON_MINUTES, SLOT_MINUTES, SUCCESSION_MIN_AGE as CORE_SUCCESSION_MIN_AGE } from '../../core';

/** Everyone who turned this age during the year awakens on its final night (a cohort rule, not an age check at the moment of the hook). */
export const AWAKENING_AGE = 10;
/** Adulthood: the adult game and the choice of a calling. Today's value, unchanged. */
export const ADULT_AGE = COMING_OF_AGE;
/** Who may be named a successor. Today's behaviour (16), configurable separately. */
export const SUCCESSION_MIN_AGE = CORE_SUCCESSION_MIN_AGE;

/** The ceremony begins at 18:00 on the last day of winter (day 90 of 90); the awakening resolves at the midnight year boundary. */
export const CEREMONY_START_HOUR = 18;
export const CEREMONY_START_MINUTE_OF_LAST_SLOT = SLOT_MINUTES - DAY + CEREMONY_START_HOUR * HOUR;
/** A year is four seasons (turns). */
export const TURNS_PER_YEAR = 4;
export { SEASON_MINUTES };

/** The place of the ceremony: a paving tile (or within this many tiles of one) on an outdoor map of this location. */
export const CEREMONY_SITE = { location: 'millbrook', tileKind: 'paving', reach: 2 } as const;

/** Cohort peers generated for an opening life (named, deterministic), besides the hero. */
export const OPENING_PEERS = 4;
/** Provisional allowance in gold by household social class 0-5 (OPEN: owner to confirm). Zero personal money stays viable (classes 0 and 1 get none). */
export const ALLOWANCE_BY_CLASS = [0, 0, 1, 2, 4, 6] as const;
