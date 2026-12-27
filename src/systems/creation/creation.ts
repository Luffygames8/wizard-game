/**
 * Creation helpers for the UI (§2.1): option lists per part honoring meta unlocks, and per-part "Random" in custom
 * mode. Core newRun already supports preset/custom/random modes; `resolveRandomParts` turns every part set to
 * RANDOM into a concrete pick (seeded, budget-aware) before calling newRun.
 */
import { all, creationCost, find, isUnlocked, isRevealed, newRun, seedFromString, pick, raceBudget, type MetaState, type NewRunOpts, type RunState } from '../../core';
import { newMeta } from '../../core/meta';
import { cs } from './state';

export const RANDOM = 'random';
export const CREATION_PARTS = ['class', 'race', 'lineage', 'background', 'family', 'gift', 'flaw'] as const;
export type CreationPart = (typeof CREATION_PARTS)[number] | 'preset';

export interface CreationOption {
  id: string; name: string; desc: string;
  /** creation-point cost (negative = refund) */
  cost: number;
  locked: boolean; unlock?: string;
  random?: boolean;
}
type Named = { id: string; name: string; desc: string; unlock?: string };
const opt = (x: Named, cost: number, meta: MetaState): CreationOption => ({ id: x.id, name: x.name, desc: x.desc, cost, locked: !isUnlocked(meta, x.unlock), unlock: x.unlock });

/**
 * Options for one creation part. `mode` custom adds a leading Random entry (except for 'preset').
 * 'lineage' needs the chosen race (`race`); with a random race only Random is offered.
 */
export function creationOptions(part: CreationPart, meta: MetaState = newMeta(), o: { mode?: NewRunOpts['mode']; race?: string } = {}): CreationOption[] {
  let list: CreationOption[] = [];
  switch (part) {
    case 'class': list = all('class').map(c => opt(c, 0, meta)); break;
    case 'race': list = all('race').map(r => opt(r, 0, meta)); break;
    case 'lineage': list = o.race && o.race !== RANDOM ? (find('race', o.race)?.lineages ?? []).map(l => opt(l, 0, meta)) : []; break;
    case 'background': list = all('background').filter(b => b.kind === 'upbringing').map(b => opt(b, b.cost, meta)); break;
    case 'preset': list = all('background').filter(b => b.kind === 'preset').map(b => opt(b, b.cost, meta)); break;
    case 'family': list = all('family').map(f => opt(f, f.cost, meta)); break;
    case 'gift': list = all('gift').map(t => opt(t, t.cost, meta)); break;
    case 'flaw': list = all('flaw').map(f => opt(f, -f.refund, meta)); break;
  }
  // Phase 12: content not yet discovered by any life is not shown at all (owned or discovered-but-unbought shows as locked)
  list = list.filter(x => !x.unlock || isRevealed(meta, x.unlock) || meta.unlocks.includes(x.unlock));
  if ((o.mode ?? 'custom') === 'custom' && part !== 'preset') {
    const hasChoices = part !== 'lineage' || !o.race || o.race === RANDOM || list.length > 0;
    if (hasChoices) list.unshift({ id: RANDOM, name: 'Random', desc: 'Leave this to fate.', cost: 0, locked: false, random: true });
  }
  return list;
}

/**
 * Resolve every part set to RANDOM (custom mode only). Picks are seeded from the run seed, never locked, and stay
 * within the point budget: fixed parts are costed first, then a random flaw (its refund helps), then the rest.
 * Returns opts with a concrete numeric seed, plus the list of parts that were rolled.
 */
export function resolveRandomParts(o: NewRunOpts, meta: MetaState = newMeta()): { opts: NewRunOpts; rolled: string[] } {
  const seed = o.seed === undefined ? (Date.now() | 0) : typeof o.seed === 'number' ? o.seed | 0 : seedFromString(o.seed);
  const out: NewRunOpts = { ...o, seed };
  const rolled: string[] = [];
  if (o.mode !== 'custom') return { opts: out, rolled };
  const r = { rng: (seed ^ 0x5eed_a11) | 0 };
  const ok = (x: { unlock?: string }) => isUnlocked(meta, x.unlock);
  const isR = (k: keyof NewRunOpts) => out[k] === RANDOM;
  const spent = () => creationCost(out).cost; // parts still set to RANDOM resolve to nothing and cost 0
  const roll = (k: 'class' | 'race' | 'lineage' | 'background' | 'family' | 'gift' | 'flaw', pool: { id: string }[]) => {
    rolled.push(k);
    (out as unknown as Record<string, unknown>)[k] = pool.length ? pick(r, pool).id : undefined;
  };
  if (isR('class')) roll('class', all('class').filter(ok));
  // a random part must leave room for what was already chosen: races have different budgets
  const fits = (change: Partial<NewRunOpts>) => { const c = creationCost({ ...out, ...change }); return c.cost <= c.budget; };
  const affordable = <T extends { id: string }>(pool: T[], k: 'race' | 'lineage') => { const f = pool.filter(x => fits({ [k]: x.id })); return f.length ? f : pool; };
  if (isR('race')) roll('race', affordable(all('race').filter(ok), 'race'));
  if (isR('lineage') || (rolled.includes('race') && out.lineage && out.lineage !== RANDOM)) {
    roll('lineage', find('race', out.race)?.lineages ?? []);
  }
  if (isR('flaw')) roll('flaw', all('flaw'));
  for (const k of ['background', 'family', 'gift'] as const) {
    if (!isR(k)) continue;
    const left = raceBudget(out.race).budget - spent();
    const pool: { id: string }[] = k === 'background' ? all('background').filter(b => b.kind === 'upbringing' && ok(b) && b.cost <= left)
      : k === 'family' ? all('family').filter(f => f.cost <= left)
      : all('gift').filter(t => ok(t) && t.cost <= left);
    roll(k, pool);
  }
  return { opts: out, rolled };
}

/** Start a run, resolving per-part Random first. Records the rolled parts in s.sys.creation.randomParts. */
export function startRun(o: NewRunOpts, meta: MetaState = newMeta()): RunState {
  const { opts, rolled } = resolveRandomParts(o, meta);
  const s = newRun(opts, meta);
  cs(s).randomParts = rolled;
  return s;
}
