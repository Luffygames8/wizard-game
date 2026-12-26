/**
 * Maps capability option ids / trainer service ids to the owning system's XP op.
 * Option id conventions (other systems' capability providers MUST use these so contracts can award XP):
 *   school:<schoolId>   → schoolXp { school }
 *   martial             → martialXp
 *   style:<styleId>     → styleXp { style }
 *   spell:<spellId>     → schoolXp { school: spell.school }
 *   alchemy[:…]         → alchemyXp        (alchemy registers 'alchemy:rank')
 *   smith | smithing    → smithXp          (smithing registers 'smith')
 *   discipline:<track>  → that discipline track (gainXp)
 *   beast:<instanceId>  → beastBond { beast: instanceId }   (bond points, not XP: amount is divided by 10)
 * Anything else (item:*, potion:*, ally:*, tech:*, weapon:*) earns no XP.
 * Ops are only called if registered (REG.effects.has), so a missing system is skipped silently.
 */
import type { Effect } from '../../data/schemas';
import { REG, find, applyEffects, newCtx, gainXp, track, type RunState } from '../../core';

export function xpEffectFor(id: string, amount: number, source: string): Effect | undefined {
  const [kind, ...rest] = id.split(':');
  const arg = rest.join(':');
  if (amount <= 0) return undefined;
  switch (kind) {
    case 'school': return arg ? { op: 'schoolXp', school: arg, amount, source } : undefined;
    case 'martial': return { op: 'martialXp', amount, source };
    case 'style': return arg ? { op: 'styleXp', style: arg, amount, source } : undefined;
    case 'spell': { const sp = find('spell', arg); return sp ? { op: 'schoolXp', school: sp.school, amount, source } : undefined; }
    case 'alchemy': return { op: 'alchemyXp', amount, source };   // 'alchemy' or 'alchemy:rank'
    case 'smith': case 'smithing': return { op: 'smithXp', amount, source };
    case 'beast': { const b = Math.floor(amount / 10); return b > 0 ? { op: 'beastBond', amount: b, beast: arg || '*' } : undefined; }
    default: return undefined;
  }
}
/** Which craft an ability used on a piece of work belongs to (S15: what the work showed). */
export function craftOf(s: RunState, id: string): string | undefined {
  const [kind, ...rest] = id.split(':');
  if (kind === 'discipline') { const t = track(s, rest.join(':')); return t ? (t.system === 'bond' ? 'beasts' : t.system === 'style' ? 'martial' : t.system) : undefined; }
  return ({ school: 'magic', spell: 'magic', martial: 'martial', style: 'martial', alchemy: 'alchemy', smith: 'smithing', smithing: 'smithing', beast: 'beasts' } as Record<string, string>)[kind];
}
/** Award XP for an option id. `amount` is already scaled; the op runs with ctx.scale = 1. Returns the op used. */
export function awardXp(s: RunState, id: string, amount: number, source: string, notes?: string[]): string | undefined {
  if (id.startsWith('discipline:')) { // any discipline track (study system's capability)
    const key = id.slice('discipline:'.length);
    if (!track(s, key) || amount <= 0) return undefined;
    const r = gainXp(s, key, Math.round(amount), source);
    if (r.gained) notes?.push(`+${r.gained} ${key.replace(/_/g, ' ')} XP`);
    return 'discipline';
  }
  const eff = xpEffectFor(id, Math.round(amount), source);
  if (!eff || !REG.effects.has(eff.op)) return undefined;
  const ctx = applyEffects(s, [eff], newCtx({ source }));
  notes?.push(...ctx.notes);
  return eff.op;
}
