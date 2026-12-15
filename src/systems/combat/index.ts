/** Agent L — combat resolver (§3): the `combat` effect, tactical plans, injuries, death, assassinations. */
import { z } from 'zod';
import { EffectZ } from '../../data/schemas';
import { find } from '../../core/db';
import { registerAction, registerEffect, registerSeasonHook } from '../../core/registry';
import { applyEffects, newCtx } from '../../core/effects';
import { chance } from '../../core/rng';
import { log, type RunState } from '../../core/state';
import * as B from './balance';
import { assassinationEffect, canTreat, csys, runCombat, treatInjury, type CombatEffect } from './resolve';

export * from './resolve';
export { simulate } from './engine';
export * as COMBAT_BALANCE from './balance';

import { installOptions } from './options';
export const combatSchema = z.object({
  op: z.literal('combat'), enemy: z.string(), context: z.string().optional(),
  onWin: z.array(EffectZ).optional(), onLose: z.array(EffectZ).optional(), deadly: z.boolean().optional(),
}).strict();

export function install() {
  installOptions();
  registerEffect('combat', (s, e: CombatEffect, ctx) => { runCombat(s, e, ctx); }, { owner: 'combat', schema: combatSchema });

  registerAction<{ injury: string }>({
    id: 'treat_injury', name: 'Treat an injury', category: 'self', desc: 'Seek a cure for a lasting wound.',
    slots: B.TREAT_INJURY_SLOTS, fatigueKey: 'treat_injury',
    available: (s, p) => {
      const curable = s.injuries.filter(id => find('injury', id)?.cure);
      if (!curable.length) return 'hidden';
      if (!p?.injury) return 'Choose an injury';
      return canTreat(s, p.injury);
    },
    run: (s, p, ctx) => (treatInjury(s, p.injury, ctx) ? { ok: true, msg: `Your ${find('injury', p.injury)?.name ?? p.injury} is healed.` } : { ok: false, msg: 'Cannot treat that now.' }),
  });

  // non-permanent injuries mend on their own over time
  registerSeasonHook('combat:injury_mend', 600, (s: RunState) => {
    for (const id of [...s.injuries]) {
      const d = find('injury', id);
      if (d && d.permanent === false && chance(s, B.INJURY_SELF_HEAL_CHANCE)) {
        applyEffects(s, [{ op: 'cure', id }], newCtx({ source: 'combat:mend' }));
        log(s, `Your ${d.name.toLowerCase()} has healed.`, 'good');
      }
    }
  });

  // pending assassin contracts (flag "assassin_contract" = enemy id, or true for enemy "assassin") strike eventually
  registerSeasonHook('combat:assassins', 650, (s: RunState) => {
    const f = s.flags.assassin_contract;
    if (!f) return;
    const enemy = typeof f === 'string' ? f : 'assassin';
    if (!find('enemy', enemy)) return;
    if (!chance(s, B.ASSASSIN_STRIKE_CHANCE)) return;
    log(s, 'Assassins strike in the night!', 'bad');
    applyEffects(s, [assassinationEffect(enemy)], newCtx({ source: 'combat:assassins' }));
    delete s.flags.assassin_contract;
    void csys;
  });
}
