/** Things to do on foot around Millbrook. Private state lives in `s.sys.outings` (additive, lazily created: no save bump). */
import type { RunState } from '../../core';
import type { Opportunity } from './types';

export type { Opportunity, OpportunityState } from './types';

/** Everything the hero knows of. Pure: never changes the run. */
export function opportunities(_s: RunState): Opportunity[] { return []; }

export function install() {}
