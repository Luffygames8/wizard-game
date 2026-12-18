/** Depth audit of the real Millbrook mill map (see depthAudit.ts): the sort keys agree with the geometry everywhere a wrong order would be visible. */
import { describe, it, expect } from 'vitest';
import { boot } from '../../../core/boot';
import { all } from '../../../core';
import { compileMap, isSolid } from '../../../systems/spatial/maps';
import { artMapFor } from './artMaps';
import { ENV_DOC } from './atlas';
import { auditDepth, summarise } from './depthAudit';

boot();
const def = all('map').find(m => m.id === 'millbrook_mill')!; const map = compileMap(def); const art = artMapFor('millbrook_mill')!; const props = art.props(map);
const rows = auditDepth(props, ENV_DOC.frames as never, (x, y) => x >= 0 && y >= 0 && x < map.width && y < map.height && !isSolid(map, x, y));
describe('depth audit (millbrook_mill)', () => {
  it('audits a meaningful number of hero positions around the solid sprites', () => { expect(rows.length).toBeGreaterThan(200); });
  it('the sort key puts the hero in front of everything south of or level with a footprint\'s base row, and behind everything north of it', () => {
    const bad = rows.filter(r => !r.correct && (r.relation === 'south' || r.relation === 'north' || r.relation === 'side-base-row')); expect(bad).toEqual([]);
  });
  it('beside the upper rows of a footprint the hero is behind the sprite; that matters only where the sprite overhangs the neighbouring tile, and the overlap stays small', () => {
    const s = summarise(rows)['side-above-base']; expect(s?.wrongOrder ?? 0).toBe(0);
    const visible = rows.filter(r => r.relation === 'side-above-base' && r.overlapPx > 0); for (const r of visible) expect(r.overlapPx, `${r.frame} at ${r.tile}`).toBeLessThan(32 * 48 * 0.5);
  });
});
export { rows as depthRows };
