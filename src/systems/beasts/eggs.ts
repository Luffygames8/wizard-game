/**
 * Eggs (§9): found or bought, incubated over seasons with needs, neglect → wrong hatch or no hatch.
 * Breeding (Tamer rank 4+): pair two bonded beasts → an egg with inherited traits.
 */
import { deed } from '../../core/deeds';
import { find, all, weighted, chance, pick, evalCond, newId, log, bump, seasonName, timeOfDay, applyEffects, type Ctx, type RunState } from '../../core';
import {
  st, eggDef, beastDef, rarityIdx, EGG_WEIGHT, MAX_EGGS, makeBeast, addToParty, tamerXp, curRegion, baseForm, elementsOf,
  type EggInst, type Need, type BeastInst,
} from './model';

export const NEEDS: Need[] = ['heat', 'cold', 'mana', 'moonlight', 'darkness', 'water', 'song'];
/** party element that passively provides a need */
export const ELEMENT_NEED: Record<string, Need> = { fire: 'heat', ice: 'cold', arcane: 'mana', water: 'water', shadow: 'darkness', spirit: 'moonlight', sound: 'song' };
export const MANA_COST = 5;
export const BREED_GOLD = 20;
export const BREED_COOLDOWN = 4;

/** Roll an egg id from the current region's egg pool (rarer eggs are less likely). */
export function rollEggFromPool(s: RunState): string | undefined {
  const pool = (curRegion(s)?.eggPool ?? []).filter(id => eggDef(id));
  return weighted(s, pool, id => EGG_WEIGHT[rarityIdx(eggDef(id)!.rarity)])!;
}
export function addEgg(s: RunState, id: string, ctx: Ctx, extra: Partial<EggInst> = {}): EggInst | undefined {
  const d = eggDef(id);
  if (!d) { ctx.notes.push(`Unknown egg ${id}`); return undefined; }
  const b = st(s);
  if (b.eggs.length >= MAX_EGGS) {
    const g = Math.floor(d.value / 2);
    applyEffects(s, [{ op: 'gold', amount: g }], ctx);
    ctx.notes.push(`No room to incubate ${d.name}; you sell it`);
    return undefined;
  }
  const egg: EggInst = { uid: newId(s, 'egg'), def: id, gotTurn: s.clock.turn, progress: 0, neglect: 0, met: [], traits: [], ...extra };
  b.eggs.push(egg);
  bump(s, 'eggsFound');
  ctx.notes.push(`+ ${d.name}`);
  log(s, `You take in ${d.name}. It needs ${d.incubation.needs.join(', ') || 'only time'} for ${d.incubation.seasons} season(s).`, 'good');
  return egg;
}

const tagged = (s: RunState, tag: string) => s.inventory.some(i => i.qty > 0 && (find('item', i.id)?.tags.includes(tag) ?? false));
const partyElement = (s: RunState, need: Need) => st(s).party.some(b => b.injured <= 0 && elementsOf(b).some(e => ELEMENT_NEED[e] === need));

/** Needs met without effort this season: flags "incubate:<need>", party elements, winter cold. */
export function passiveNeed(s: RunState, need: Need): boolean {
  if (s.flags[`incubate:${need}`]) return true;
  if (partyElement(s, need)) return true;
  if (need === 'cold' && seasonName(s) === 'winter') return true;
  return false;
}
/** Needs you can meet by tending the egg right now (incubate action). Mana costs MANA_COST mana per tending. */
export function activeNeed(s: RunState, need: Need): boolean {
  if (passiveNeed(s, need)) return true;
  const loc = find('location', s.location);
  const svc = (x: string) => !!loc?.services.some(v => v === x || v.startsWith(`${x}:`));
  switch (need) {
    case 'heat': return svc('forge') || tagged(s, 'heat');
    case 'cold': return tagged(s, 'cold');
    case 'mana': return (s.res.mana?.cur ?? 0) >= MANA_COST || tagged(s, 'mana');
    case 'moonlight': return timeOfDay(s) === 'night' || tagged(s, 'moonlight');
    case 'darkness': return timeOfDay(s) === 'night' || loc?.kind === 'dungeon' || tagged(s, 'darkness');
    case 'water': return svc('port') || svc('water') || loc?.kind === 'wild' || tagged(s, 'water');
    case 'song': return true; // you can always sing to it
  }
  return false;
}
/** Tend every egg: mark each need you can meet now. Returns the needs newly met. */
export function tendEggs(s: RunState, ctx: Ctx): number {
  const b = st(s);
  let met = 0, manaPaid = false;
  for (const egg of b.eggs) {
    const d = eggDef(egg.def); if (!d) continue;
    for (const n of d.incubation.needs) {
      if (egg.met.includes(n) || !activeNeed(s, n)) continue;
      if (n === 'mana' && !passiveNeed(s, n) && !tagged(s, 'mana') && !manaPaid) { s.res.mana.cur -= MANA_COST; manaPaid = true; }
      egg.met.push(n); met++;
    }
  }
  ctx.notes.push(met ? `${met} incubation need(s) met` : 'Nothing more you can do for the eggs right now');
  return met;
}

/** Death threshold: neglecting at least half of all needs over the incubation kills the egg (min 3). */
export const deathAt = (d: NonNullable<ReturnType<typeof eggDef>>) => Math.max(3, Math.ceil((d.incubation.needs.length * d.incubation.seasons) / 2));

/** Season hook: progress each egg; neglect accumulates; hatch or die. */
export function incubateSeason(s: RunState) {
  const b = st(s);
  for (const egg of [...b.eggs]) {
    const d = eggDef(egg.def);
    if (!d) { b.eggs.splice(b.eggs.indexOf(egg), 1); continue; }
    const needs = d.incubation.needs;
    for (const n of needs) if (!egg.met.includes(n) && passiveNeed(s, n)) egg.met.push(n);
    const unmet = needs.filter(n => !egg.met.includes(n)).length;
    egg.neglect += unmet;
    // a season counts when at least half its needs were met
    if (unmet <= needs.length / 2) egg.progress++;
    egg.met = [];
    if (egg.neglect >= deathAt(d)) {
      b.eggs.splice(b.eggs.indexOf(egg), 1);
      bump(s, 'eggsLost');
      log(s, `${d.name} has gone cold. Nothing will hatch from it.`, 'bad');
      continue;
    }
    if (egg.progress >= d.incubation.seasons) { b.eggs.splice(b.eggs.indexOf(egg), 1); hatch(s, egg); }
  }
}

/** Hatch: weighted by Egg.hatches with conds (bred eggs prefer the parents' lines). Neglect risks a wrong hatch. */
export function hatch(s: RunState, egg: EggInst, notes: string[] = []): BeastInst | undefined {
  const d = eggDef(egg.def)!;
  const valid = d.hatches.filter(h => beastDef(h.beast));
  if (!valid.length) return undefined;
  let pool = valid.filter(h => evalCond(s, h.cond));
  if (egg.parents?.length) { const fromParents = pool.filter(h => egg.parents!.includes(h.beast)); if (fromParents.length) pool = fromParents; }
  if (!pool.length) pool = valid;
  let entry = weighted(s, pool, h => h.weight)!;
  const traits = [...egg.traits];
  const wrong = egg.neglect > 0 && chance(s, Math.min(0.9, 0.3 * egg.neglect));
  if (wrong) {
    const others = valid.filter(h => h.beast !== entry.beast);
    if (others.length) entry = pick(s, others);
    if (!traits.includes('stunted')) traits.push('stunted');
    log(s, `Neglect has marked the hatchling from ${d.name}.`, 'bad');
  }
  const inst = makeBeast(s, entry.beast, { bond: 1, loyalty: 80, traits, element2: egg.element2 });
  bump(s, 'beastsHatched');
  log(s, `${d.name} hatches: ${inst.name}!`, 'gold');
  addToParty(s, inst, notes);
  tamerXp(s, 10 + 8 * rarityIdx(d.rarity), 'hatch');
  if (!wrong) deed(s, { craft: 'beasts', kind: 'hatch', diff: rarityIdx(d.rarity) + 1 });
  return inst;
}

// ------------------------------------------------------------------ breeding
export function breedCheck(s: RunState, a?: BeastInst, b?: BeastInst): true | string {
  if (!a || !b || a.uid === b.uid) return 'Choose two different beasts';
  if (a.bond < 3 || b.bond < 3) return 'Both beasts need Bond 3+';
  if (a.loyalty < 50 || b.loyalty < 50) return 'Both beasts need to be loyal (50+)';
  if (a.injured > 0 || b.injured > 0) return 'An injured beast cannot breed';
  const cd = (x: BeastInst) => x.lastBred !== undefined && s.clock.turn - x.lastBred < BREED_COOLDOWN;
  if (cd(a) || cd(b)) return 'One of them bred too recently';
  if (st(s).eggs.length >= 3) return 'No room for another egg';
  if (!breedEgg(a, b)) return 'These two cannot produce an egg';
  return true;
}
/** The egg type two beasts produce: one whose hatches include their base forms (both preferred), else one sharing an element. */
export function breedEgg(a: BeastInst, b: BeastInst): string | undefined {
  const ba = baseForm(a.def), bb = baseForm(b.def);
  let best: string | undefined, score = 0;
  for (const e of all('egg')) {
    const hs = e.hatches.map(h => h.beast);
    let sc = (hs.includes(ba) ? 2 : 0) + (hs.includes(bb) ? 2 : 0);
    if (!sc) {
      const els = new Set([...elementsOf(a), ...elementsOf(b)]);
      if (hs.some(h => els.has(beastDef(h)?.element ?? ''))) sc = 1;
    }
    if (sc > score) { score = sc; best = e.id; }
  }
  return best;
}
/** Inherited traits: each parent passes on its traits (50%) and its strongest stat as a trait (50%); never "stunted". Max 3. */
export function inherit(s: RunState, a: BeastInst, b: BeastInst): { traits: string[]; element2?: string } {
  const out = new Set<string>();
  for (const p of [a, b]) {
    for (const t of p.traits) if (t !== 'stunted' && chance(s, 0.5)) out.add(t);
    const base = beastDef(p.def)?.stats;
    if (base && chance(s, 0.5)) {
      const top = base.atk >= base.spd && base.atk >= base.def ? 'mighty' : base.spd >= base.def ? 'swift' : 'hardy';
      out.add(top);
    }
  }
  const ea = beastDef(a.def)?.element, eb = beastDef(b.def)?.element;
  const element2 = ea && eb && ea !== eb && chance(s, 0.5) ? eb : undefined;
  return { traits: [...out].slice(0, 3), element2 };
}
export function breed(s: RunState, a: BeastInst, b: BeastInst, ctx: Ctx): EggInst | undefined {
  const eggId = breedEgg(a, b)!;
  const { traits, element2 } = inherit(s, a, b);
  a.lastBred = b.lastBred = s.clock.turn;
  const egg = addEgg(s, eggId, ctx, { traits, parents: [baseForm(a.def), baseForm(b.def)], element2 });
  if (egg) { bump(s, 'beastsBred'); tamerXp(s, 25, 'breed', ctx.scale); }
  return egg;
}
