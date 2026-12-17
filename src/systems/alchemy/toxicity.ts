/** Toxicity (§7): drinking potions and failed experiments add it; ≥60 brings sickness and sometimes permanent traits. 100 kills (core loss check). */
import { all, applyEffects, chance, find, log, pick, type Ctx, type RunState } from '../../core';
import type { Modifier } from '../../data/schemas';
import { alc, isAlchemist, SICKNESS_AT, tolerance, type PotionDef } from './state';

/** Built-in trait ids (implemented as injuries + flag `alchemy:trait:<id>`). Content may define injuries with these ids
 *  (or any id starting `tox_good_` / `tox_bad_`) to give them mods; built-ins without content get the fallback mods below. */
export const DEFAULT_TRAITS: Record<string, { good: boolean; name: string; mods: Modifier[] }> = {
  tox_good_iron_gut: { good: true, name: 'Iron Gut', mods: [{ target: 'toxicity:tolerance', mul: 1.3 }] },
  tox_good_night_sight: { good: true, name: 'Night Sight', mods: [{ target: 'attr:agility', add: 1 }] },
  tox_bad_tremors: { good: false, name: 'Tremors', mods: [{ target: 'check:alchemy', add: -2 }] },
  tox_bad_ashen_skin: { good: false, name: 'Ashen Skin', mods: [{ target: 'attr:charisma', add: -1 }] },
  tox_bad_weak_lungs: { good: false, name: 'Weak Lungs', mods: [{ target: 'res:stamina:max', add: -10 }] },
};
function traitPool(good: boolean): string[] {
  const fromContent = all('injury').map(i => i.id).filter(id => id.startsWith(good ? 'tox_good_' : 'tox_bad_'));
  const builtin = Object.entries(DEFAULT_TRAITS).filter(([, t]) => t.good === good).map(([id]) => id);
  return [...new Set([...fromContent, ...builtin])].sort();
}
/** Fallback modifiers for built-in traits that have no injury content. */
export function traitMods(s: RunState): Modifier[] {
  return alc(s).traits.flatMap(id => (find('injury', id) ? [] : DEFAULT_TRAITS[id]?.mods ?? []));
}

/** Add toxicity, divided by tolerance. Returns the amount actually added. May trigger sickness. */
export function addToxicity(s: RunState, raw: number, ctx: Ctx, opts: { tolerance?: boolean; sickness?: boolean } = {}): number {
  if (raw <= 0) return 0;
  const r = (s.res.toxicity ??= { cur: 0, max: 100 });
  const amt = Math.max(1, Math.round(opts.tolerance === false ? raw : raw / tolerance(s)));
  const before = r.cur;
  r.cur = Math.min(100, r.cur + amt);
  ctx.notes.push(`+${r.cur - before} toxicity`);
  if (opts.sickness !== false && r.cur >= SICKNESS_AT) sicknessRoll(s, ctx, (r.cur - 50) / 60);
  return r.cur - before;
}
export const toxicityOf = (s: RunState) => s.res.toxicity?.cur ?? 0;

/** A bout of toxic sickness (with probability p): lose health and stamina; sometimes gain a permanent trait. */
export function sicknessRoll(s: RunState, ctx: Ctx, p: number): boolean {
  if (!chance(s, Math.max(0, Math.min(1, p)))) return false;
  const tox = toxicityOf(s);
  const a = alc(s);
  a.sickness++;
  const hp = 5 + Math.floor(Math.max(0, tox - SICKNESS_AT) / 4);
  applyEffects(s, [{ op: 'res', id: 'health', amount: -hp }, { op: 'res', id: 'stamina', amount: -10 }], ctx);
  log(s, 'Toxic sickness: fever, cramps and a ringing in your ears.', 'bad');
  if (chance(s, tox >= 80 ? 0.35 : 0.25)) {
    const good = chance(s, isAlchemist(s) ? 0.5 : 0.4);
    const pool = traitPool(good).filter(id => !a.traits.includes(id));
    if (pool.length) {
      const id = pick(s, pool);
      a.traits.push(id);
      applyEffects(s, [{ op: 'injury', id }, { op: 'flag', id: `alchemy:trait:${id}` }], ctx);
      const name = find('injury', id)?.name ?? DEFAULT_TRAITS[id]?.name ?? id;
      log(s, `The poison leaves its mark for good: ${name}.`, good ? 'good' : 'bad');
    }
  }
  return true;
}

/** Drink a potion: apply its effects and its toxicity (with tolerance). The caller removes it from the inventory. */
export function drinkPotion(s: RunState, p: PotionDef, ctx: Ctx) {
  applyEffects(s, p.effects, ctx);
  addToxicity(s, p.toxicity, ctx);
}
