import { beforeAll, describe, expect, it } from 'vitest';
import { newRun } from '../../core';
import { boot } from '../../core/boot';
import { metaFor } from '../../sim/sim';
import { progressView } from '../../systems/creation/tracks';
import { gainXp, tracks } from '../../core/progress';
import { progressLines, progressSnap, share, toNext } from './progress';

beforeAll(() => boot());

describe('progress you can see', () => {
  it('says how far the practised discipline has got, and nothing when nothing moved', () => {
    const s = newRun({ mode: 'custom', seed: 5, class: 'wizard', race: 'human', startAge: 16 }, metaFor('none'));
    const before = progressSnap(s);
    expect(progressLines(before, s)).toEqual([]);
    const key = Object.keys(tracks(s))[0];
    gainXp(s, key, 10, 'test');
    const t = progressView(s).find(x => x.key === key)!;
    expect(toNext(t)).toMatch(/^\d+ of \d+ toward /);
    expect(share(t)).toBeGreaterThan(0);
    expect(progressLines(before, s).join(' ')).toContain(toNext(t).replace(/^./, c => c.toLowerCase()));
  });
});
