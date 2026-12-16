/**
 * Equipment preview. "What would my statistics be if I changed this?" answered by running the REAL authoritative action (`doAction` with
 * `smith_equip` / `smith_unequip`) on a private copy of the run state and reading the numbers from the same calculators the game uses.
 * Running the real action, not a lookalike, makes the copy byte-identical to the live state after confirming, and means the mode, event and
 * requirement refusals, the 15 minutes, the post-action hooks (clamped resources, feats and titles earned by wielding something grand) are all
 * included and reported. The copy is thrown away; the live state is only read (see preview.test.ts and docs/EQUIPMENT_PREVIEW.md).
 * Architect-reviewed: the only state outside RunState that doAction touches on a copy is identity-keyed caches that die with the copy.
 */
import { ATTRS, type Attr } from '../../data/schemas';
import { find } from '../../core/db';
import { attr, resMax } from '../../core/mods';
import type { RunState } from '../../core/state';
import { doAction, actionView } from '../../core/actions';
import { totalMinutes } from '../../core/clock';
import { equippedAll, isTwoHanded, templateOf, weaponFactor } from './gear';
import { EQUIP_SLOTS, gearById, st, type EquipSlot, type GearInst } from './state';

/** The slots the Character screen shows (barding is the mount's, not the hero's). */
export const HERO_SLOTS = EQUIP_SLOTS.filter(k => k !== 'barding') as Exclude<EquipSlot, 'barding'>[];
export type HeroSlot = (typeof HERO_SLOTS)[number];

export type EquipChange = { kind: 'equip'; uid: string; offhand?: boolean } | { kind: 'unequip'; slot: EquipSlot };

export interface Derived {
  attrs: Record<string, number>;
  /** maximum of every resource the hero has */
  maxes: Record<string, number>;
  attack: number; defence: number;
  /** names, in worn order */
  abilities: string[]; passives: string[]; sets: string[];
}

const modText = (m: { target: string; add?: number; mul?: number }) =>
  `${m.target.replace(/:/g, ' ')} ${m.add !== undefined ? (m.add >= 0 ? `+${m.add}` : `${m.add}`) : ''}${m.mul !== undefined ? `×${m.mul}` : ''}`.trim();

/** Everything about the hero that equipment can change, read through the game's own calculators. Read-only. */
export function derivedStats(s: RunState): Derived {
  const attrs: Record<string, number> = {}; for (const a of ATTRS) attrs[a] = attr(s, a as Attr);
  const maxes: Record<string, number> = {}; for (const id of Object.keys(s.res)) maxes[id] = resMax(s, id);
  if (!s.sys.smithing) return { attrs, maxes, attack: 0, defence: 0, abilities: [], passives: [], sets: [] };
  const worn = equippedAll(s);
  const w = gearById(s, st(s).equipped.weapon);
  const abilities: string[] = []; const passives: string[] = []; const setN: Record<string, number> = {};
  for (const g of worn) {
    // as the engine grants them (gear.ts mod provider and combat options): the MAIN-hand weapon's abilities when it is awake, and armour's; an off-hand weapon grants none
    if (g.kind === 'armor' || (g.uid === w?.uid && !g.dormant)) for (const id of g.abilities) { const a = find('weaponAbility', id); if (a && !abilities.includes(a.name)) abilities.push(a.name); }
    if (!g.dormant) for (const m of templateOf(g)?.mods ?? []) passives.push(modText(m));
    const set = templateOf(g)?.set; if (set) setN[set] = (setN[set] ?? 0) + 1;
  }
  const sets: string[] = [];
  for (const [id, n] of Object.entries(setN)) { const def = find('itemSet', id); if (def) for (const b of def.bonuses) if (n >= b.count) sets.push(`${def.name} (${b.count}): ${b.desc}`); }
  return {
    attrs, maxes, abilities, passives, sets,
    attack: w ? Math.round(w.power * weaponFactor(s, w)) : 0,
    defence: worn.filter(g => g.kind === 'armor' && g.slot !== 'barding').reduce((a, g) => a + g.power, 0),
  };
}

/** Base, what the worn gear adds, what everything else adds, and the effective result, for each attribute and maximum. */
export interface Breakdown { id: string; base: number; gear: number; other: number; total: number }
export function breakdown(s: RunState): { attrs: Breakdown[]; maxes: Breakdown[] } {
  const now = derivedStats(s);
  // the same hero with nothing worn, on a copy: gear's own contribution is the difference (correct for multipliers and set bonuses too)
  let bare = now;
  if (s.sys.smithing && equippedAll(s).length) { const c = structuredClone(s); st(c).equipped = {}; bare = derivedStats(c); }
  const attrs = ATTRS.map(a => ({ id: a, base: s.hero.attrs[a], total: now.attrs[a], gear: now.attrs[a] - bare.attrs[a], other: bare.attrs[a] - s.hero.attrs[a] }));
  const maxes = Object.keys(s.res).map(id => ({ id, base: s.res[id].max, total: now.maxes[id], gear: now.maxes[id] - bare.maxes[id], other: bare.maxes[id] - s.res[id].max }));
  return { attrs, maxes };
}

export interface Line { id: string; before: number; after: number; delta: number }
export interface Preview {
  ok: boolean; why?: string;
  /** the slot the piece would really end up in (it can differ from the one chosen, e.g. a second accessory) */
  slot?: EquipSlot;
  attrs: Line[]; maxes: Line[]; attack: Line; defence: Line;
  abilities: { added: string[]; removed: string[] }; passives: { added: string[]; removed: string[] }; sets: { added: string[]; removed: string[] };
  /** pieces that would come off to make room (a two-handed weapon empties the off-hand) */
  displaced: string[];
  /** what confirming would ALSO do, beyond the gear itself: time, new log lines (feats, titles), a turning season, a victory, a pending event */
  consequences: { minutes: number; seasonTurns: boolean; notes: string[]; victory: boolean; pending: boolean };
}

const line = (id: string, b: number, a: number): Line => ({ id, before: b, after: a, delta: a - b });
const diff = (b: string[], a: string[]) => ({ added: a.filter(x => !b.includes(x)), removed: b.filter(x => !a.includes(x)) });

const paramsOf = (c: EquipChange) => (c.kind === 'equip' ? { id: 'smith_equip', params: { uid: c.uid, offhand: c.offhand } } : { id: 'smith_unequip', params: { slot: c.slot } });
const noConsequences = { minutes: 0, seasonTurns: false, notes: [], victory: false, pending: false };
const emptyPreview = (why: string): Preview => ({ ok: false, why, attrs: [], maxes: [], attack: line('attack', 0, 0), defence: line('defence', 0, 0), abilities: { added: [], removed: [] }, passives: { added: [], removed: [] }, sets: { added: [], removed: [] }, displaced: [], consequences: noConsequences });

/** The two private copies: the hero as they are, and the hero after the real action ran. Exported for the tests. */
export function previewStates(s: RunState, change: EquipChange): { before: RunState; after: RunState; ok: boolean; msg: string } {
  const before = structuredClone(s); const after = structuredClone(s);
  const { id, params } = paramsOf(change);
  const r = doAction(after, id, params);
  return { before, after, ok: r.ok, msg: r.msg ?? '' };
}

export function previewEquip(s: RunState, change: EquipChange): Preview {
  if (!s.sys.smithing) return emptyPreview('You carry no gear.');
  const { before: b, after: a, ok, msg } = previewStates(s, change);
  if (!ok) return emptyPreview(msg || 'You cannot do that now.');
  const db = derivedStats(b), da = derivedStats(a);
  const E = st(a).equipped;
  const slot = change.kind === 'equip' ? (Object.keys(E) as EquipSlot[]).find(k => E[k] === change.uid) : change.slot;
  const wornBefore = Object.values(st(b).equipped);
  const displaced = wornBefore.filter(u => u && !Object.values(E).includes(u) && !(change.kind === 'equip' && u === change.uid)).map(u => gearById(b, u)?.name ?? '').filter(Boolean);
  // new log lines are what the post-action hooks reported: feats, titles, level-ups
  const added = a.log.length - b.log.length; const notes: string[] = [];
  if (b.log.length < 120) for (const l of a.log.slice(0, Math.max(0, added))) notes.push(l.text);
  else { const top = b.log[0]; for (const l of a.log) { if (top && l.turn === top.turn && l.text === top.text) break; notes.push(l.text); } }   // the log is capped: fall back to matching
  return {
    ok: true, slot,
    attrs: ATTRS.map(x => line(x, db.attrs[x], da.attrs[x])),
    maxes: Object.keys(db.maxes).map(id => line(id, db.maxes[id], da.maxes[id])),
    attack: line('attack', db.attack, da.attack), defence: line('defence', db.defence, da.defence),
    abilities: diff(db.abilities, da.abilities), passives: diff(db.passives, da.passives), sets: diff(db.sets, da.sets), displaced,
    consequences: { minutes: totalMinutes(a) - totalMinutes(b), seasonTurns: a.clock.turn !== b.clock.turn, notes: notes.reverse(), victory: !!a.victory && !b.victory, pending: !!a.pending && !b.pending },
  };
}

// ------------------------------------------------------------------ what can go in a slot
const compatible = (slot: HeroSlot, g: GearInst): { ok: boolean; offhand: boolean } => {
  if (slot === 'weapon') return { ok: g.kind === 'weapon', offhand: false };
  if (slot === 'shield') return g.kind === 'armor' ? { ok: g.slot === 'shield', offhand: false } : { ok: !isTwoHanded(g), offhand: true };
  if (slot === 'accessory' || slot === 'accessory2') return { ok: g.kind === 'armor' && g.slot === 'accessory', offhand: false };
  return { ok: g.kind === 'armor' && g.slot === slot, offhand: false };
};

export interface Candidate {
  uid: string; name: string; kind: GearInst['kind']; type?: string; grade: string; quality: string; unique: boolean; power: number; powerLabel: string;
  abilities: string[]; effects: string[]; requires?: string; set?: string; dormant: boolean;
  /** worn right now, and where */
  equippedIn?: EquipSlot;
  offhand: boolean;
  /** why it cannot be equipped, from the engine's own check */
  why?: string;
}
export function candidatesFor(s: RunState, slot: HeroSlot): Candidate[] {
  if (!s.sys.smithing) return [];
  const E = st(s).equipped;
  return st(s).gear.map(g => ({ g, c: compatible(slot, g) })).filter(x => x.c.ok).map(({ g, c }): Candidate => {
    const tpl = templateOf(g);
    const equippedIn = (Object.keys(E) as EquipSlot[]).find(k => E[k] === g.uid);
    let why: string | undefined;
    const v = actionView(s, 'smith_equip', { uid: g.uid, offhand: c.offhand }); if (!v.ok) why = v.why;    // the engine's own verdict: mode, pending event, requirements, hands
    else if (equippedIn === slot) why = 'Already worn here';
    else if (equippedIn && (slot === 'accessory' || slot === 'accessory2')) why = 'Already worn';
    return {
      uid: g.uid, name: g.name, kind: g.kind, type: g.type ?? g.slot, grade: g.grade, quality: g.quality, unique: g.grade === 'unique' || g.grade === 'legendary' || !!g.ancient,
      power: g.power, powerLabel: g.kind === 'weapon' ? `Attack ${g.power}` : `Defence ${g.power}`,
      abilities: g.dormant ? ['??? (dormant)'] : g.abilities.map(id => find('weaponAbility', id)?.name ?? id),
      effects: g.dormant ? [] : (tpl?.mods ?? []).map(modText),
      requires: tpl?.requires ? `${tpl.requires.attr} ${tpl.requires.min}` : undefined,
      set: tpl?.set ? find('itemSet', tpl.set)?.name ?? tpl.set : undefined,
      dormant: !!g.dormant, equippedIn, offhand: c.offhand, why,
    };
  }).sort((a, b) => Number(!!b.equippedIn) - Number(!!a.equippedIn) || b.power - a.power || a.name.localeCompare(b.name));
}

/** What is in a slot right now. */
export function wornIn(s: RunState, slot: HeroSlot): GearInst | undefined { return s.sys.smithing ? gearById(s, st(s).equipped[slot]) : undefined; }
