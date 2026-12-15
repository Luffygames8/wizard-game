/**
 * Action options API: every action that needs parameters offers them (UI pickers, bots), and building options or
 * checking each option's availability never throws — at run start for every class, and through a stretch of play.
 */
import { it, expect } from 'vitest';
import { boot } from '../boot';
import { all } from '../db';
import { newRun } from '../run';
import { REG, optionsOf } from '../registry';
import { actionMenu, actionView, doAction, listActionOptions } from '../actions';
import { choiceViews, choose, closeEvent } from '../events';
import { pick, rint } from '../rng';
import type { RunState } from '../state';

boot();
/** Bare-action reasons that mean "you must pick a parameter". */
const NEEDS_PARAM = /^(choose|name the|pick)\b/i;

function checkAll(s: RunState, where: string) {
  for (const id of REG.actions.keys()) {
    const bare = actionView(s, id);
    if (bare.why && NEEDS_PARAM.test(bare.why)) expect(optionsOf(id), `${id} needs params ("${bare.why}") but has no options (${where})`).toBeTruthy();
    if (!optionsOf(id)) continue;
    const opts = listActionOptions(s, id);
    for (const o of opts) { expect(typeof o.label).toBe('string'); expect(o.slots).toBeGreaterThanOrEqual(0); }
  }
  actionMenu(s);
}

it('every class: options exist for param actions and never throw at run start', () => {
  for (const cls of all('class').map(c => c.id)) {
    const s = newRun({ startAge: 16, mode: 'custom', seed: 42, class: cls, race: 'human' });
    checkAll(s, `${cls} start`);
  }
});

it('picking random menu options through play never throws', () => {
  for (const cls of all('class').map(c => c.id)) {
    const s = newRun({ startAge: 16, mode: 'custom', seed: 7 + cls.length, class: cls, race: 'human' });
    for (let i = 0; i < 250 && s.status === 'active'; i++) {
      if (s.pending) {
        if (s.pending.result) closeEvent(s);
        else { const c = choiceViews(s).filter(v => v.enabled); if (c.length) choose(s, pick(s, c).index); else closeEvent(s); }
        continue;
      }
      if (i % 25 === 0) checkAll(s, `${cls} step ${i}`);
      const menu = actionMenu(s).filter(a => a.ok && a.id !== 'end_season');
      if (!menu.length || rint(s, 1, 6) === 1) { doAction(s, 'end_season'); continue; }
      const a = pick(s, menu);
      const okOpts = (a.options ?? []).filter(o => o.ok);
      const r = okOpts.length && !(a.bareOk && rint(s, 0, 1)) ? doAction(s, a.id, pick(s, okOpts).params) : doAction(s, a.id);
      expect(typeof r.ok).toBe('boolean');
    }
  }
}, 120_000);
