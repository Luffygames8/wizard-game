import { describe, it, expect, beforeAll } from 'vitest';
import { newOpeningRun } from '../../../systems/awakening';
import { ensureSpatial, mapById, planTap, spatial, step } from '../../../systems/spatial';
import { ensureBoot, metaFor } from '../../../sim/sim';
import { knownPlaces, listPlaces, nextLeg, remember, type Place } from './goTo';

const store = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }; };
const seat: Place = { kind: 'mark', map: 'millbrook_school', id: 'school_seat' };
const bench: Place = { kind: 'mark', map: 'millbrook', id: 'bench' };
const child = () => { const s = newOpeningRun({ seed: 1 }, metaFor('none')); ensureSpatial(s); return s; };

beforeAll(() => ensureBoot());

describe('walking to a place already visited', () => {
  it('remembers each place once, per life', () => {
    const st = store(); remember('a', bench, st); remember('a', bench, st); remember('a', seat, st);
    expect(knownPlaces('a', st)).toHaveLength(2); expect(knownPlaces('b', st)).toEqual([]);
  });

  it('lists only known places, with their own names', () => {
    const s = child(); const here = spatial(s)!.map;
    expect(listPlaces(s, here, [])).toEqual([]);
    expect(listPlaces(s, here, [bench]).map(p => p.label)).toEqual(['Bench']);
  });

  it('walks through the door and on to a place on another map, by ordinary steps', () => {
    const s = child(); const start = spatial(s)!.map;
    const goal = start === seat.map ? bench : seat;
    for (let legs = 0; legs < 5; legs++) {
      const leg = nextLeg(s, spatial(s)!.map, goal)!;
      const plan = planTap(s, leg.x, leg.y)!;
      expect(plan).toBeTruthy();
      for (const dir of plan.path) step(s, dir);
      if (leg.last) break;
    }
    const p = spatial(s)!; const k = mapById((goal as { map: string }).map)!.byId.get(goal.id)!;
    expect(p.map).toBe((goal as { map: string }).map);
    expect(Math.abs(p.x - k.x) + Math.abs(p.y - k.y)).toBe(1);
  });
});
