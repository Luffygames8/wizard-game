/** Alchemy goods in the shared item system (roadmap §5.4): potions and ingredients. */
import { find, registerItemHolder, type ItemView, type RunState } from '../../core';
import { alc, addIngredient, addPotion } from './state';
import { sellPrice, saturationOf } from './market';

export function installAlchemyItems() {
  registerItemHolder({
    id: 'alchemy',
    list: (s: RunState): ItemView[] => {
      const a = alc(s);
      const make = (kind: 'potion' | 'ingredient', id: string, qty: number): ItemView => {
        const d = kind === 'potion' ? find('potion', id) : find('ingredient', id);
        return {
          ref: `alchemy:${kind}:${id}`, holder: 'alchemy', id, name: d?.name ?? id, category: kind, qty, quality: 'normal', condition: 100,
          value: d?.value ?? 1, rarity: d?.rarity, unique: false, illegal: kind === 'potion' && !!find('potion', id)?.illegal,
          uses: (kind === 'potion' ? ['sell', 'consume', 'donate'] : ['sell', 'craft', 'research']) as ItemView['uses'], provenance: [],
        };
      };
      return [
        ...Object.entries(a.potions).filter(([, q]) => q > 0).map(([id, q]) => make('potion', id, q)),
        ...Object.entries(a.ingredients).filter(([, q]) => q > 0).map(([id, q]) => make('ingredient', id, q)),
      ];
    },
    remove: (s, v, qty) => { (v.category === 'potion' ? addPotion : addIngredient)(s, v.id, -qty); return true; },
    price: (s, v, qty) => { let t = 0; for (let i = 0; i < qty; i++) t += sellPrice(s, v.category as 'potion' | 'ingredient', v.id, i); return t; },
    sold: (s, v, qty) => {
      // same market saturation as the alchemy market action
      const key = `${find('location', s.location)?.region ?? 'none'}:${v.id}`;
      alc(s).saturation[key] = saturationOf(s, v.id) + qty;
    },
  });
}
