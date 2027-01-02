import { describe, expect, it } from 'vitest';
import { onlyGifts } from '../world/Panels';

describe('arriving where a walk was asked for', () => {
  const at = (entries: object[]) => ({ kind: 'talk', npc: { id: 'a', name: 'A' }, entries }) as never;
  const gift = { id: 'social_gift', name: 'Give a gift', ok: true, minutes: 15, options: [{ label: 'A (x): 15 gold', ok: true, minutes: 15, params: {} }] };
  it('goes straight to talking only when gifts are all else there is', () => {
    expect(onlyGifts(at([gift]))).toBe(true);
    expect(onlyGifts(at([]))).toBe(true);
    expect(onlyGifts(at([gift, { id: 'town_ask', name: 'Ask for town work', ok: true, minutes: 0 }]))).toBe(false);
  });
});
