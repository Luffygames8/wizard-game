/** What a tap means: person, artwork target, or tile; in that order, from plain data. */
import { describe, it, expect } from 'vitest';
import { resolveTap, NPC_HEAD_ALLOWANCE } from './tapResolve';

const marks: Record<string, { x: number; y: number }> = { inn_door: { x: 6, y: 8 }, stall: { x: 12, y: 14 } };
const base = { tilePx: 32, npcs: [] as { id: string; x: number; y: number }[], markTile: (id: string) => marks[id] ?? null };

describe('resolving a tap', () => {
  it('plain ground is the tile under the finger', () => { expect(resolveTap({ ...base, px: 100, py: 70 })).toEqual({ x: 3, y: 2, via: 'tile' }); });
  it('a person: anywhere on their tile, and the head allowance above it, but not beside it or further up', () => {
    const n = { ...base, npcs: [{ id: 'wren', x: 10, y: 5 }] };
    for (const [px, py] of [[330, 170], [345, 185], [320, 160], [351, 191]]) expect(resolveTap({ ...n, px, py }), `${px},${py}`).toMatchObject({ via: 'npc', x: 10, y: 5, intent: { kind: 'npc', id: 'wren' } });
    expect(resolveTap({ ...n, px: 330, py: 160 - 32 * NPC_HEAD_ALLOWANCE - 2 }).via).toBe('tile');   // clearly above the head
    expect(resolveTap({ ...n, px: 319, py: 170 }).via).toBe('tile'); expect(resolveTap({ ...n, px: 352, py: 170 }).via).toBe('tile');
  });
  it('an artwork target resolves to the TILE of its mark (the door tile, the stall tile), whatever tile the finger was on, and carries the intent', () => {
    const t = { ...base, targetAt: (px: number, py: number) => (px > 190 && px < 230 && py > 230 ? { mark: 'inn_door' } : null) };
    expect(resolveTap({ ...t, px: 200, py: 240 })).toEqual({ x: 6, y: 8, via: 'target', intent: { kind: 'mark', id: 'inn_door' } });
    expect(resolveTap({ ...t, px: 100, py: 240 })).toEqual({ x: 3, y: 7, via: 'tile' });   // outside the region: just a wall tile
  });
  it('a person wins over a target they stand in front of; a target whose mark does not exist is ignored (falls back to the tile)', () => {
    const both = { ...base, npcs: [{ id: 'odo', x: 6, y: 8 }], targetAt: () => ({ mark: 'inn_door' }) };
    expect(resolveTap({ ...both, px: 200, py: 270 }).via).toBe('npc');
    expect(resolveTap({ ...base, targetAt: () => ({ mark: 'ghost' }), px: 40, py: 40 })).toEqual({ x: 1, y: 1, via: 'tile' });
  });
  it('an unsupported target (an entrance with no interior yet) resolves to the tile in FRONT of it with a note, and never carries an intent to enter or open anything', () => {
    const t = { ...base, targetAt: () => ({ unsupported: { tile: { x: 13, y: 7 }, message: 'Not available yet' } }) };
    expect(resolveTap({ ...t, px: 420, py: 200 })).toEqual({ x: 13, y: 7, via: 'target', note: 'Not available yet' });
  });
  it('works at placeholder tile sizes too (16 px)', () => { expect(resolveTap({ ...base, tilePx: 16, npcs: [{ id: 'a', x: 4, y: 4 }], px: 70, py: 66 })).toMatchObject({ via: 'npc', x: 4, y: 4 }); });
});
