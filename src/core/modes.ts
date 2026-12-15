/**
 * Game modes (roadmap §5.2). A mode decides which actions are allowed (enforced in doAction, not only in the UI)
 * The current mode is derived from state by the highest-
 * priority registered mode whose `active` test passes, and mirrored in `s.gameMode` for saves and the UI.
 */
import { REG, type ActionDef } from './registry';
import type { RunState } from './state';

export interface ModeDef {
  id: string; name: string;
  /** higher wins when several modes are active */
  priority: number;
  active: (s: RunState) => boolean;
  /** return true, or a reason the action is refused in this mode */
  allows: (s: RunState, a: ActionDef) => true | string;
}
const MODES = new Map<string, ModeDef>();
export const WORLD_MODE: ModeDef = { id: 'world', name: 'World', priority: 0, active: () => true, allows: () => true };
MODES.set('world', WORLD_MODE);

export function registerMode(def: ModeDef) {
  // re-registering replaces (the registry is rebuilt by tests and hot reload)
  MODES.set(def.id, def);
}
export function modeDef(id: string) { return MODES.get(id); }
export function listModes() { return [...MODES.values()]; }

export function currentMode(s: RunState): ModeDef {
  let best = WORLD_MODE;
  for (const m of MODES.values()) if (m.priority > best.priority && m.active(s)) best = m;
  return best;
}
/** Recompute and store the current mode. Returns true when it changed. */
export function syncMode(s: RunState): boolean {
  const id = currentMode(s).id;
  if (s.gameMode === id) return false;
  s.gameMode = id;
  return true;
}
export function modeAllows(s: RunState, a: ActionDef): true | string {
  if (a.modes?.includes(currentMode(s).id)) return true;
  return currentMode(s).allows(s, a);
}
// keep registry import live for consumers that only import modes
void REG;
