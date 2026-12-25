/** S9: an interest made one's own opens one more way through a problem; it never pays more and never shows talent. */
import { describe, it, expect } from 'vitest';
import { boot } from '../../core/boot';
import { choiceViews, find, startEvent, type RunState } from '../../core';
import { interestsView } from '../childhood';
import { morning } from './grown.test.helpers';

boot();
type S = RunState;
const PROBLEMS = ['yr_p_well', 'yr_p_sick', 'yr_p_fight', 'yr_p_lost'];
const offered = (s: S, id: string) => { s.pending = undefined; s.queue = []; startEvent(s, id); return choiceViews(s).map(c => c.text); };
const practise = (s: S, d: string, n: number) => { s.flags[`know:someone:sessions:${d}`] = n; };

describe('specialising', () => {
  it('every interest has one problem where it helps, and every problem two ways without it', () => {
    const seen = new Set<string>();
    for (const id of PROBLEMS) {
      const e = find('event', id)!; expect(e.choices.filter(c => !c.show)).toHaveLength(2);
      for (const c of e.choices.filter(c => c.show)) {
        seen.add((c.show as { practised: { discipline: string } }).practised.discipline);
        const fx = (c.outcomes as { effects: unknown[] }[])[0].effects, plain = (e.choices[0].outcomes as { effects: unknown[] }[])[0].effects;
        expect(fx).toEqual(plain);
      }
    }
    expect(seen.size).toBe(8);
  });
  it('a specialist and a generalist with the same sessions differ only by the focused way', () => {
    const special = morning(3), general = morning(3);
    practise(special, 'smithing', 16); special.flags['practise:focus'] = 'smithing';
    for (const d of ['smithing', 'research', 'bond', 'alchemy']) practise(general, d, 4);
    expect(offered(special, 'yr_p_well')).toHaveLength(3); expect(offered(general, 'yr_p_well')).toHaveLength(2);
  });
  it('needs both the sessions and the choice to make it one\'s own, and only one interest at a time', () => {
    const s = morning(3);
    practise(s, 'smithing', 9); s.flags['practise:focus'] = 'smithing'; expect(offered(s, 'yr_p_well')).toHaveLength(2);
    practise(s, 'smithing', 10); expect(offered(s, 'yr_p_well')).toHaveLength(3);
    practise(s, 'research', 40); expect(offered(s, 'yr_p_well')).toHaveLength(3);
    s.flags['practise:focus'] = 'research'; expect(offered(s, 'yr_p_well').join()).toContain('swung'); expect(offered(s, 'yr_p_well').join()).not.toContain('grapnel');
  });
  it('talent does not change what is offered, and no stage or number is shown', () => {
    const a = morning(3), b = morning(3); a.hero.char.talent.smithing = 0; b.hero.char.talent.smithing = 6;
    for (const s of [a, b]) { practise(s, 'smithing', 10); s.flags['practise:focus'] = 'smithing'; }
    expect(offered(a, 'yr_p_well')).toEqual(offered(b, 'yr_p_well')); expect(interestsView(a).map(i => i.stage)).toEqual(interestsView(b).map(i => i.stage));
  });
});
