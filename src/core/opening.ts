/**
 * Opening-test lives (`?opening=1`): the one place that says what a ten-year-old of such a life may do beyond the ordinary childhood actions. Read by the childhood mode.
 * The `opening:life` flag is set at creation, so every opening save (including ones made before an action was added here) gets the same permissions.
 */
import type { RunState } from './state';
import { COMING_OF_AGE } from './run';

export const OPENING_ACTIONS: ReadonlySet<string> = new Set(['sleep', 'spatial_wait', 'merchant_buy', 'sell_to_merchant', 'spatial_talk', 'opening_wait_awakening', 'opening_go_home']);
export const isOpeningLife = (s: RunState) => !!s.flags['opening:life'];
export const openingAllows = (s: RunState, actionId: string) => isOpeningLife(s) && OPENING_ACTIONS.has(actionId);
/**
 * A dependent child of an opening life: the household pays routine living expenses until adulthood. Household money itself is never shown or handed to the child.
 * `seasonsAgo` asks about an earlier season: a season boundary settles the season that just ENDED, and `ageSeasons` has already been advanced when the hooks run.
 */
export const householdSupports = (s: RunState, seasonsAgo = 0) => isOpeningLife(s) && Math.floor((s.hero.ageSeasons - seasonsAgo) / 4) < COMING_OF_AGE;
