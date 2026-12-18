/**
 * The asset integrity library (tools/assets/integrity.mjs): every detector is proven on small synthetic images that are GOOD and BAD, and the real T5 water
 * collection is the validation case. Also: original source artwork is read-only for every tool, and the engine-ready atlases pass the project standards.
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
// @ts-ignore: plain .mjs tooling modules
import * as I from '../../tools/assets/integrity.mjs';
// @ts-ignore
import { blank, writePng, readImage } from '../../tools/assets/lib.mjs';

type Img = { w: number; h: number; d: Uint8ClampedArray };
const px = (im: Img, x: number, y: number, c: number[]) => { im.d.set([c[0], c[1], c[2], c[3] ?? 255], (y * im.w + x) * 4); };
const fill = (im: Img, c: number[]) => { for (let i = 0; i < im.w * im.h; i++) im.d.set([c[0], c[1], c[2], c[3] ?? 255], i * 4); return im; };
/** a low-resolution random picture enlarged by `k` (block size k), optionally k x ky (non-uniform stretch) */
const enlarged = (n: number, k: number, ky = k): Img => { const o = blank(n * k, n * ky) as Img; let s = 7; const r = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff); const lo: number[][] = []; for (let i = 0; i < n * n; i++) lo.push([r() * 255, r() * 255, r() * 255]); for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) px(o, x, y, lo[((y / ky) | 0) * n + ((x / k) | 0)]); return o; };

describe('logical pixel grid', () => {
  it('finds the block size of an enlarged picture, and calls a picture at native resolution native', () => {
    const g = I.detectPixelGrid(enlarged(24, 6)); expect([g.blockX, g.blockY, g.clean]).toEqual([6, 6, true]); expect(g.confidence).toBeGreaterThan(0.95);
    expect(I.detectPixelGrid(enlarged(24, 3)).blockX).toBe(3);
    const nat = I.detectPixelGrid(enlarged(40, 1)); expect(nat.blockX).toBe(1); expect(nat.clean).toBe(false);
  });
  it('a non-integer enlargement (the generator\'s) is NOT reported as a clean grid, and unequal x and y blocks are reported as stretching', () => {
    const o = blank(120, 120) as Img; for (let y = 0; y < 120; y++) for (let x = 0; x < 120; x++) { const bx = Math.floor(x / 5.3), by = Math.floor(y / 5.3); px(o, x, y, [(bx * 53 + by * 17) % 255, (bx * 31) % 255, (by * 91) % 255]); }
    expect(I.detectPixelGrid(o).clean).toBe(false);
    const s = I.stretchReport(enlarged(20, 6, 4)); expect(s.nonUniform).toBe(true); expect(I.stretchReport(enlarged(20, 5)).nonUniform).toBe(false);
  });
});

describe('cells, seams, transparency, cropping', () => {
  it('finds sprite cells separated by a background colour, and butted tiles from their boundary energy', () => {
    const sheet = fill(blank(200, 60) as Img, [255, 0, 255]); for (const x0 of [10, 70, 130]) for (let y = 10; y < 50; y++) for (let x = x0; x < x0 + 50; x++) px(sheet, x, y, [20 + (x % 7) * 5, 90, 30 + (y % 5) * 9]);
    const c = I.detectCells(sheet, { cols: 3, rows: 1 }); expect(c.bands).toHaveLength(1); expect(c.bands[0].method).toBe('gutters'); expect(c.bands[0].cols).toEqual([[10, 60], [70, 120], [130, 180]]);
    const butted = blank(160, 40) as Img; for (let y = 0; y < 40; y++) for (let x = 0; x < 160; x++) px(butted, x, y, [40 + Math.floor(x / 40) * 40, 100, 90 + (x % 3)]);
    const b = I.detectCells(butted, { cols: 4, rows: 1 }); expect(b.bands[0].method).toBe('edges'); expect(b.bands[0].cols.map((s: number[]) => s[0])).toEqual([0, 40, 80, 120]); expect(b.tileBandsMatchExpected).toBe(true);
  });
  it('seam analysis: a tile whose edges match passes, a tile with a hard step across the wrap is rejected', () => {
    const good = blank(32, 32) as Img; let s = 11; const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const v = 100 + rnd() * 60; px(good, x, y, [v, v, v]); }   // texture noise: no position is special, so the wrap is no worse than anywhere else
    expect(I.seamReport(good).verdict).not.toBe('reject'); expect(I.seamReport(good).worst).toBeGreaterThan(0.8);
    const bad = blank(32, 32) as Img; for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const v = 20 + x * 7; px(bad, x, y, [v, v, v]); }   // a ramp: left edge dark, right edge bright
    expect(I.seamReport(bad).verdict).toBe('reject');
  });
  it('alpha audit: opaque tiles, binary sprites, semi-transparent pixels, matte fringe, empty images', () => {
    expect(I.alphaReport(fill(blank(8, 8) as Img, [10, 90, 20]), 'opaque').ok).toBe(true);
    const hole = fill(blank(8, 8) as Img, [10, 90, 20]); px(hole, 3, 3, [10, 90, 20, 0]); expect(I.alphaReport(hole, 'opaque').ok).toBe(false);
    const sprite = blank(10, 10) as Img; for (let y = 2; y < 8; y++) for (let x = 2; x < 8; x++) px(sprite, x, y, [40, 120, 40]); expect(I.alphaReport(sprite, 'binary').ok).toBe(true);
    const soft = blank(10, 10) as Img; for (let y = 2; y < 8; y++) for (let x = 2; x < 8; x++) px(soft, x, y, [40, 120, 40]); px(soft, 1, 5, [40, 120, 40, 120]); expect(I.alphaReport(soft, 'binary').issues.join()).toMatch(/semi-transparent/);
    const fringed = blank(12, 12) as Img; for (let y = 2; y < 10; y++) for (let x = 2; x < 10; x++) { const edge = x === 2 || y === 2 || x === 9 || y === 9; px(fringed, x, y, edge ? [230, 110, 120] : [40, 120, 40]); } expect(I.alphaReport(fringed, 'binary').issues.join()).toMatch(/fringe/);
    const apple = blank(12, 12) as Img; for (let y = 2; y < 10; y++) for (let x = 2; x < 10; x++) px(apple, x, y, [230, 110, 120]); expect(I.alphaReport(apple, 'binary').ok, 'a genuinely red sprite is not matte fringe').toBe(true);
    expect(I.alphaReport(blank(6, 6) as Img, 'binary').issues.join()).toMatch(/empty/);
  });
  it('cropped sprites: opaque pixels touching the cell edge are reported with the side', () => {
    const s = blank(10, 10) as Img; for (let y = 0; y < 6; y++) for (let x = 3; x < 7; x++) px(s, x, y, [1, 2, 3]); expect(I.croppedReport(s)).toMatchObject({ cropped: true, sides: ['top'] });
    const ok = blank(10, 10) as Img; for (let y = 2; y < 8; y++) for (let x = 3; x < 7; x++) px(ok, x, y, [1, 2, 3]); expect(I.croppedReport(ok).cropped).toBe(false);
  });
});

describe('palettes, anchors, animation registration, comparison', () => {
  it('palette comparison: the same palette is close, a different hue is different, tone families flag a brightness spread', () => {
    const a = fill(blank(8, 8) as Img, [30, 90, 140]), b = fill(blank(8, 8) as Img, [32, 92, 142]), c = fill(blank(8, 8) as Img, [160, 60, 40]);
    expect(I.comparePalettes(I.paletteReport(a), I.paletteReport(b)).verdict).toBe('close'); expect(I.comparePalettes(I.paletteReport(a), I.paletteReport(c)).verdict).toBe('different');
    expect(I.toneFamilyReport([a, b]).ok).toBe(true); expect(I.toneFamilyReport([a, fill(blank(8, 8) as Img, [60, 180, 255])]).ok).toBe(false);
  });
  it('anchor audit: an anchor outside the frame, an empty frame and unregistered animation frames are reported; a registered set passes', () => {
    const atlas = blank(64, 16) as Img; const body = (ox: number, top: number) => { for (let y = top; y < 14; y++) for (let x = ox + 4; x < ox + 12; x++) px(atlas, x, y, [9, 9, 9]); };
    body(0, 3); body(16, 3); body(32, 6); const frames = { f0: { x: 0, y: 0, w: 16, h: 16, ax: 8, ay: 13 }, f1: { x: 16, y: 0, w: 16, h: 16, ax: 8, ay: 13 }, f2: { x: 32, y: 0, w: 16, h: 16, ax: 8, ay: 13 }, bad: { x: 48, y: 0, w: 16, h: 16, ax: 8, ay: 40 } };
    const r = I.anchorReport(frames, atlas, { walk: ['f0', 'f1'] }); expect(r.groups.walk.ok).toBe(true); expect(r.issues.join()).toMatch(/bad: anchor 8,40 lies outside/); expect(r.issues.join()).toMatch(/bad: no opaque pixels/);
    const off = I.anchorReport(frames, atlas, { walk: ['f0', 'f2'] }); expect(off.groups.walk.ok).toBe(false); expect(off.issues.join()).toMatch(/walk: frames are not registered/);
  });
  it('compare reports how much changed and builds a difference map; repeat previews are the right size and mark the seams', () => {
    const a = fill(blank(10, 10) as Img, [10, 10, 10]), b = fill(blank(10, 10) as Img, [10, 10, 10]); for (let i = 0; i < 20; i++) px(b, i % 10, (i / 10) | 0, [200, 10, 10]);
    const c = I.compareImages(a, b); expect(c.changedShare).toBeCloseTo(0.2, 5); expect(c.sameSize).toBe(true); expect(I.compareImages(a, a).changedShare).toBe(0);
    const r = I.repeatPreview(a, 4, 3, 2); expect([r.w, r.h]).toEqual([80, 60]);
  });
});

describe('source artwork is never overwritten', () => {
  it('classifies the three kinds of file and refuses to write into art/source (library guard and file guard)', async () => {
    expect(I.classify('art/source/sheet11_t5_water.png')).toBe('generated-source'); expect(I.classify('art/processed/t/t5_0_0.png')).toBe('normalised'); expect(I.classify('src/art/millbrook/env.png')).toBe('engine-ready');
    expect(() => I.assertWritable('art/source/anything.png')).toThrow(/read-only/);
    await expect(writePng(blank(2, 2), 'art/source/should_never_exist.png')).rejects.toThrow(/read-only/); expect(fs.existsSync('art/source/should_never_exist.png')).toBe(false);
  });
  it('every original sheet still matches the manifest (hash, size, format)', async () => {
    const src = JSON.parse(fs.readFileSync('art/manifests/sources.json', 'utf8')) as { id: string; file: string }[]; expect(src.length).toBe(12);
    for (const s of src) { const r = await I.verifySource(s.file, s); expect(r.manifestMatch, `${s.id}: ${r.issues.join('; ')}`).toBe(true); expect(r.kind).toBe('generated-source'); }
  });
});

describe('T5 water: the initial validation case', () => {
  const report = JSON.parse(fs.readFileSync('art/manifests/validation_t5_water.json', 'utf8'));
  it('the original is unchanged, its cells are not whole pixels, and its tile boundaries were found without gutters', () => {
    expect(report.summary.sourceUnchanged).toBe(true); expect(report.source.width).toBe(1774); expect(report.source.integerCells).toBe(false); expect(report.source.cell[0]).toBeCloseTo(221.75, 2);
    const tileBand = report.cellDetection.bands[0]; expect(tileBand.method).toBe('edges'); expect(tileBand.cols).toBe(8); expect(Math.max(...tileBand.boundaryStrength)).toBeGreaterThan(20);   // the deep/shallow join is a strong edge
    expect(report.sourceGrid.deepCell.clean, 'the source has no clean integer block grid').toBe(false);
  });
  it('the normalised tiles are 18 px, opaque, native 1:1 and seamless; the engine-ready families are tone matched; deep and shallow differ in tone as they should', () => {
    expect(report.normalisedTiles).toHaveLength(8); for (const t of report.normalisedTiles) { expect(t.size).toEqual([18, 18]); expect(t.alpha).toBe(true); expect(t.grid).toBe('native 1:1'); expect(t.seam.verdict, t.id).not.toBe('reject'); expect(t.stretch.nonUniform).toBe(false); }
    expect(report.engineReady.deepTone.ok).toBe(true); expect(report.engineReady.shallowTone.ok).toBe(true); expect(report.palette.deepVsShallow.brightnessRatio).toBeGreaterThan(1.2);
    expect(report.overlays.alpha).toEqual([]);
  });
  it('previews and the before/after sheet exist', () => { for (const f of ['repeat_deep.png', 'repeat_shallow.png', 'before_after_deep.png', 'deep_variants_strip.png', 'deep_variants_preview.html']) expect(fs.existsSync(`art/contact/validation_t5/${f}`), f).toBe(true); });
  it('re-running the validation reproduces the committed summary (the report is not stale)', async () => {
    const { execFileSync } = await import('node:child_process'); const before = JSON.stringify(report.summary);
    execFileSync('node', ['tools/assets/check.mjs', 'validate-t5'], { stdio: 'ignore' }); const after = JSON.parse(fs.readFileSync('art/manifests/validation_t5_water.json', 'utf8'));
    expect(JSON.stringify(after.summary)).toBe(before);
  }, 60000);
});

describe('the engine-ready atlases meet the project standards (accepted exceptions are listed in tools/assets/known_issues.json)', () => {
  it('hero, environment and terrain atlases: anchors inside frames, no unaccepted alpha, seam or registration problems', async () => {
    const { execFileSync } = await import('node:child_process');
    for (const n of ['env', 'hero', 'terrain']) { const out = JSON.parse(execFileSync('node', ['tools/assets/check.mjs', 'atlas', n], { encoding: 'utf8' })); expect(out.ok, `${n}: ${JSON.stringify({ a: out.anchorIssues, al: out.alphaIssues, t: out.tileIssues })}`).toBe(true); }
  }, 60000);
  it('the hero walk frames are registered: one anchor, feet on one row, a stable box', async () => {
    const { execFileSync } = await import('node:child_process'); const out = JSON.parse(execFileSync('node', ['tools/assets/check.mjs', 'atlas', 'hero'], { encoding: 'utf8' }));
    for (const k of ['s', 'w', 'e', 'n']) expect(out.groups[`hero_${k}`].ok, `hero_${k}`).toBe(true);
  }, 60000);
});
