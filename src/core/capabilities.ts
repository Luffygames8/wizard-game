/**
 * Capabilities (§17): contracts, dungeon puzzles and events ask for a capability; ANY system that can satisfy it may.
 * Each system registers a provider per capability kind (the key of the Capability variant) that lists the concrete
 * things the hero has that qualify — e.g. every school at or above the required rank, not just the latest one.
 */
import type { Capability } from '../data/schemas';
import type { RunState } from './state';

export interface CapabilityOption {
  /** stable id for assignment, e.g. "school:earth", "beast:b12", "potion:glow_draught" */
  id: string;
  label: string;
  /** owning system, for the UI badge */
  system: string;
  /** contribution to the contract/check roll when assigned (0 = merely qualifies) */
  bonus: number;
}
export type CapabilityProvider = (s: RunState, cap: any) => CapabilityOption[];

const providers = new Map<string, CapabilityProvider[]>();
export function registerCapability(kind: string, fn: CapabilityProvider) {
  const list = providers.get(kind) ?? [];
  list.push(fn);
  providers.set(kind, list);
}
export function capabilityKind(cap: Capability): string { return Object.keys(cap)[0]; }
/** Everything the hero has that satisfies one capability. */
export function capabilityOptions(s: RunState, cap: Capability): CapabilityOption[] {
  return (providers.get(capabilityKind(cap)) ?? []).flatMap(p => p(s, cap));
}
/** Everything that satisfies any alternative of a requirement (Requirement.anyOf). */
export function requirementOptions(s: RunState, anyOf: Capability[]): CapabilityOption[] {
  const seen = new Set<string>();
  return anyOf.flatMap(c => capabilityOptions(s, c)).filter(o => (seen.has(o.id) ? false : (seen.add(o.id), true)));
}
export function hasCapability(s: RunState, cap: Capability) { return capabilityOptions(s, cap).length > 0; }
export function _resetCapabilities() { providers.clear(); }
