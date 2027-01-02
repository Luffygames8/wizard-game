import { beforeAll, describe, expect, it } from 'vitest';
import { all, newCtx, newRun, type RunState } from '../../core';
import { boot } from '../../core/boot';
import { metaFor } from '../../sim/sim';
import { newOpeningRun } from '../awakening/opening';
import { REMARKS } from '../../data/outings/remarks.table';
import { apply, asks } from './rules';

beforeAll(() => { expect(boot()).toEqual([]); });
const WHO = { odo: 'hl_miller_odo', hollis: 'hl_reeve_hollis', wren: 'hl_herbalist_wren', bramble: 'hl_tamer_bramble' };
const hero = () => { const s = newOpeningRun({ seed: 5 }, metaFor('all')); s.location = 'millbrook'; s.status = 'active'; s.hero.ageSeasons = 100; return s; };
const said = (s: RunState, who: string) => asks(s, who).filter(a => a.id.startsWith('say_'));

describe('what the four remember', () => {
  it('has a scene for each, and no two share an id', () => {
    expect(new Set(REMARKS.map(r => r.id)).size).toBe(REMARKS.length);
    for (const r of REMARKS) expect(all('event').some(e => e.id === `ou_say_${r.id}`), r.id).toBe(true);
  });
  it('says nothing unearned, says each once, one at a time', () => {
    const s = hero(); for (const who of Object.values(WHO)) expect(said(s, who)).toHaveLength(0);
    for (const r of REMARKS) {
      const t = hero(); t.flags[r.flag] = r.is ?? true;
      expect(said(t, WHO[r.by]).map(a => a.scene), r.id).toEqual([`ou_say_${r.id}`]);
      apply(t, `say.${r.id}`, newCtx({ source: 'test' })); expect(said(t, WHO[r.by]), r.id).toHaveLength(0);
    }
    const t = hero(); t.flags['outing:work:bridge'] = 'x'; t.flags['outing:wheel'] = 'bound'; expect(said(t, WHO.odo)).toHaveLength(1);
    const old = newRun({ mode: 'custom', seed: 5, class: 'wizard', race: 'human', startAge: 16 }, metaFor('all')); old.flags['outing:work:bridge'] = 'x'; expect(said(old, WHO.odo)).toHaveLength(0);
  });
});
