/**
 * Helper for high-rank spell packs (spells_high). Not a content file (no `.content.ts`), so boot ignores it.
 * Ids are always `<school>_<name>` so they never collide with spells_low.
 */
import type { SpellDef } from '../schemas';

type Kind = SpellDef['kind'];

/** school-bound builder: sp(rank, name-id, Name, desc, kind, cost, power, [utilityDesc, tag]?) */
export const schoolSpells = (school: string) =>
  (rank: number, key: string, name: string, desc: string, kind: Kind, cost: number, power: number, utility?: [string, string]) => ({
    id: `${school}_${key}`, school, rank, name, desc, kind, cost, power,
    ...(utility ? { utility: { desc: utility[0], tag: utility[1] } } : {}),
  });
