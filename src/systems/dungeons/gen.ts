/** Floor generation: seeded draws from the DungeonRoom deck, filtered by tier / theme / roomTags / modifiers. */
import { all, find, fork, rand, weighted, type RngHolder, type RunState } from '../../core';
import { roomsPerFloor, type DungeonDef, type RoomDef } from './state';

/** Built-in rooms so a dungeon always works even with thin content. Ids start with "dg:". */
export const SYNTHETIC: Record<string, RoomDef> = {
  'dg:combat': { id: 'dg:combat', kind: 'combat', title: 'Lurking foes', text: 'Something moves between the pillars ahead.', themes: [], minTier: 1, maxTier: 6, choices: [] },
  'dg:elite': { id: 'dg:elite', kind: 'elite', title: 'A dangerous guardian', text: 'A hulking guardian bars the way, far stronger than the rest.', themes: [], minTier: 1, maxTier: 6, choices: [] },
  'dg:boss': { id: 'dg:boss', kind: 'boss', title: 'The master of this place', text: 'The deepest chamber. Whatever rules this dungeon waits here.', themes: [], minTier: 1, maxTier: 6, choices: [] },
};
export function roomDef(id: string): RoomDef | undefined { return SYNTHETIC[id] ?? find('dungeonRoom', id); }

/** Base weights of each room kind in a floor draw (before per-dungeon adjustments). */
export const KIND_WEIGHT: Record<string, number> = { combat: 30, elite: 6, trap: 12, puzzle: 8, treasure: 10, shrine: 6, merchant: 4, rest: 6, secret: 3, event: 10 };
/** At most one of these per floor. */
const ONE_PER_FLOOR = new Set(['rest', 'merchant', 'secret']);

/** Theme keys a room may match: the dungeon's theme, its roomTags and its modifiers. */
export function themeKeys(d: DungeonDef): string[] { return [d.theme, ...d.roomTags, ...d.modifiers]; }
/** Room templates eligible for this dungeon (rooms with no themes are generic and fit anywhere). */
export function roomPool(d: DungeonDef): RoomDef[] {
  const keys = new Set(themeKeys(d));
  return all('dungeonRoom').filter(r => r.minTier <= d.tier && r.maxTier >= d.tier && (r.themes.length === 0 || r.themes.some(t => keys.has(t))));
}

/** Seeded RNG for one visit of one dungeon: depends only on the run seed, the dungeon and the visit number. */
export function floorRng(s: RunState, dungeon: string, visit: number): RngHolder { return fork({ rng: s.seed }, `dungeon:${dungeon}:${visit}`); }

/**
 * Build every floor of a delve. The last room of the last floor is always a boss room.
 * Deterministic: same run seed + dungeon + visit ⇒ same floors; never touches the main run RNG.
 */
export function generateFloors(s: RunState, d: DungeonDef, visit: number): string[][] {
  const r = floorRng(s, d.id, visit);
  const pool = roomPool(d);
  const byKind = new Map<string, RoomDef[]>();
  for (const room of pool) if (room.kind !== 'boss') byKind.set(room.kind, [...(byKind.get(room.kind) ?? []), room]);
  const used = new Set<string>();
  const n = roomsPerFloor(d.tier);
  const floors: string[][] = [];
  for (let f = 0; f < d.floors; f++) {
    const last = f === d.floors - 1;
    const count = last ? n - 1 : n;
    const floor: string[] = [];
    const kindsThisFloor = new Set<string>();
    for (let i = 0; i < count; i++) {
      const kinds = Object.keys(KIND_WEIGHT).filter(k => (k === 'combat' || k === 'elite' || byKind.has(k))
        && !(ONE_PER_FLOOR.has(k) && kindsThisFloor.has(k)) && !(k === 'elite' && f === 0 && i === 0));
      const kind = weighted(r, kinds, k => {
        let w = KIND_WEIGHT[k];
        if (k === 'elite') w *= 1 + 0.3 * f;
        if (k === 'combat' && d.modifiers.includes('beast_nest')) w *= 1.5;
        if (k === 'rest' && i === 0) w *= 0.3;
        return w;
      })!;
      kindsThisFloor.add(kind);
      const cands = byKind.get(kind) ?? [];
      if (!cands.length) { floor.push(`dg:${kind}`); continue; }
      const fresh = cands.filter(c => !used.has(c.id));
      const list = fresh.length ? fresh : cands;
      const pick = list[Math.floor(rand(r) * list.length)];
      used.add(pick.id);
      floor.push(pick.id);
    }
    if (last) {
      const bosses = pool.filter(p => p.kind === 'boss');
      floor.push(bosses.length ? bosses[Math.floor(rand(r) * bosses.length)].id : 'dg:boss');
    }
    floors.push(floor);
  }
  return floors;
}
