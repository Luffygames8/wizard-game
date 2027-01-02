import { describe, expect, it } from 'vitest';
import { foldRefused, onlyGifts, talkRows } from '../world/Panels';

describe('arriving where a walk was asked for', () => {
  const at = (entries: object[]) => ({ kind: 'talk', npc: { id: 'a', name: 'A' }, entries }) as never;
  const gift = { id: 'social_gift', name: 'Give a gift', ok: true, minutes: 15, options: [{ label: 'A (x): 15 gold', ok: true, minutes: 15, params: {} }] };
  it('goes straight to talking only when gifts are all else there is', () => {
    expect(onlyGifts(at([gift]))).toBe(true);
    expect(onlyGifts(at([]))).toBe(true);
    expect(onlyGifts(at([gift, { id: 'town_ask', name: 'Ask for town work', ok: true, minutes: 0 }]))).toBe(false);
  });
});

describe('a person\u2019s menu', () => {
  const gift = { id: 'social_gift', name: 'Give a gift', ok: true, minutes: 15, options: [{ label: 'small', ok: true, minutes: 15, params: {} }, { label: 'large', ok: false, why: 'Not enough gold', minutes: 15, params: {} }] };
  const work = { id: 'town_ask', name: 'Ask for town work', ok: true, minutes: 0 };
  it('lists gifts last and leaves off what cannot be afforded while something can', () => {
    const inter = { kind: 'talk', npc: { id: 'a', name: 'A' }, entries: [gift, work] } as never;
    expect(talkRows(inter, () => undefined).rows.map(r => r.label)).toEqual(['Ask for town work', 'small']);
  });
});

describe('a long board', () => {
  const row = (id: string, disabled?: boolean) => ({ id, label: id, disabled, go: () => undefined });
  it('folds three or more refusals behind one row, and shows them when asked', () => {
    const rows = [row('no1', true), row('yes'), row('no2', true), row('no3', true)];
    expect(foldRefused(rows, false, () => undefined).map(r => r.label)).toEqual(['yes', 'Show 3 you cannot do yet']);
    expect(foldRefused(rows, true, () => undefined)).toHaveLength(4);
  });
  it('folds nothing when the refusals are few or nothing at all can be done', () => {
    expect(foldRefused([row('yes'), row('no', true)], false, () => undefined)).toHaveLength(2);
    expect(foldRefused([row('a', true), row('b', true), row('c', true)], false, () => undefined)).toHaveLength(3);
  });
});
