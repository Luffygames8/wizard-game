/** Equipping from the Bag: the comparison is the engine's preview, and confirming does exactly what it said. */
import { describe, it, expect } from 'vitest';
import { boot } from '../../../core/boot';
import { allItems } from '../../../core/items';
import { applyEffects } from '../../../core/effects';
import { doAction } from '../../../core/actions';
import { newRun } from '../../../core/run';
import { metaFor } from '../../../sim/sim';
import { derivedStats } from '../../../systems/smithing';
import { netChanges } from '../char/compare';
import { itemActions } from './catalog';

boot();
const hero = () => { const s = newRun({ mode: 'custom', seed: 9, class: 'wizard', race: 'human', startAge: 16 }, metaFor('all')); applyEffects(s, [{ op: 'weapon', id: 'apprentice_wand' }] as never); return s; };

describe('equipping from the Bag', () => {
  it('previews without changing anything, then does what the preview said, then offers to take it off', () => {
    const s = hero(); const item = () => allItems(s).find(v => v.category === 'weapon')!;
    const before = JSON.stringify(s);
    const [equip] = itemActions(s, item());
    expect(JSON.stringify(s)).toBe(before);
    expect(equip.label).toBe('Equip');
    const attack = derivedStats(s).attack;
    expect(doAction(s, equip.action, equip.params).ok).toBe(true);
    expect(derivedStats(s).attack - attack).toBe(equip.preview!.attack.delta);
    expect(netChanges(equip.preview!).some(c => c.text.startsWith('Attack +') && c.up)).toBe(true);
    const [off] = itemActions(s, item());
    expect(off.label).toBe('Take off');
    expect(netChanges(off.preview!).some(c => c.text.startsWith('Attack \u2212') && !c.up)).toBe(true);
  });
});
