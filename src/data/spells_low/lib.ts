/**
 * Helper for low-rank spells (ranks 1–3: Novice, Apprentice, Adept). Not a content file (no `.content.ts`).
 *
 * Numbers come from one table so every school is on the same curve:
 *  - cost/power per kind and rank (see BASE), then scaled by school tier: power ×(1 + 0.08×(tier−1)),
 *    cost ×(1 + 0.05×(tier−1)). Rarer schools are a little stronger per mana.
 *  - `p` / `c` multiply power / cost for a single spell (specialists, glass cannons, cheap tricks).
 *  - Combat kind mapping (magic NOTES): damage/drain/dot → attack, shield → defend, a `blink` tag → flee.
 *  - Utility-kind spells still appear in fights (engine step 4: a small atk edge), so they carry a little power.
 * Ids are `<school>_<key>` so they never collide with ranks 4–5 (src/data/spells_high).
 */
import type { ContentInput } from '../schemas';

type Kind = ContentInput<'spell'>['kind'];
const BASE: Record<Kind, { cost: [number, number, number]; power: [number, number, number] }> = {
  damage: { cost: [5, 8, 12], power: [8, 12, 17] },
  dot: { cost: [5, 8, 12], power: [7, 11, 15] },
  drain: { cost: [5, 8, 12], power: [7, 11, 15] },
  heal: { cost: [6, 9, 13], power: [8, 13, 19] },
  shield: { cost: [5, 8, 11], power: [8, 12, 17] },
  control: { cost: [4, 7, 10], power: [6, 10, 15] },
  buff: { cost: [5, 8, 11], power: [6, 9, 13] },
  debuff: { cost: [4, 7, 10], power: [6, 9, 13] },
  summon: { cost: [8, 12, 16], power: [5, 8, 11] },
  utility: { cost: [3, 5, 7], power: [3, 4, 6] },
};

export type Extra = { tag?: string; use?: string; p?: number; c?: number };

/** `spells('fire', 1)` → `(key, rank, kind, name, desc, extra?)` building a full spell entry. */
export function spells(school: string, tier: number) {
  return (key: string, rank: 1 | 2 | 3, kind: Kind, name: string, desc: string, extra: Extra = {}): ContentInput<'spell'> => {
    const b = BASE[kind];
    const power = Math.max(1, Math.round(b.power[rank - 1] * (1 + 0.08 * (tier - 1)) * (extra.p ?? 1)));
    const cost = Math.max(1, Math.round(b.cost[rank - 1] * (1 + 0.05 * (tier - 1)) * (extra.c ?? 1)));
    if (!!extra.tag !== !!extra.use) throw new Error(`spell ${school}_${key}: utility needs both tag and use`);
    return {
      id: `${school}_${key}`, school, rank, name, desc, kind, cost, power,
      ...(extra.tag && extra.use ? { utility: { desc: extra.use, tag: extra.tag } } : {}),
    };
  };
}
