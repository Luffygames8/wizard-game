import { beforeAll, describe, expect, it } from 'vitest';
import { boot } from '../../../core/boot';
import type { RunState } from '../../../core';
import { knownWithSchool, type Place } from './goTo';

const child = (turn: number, flags: Record<string, unknown>) => ({ clock: { turn }, hero: { startAge: 10 }, flags } as unknown as RunState);

describe('the way to the schoolroom before the first lesson', () => {
  beforeAll(() => { boot(); });
  const other: Place = { kind: 'mark', map: 'millbrook', id: 'well' };
  it('offers the schoolroom door first until a lesson has been taken', () => {
    const list = knownWithSchool(child(0, { 'morning:teacher': 't1' }), [other]);
    expect(list).toEqual([{ kind: 'mark', map: 'millbrook', id: expect.any(String) }, other]);
  });
  it('adds nothing after the lesson, without a teacher, or twice', () => {
    expect(knownWithSchool(child(0, { 'morning:teacher': 't1', 'morning:lesson': true }), [other])).toEqual([other]);
    expect(knownWithSchool(child(0, {}), [other])).toEqual([other]);
    const once = knownWithSchool(child(0, { 'morning:teacher': 't1' }), []);
    expect(knownWithSchool(child(0, { 'morning:teacher': 't1' }), once)).toHaveLength(1);
  });
});
