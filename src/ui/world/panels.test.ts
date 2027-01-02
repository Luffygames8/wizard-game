import { describe, expect, it } from 'vitest';
import { onlyGifts, optionLabel } from './Panels';

describe('talk menu labels', () => {
  it('drops the name, bond and role the panel already shows', () => {
    expect(optionLabel('Give a gift', 'Zug Ashborn (Friend, noble): 15 gold', 'Zug Ashborn')).toBe('Give a gift: 15 gold');
    expect(optionLabel('Spend time with', 'Odo (Stranger, trader)', 'Odo')).toBe('Spend time with');
    expect(optionLabel('Trade', 'Buy bread', 'Odo')).toBe('Buy bread');
  });
});

describe('arriving where a walk was asked for', () => {
  const at = (entries: object[]) => ({ kind: 'talk', npc: { id: 'a', name: 'A' }, entries }) as never;
  const gift = { id: 'social_gift', name: 'Give a gift', ok: true, minutes: 15, options: [{ label: 'A (x): 15 gold', ok: true, minutes: 15, params: {} }] };
  it('goes straight to talking only when gifts are all else there is', () => {
    expect(onlyGifts(at([gift]))).toBe(true);
    expect(onlyGifts(at([]))).toBe(true);
    expect(onlyGifts(at([gift, { id: 'town_ask', name: 'Ask for town work', ok: true, minutes: 0 }]))).toBe(false);
  });
});
