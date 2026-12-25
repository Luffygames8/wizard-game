/** Shared by the opening-life tests: a life on the first morning after the awakening. */
import { expect } from 'vitest';
import { advanceMinutes, calendar, doAction, HOUR, type RunState } from '../../core';
import { metaFor } from '../../sim/sim';
import { newOpeningRun } from '../awakening';
import { ensureSpatial, spatial } from '../spatial';

export function morning(seed: number): RunState {
  const s = newOpeningRun({ seed }, metaFor('all')); ensureSpatial(s); Object.assign(spatial(s)!, { map: 'millbrook', x: 19, y: 8 });
  expect(doAction(s, 'opening_wait_awakening').ok).toBe(true); expect(doAction(s, 'opening_go_home').ok).toBe(true);
  advanceMinutes(s, ((10 - calendar(s).hour + 24) % 24) * HOUR);
  return s;
}
