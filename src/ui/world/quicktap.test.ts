/** A short press of the pad must never be swallowed, also when it lands inside the walking interval of the step before. */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { MoveDriver, type DriverDeps } from './driver';

afterEach(() => vi.useRealTimers());
const make = () => {
  vi.useFakeTimers();
  const steps: string[] = []; let blocked = false;
  const d = new MoveDriver({ step: dir => { steps.push(dir); return { kind: 'moved' } as never; }, plan: () => null, face: () => undefined, interact: () => undefined, blocked: () => blocked, stepMs: 140 } as DriverDeps);
  return { d, steps, block: () => { blocked = true; } };
};

describe('quick pad taps', () => {
  it('takes one step for each of two presses 60 ms apart', () => {
    const { d, steps } = make();
    d.hold('e'); vi.advanceTimersByTime(20); d.hold(null);
    vi.advanceTimersByTime(40); d.hold('e'); vi.advanceTimersByTime(20); d.hold(null);
    vi.advanceTimersByTime(1000);
    expect(steps).toEqual(['e', 'e']);
  });
  it('a held direction still walks once per interval and stops on release', () => {
    const { d, steps } = make();
    d.hold('n'); vi.advanceTimersByTime(300); d.hold(null); vi.advanceTimersByTime(1000);
    expect(steps.length).toBe(3);
  });
  it('a cancel or a panel opening drops the waiting step', () => {
    const { d, steps, block } = make();
    d.hold('e'); vi.advanceTimersByTime(10); d.hold(null); d.hold('w'); d.hold(null); d.cancel(); vi.advanceTimersByTime(1000);
    expect(steps).toEqual(['e']);
    d.hold('s'); d.hold(null); block(); vi.advanceTimersByTime(1000);
    expect(steps).toEqual(['e']);
  });
});
