import { describe, it, expect, beforeAll } from 'vitest';
import { newOpeningRun } from '../../systems/awakening';
import { doAction } from '../../core';
import { ensureBoot, metaFor } from '../../sim/sim';
import { talentLine } from './talentLine';

beforeAll(() => ensureBoot());
describe('talents beside a choice', () => {
  it('says nothing before the awakening and then what it revealed', () => {
    const s = newOpeningRun({ seed: 3 }, metaFor('none'));
    expect(talentLine(s)).toBe('');
    doAction(s, 'opening_wait_awakening');
    expect(talentLine(s)).toMatch(/^Your talents: [A-Z]\w+ .+\.$/);
  });
});
