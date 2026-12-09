import { it, expect, describe } from 'vitest';
import { boot } from '../../core/boot';
import { all, find } from '../../core/db';
import { newRun } from '../../core/run';
import { newMeta } from '../../core/meta';
import { hiddenChance, RUIN_MEMORY } from './index';
import { creationOptions } from '../creation';

describe('Phase 12 content and world memory', () => {
  boot();
  it('every unlock an achievement or chain opens exists, and every chain spans several lives', () => {
    const ids = [...all('achievement').flatMap(a => [...a.grants, ...a.reveals]), ...all('discoveryChain').flatMap(c => c.steps.flatMap(s => [...s.grants, ...s.reveals]))];
    expect(ids.length).toBeGreaterThan(10);
    for (const id of ids) expect(find('metaUnlock', id), id).toBeDefined();
    for (const c of all('discoveryChain')) expect(c.steps.length).toBeGreaterThanOrEqual(2);
  });
  it('a hidden dungeon found in a past life is easier to find in a later one', () => {
    const d = all('dungeon').find(x => x.discovery === 'hidden' && !x.hidden?.needs)!;
    const meta = newMeta();
    const a = newRun({ mode: 'custom', seed: 4, class: 'wizard', race: 'human', startAge: 16 }, meta); a.location = d.location;
    meta.discovered.push(`ruin:${d.id}`);
    const b = newRun({ mode: 'custom', seed: 4, class: 'wizard', race: 'human', startAge: 16 }, meta); b.location = d.location;
    expect(hiddenChance(b, d.id)).toBeCloseTo(Math.min(0.9, hiddenChance(a, d.id) * RUIN_MEMORY));
    expect(hiddenChance(b, d.id)).toBeGreaterThan(hiddenChance(a, d.id));
  });
  it('creation hides undiscovered content; once discovered it shows, locked until bought', () => {
    const meta = newMeta();
    expect(creationOptions('race', meta).some(o => o.id === 'gnome')).toBe(false);
    expect(creationOptions('race', meta).some(o => o.id === 'human')).toBe(true);
    meta.discovered.push('unlock:race_gnome');
    expect(creationOptions('race', meta).find(o => o.id === 'gnome')).toMatchObject({ locked: true });
    meta.unlocks.push('race_gnome');
    expect(creationOptions('race', meta).find(o => o.id === 'gnome')).toMatchObject({ locked: false });
  });
});
