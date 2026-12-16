/** How equipment looks in the Character screen: slot names and placeholder icons, the icon and rarity of a piece of gear. Presentation only. */
import type { GearInst } from '../../../systems/smithing/state';
import type { HeroSlot } from '../../../systems/smithing';

export const SLOT_META: Record<HeroSlot, { label: string; icon: string }> = {
  head: { label: 'Head', icon: 'hat' }, body: { label: 'Body', icon: 'armor' }, hands: { label: 'Hands', icon: 'glove' }, feet: { label: 'Feet', icon: 'boot' },
  cloak: { label: 'Cloak', icon: 'cloak' }, weapon: { label: 'Main hand', icon: 'sword' }, shield: { label: 'Off-hand', icon: 'shield' },
  accessory: { label: 'Accessory', icon: 'ring' }, accessory2: { label: 'Accessory', icon: 'ring' },
};
/** Left column, right column (the sprite stands between them). The engine's slots, no others. */
export const RING_LEFT: HeroSlot[] = ['head', 'body', 'hands', 'feet'];
export const RING_RIGHT: HeroSlot[] = ['weapon', 'shield', 'cloak', 'accessory', 'accessory2'];
export const ALL_SLOTS: HeroSlot[] = [...RING_RIGHT.slice(0, 2), ...RING_LEFT, ...RING_RIGHT.slice(2)];

export function iconForGear(g: Pick<GearInst, 'kind' | 'type' | 'slot'>): string {
  if (g.kind === 'weapon') return g.type === 'wand' || g.type === 'staff' ? 'wand' : 'sword';
  return ({ shield: 'shield', head: 'hat', hands: 'glove', feet: 'boot', cloak: 'cloak', accessory: 'ring', body: 'armor' } as Record<string, string>)[g.slot ?? 'body'] ?? 'armor';
}
const GRADE: Record<string, { word: string; color: string }> = {
  common: { word: 'Common', color: '#9a9488' }, fine: { word: 'Fine', color: '#4f9a4a' }, masterwork: { word: 'Masterwork', color: '#3f7fd0' },
  unique: { word: 'Unique', color: '#8a52c8' }, ancient: { word: 'Ancient', color: '#e08a2a' }, legendary: { word: 'Legendary', color: '#e8c24a' },
};
export const gradeInfo = (grade: string) => GRADE[grade] ?? { word: grade, color: GRADE.common.color };
