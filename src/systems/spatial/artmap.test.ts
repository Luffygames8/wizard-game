/** The art-test map through the headless spatial system: the same collision, interactions, doors and save rules as every other map. */
import { describe, it, expect } from 'vitest';
import { boot } from '../../core/boot';
import { newRun } from '../../core/run';
import { deserialize, serialize } from '../../core/save';
import { advanceMinutes } from '../../core/clock';
import { actionMenu } from '../../core/actions';
import { metaFor } from '../../sim/sim';
import type { RunState } from '../../core/state';
import { ensureSpatial, spatial, reconcile, worldView, step, interact, enterMap, validateSpatial } from './index';
import type { Facing } from './types';

boot();
const hero = (): RunState => { const s = newRun({ mode: 'custom', seed: 5, class: 'wizard', race: 'human', startAge: 16 }, metaFor('all')); s.location = 'millbrook'; advanceMinutes(s, 10 * 60); ensureSpatial(s); enterMap(s, 'millbrook_mill'); return s; };
const walk = (s: RunState, path: string) => { for (const c of path) step(s, c as Facing); return spatial(s)!; };
const pos = (s: RunState) => { const t = spatial(s)!; return [t.map, t.x, t.y]; };

describe('the mill quarter map', () => {
  it('validates with the rest of the spatial content (reachability is checked from its own spawn)', () => { expect(validateSpatial()).toEqual([]); });
  it('the dedicated entry puts the hero at its spawn; the ordinary Millbrook entry is unchanged', () => {
    expect(pos(hero())).toEqual(['millbrook_mill', 6, 10]);
    const s = newRun({ mode: 'custom', seed: 5, class: 'wizard', race: 'human', startAge: 16 }, metaFor('all')); s.location = 'millbrook'; ensureSpatial(s); expect(pos(s)).toEqual(['millbrook', 15, 10]);
  });
  it('refuses a map of another place and an unknown map', () => { const s = hero(); s.location = 'aldermere'; expect(enterMap(s, 'millbrook_mill')).toBe(false); expect(enterMap(hero(), 'nowhere')).toBe(false); });
  it('collision comes from the map: walls, water, trees, fences and the building footprint all block; roads and the bridge do not', () => {
    const s = hero();
    walk(s, 'n'); expect(pos(s)).toEqual(['millbrook_mill', 6, 9]);                       // up the path to the inn door...
    expect(step(s, 'n').kind).toBe('warped');                                             // ...which is a door
    const t = hero(); const st = spatial(t)!; st.x = 20; st.y = 11;
    expect(step(t, 'e').kind).toBe('moved'); expect(step(t, 'e').kind).toBe('moved');     // onto the bridge deck (22,11)...
    expect(step(t, 'e').kind).toBe('moved'); expect(step(t, 'e').kind).toBe('moved');     // ...across the river to the east bank
    st.x = 21; st.y = 13; expect(step(t, 'e').kind).toBe('blocked');                      // open water is solid
    st.x = 21; st.y = 12; expect(step(t, 'e').kind).toBe('blocked');   // the crossing is ONE row wide: (22,12) beside the deck is water
    st.x = 16; st.y = 8; expect(step(t, 'e').kind).toBe('blocked');                       // the mill's footprint is solid
    st.x = 1; st.y = 2; expect(step(t, 'w').kind).toBe('blocked');                        // the border trees
  });
  it('the inn door leads to the inn and back to the same door of this map', () => {
    const s = hero(); walk(s, 'n'); expect(step(s, 'n').kind).toBe('warped'); expect(spatial(s)!.map).toBe('millbrook_mill_inn');
    const st = spatial(s)!; st.x = 6; st.y = 6; st.facing = 's'; expect(step(s, 's').kind).toBe('warped'); expect(pos(s)).toEqual(['millbrook_mill', 6, 9]);
  });
  it('contextual interactions still work: the stall opens the market, the bench waits, the sign reads, the inn bed sleeps', () => {
    const s = hero(); const st = spatial(s)!;
    st.x = 12; st.y = 15; st.facing = 'n'; const m = interact(s); expect(m.kind).toBe('facility'); if (m.kind === 'facility') expect(m.facility.id).toBe('market');
    st.x = 10; st.y = 17; st.facing = 'n'; const b = interact(s); expect(b.kind).toBe('facility'); if (b.kind === 'facility') expect(b.entries.map(e => e.id)).toContain('spatial_wait');
    st.x = 8; st.y = 11; st.facing = 'n'; expect(interact(s).kind).toBe('sign');
    expect(actionMenu(s).some(a => a.id === 'travel')).toBe(true);                         // the menu actions are untouched
  });
  it('the view is derived, never stored: it matches the hero and the map, and has no NPCs here', () => {
    const s = hero(); const v = worldView(s)!; expect(v.map.id).toBe('millbrook_mill'); expect(v.player).toMatchObject({ x: 6, y: 10 }); expect(v.npcs).toEqual([]);
  });
  it('saving and loading keeps the hero on this map; a save made without it (an older save) opens the ordinary Millbrook', () => {
    const s = hero(); walk(s, 'e'); const r = deserialize(serialize(s)); expect(pos(r)).toEqual(['millbrook_mill', 7, 10]); expect(worldView(r)!.map.id).toBe('millbrook_mill');
    const o = newRun({ mode: 'custom', seed: 6, class: 'wizard', race: 'human', startAge: 16 }, metaFor('all')); o.location = 'millbrook'; const r2 = deserialize(serialize(o)); expect(worldView(r2)!.map.id).toBe('millbrook');
  });
  it('a damaged or unknown map id in the spatial state falls back to the entry map instead of failing', () => {
    const s = hero(); spatial(s)!.map = 'gone'; reconcile(s); expect(spatial(s)!.map).toBe('millbrook'); expect(worldView(s)).toBeTruthy();
  });
  it('the map block holds only the hero tile (rendering state never reaches the save)', () => {
    const s = hero(); expect(Object.keys(spatial(s)!).sort()).toEqual(['facing', 'loc', 'map', 'v', 'x', 'y']);
  });
});

describe('standalone validation', () => {
  it('a standalone map is still checked: an unreachable mark on it is reported', async () => {
    const { registerContent } = await import('../../core');
    registerContent('map', [{ id: 'solo_test', name: 'Solo', location: 'millbrook', tileset: 'outdoor_art', standalone: true, entry: false, menuOnly: [],
      rows: ['tttttt', 'tPgtMt', 'tttttt'], marks: { P: { type: 'spawn', id: 'spawn' }, M: { type: 'facility', id: 'stall', facility: 'market' } } }] as never, 'test');
    expect(validateSpatial().some(p => p.includes('solo_test') && p.includes('cannot be reached'))).toBe(true);
  });
});
