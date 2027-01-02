import { beforeAll, describe, expect, it } from 'vitest';
import { choose, newRun } from '../../core';
import { boot } from '../../core/boot';
import { metaFor } from '../../sim/sim';
import { before, consequences } from './consequences';

beforeAll(() => boot());
const life = () => newRun({ mode: 'custom', seed: 5, class: 'wizard', race: 'human', startAge: 16 }, metaFor('all'));

describe('what an answer changed', () => {
  it('says nothing when nothing changed', () => {
    const s = life();
    expect(consequences(before(s), s)).toEqual([]);
  });
  it('reports gold and closeness in plain words', () => {
    const s = life(); const b = before(s);
    const npc = Object.values(s.npcs).find(n => n.alive)!;
    s.gold += 5; s.relations[npc.id] = { ...(s.relations[npc.id] ?? {}), value: (s.relations[npc.id]?.value ?? 0) + 4 } as (typeof s.relations)[string];
    expect(consequences(b, s)).toEqual(expect.arrayContaining(['Gold +5.', `Closer to ${npc.name}.`]));
  });
  it('says what an answer opened and who else now has something, not the speaker', () => {
    const s = life(); s.queue = []; s.pending = { id: 'ou_round_wren', npc: 'hl_miller_odo' } as typeof s.pending;
    const b = before(s); choose(s, 0);
    const text = consequences(b, s, 'Odo Brakes').join(' ');
    expect(text).toMatch(/New in Opportunities: .*Odo/);
    expect(text).toMatch(/Wren Ashby.* (has|have) something new for you/);
    expect(text).not.toMatch(/Odo Brakes/);
  });
});

describe('a change the reply already states', () => {
  it('is not said a second time', () => {
    const s = life(); const b = before(s);
    const npc = Object.values(s.npcs).find(n => n.alive)!;
    s.relations[npc.id] = { ...(s.relations[npc.id] ?? {}), value: (s.relations[npc.id]?.value ?? 0) + 1 } as (typeof s.relations)[string];
    expect(consequences(b, s, undefined, [`${npc.name}: +1`])).toEqual([]);
  });
});

describe('gold the reply already states', () => {
  it('is not said a second time', () => {
    const s = life(); const b = before(s); s.gold += 8;
    expect(consequences(b, s, undefined, ['+8 gold'])).toEqual([]);
    expect(consequences(b, s)).toEqual(['Gold +8.']);
  });
});
