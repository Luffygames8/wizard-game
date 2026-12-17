/**
 * Spatial layer (technical prototype). Owns the hero's tile position under `s.sys.spatial`; everything else (maps, NPC places,
 * interactables, lighting) is derived. `s.location` stays authoritative; gameplay effects go through doAction / choose.
 * Design: docs/SPATIAL_APPROACH.md.
 */
import { registerPostAction } from '../../core';
import { installActions } from './actions';
import { installSleep } from './sleep';
import { reconcile } from './state';

export * from './types';
export { compileMap, mapById, mapDef, entryMapFor, hasMap } from './maps';
export { npcPlace, npcsOnMap, bark } from './presence';
export { worldView, step, face, interact, planTap, explainTap } from './world';
export { DIRS } from './types';
export type { TapFailure } from './world';
export { ensureSpatial, spatial, reconcile, enterMap } from './state';
export { minutesUntilHour } from '../../core';
export { SLEEP, sleepFacilityAhead } from './sleep';

export function install() {
  installActions();
  installSleep();
  registerPostAction('spatial:reconcile', reconcile);
}
export { validateSpatial } from './validate';
