/** Smithing (§8) — private state, gear instances and shared helpers. */
import { WEAPON_GRADES, type CheckDef } from '../../data/schemas';
import { all, find } from '../../core/db';
import { REG } from '../../core/registry';
import { sys, newId, type RunState } from '../../core/state';
import { evalCond } from '../../core/conditions';
import { modTotals } from '../../core/mods';
import { openTrack, rankOf, track } from '../../core/progress';
import { rand, weighted, d20 } from '../../core/rng';
import { tierFor } from '../../core/checks';
import { hasCapability } from '../../core/capabilities';
import { isOpeningLife } from '../../core/opening';
import type { CheckTier } from '../../core/state';

export const SYS = 'smithing';
export const TRACK = 'smithing';
export type Grade = (typeof WEAPON_GRADES)[number];
export type GearKind = 'weapon' | 'armor';
export type ArmorSlot = typeof import('../../data/schemas').ARMOR_SLOTS[number];
/** Equipment slots: main weapon, off-hand ("shield"), head, body, hands, feet, cloak, two accessories, barding. */
export const EQUIP_SLOTS = ['weapon', 'shield', 'head', 'body', 'hands', 'feet', 'cloak', 'accessory', 'accessory2', 'barding'] as const;
export type EquipSlot = typeof EQUIP_SLOTS[number];
export type Quality = 'superb' | 'normal' | 'flawed' | 'cursed';

/** One concrete weapon or armor piece the hero owns (or gave away). Plain JSON. */
export interface GearInst {
  uid: string; tpl: string; kind: GearKind; name: string;
  type?: string; slot?: ArmorSlot; grade: Grade; material?: string;
  /** attack for weapons, defense for armor */
  power: number; abilities: string[]; value: number; magical: boolean; quality: Quality;
  /** who made it: "hero" or an NPC id; reforgedBy = who raised it to Legendary */
  forgedBy?: string; reforgedBy?: string;
  /** ancient weapons */
  ancient?: boolean; dormant?: boolean; loyalty?: number; corrupting?: boolean;
  /** NPC currently wielding it (gifted) */
  wielder?: string;
  /** already judged as a guild masterpiece */
  judged?: boolean;
  /** item system (roadmap §5.4): wear 0..100 and history of the piece */
  condition?: number; prov?: import('../../core/items').Provenance[];
}
export interface Project {
  id: string; kind: GearKind; base: string; material: string; catalysts: string[]; tags: string[];
  work: number; need: number; minSeasons: number; started: number; name?: string;
}
export type CommissionKind = 'masterwork' | 'unique' | 'awaken' | 'legendary';
export interface Commission {
  id: string; npc: string; kind: CommissionKind; base?: string; gearKind?: GearKind; material?: string; tags: string[];
  target?: string; due: number; name?: string;
}
export interface SmithState {
  materials: Record<string, number>;
  gear: GearInst[];
  /** gear given to NPCs */
  wielded: GearInst[];
  equipped: Partial<Record<EquipSlot, string>>;
  forge: { location?: string; cold: boolean; unpaid: number };
  project?: Project;
  commissions: Commission[];
  /** market glut per location from selling gear (decays 1 per season) */
  glut: Record<string, number>;
  /** item ids of tools the hero forged (count as better tools) */
  tools: string[];
  forged: number;
  /** S15.1, opening-test lives: a public forge hired (or earned by a shift) for one season in one place; the last season a shift was worked */
  bench?: { location: string; turn: number };
  shift?: number;
  shifts?: number;
  /** blueprints learned (roadmap §6.16): fine and better patterns need one; common patterns are known to every smith */
  blueprints?: string[];
}
export const st = (s: RunState) => sys<SmithState>(s, SYS, () => ({
  materials: {}, gear: [], wielded: [], equipped: {}, forge: { cold: false, unpaid: 0 }, commissions: [], glut: {}, tools: [], forged: 0,
}));

// ------------------------------------------------------------------ grades & numbers
export const gradeIdx = (g: string) => WEAPON_GRADES.indexOf(g as Grade);
export const RANK_NAMES = ['Untrained', 'Novice', 'Journeyman', 'Adept', 'Expert', 'Master', 'Grandmaster', 'Legend-Smith'];
export const QUALITY: Record<Quality, { power: number; value: number }> = {
  superb: { power: 1.2, value: 1.3 }, normal: { power: 1, value: 1 }, flawed: { power: 0.8, value: 0.6 }, cursed: { power: 0.9, value: 0.3 },
};
export const RARITY_WEIGHT: Record<string, number> = { common: 10, uncommon: 6, rare: 3, epic: 1.5, legendary: 0.5 };

// ------------------------------------------------------------------ hero facts
export function smithRank(s: RunState) { return rankOf(s, TRACK); }
export function ensureTrack(s: RunState) { return track(s, TRACK) ?? openTrack(s, TRACK, 'smithing'); }
/** Forge level lives in the flag "forge" (number). 0 = no forge. */
export function forgeLevel(s: RunState): number { const v = s.flags.forge; return typeof v === 'number' ? v : v === true ? 1 : 0; }
export function setForgeLevel(s: RunState, lvl: number) { s.flags.forge = Math.max(0, lvl); if (lvl > 0) st(s).forge.location ??= s.location; }
export function syncForge(s: RunState) { const f = st(s).forge; if (forgeLevel(s) > 0 && !f.location) f.location = s.location; }
export function atForge(s: RunState) { syncForge(s); return forgeLevel(s) > 0 && st(s).forge.location === s.location; }
/** Only Blacksmiths forge Unique weapons (flag "unique_smith" lets a rare event grant it to others). */
/** A smith by profession, or by earned mastery (rank 3+): disciplines are not locked to the profession (roadmap §6.7). */
export function isBlacksmith(s: RunState) { return find('class', s.hero.class)?.powerSystem === 'smithing' || !!s.flags.unique_smith || rankOf(s, TRACK) >= 3; }
/** Martial characters get the full benefit of weapon abilities (Agent C sets flag/mod "martial_affinity"). */
export function isMartial(s: RunState, withMods = true) {
  if (s.flags.martial_affinity || find('class', s.hero.class)?.powerSystem === 'martial') return true;
  // never read modifiers from inside a modifier provider (would recurse)
  return withMods && (modTotals(s, 'martial_affinity', true).add > 0 || modTotals(s, 'weapon:affinity', true).add > 0);
}
/** Heat is the smithing resource; heroes without it pay stamina instead. */
export const heatRes = (s: RunState) => (s.res.heat ? 'heat' : 'stamina');
/** A hired bench counts only where and when it was taken. */
export const benchHere = (s: RunState) => { const b = (s.sys[SYS] as SmithState | undefined)?.bench; return !!b && b.location === s.location && b.turn === s.clock.turn && isOpeningLife(s); };
export const hasHeat = (s: RunState, n: number) => (s.res[heatRes(s)]?.cur ?? 0) >= n;
export function spendHeat(s: RunState, n: number) { const r = s.res[heatRes(s)]; if (r) r.cur = Math.max(0, r.cur - n); }

// ------------------------------------------------------------------ materials
export const matQty = (s: RunState, id: string) => st(s).materials[id] ?? 0;
export function addMat(s: RunState, id: string, qty: number) {
  const m = st(s).materials;
  m[id] = Math.max(0, (m[id] ?? 0) + qty);
  if (!m[id]) delete m[id];
}

// ------------------------------------------------------------------ gear
export function gearById(s: RunState, uid: string | undefined) { return uid ? st(s).gear.find(g => g.uid === uid) : undefined; }
export function equippedWeapon(s: RunState) { return gearById(s, st(s).equipped.weapon); }
export function equippedArmor(s: RunState) {
  const e = st(s).equipped;
  // the off-hand counts as armour only when it holds armour (a shield); an off-hand weapon is read by gearMods
  return (['body', 'head', 'shield', 'hands', 'feet', 'cloak', 'accessory', 'accessory2'] as const).map(k => gearById(s, e[k])).filter((g): g is GearInst => !!g && g.kind === 'armor');
}
export function removeGear(s: RunState, uid: string): GearInst | undefined {
  const S = st(s);
  const i = S.gear.findIndex(g => g.uid === uid);
  if (i < 0) return undefined;
  const [g] = S.gear.splice(i, 1);
  for (const k of Object.keys(S.equipped) as (keyof SmithState['equipped'])[]) if (S.equipped[k] === uid) delete S.equipped[k];
  syncEquipFlags(s);
  return g;
}
/** Mirror the equipped weapon into flags so other systems (martial styles, events) can read it without importing us. */
export function syncEquipFlags(s: RunState) {
  const w = equippedWeapon(s);
  if (w) { s.flags.weapon_type = w.type ?? 'unarmed'; s.flags.weapon_grade = w.grade; } else { delete s.flags.weapon_type; delete s.flags.weapon_grade; }
  const b = gearById(s, st(s).equipped.barding);
  if (b) s.flags.barding_def = b.power; else delete s.flags.barding_def;
}

/** Make an instance from a weapon or armor template. */
export function makeGear(s: RunState, tplId: string, o: { material?: string; quality?: Quality; abilities?: string[]; grade?: Grade; forgedBy?: string; name?: string; uniqueBoost?: boolean } = {}): GearInst | undefined {
  const w = find('weapon', tplId), a = w ? undefined : find('armor', tplId);
  const tpl = w ?? a;
  if (!tpl) return undefined;
  const mat = find('material', o.material ?? tpl.material);
  const tier = mat?.tier ?? 1;
  const q = QUALITY[o.quality ?? 'normal'];
  const base = (w ? w.power : a!.defense) + (tier - 1) * (o.uniqueBoost ? 3 : 2);
  const power = Math.max(1, Math.round(base * (o.uniqueBoost ? 1.25 : 1) * q.power));
  let value = tpl.value * (1 + 0.3 * (tier - 1));
  if (o.uniqueBoost) value = (tpl.value + (mat?.value ?? 0) * 3) * 4;
  const g: GearInst = {
    uid: newId(s, 'g'), tpl: tpl.id, kind: w ? 'weapon' : 'armor', name: o.name ?? (mat && !tpl.material && o.material ? `${mat.name} ${tpl.name}` : tpl.name),
    type: w?.type, slot: a?.slot, grade: o.grade ?? tpl.grade, material: mat?.id, power, abilities: [...(o.abilities ?? tpl.abilities)],
    value: Math.max(1, Math.round(value * q.value)), magical: !!w?.magical, quality: o.quality ?? 'normal', forgedBy: o.forgedBy,
    condition: 100, prov: [{ origin: o.forgedBy ? 'forged' : 'acquired', turn: s.clock.turn, by: o.forgedBy, place: s.location }],
  };
  if (w?.ancient) {
    g.ancient = true; g.dormant = w.ancient.dormant;
    if (w.ancient.sentient) g.loyalty = w.ancient.sentient.loyalty;
  }
  return g;
}
export function addGear(s: RunState, g: GearInst) { st(s).gear.push(g); return g; }

// ------------------------------------------------------------------ abilities & catalysts
/** Roll n distinct abilities. Catalyst tags multiply an ability's weight ×(1 + 3 × matches). Curse abilities (tag "curse") are excluded. */
export function rollAbilities(s: RunState, n: number, tags: string[], o: { rank?: number; exclude?: string[]; legendary?: boolean } = {}): string[] {
  const pool = all('weaponAbility').filter(a => a.tag !== 'curse' && !(o.exclude ?? []).includes(a.id));
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    const left = pool.filter(a => !out.includes(a.id));
    const pick = weighted(s, left, a => {
      let w = RARITY_WEIGHT[a.rarity] ?? 1;
      if ((o.rank ?? 0) >= 5 && (a.rarity === 'epic' || a.rarity === 'legendary')) w *= 2;
      if (o.legendary && (a.rarity === 'epic' || a.rarity === 'legendary')) w *= 4;
      const matches = a.catalysts.filter(c => tags.includes(c)).length;
      return w * (1 + 3 * matches);
    });
    if (!pick) break;
    out.push(pick.id);
  }
  return out;
}
export function curseAbility(s: RunState): string | undefined {
  const curses = all('weaponAbility').filter(a => a.tag === 'curse');
  return curses.length ? curses[Math.floor(rand(s) * curses.length)].id : undefined;
}

/** Resolve one catalyst id into its tags, or a reason it can't be used. Does not consume. */
export function catalystTags(s: RunState, c: string): string[] | string {
  const item = find('item', c);
  if (item) return (s.inventory.find(i => i.id === c)?.qty ?? 0) > 0 ? [c, ...item.tags] : `You have no ${item.name}`;
  const potion = find('potion', c);
  if (potion) {
    const have = REG.effects.has('potion') && hasPotion(s, c);
    return have ? [`potion:${c}`, c, potion.kind, ...potion.tags] : `You have no ${potion.name}`;
  }
  if (c.startsWith('school:')) {
    const id = c.slice(7);
    const self = REG.conditions.has('school') && evalCond(s, { school: { id, rank: 3 } });
    const ally = Object.values(s.npcs).some(n => n.alive && n.location === s.location && (n.skills[c] ?? 0) >= 3 && (s.relations[n.id]?.value ?? 0) > 20);
    if (!self && !ally) return 'No one here can infuse that spell';
    const el = find('school', id)?.element;
    return el ? [c, el] : [c];
  }
  return `Unknown catalyst ${c}`;
}
function hasPotion(s: RunState, id: string) {
  // the alchemy system lists owned potions through the "potion" capability (§17)
  return hasCapability(s, { potion: id });
}

// ------------------------------------------------------------------ rolls
/** Phase 13 balance: +1.5 a rank past Novice (was +2), close to the magic curve, plus a smaller share of the forge. */
export function smithBonus(s: RunState) {
  const r = smithRank(s);
  // at a hired bench, the fine furnace somewhere else is no help
  const level = benchHere(s) && (!atForge(s) || st(s).forge.cold) ? 1 : forgeLevel(s);
  return (r <= 0 ? 0 : 2 + Math.round((r - 1) * 1.5)) + Math.floor(level / 3);
}
export function forgeCheck(dc: number, label = 'forge'): CheckDef { return { dc, using: [{ smithing: true }], label }; }
/** A roll with a fixed bonus (NPC smiths), same tier rules as core checks. */
export function rollWith(s: RunState, bonus: number, dc: number): CheckTier { const die = d20(s); return tierFor(die, die + bonus, dc); }
export const dropTier = (t: CheckTier, n: number): CheckTier => (['fail', 'partial', 'success', 'crit'] as CheckTier[])[Math.max(0, ['fail', 'partial', 'success', 'crit'].indexOf(t) - n)];

/** Turn a check tier into a forged Unique (or its failure). */
export function uniqueFromTier(s: RunState, p: { base: string; material: string; tags: string[]; name?: string }, tier: CheckTier, by: string, rank: number): { gear: GearInst; text: string } | undefined {
  const name = p.name;
  if (tier === 'crit' || tier === 'success') {
    const n = tier === 'crit' ? 3 : 2;
    const g = makeGear(s, p.base, { material: p.material, quality: tier === 'crit' ? 'superb' : 'normal', grade: 'unique', abilities: rollAbilities(s, n, p.tags, { rank }), forgedBy: by, name, uniqueBoost: true });
    if (g) g.magical ||= p.tags.some(t => t.startsWith('school:') || t.startsWith('potion:'));
    return g && { gear: g, text: tier === 'crit' ? 'A masterpiece: the steel sings.' : 'The weapon is born whole.' };
  }
  if (tier === 'partial') {
    const g = makeGear(s, p.base, { material: p.material, quality: 'flawed', grade: 'unique', abilities: rollAbilities(s, 1, p.tags, { rank }), forgedBy: by, name, uniqueBoost: true });
    return g && { gear: g, text: 'It holds, but a flaw runs through it.' };
  }
  if (rand(s) < 0.5) {
    const curse = curseAbility(s);
    const abilities = [...rollAbilities(s, 1, p.tags, { rank }), ...(curse ? [curse] : [])];
    const g = makeGear(s, p.base, { material: p.material, quality: 'cursed', grade: 'unique', abilities, forgedBy: by, name, uniqueBoost: true });
    return g && { gear: g, text: 'Something answered the quench. The weapon is cursed.' };
  }
  const g = makeGear(s, p.base, { material: p.material, quality: 'flawed', grade: 'fine', forgedBy: by });
  return g && { gear: g, text: 'The work shatters. You salvage a plain blade from the pieces.' };
}

// ------------------------------------------------------------------ blueprints (roadmap §6.16)
/** Is this pattern known? Common patterns are; anything finer needs a learned blueprint. */
export function knowsBlueprint(s: RunState, tplId: string) {
  const t = find('weapon', tplId) ?? find('armor', tplId);
  if (!t) return false;
  return t.grade === 'common' || (st(s).blueprints ?? []).includes(tplId);
}
export function learnBlueprint(s: RunState, tplId: string): boolean {
  const S = st(s); S.blueprints ??= [];
  if (S.blueprints.includes(tplId)) return false;
  S.blueprints.push(tplId);
  return true;
}
