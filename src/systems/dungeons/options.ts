/** Parameter choices for dungeon actions (UI pickers, bots). Behaviour lives in index.ts / delve.ts. */
import { registerActionOptions, type ActionOption } from '../../core/registry';
import type { RunState } from '../../core/state';
import { dungeonsAt, eligibleCompanions, suggestedSupplies, supplyCost } from './delve';
import { delveOf, type Supply } from './state';

type EnterParams = { dungeon: string; supplies?: Partial<Record<Supply, number>>; companions?: string[] };
const supText = (sup: Partial<Record<Supply, number>>) => Object.entries(sup).filter(([, n]) => n).map(([k, n]) => `${n} ${k}`).join(', ') || 'no supplies';

export function installOptions() {
  registerActionOptions<EnterParams>('dungeon_enter', (s: RunState) => {
    const comps = eligibleCompanions(s).slice(0, 3);
    return dungeonsAt(s).flatMap(d => {
      const sug = suggestedSupplies(d);
      const half = Object.fromEntries(Object.entries(sug).map(([k, n]) => [k, Math.ceil(n / 2)])) as Partial<Record<Supply, number>>;
      const group = `${d.name} (tier ${d.tier})`;
      const o: ActionOption<EnterParams>[] = [
        { label: `${d.name}: well supplied`, params: { dungeon: d.id, supplies: sug, companions: comps }, hint: `${supText(sug)} · ${supplyCost(sug)} gold${comps.length ? ` · ${comps.length} companion(s)` : ''}`, group },
        { label: `${d.name}: light pack`, params: { dungeon: d.id, supplies: half, companions: comps }, hint: `${supText(half)} · ${supplyCost(half)} gold`, group },
        { label: `${d.name}: no supplies`, params: { dungeon: d.id, supplies: {}, companions: comps }, hint: 'Free, and dangerous', group },
      ];
      return o;
    });
  });
  registerActionOptions<{ supply: Supply }>('dungeon_use', s => {
    const d = delveOf(s); if (!d) return [];
    return [
      { label: `Drink a potion (${d.supplies.potions} left)`, params: { supply: 'potions' as Supply }, hint: 'Restores health' },
      { label: `Eat a ration (${d.supplies.food} left)`, params: { supply: 'food' as Supply }, hint: 'Restores stamina and sanity' },
    ];
  });
}
