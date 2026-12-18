/**
 * What a tap on the world means, before any walking: a person, an artwork target (a door, stall, bench, sign), or just a tile. Pure (no DOM, no state), so it is
 * tested with plain data. The result names a TILE for the existing planner (`planTap`) and, when the tap was on a thing, the INTENT to revalidate on arrival.
 * Order: a person's drawn figure first (tile plus a little above it for the head), then an artwork target region, then the tile under the finger.
 */
export type TapIntent = { kind: 'npc'; id: string } | { kind: 'mark'; id: string };
export interface Resolved { x: number; y: number; via: 'npc' | 'target' | 'tile'; intent?: TapIntent; /** a recognised but unsupported target: say this (the walk goes to the tile in front of it) */ note?: string }
export interface ResolveInput {
  /** the tap in map pixels */
  px: number; py: number; tilePx: number;
  npcs: readonly { id: string; x: number; y: number }[];
  /** the artwork target under a map-pixel point (art maps only) */
  targetAt?: (px: number, py: number) => { mark?: string; unsupported?: { tile: { x: number; y: number }; message: string } } | null;
  /** the tile of an existing map mark */
  markTile: (markId: string) => { x: number; y: number } | null;
}
/** the part of a person's figure above their tile that still counts as them (the head), as a fraction of a tile */
export const NPC_HEAD_ALLOWANCE = 0.2;

export function resolveTap(i: ResolveInput): Resolved {
  const T = i.tilePx;
  for (const n of i.npcs) if (i.px >= n.x * T && i.px < (n.x + 1) * T && i.py >= n.y * T - T * NPC_HEAD_ALLOWANCE && i.py < (n.y + 1) * T) return { x: n.x, y: n.y, via: 'npc', intent: { kind: 'npc', id: n.id } };
  const t = i.targetAt?.(i.px, i.py); if (t?.unsupported) return { x: t.unsupported.tile.x, y: t.unsupported.tile.y, via: 'target', note: t.unsupported.message };
  if (t?.mark) { const m = i.markTile(t.mark); if (m) return { x: m.x, y: m.y, via: 'target', intent: { kind: 'mark', id: t.mark } }; }
  return { x: Math.floor(i.px / T), y: Math.floor(i.py / T), via: 'tile' };
}
