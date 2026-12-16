/**
 * Random bot: each step picks a uniformly random available action (then random valid params) and random event /
 * room choices. Lets one season in eight pass idly. This is the "button masher" baseline (GDD: loses > 85%).
 */
import { REG } from '../../core/registry';
import { actionView } from '../../core/actions';
import { pick, rint, shuffle } from '../../core/rng';
import { GENERATORS } from '../candidates';
import { profile } from '../policy';
import type { Bot } from './types';
import { inDelve } from './common';

let ids: string[] | undefined;
export const randomBot: Bot = {
  id: 'random',
  weights: profile({}),
  act(s, ctx) {
    if (!inDelve(s) && rint(ctx.rng, 1, 8) === 1) return { id: 'end_season' };
    ids ??= [...REG.actions.keys()].filter(id => id !== 'end_season' && id !== 'contract_board' && !id.startsWith('spatial_') && id !== 'sleep');
    for (const id of shuffle(ctx.rng, ids)) {
      const gen = GENERATORS[id] as ((x: typeof s) => any[]) | undefined;
      let params: any[] = [undefined];
      if (gen) {
        try { if (actionView(s, id, undefined).why === 'hidden') continue; } catch { /* */ }
        params = shuffle(ctx.rng, gen(s)).slice(0, 4);
      }
      for (const p of params) { try { if (actionView(s, id, p).ok) return { id, params: p }; } catch { /* */ } }
    }
    return { id: 'end_season' };
  },
  chooseEvent(_s, views, ctx) {
    const en = views.filter(v => v.enabled);
    return en.length ? pick(ctx.rng, en).index : views[0].index;
  },
  chooseVictory(_s, ctx) { return rint(ctx.rng, 0, 1) ? 'continue' : 'end'; },
  chooseRoom(_s, v, ctx) {
    const en = v.choices.filter(c => c.enabled);
    return en.length ? pick(ctx.rng, en).key : 'leave';
  },
};
