/** The schematic map: built only from discovered places and their roads, honest about being a diagram, deterministic, and read-only. */
import { describe, it, expect } from 'vitest';
import { boot } from '../../../core/boot';
import { all, find, newRun, serialize, deserialize, travelMinutes, type RunState } from '../../../core';
import { metaFor } from '../../../sim/sim';
import { buildSchematic, roadsOf, NODE_H, NODE_W, WIDTH } from './schematic';

boot();
const hero = (): RunState => newRun({ mode: 'custom', seed: 9, class: 'wizard', race: 'human', startAge: 16 }, metaFor('all'));
const RAW = import.meta.glob('../../../core/__tests__/saves/v11_*.json', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

describe('schematic map', () => {
  it('contains only discovered places, and only roads between two discovered places', () => {
    const s = hero(); const sc = buildSchematic(s);
    expect(sc.nodes.length).toBeGreaterThan(0);
    for (const n of sc.nodes) expect(s.discovered).toContain(n.id);
    for (const e of sc.edges) { expect(s.discovered).toContain(e.a); expect(s.discovered).toContain(e.b); }
    const hiddenNeighbour = all('location').find(l => !s.discovered.includes(l.id));
    expect(sc.nodes.some(n => n.id === hiddenNeighbour!.id)).toBe(false);
    expect(JSON.stringify(sc)).not.toContain(hiddenNeighbour!.name);
  });
  it('a place appears the moment it is discovered, and its roads with it', () => {
    const s = hero(); const loc = find('location', s.location)!; const nb = Object.keys(loc.connections).find(id => s.discovered.includes(id) && find('location', id))!;
    expect(nb).toBeDefined(); s.discovered = s.discovered.filter(x => x !== nb);
    { const before = buildSchematic(s).nodes.length; s.discovered.push(nb); const sc = buildSchematic(s); expect(sc.nodes.length).toBe(before + 1); expect(roadsOf(sc, s.location).some(r => r.other === nb)).toBe(true); }
  });
  it('rows are roads-from-here: the hero is row 0 and neighbours are one road away', () => {
    const s = hero(); s.discovered = all('location').map(l => l.id); const sc = buildSchematic(s);
    expect(sc.nodes.find(n => n.here)!.hops).toBe(0);
    for (const r of roadsOf(sc, s.location)) expect(sc.nodes.find(n => n.id === r.other)!.hops).toBe(1);
    expect(sc.rows[0].caption).toBe('Here');
  });
  it('road times are the real walking time of the world data', () => {
    const s = hero(); const sc = buildSchematic(s); for (const e of sc.edges) expect(e.minutes).toBe(travelMinutes(e.distance));
  });
  it('with every place known the layout stays inside the frame, no two places overlap, and it is deterministic', () => {
    const s = hero(); s.discovered = all('location').map(l => l.id);
    const a = buildSchematic(s), b = buildSchematic(s); expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    for (const n of a.nodes) { expect(n.x).toBeGreaterThanOrEqual(0); expect(n.x + NODE_W).toBeLessThanOrEqual(WIDTH); expect(n.y + NODE_H).toBeLessThanOrEqual(a.height); }
    for (let i = 0; i < a.nodes.length; i++) for (let j = i + 1; j < a.nodes.length; j++) {
      const p = a.nodes[i], q = a.nodes[j];
      expect(Math.abs(p.x - q.x) >= NODE_W || Math.abs(p.y - q.y) >= NODE_H, `${p.id} overlaps ${q.id}`).toBe(true);
    }
    expect(new Set(a.nodes.map(n => n.id)).size).toBe(a.nodes.length);
  });
  it('building it never changes the run', () => {
    const s = hero(); const before = serialize(s, 1); buildSchematic(s); buildSchematic(s); expect(serialize(s, 1)).toBe(before);
  });
  it('every older save builds without error', () => { for (const raw of Object.values(RAW)) expect(() => buildSchematic(deserialize(raw))).not.toThrow(); });
  it('unknown or missing locations are skipped, never thrown on', () => {
    const s = hero(); s.discovered.push('no_such_place'); s.location = 'also_missing'; expect(() => buildSchematic(s)).not.toThrow();
  });
});
