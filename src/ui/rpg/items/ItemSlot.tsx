/** The visual item slot used by the Bag, and later by the Character screen's equipment lists: a framed square with the icon, a rarity-coloured rim, a quantity and an equipped mark. */
import type { ItemView } from '../../../core';
import { PixIcon } from '../components';
import { iconOf, rarityOf } from './catalog';

export default function ItemSlot({ item, size = 48, icon }: { item: Pick<ItemView, 'category' | 'rarity' | 'unique' | 'qty' | 'equipped'>; size?: number; /** override the category icon (iconForItem) */ icon?: string }) {
  const r = rarityOf(item);
  // the icon is a 12 px bitmap: draw it at a whole multiple so its pixels stay square
  const px = Math.max(12, Math.floor((size - 8) / 12) * 12);
  return (
    <span className="rpg-slot" style={{ width: size, height: size, ['--rim' as string]: r.color }} title={r.word}>
      <PixIcon name={icon ?? iconOf(item)} size={px} />
      {item.qty > 1 && <span className="rpg-slot-qty">×{item.qty}</span>}
      {item.equipped && <span className="rpg-slot-eq" title="Equipped">E</span>}
    </span>
  );
}
