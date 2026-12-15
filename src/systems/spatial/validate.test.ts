/** The validators must actually catch bad maps (negative tests on throwaway content). */
import { describe, it, expect } from 'vitest';
import { boot } from '../../core/boot';
import { registerContent } from '../../core/db';
import { validateSpatial } from './index';

boot();
registerContent('tileset', [{ id: 'bad_ts', name: 'bad', base: '.', tiles: { '.': { kind: 'floor', color: '#000' }, '#': { kind: 'wall', solid: true, color: '#111' } } }]);
registerContent('location', [
  { id: 'bad_town', name: 'Bad town', desc: 'd', region: 'heartlands', kind: 'town', tier: 1, connections: { millbrook: 1 }, services: ['market', 'forge'], danger: 0 },
]);
registerContent('map', [
  // an entry map whose facility is walled off, whose exit goes to a non-neighbour, whose door leads nowhere, and with a service ("forge") no facility covers
  { id: 'bad_a', name: 'A', kind: 'settlement', location: 'bad_town', entry: true, tileset: 'bad_ts',
    rows: ['#########', '#P..#.M.#', '#...#...#', '#.D.#...#', '###.E.###', '#########'].map(r => r.padEnd(9, '#')),
    marks: {
      P: { type: 'spawn', id: 'spawn' }, M: { type: 'facility', id: 'stall', facility: 'market' },
      D: { type: 'door', id: 'd1', to: { map: 'nowhere', door: 'x' }, arrive: 's' },
      E: { type: 'exit', id: 'gate', travel: 'thornvale', arrive: 'n' },
    } },
  { id: 'bad_b', name: 'B', kind: 'interior', location: 'bad_town', tileset: 'bad_ts', rows: ['####', '#..#', '####'], marks: { Z: { type: 'sign', id: 's', text: 't' } } },
  { id: 'bad_c', name: 'C', kind: 'interior', location: 'bad_town', tileset: 'bad_ts', rows: ['####', '#.#', '####'] },
]);
registerContent('presence', [{ id: 'hl_miller_odo', routine: [{ hours: [0, 24], map: 'bad_a', anchor: 'nope' }], barks: [] }, { id: 'hl_reeve_hollis', routine: [{ hours: [9, 9], map: 'bad_a', anchor: 'nope' }], barks: [] }]);

describe('spatial validators catch real mistakes', () => {
  const issues = validateSpatial();
  const has = (re: RegExp) => expect(issues.some(i => re.test(i)), `expected an issue matching ${re}\n${issues.join('\n')}`).toBe(true);
  it('a door to a missing map', () => has(/door d1 leads to missing nowhere\/x/));
  it('an exit to a place that is not a neighbour', () => has(/exit gate travels to thornvale, which is not a neighbour/));
  it('a facility that cannot be reached from the spawn', () => has(/facility stall .* cannot be reached/));
  it('a service no facility covers (and not declared menuOnly)', () => has(/service "forge" has no facility/));
  it('ragged rows', () => has(/map bad_c: row 1 has 3 characters, expected 4/));
  it('a mark letter that is never placed', () => has(/map bad_b: mark letter "Z" is never placed/));
  it('presence pointing at a missing anchor', () => has(/presence hl_miller_odo: routine uses missing bad_a\/nope/));
  it('a routine with empty hours', () => has(/presence hl_reeve_hollis: routine hours 9-9 are empty/));
  it('a second entry map for a location is caught', () => {
    registerContent('map', [{ id: 'bad_d', name: 'D', kind: 'settlement', location: 'bad_town', entry: true, tileset: 'bad_ts', rows: ['###', '#P#', '###'], marks: { P: { type: 'spawn', id: 'spawn' } } }]);
    expect(validateSpatial().some(i => /location bad_town: needs exactly one entry map \(has 2\)/.test(i))).toBe(true);
  });
});
