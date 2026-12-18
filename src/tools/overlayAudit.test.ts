/**
 * Overlay coverage audit (tools/assets/overlays.mjs) and exact-match known issues (tools/assets/known.mjs).
 * The audit idea and the damaged-fixture method come from the independent review on codex/production-tooling (43a5285); the cases are re-written here.
 */
import { describe, it, expect, beforeAll } from 'vitest';
import fs from 'node:fs';
// @ts-ignore: plain .mjs tooling modules
import { auditOverlays, applyKnownOverlayIssues, loadInputs } from '../../tools/assets/overlays.mjs';
// @ts-ignore
import { makeKnown, matches } from '../../tools/assets/known.mjs';

const KNOWN = JSON.parse(fs.readFileSync('tools/assets/known_issues.json', 'utf8'));
let base: any;
beforeAll(async () => { base = await loadInputs('t5'); });
const damaged = (f: (d: any) => void) => { const { spec, ...rest } = base; const d = { spec, ...structuredClone(rest) }; f(d); return auditOverlays(d); };

describe('overlay coverage audit (T5 water)', () => {
  it('accounts for all 32 source cells and finds exactly the known losses of the current build', () => {
    const r = auditOverlays(base);
    expect(r.cells).toHaveLength(32);
    expect(r.cells.filter((c: any) => c.kind === 'tile' && c.status === 'ok')).toHaveLength(8);
    expect(r.cells.filter((c: any) => c.kind === 'reserved' && c.status === 'ok')).toHaveLength(8);
    expect(r.lost.sort()).toEqual(['wg_2', 'wg_3', 'wg_4']);
    expect(r.shrunk.sort()).toEqual(['wg_1', 'wg_6', 'wr_2']);
    expect(applyKnownOverlayIssues(r, KNOWN).ok).toBe(true);
  });
  it('a NEW lost overlay is not covered by the known issues', () => {
    const r = damaged(d => { delete d.doc.frames.wr_3; d.report = d.report.filter((t: any) => !(t.row === 2 && t.col === 3)); });
    expect(r.lost).toContain('wr_3');
    const k = applyKnownOverlayIssues(r, KNOWN);
    expect(k.ok).toBe(false); expect(k.freshLost).toEqual(['wr_3']);
  });
  it('a known overlay that has been fixed makes its exception stale (the list cannot keep dead entries)', () => {
    const r = damaged(d => { d.doc.frames.wg_2 = { ...d.doc.frames.wg_0 }; d.report.push({ sheet: 't5', row: 1, col: 2, mode: 'decal' }); });
    expect(r.lost).not.toContain('wg_2');
    const k = applyKnownOverlayIssues(r, KNOWN); expect(k.staleKnown).toContain('wg_2'); expect(k.ok).toBe(false);
  });
  it('catches wrong provenance, a missing tile, an out-of-bounds frame, overlap, partial alpha and a key leak', () => {
    expect(damaged(d => { d.record.sha256 = ''; }).errors.join()).toMatch(/checksum/);
    expect(damaged(d => { d.record.width += 1; }).errors.join()).toMatch(/dimensions/);
    expect(damaged(d => { delete d.doc.frames.w_deep_0; }).errors.join()).toMatch(/w_deep_0/);
    expect(damaged(d => { d.doc.frames.w_shallow_1.x = -1; }).errors.join()).toMatch(/outside the atlas/);
    expect(damaged(d => { d.doc.frames.w_deep_1 = { ...d.doc.frames.w_deep_0 }; }).errors.join()).toMatch(/overlaps/);
    expect(damaged(d => { const { x, y } = d.doc.frames.w_deep_0; d.atlas.d[4 * (y * d.atlas.w + x) + 3] = 254; }).errors.join()).toMatch(/partially transparent/);
    expect(damaged(d => { const { x, y } = d.doc.frames.w_shallow_0; d.atlas.d.set([255, 0, 255, 255], 4 * (y * d.atlas.w + x)); }).errors.join()).toMatch(/pure magenta/);
    expect(damaged(d => { d.doc.frames.w_deep_0.w = 17; }).errors.join()).toMatch(/must be 18 x 18/);
  });
  it('flags ink in a reserved cell and a reserved cell that was processed', () => {
    const r = damaged(d => { for (let y = 3 * 221 + 40; y < 3 * 221 + 60; y++) for (let x = 40; x < 60; x++) d.source.d.set([255, 255, 255, 255], 4 * (y * d.source.w + x)); });
    expect(r.review.join()).toMatch(/reserved-0 is meant to be blank/);
    expect(damaged(d => { d.doc.frames['reserved-2'] = { ...d.doc.frames.wr_0 }; }).errors.join()).toMatch(/reserved-2 was processed/);
  });
  it('the compression noise of the generator is not counted as ink', () => {
    const r = damaged(d => { for (let i = 0; i < 400; i++) d.source.d.set([96, 38, 187, 255], 4 * ((3 * 221 + 20 + (i >> 4)) * d.source.w + 20 + (i & 15))); });
    expect(r.cells.find((c: any) => c.id === 'reserved-0').sourceInk).toBe(0);
  });
});

describe('known issues are matched exactly', () => {
  const anchor = KNOWN.find((k: any) => k.id === 'terrain-decal-anchor-edge'), fringe = KNOWN.find((k: any) => k.id === 'terrain-decal-fringe-percent'), spill = KNOWN.find((k: any) => k.id === 'terrain-decal-key-spill');
  it('accepts only the recorded decals with the recorded anchor', () => {
    expect(matches(anchor, 'gd_0', 'anchor 5,8 lies outside its 10x8 frame')).toBe(true);
    expect(matches(anchor, 'gd_8', 'anchor 5,8 lies outside its 10x8 frame')).toBe(false);   // a new decal
    expect(matches(anchor, 'gd_0', 'anchor 5,7 lies outside its 10x8 frame')).toBe(false);   // a different anchor
    expect(matches(anchor, 'gd_0', 'anchor 4,8 lies outside its 10x8 frame')).toBe(false);
  });
  it('accepts a fringe only up to its recorded percentage and only for the recorded decals', () => {
    expect(matches(fringe, 'gd_4', '27.3% of edge pixels look like red/pink matte fringe')).toBe(true);
    expect(matches(fringe, 'gd_4', '31.0% of edge pixels look like red/pink matte fringe')).toBe(false);   // worse
    expect(matches(fringe, 'gd_1', '2.5% of edge pixels look like red/pink matte fringe')).toBe(false);    // another decal
  });
  it('accepts a spill count only up to the recorded count, so contamination cannot get worse or reach a new decal', () => {
    expect(matches(spill, 'sd_2', '119 saturated magenta key-spill pixel(s)')).toBe(true);
    expect(matches(spill, 'sd_2', '120 saturated magenta key-spill pixel(s)')).toBe(false);
    expect(matches(spill, 'gd_2', '1 saturated magenta key-spill pixel(s)')).toBe(false);   // gd_2 is clean today
    expect(matches(spill, 'gd_8', '1 saturated magenta key-spill pixel(s)')).toBe(false);
  });
  it('reports an exception that matched nothing as stale', () => {
    const k = makeKnown(KNOWN); k.split('terrain', ['gd_0: anchor 5,8 lies outside its 10x8 frame']);
    expect(k.staleKnown().some((s: string) => s.startsWith('terrain-decal-anchor-edge: gd_1'))).toBe(true);
  });
});
