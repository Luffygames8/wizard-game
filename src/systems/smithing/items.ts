/** Smithing goods in the shared item system (roadmap §5.4): gear instances and forging materials. */
import { find, registerItemHolder, type ItemView, type RunState } from '../../core';
import { st, removeGear } from './state';
import { sellPrice } from './forge';

const QUAL: Record<string, string> = { superb: 'superb', normal: 'normal', flawed: 'flawed', cursed: 'cursed' };

export function installSmithingItems() {
  registerItemHolder({
    id: 'smithing',
    list: (s: RunState): ItemView[] => {
      const sm = st(s);
      const equipped = new Set(Object.values(sm.equipped).filter(Boolean) as string[]);
      const gear = sm.gear.map(g => ({
        ref: `smithing:gear:${g.uid}`, holder: 'smithing', id: g.uid, name: g.name, category: g.kind, qty: 1,
        quality: QUAL[g.quality] ?? g.quality, condition: g.condition ?? 100, value: g.value, rarity: g.grade,
        unique: g.grade === 'unique' || g.grade === 'legendary' || !!g.ancient, equipped: equipped.has(g.uid),
        // a keepsake was given to this hero and cannot be had again: it can be worn, never sold or given away
        uses: (g.tpl.startsWith('keepsake_') ? ['equip'] : ['sell', 'equip', 'donate']) as ItemView['uses'],
        made: { tpl: g.tpl, material: g.material, by: g.forgedBy, reforgedBy: g.reforgedBy, judged: g.judged },
        provenance: g.prov ?? (g.forgedBy ? [{ origin: 'forged', turn: 0, by: g.forgedBy }] : []),
      }));
      const mats = Object.entries(sm.materials).filter(([, q]) => q > 0).map(([id, q]) => {
        const m = find('material', id);
        return { ref: `smithing:material:${id}`, holder: 'smithing', id, name: m?.name ?? id, category: 'material', qty: q,
          quality: 'normal', condition: 100, value: m?.value ?? 1, unique: false, uses: ['sell', 'craft'] as ItemView['uses'], provenance: [] };
      });
      return [...gear, ...mats];
    },
    remove: (s, v, qty) => {
      if (v.category === 'material') {
        const sm = st(s); if ((sm.materials[v.id] ?? 0) < qty) return false;
        sm.materials[v.id] -= qty; if (sm.materials[v.id] <= 0) delete sm.materials[v.id];
        return true;
      }
      return !!removeGear(s, v.id);
    },
    price: (s, v, qty) => (v.category === 'material' ? Math.max(1, Math.round(v.value * 0.5)) * qty : sellPrice(s, v.id)),
    sold: (s, v) => { if (v.category !== 'material') st(s).glut[s.location] = (st(s).glut[s.location] ?? 0) + 1; },
  });
}
