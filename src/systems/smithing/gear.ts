/** Equipment, combat contribution, modifiers, capabilities, checks and conditions for smithing (§8, §17). */
import type { Modifier } from '../../data/schemas';
import { find } from '../../core/db';
import { registerAction, registerCheckProvider, registerCondition, registerModProvider } from '../../core/registry';
import { registerCapability } from '../../core/capabilities';
import { registerCombatProvider, type CombatOption } from '../../core/combat';
import { evalCond } from '../../core/conditions';
import { REG } from '../../core/registry';
import { track } from '../../core/progress';
import { z } from 'zod';
import {
  st, gradeIdx, gearById, equippedWeapon, equippedArmor, isMartial, smithRank, smithBonus, syncEquipFlags, TRACK, EQUIP_SLOTS, type GearInst, type EquipSlot,
} from './state';
import { TWO_HANDED } from '../../data/schemas';

const O = 'smithing';
const KINDS = ['attack', 'defend', 'heal', 'buff', 'debuff', 'control', 'summon', 'flee', 'utility'] as const;
/** Fraction of a weapon's power/abilities a character gets: full for martial characters or magical weapons, half otherwise. */
export function weaponFactor(s: RunState, g: GearInst | undefined, withMods = true) {
  if (!g) return 0;
  const f = isMartial(s, withMods) || g.magical ? 1 : 0.5;
  return g.dormant ? f * 0.5 : f;
}
type RunState = import('../../core/state').RunState;

export const templateOf = (g: GearInst) => find('weapon', g.tpl) ?? find('armor', g.tpl);
export const isTwoHanded = (g: GearInst | undefined) => !!g && g.kind === 'weapon' && (TWO_HANDED as readonly string[]).includes(g.type ?? '');
/** Everything worn: main weapon, off-hand (shield or weapon), armour and accessories (barding is the mount's). */
export function equippedAll(s: RunState): GearInst[] {
  const E = st(s).equipped;
  return (EQUIP_SLOTS.filter(k => k !== 'barding') as EquipSlot[]).map(k => gearById(s, E[k])).filter((g): g is GearInst => !!g);
}
/** Where a piece goes: weapons to the main hand (or the off-hand), armour to its slot; a second accessory fills slot two. */
export function slotFor(s: RunState, g: GearInst, offhand = false): EquipSlot {
  if (g.kind === 'weapon') return offhand ? 'shield' : 'weapon';
  if (g.slot === 'accessory') { const E = st(s).equipped; return E.accessory && E.accessory !== g.uid && !E.accessory2 ? 'accessory2' : 'accessory'; }
  return (g.slot ?? 'body') as EquipSlot;
}
export function canEquip(s: RunState, g: GearInst, offhand = false): true | string {
  const req = templateOf(g)?.requires;
  if (req && (s.hero.attrs[req.attr] ?? 0) < req.min) return `Needs ${req.attr} ${req.min}`;
  const main = gearById(s, st(s).equipped.weapon);
  if (offhand) {
    if (g.kind !== 'weapon') return 'Only a weapon goes in the off-hand this way';
    if (isTwoHanded(g)) return 'It needs both hands';
    if (main?.uid === g.uid) return 'Already in your main hand';
  }
  if (slotFor(s, g, offhand) === 'shield' && isTwoHanded(main)) return `${main!.name} needs both hands`;
  return true;
}

/**
 * The equip and unequip changes themselves. The authoritative actions call these, and so does the equipment PREVIEW (on a copy of the state),
 * which is what guarantees the preview shows exactly what the confirmed action will do.
 */
export function applyEquip(s: RunState, g: GearInst, offhand: boolean): { ok: boolean; msg: string } {
  const cur = gearById(s, st(s).equipped.weapon);
  const slot = slotFor(s, g, offhand);
  if (slot === 'weapon' && cur?.corrupting && cur !== g) return { ok: false, msg: `${cur.name} will not let go of your hand.` };
  const E = st(s).equipped;
  for (const k of Object.keys(E) as EquipSlot[]) if (E[k] === g.uid) delete E[k];
  E[slot] = g.uid;
  // two hands: a two-handed weapon empties the off-hand
  if (slot === 'weapon' && isTwoHanded(g)) delete E.shield;
  syncEquipFlags(s);
  return { ok: true, msg: `Equipped ${g.name}${slot === 'shield' && g.kind === 'weapon' ? ' in your off-hand' : ''}.` };
}
export function applyUnequip(s: RunState, slot: EquipSlot): { ok: boolean; msg: string } {
  const g = gearById(s, st(s).equipped[slot]);
  if (g?.corrupting) return { ok: false, msg: `${g.name} will not let go of your hand.` };
  delete st(s).equipped[slot];
  syncEquipFlags(s);
  return { ok: true, msg: 'Unequipped.' };
}

export function installGear() {
  registerAction<{ uid: string; offhand?: boolean }>({
    id: 'smith_equip', name: 'Equip', category: 'gear', slots: 0,
    available: (s, p) => {
      if (!st(s).gear.length) return 'hidden';
      if (!p?.uid) return 'Choose gear';
      const g = gearById(s, p.uid); if (!g) return 'You do not have that';
      return canEquip(s, g, !!p.offhand);
    },
    run: (s, p) => applyEquip(s, gearById(s, p.uid)!, !!p.offhand),
  });
  registerAction<{ slot: EquipSlot }>({
    id: 'smith_unequip', name: 'Unequip', category: 'gear', slots: 0,
    available: (s, p) => (!Object.keys(st(s).equipped).length ? 'hidden' : p?.slot && st(s).equipped[p.slot] ? true : 'Nothing there'),
    run: (s, p) => applyUnequip(s, p.slot),
  });

  // ------------------------------------------------------------------ combat (§3 via core/combat)
  registerCombatProvider({
    id: O,
    stats: s => {
      if (!s.sys[O]) return {};
      const w = equippedWeapon(s);
      const f = weaponFactor(s, w);
      const def = equippedArmor(s).reduce((a, g) => a + g.power, 0);
      // wands are quick, tomes are slow but deep (their mods carry the spellwork); heavy weapons are slow
      const spd = w?.type === 'dagger' ? 2 : w?.type === 'wand' ? 1 : w?.type === 'greatsword' || w?.type === 'hammer' || w?.type === 'tome' ? -1 : 0;
      return { atk: w ? Math.round(w.power * f) : 0, def, spd };
    },
    options: s => {
      if (!s.sys[O]) return [];
      const w = equippedWeapon(s);
      if (!w || w.dormant) return [];
      const f = weaponFactor(s, w);
      return w.abilities.map((id): CombatOption | undefined => {
        const a = find('weaponAbility', id);
        if (!a) return undefined;
        const kind = (KINDS as readonly string[]).includes(a.tag ?? '') ? (a.tag as CombatOption['kind']) : 'attack';
        return { id: `wpn:${id}`, name: a.name, system: O, desc: a.desc, kind, power: Math.max(1, Math.round(w.power * 0.6 * f)), tags: a.tag ? [a.tag] : [], uses: 1 };
      }).filter((o): o is CombatOption => !!o);
    },
    after: (s, r) => {
      const w = equippedWeapon(s);
      if (r.won && w && !w.dormant && w.loyalty !== undefined) w.loyalty = Math.min(100, w.loyalty + 1);
    },
  });

  // ------------------------------------------------------------------ passive ability modifiers
  registerModProvider(O, s => {
    if (!s.sys[O]) return [];
    const out: Modifier[] = [];
    const w = equippedWeapon(s);
    if (w && !w.dormant) {
      const f = weaponFactor(s, w, false);
      for (const id of w.abilities) for (const m of find('weaponAbility', id)?.mods ?? []) out.push(f >= 1 ? m : scaleMod(m, f));
    }
    for (const g of equippedArmor(s)) for (const id of g.abilities) out.push(...(find('weaponAbility', id)?.mods ?? []));
    // what each piece does beyond its power (trade-offs), and set bonuses (roadmap §6.15)
    const worn = equippedAll(s);
    for (const g of worn) if (!g.dormant) out.push(...templateOf(g)?.mods ?? []);
    const sets: Record<string, number> = {};
    for (const g of worn) { const set = templateOf(g)?.set; if (set) sets[set] = (sets[set] ?? 0) + 1; }
    for (const [id, n] of Object.entries(sets)) for (const b of find('itemSet', id)?.bonuses ?? []) if (n >= b.count) out.push(...b.mods);
    return out;
  });

  // ------------------------------------------------------------------ checks & capabilities
  registerCheckProvider('smithing', s => (track(s, TRACK) ? smithBonus(s) : null));
  registerCapability('smithRank', (s, cap: { smithRank: number }) =>
    track(s, TRACK) && smithRank(s) >= cap.smithRank && smithRank(s) > 0 ? [{ id: 'smith', label: `Smith rank ${smithRank(s)}`, system: O, bonus: smithRank(s) - cap.smithRank }] : []);
  registerCapability('weaponType', (s, cap: { weaponType: string; martialLevel?: number }) => {
    if (!s.sys[O]) return [];
    const w = equippedWeapon(s);
    if (!w || w.type !== cap.weaponType) return [];
    if (cap.martialLevel && !(REG.conditions.has('martialLevel') && evalCond(s, { martialLevel: { min: cap.martialLevel } }))) return [];
    return [{ id: `weapon:${w.uid}`, label: w.name, system: O, bonus: Math.floor(w.power / 5) }];
  });
  registerCapability('weaponAbility', (s, cap: { weaponAbility: string }) => {
    if (!s.sys[O]) return [];
    const w = equippedWeapon(s);
    return w && !w.dormant && w.abilities.includes(cap.weaponAbility) ? [{ id: `weapon:${w.uid}:${cap.weaponAbility}`, label: `${w.name} (${find('weaponAbility', cap.weaponAbility)?.name ?? cap.weaponAbility})`, system: O, bonus: 2 }] : [];
  });
  registerCapability('itemTag', (s, cap: { itemTag: string }) => {
    const tools = s.sys[O] ? st(s).tools : [];
    return s.inventory.filter(i => i.qty > 0 && find('item', i.id)?.tags.includes(cap.itemTag))
      .map(i => ({ id: `item:${i.id}`, label: find('item', i.id)!.name, system: tools.includes(i.id) ? O : 'core', bonus: tools.includes(i.id) ? 2 : 1 }));
  });

  // ------------------------------------------------------------------ conditions
  registerCondition('smithRank', (s, a: { min?: number }) => smithRank(s) >= (a.min ?? 1), { owner: O, schema: z.object({ min: z.number().optional() }).strict() });
  registerCondition('weaponGrade', (s, a: string) => { const w = s.sys[O] ? equippedWeapon(s) : undefined; return !!w && gradeIdx(w.grade) >= gradeIdx(a); },
    { owner: O, schema: z.enum(['common', 'fine', 'masterwork', 'unique', 'ancient', 'legendary']) });
  registerCondition('weaponAbility', (s, a: string) => { const w = s.sys[O] ? equippedWeapon(s) : undefined; return !!w && !w.dormant && w.abilities.includes(a); },
    { owner: O, schema: z.string() });
}

function scaleMod(m: Modifier, f: number): Modifier {
  return { ...m, add: m.add === undefined ? undefined : m.add * f, mul: m.mul === undefined ? undefined : 1 + (m.mul - 1) * f };
}
