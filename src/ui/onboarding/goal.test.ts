import { describe, it, expect, beforeAll } from 'vitest';
import { newOpeningRun } from '../../systems/awakening';
import { doAction, closeEvent, choose, choiceViews, type RunState } from '../../core';
import { ensureBoot, metaFor } from '../../sim/sim';
import { currentGoal, firstTelling } from './goal';
import { pursuitGroups } from '../rpg/journal/pursuits';

const settle = (s: RunState) => { for (let i = 0; i < 40 && s.pending; i++) { if (s.pending.result) closeEvent(s); else choose(s, choiceViews(s).find(c => c.enabled)!.index); } };
beforeAll(() => ensureBoot());

describe('what to do next', () => {
  it('leads through the first night and morning, in order, and the Journal shows the same', () => {
    const s = newOpeningRun({ seed: 3 }, metaFor('none'));
    expect(currentGoal(s, [])).toMatch(/awaken at midnight/);
    doAction(s, 'opening_wait_awakening'); settle(s);
    expect(currentGoal(s, [])).toMatch(/Go home/);
    doAction(s, 'opening_go_home'); settle(s);
    expect(currentGoal(s, [])).toMatch(/Meet your teacher/);
    expect(pursuitGroups(s)[0]).toMatchObject({ id: 'now', active: [{ lines: [currentGoal(s, [])] }] });
    s.flags['morning:met'] = true;
    expect(currentGoal(s, [])).toMatch(/Take a lesson/);
    s.flags['morning:lesson'] = true;
    expect(currentGoal(s, [])).toBeUndefined();
    expect(currentGoal(s, [{ id: 'x', title: 'Odo’s rounds', hint: 'Tell Odo it arrived', state: 'active' } as never])).toBe('Odo’s rounds: Tell Odo it arrived');
  });
});

describe('announcing a goal', () => {
  it('says each goal once for a life, also after a reload', () => {
    const m = new Map<string, string>(), store = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
    expect(firstTelling('r', 'Meet your teacher', store)).toBe(true);
    expect(firstTelling('r', 'Meet your teacher', store)).toBe(false);
    expect(firstTelling('r', 'Take a lesson', store)).toBe(true);
    expect(firstTelling('other', 'Meet your teacher', store)).toBe(true);
  });
});

it('still announces a goal where the browser blocks storage', () => {
  const had = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('blocked'); } });
  try { expect(firstTelling('r', 'g')).toBe(true); }
  finally { if (had) Object.defineProperty(globalThis, 'localStorage', had); else delete (globalThis as { localStorage?: unknown }).localStorage; }
});
