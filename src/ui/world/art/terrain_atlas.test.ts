/**
 * The terrain collections (T1-T6) as processed data: the originals are preserved and recorded, tiles are opaque and seamless, shoreline sprites are
 * clean cut-outs (real alpha, no matte fringe), the atlas is truecolor, and every frame the renderer asks for exists. Runs against the real generated files.
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import sharp from 'sharp';
import { TERRAIN_DOC } from './atlas';

const raw = async (file: string) => { const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { w: info.width, h: info.height, d: data }; };
const findings = JSON.parse(fs.readFileSync('art/manifests/terrain_findings.json', 'utf8')) as Record<string, { source: string; seamlessAsSupplied: number; seamCorrected: number; tiles: number; integerCells: boolean; transparency: string; meanSeamWorstAxis: number | null }>;
const F = TERRAIN_DOC.frames;
const frames = (re: RegExp) => Object.keys(F).filter(k => re.test(k));

describe('terrain collections: provenance and findings', () => {
  it('all six originals are preserved read-only and recorded as generated and unverified', () => {
    const src = JSON.parse(fs.readFileSync('art/manifests/sources.json', 'utf8')) as { id: string; file: string; provenance: { class: string; verified: boolean } }[];
    for (const id of ['sheet07_t1_grass', 'sheet08_t2_path', 'sheet09_t3_stone', 'sheet10_t4_soil', 'sheet11_t5_water', 'sheet12_t6_banks']) {
      const s = src.find(x => x.id === id)!; expect(s, id).toBeTruthy(); expect(s.provenance).toMatchObject({ class: 'generated', verified: false });
    }
  });
  it('the independent validation is recorded: the supplied grids are not integer, most tiles were not seamless as supplied, and T6 has genuine alpha', () => {
    expect(findings.t2.integerCells).toBe(false); expect(findings.t3.integerCells).toBe(false);
    const asSupplied = Object.values(findings).reduce((a, f) => a + f.seamlessAsSupplied, 0), total = Object.values(findings).reduce((a, f) => a + f.tiles, 0);
    expect(asSupplied).toBeLessThan(total * 0.2);
    for (const k of ['t1', 't2', 't3', 't4', 't5']) { expect(findings[k].meanSeamWorstAxis!, `${k} seam after correction`).toBeGreaterThanOrEqual(0.9); }
    expect(findings.t6.transparency).toBe('genuine alpha');
  });
});

describe('terrain atlas', () => {
  it('is truecolor: far more than a palette\'s worth of colours, and not palette-quantised', async () => {
    const meta = await sharp('src/art/millbrook/terrain.png').metadata(); expect((meta as { isPalette?: boolean }).isPalette ?? false).toBe(false);
    const a = await raw('src/art/millbrook/terrain.png'); const cols = new Set<number>(); for (let i = 0; i < a.d.length; i += 4) if (a.d[i + 3]) cols.add((a.d[i] << 16) | (a.d[i + 1] << 8) | a.d[i + 2]); expect(cols.size).toBeGreaterThan(900);
  });
  it('every material family the renderer samples exists with the expected count and size (one art pixel per logical pixel, native period kept)', () => {
    // minimum variants per family (the pipeline rejects a tile whose wrap seam is visibly worse than its interior, so a family may be smaller than the sheet's row)
    const want: [RegExp, number][] = [[/^g_plain_\d$/, 6], [/^g_meadow_\d$/, 2], [/^g_shade_\d$/, 2], [/^p_dirt_\d$/, 5], [/^p_worn_\d$/, 2], [/^p_trample_\d$/, 2], [/^s_cob_\d$/, 2], [/^s_flag_\d$/, 2], [/^s_orn_\d$/, 2], [/^f_furrow_h_\d$/, 2], [/^f_furrow_v_\d$/, 2], [/^f_plain_\d$/, 4], [/^w_deep_\d$/, 3], [/^w_shallow_\d$/, 2]];
    for (const [re, n] of want) expect(frames(re).length, String(re)).toBeGreaterThanOrEqual(n);
    for (const id of ['s_cob_0', 's_flag_0', 's_orn_0', 'f_plain_0', 'f_furrow_h_0', 'f_furrow_v_0', 'p_trample_1']) expect(F[id], id).toBeTruthy();
    expect(F.g_plain_0.w).toBe(30); expect(F.p_dirt_0.w).toBe(48); expect(F.s_cob_0.w).toBe(94); expect(F.f_plain_0.w).toBe(60); expect(F.w_deep_0.w).toBe(18);
  });
  it('tiles are fully opaque; shoreline sprites are binary-alpha cut-outs with a bottom-centre anchor and no red/pink matte fringe', async () => {
    const a = await raw('src/art/millbrook/terrain.png'); const px = (x: number, y: number) => a.d.subarray((y * a.w + x) * 4, (y * a.w + x) * 4 + 4);
    for (const id of frames(/^(g_plain|g_meadow|g_shade|p_dirt|p_worn|p_trample|s_cob|s_flag|s_orn|f_furrow_[hv]|f_plain|w_deep|w_shallow)_/)) { const f = F[id]; for (let y = 0; y < f.h; y += 3) for (let x = 0; x < f.w; x += 3) expect(px(f.x + x, f.y + y)[3], `${id} ${x},${y}`).toBe(255); }
    for (const id of ['reed_s', 'reed_l', 'cattail_s', 'lily_a', 'lily_flower', 'rock_m', 'rocks_cluster', 'roots_a', 'earth_a', 'gravel_a', 'log_a', 'stump', 'bank_str_a', 'bank_c_nw']) {
      const f = F[id]; expect(f, id).toBeTruthy(); expect(f.ax).toBe(f.w >> 1); expect(f.ay).toBe(f.h - 1); let opaque = 0, partial = 0, fringe = 0;
      for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) { const p = px(f.x + x, f.y + y); if (p[3] === 255) { opaque++; if (p[0] > 170 && p[0] > p[1] * 1.55 && p[0] > p[2] * 1.5 && p[2] > 90) fringe++; } else if (p[3] > 0) partial++; }
      expect(opaque, `${id} has content`).toBeGreaterThan(20); expect(partial, `${id} binary alpha`).toBe(0); expect(fringe / opaque, `${id} red/pink fringe`).toBeLessThan(0.02);
    }
  });
  it('tiles repeat without a visible seam: the wrap step is no larger than a typical step inside the tile (after the seam correction)', async () => {
    const a = await raw('src/art/millbrook/terrain.png'); const lum = (x: number, y: number) => { const i = (y * a.w + x) * 4; return 0.3 * a.d[i] + 0.59 * a.d[i + 1] + 0.11 * a.d[i + 2]; };
    let bad: string[] = [];
    for (const id of frames(/^(g_plain|p_dirt|s_cob|s_flag|f_furrow_[hv]|f_plain|w_deep|w_shallow)_/)) {
      const f = F[id]; let wrapX = 0, inX = 0, wrapY = 0, inY = 0;
      for (let y = 0; y < f.h; y++) { wrapX += Math.abs(lum(f.x, f.y + y) - lum(f.x + f.w - 1, f.y + y)); for (let x = 1; x < f.w; x++) inX += Math.abs(lum(f.x + x, f.y + y) - lum(f.x + x - 1, f.y + y)) / (f.w - 1); }
      for (let x = 0; x < f.w; x++) { wrapY += Math.abs(lum(f.x + x, f.y) - lum(f.x + x, f.y + f.h - 1)); for (let y = 1; y < f.h; y++) inY += Math.abs(lum(f.x + x, f.y + y) - lum(f.x + x, f.y + y - 1)) / (f.h - 1); }
      if (wrapX > inX * 1.7 + 2 * f.h || wrapY > inY * 1.7 + 2 * f.w) bad.push(`${id} wrap ${(wrapX / f.h).toFixed(1)}/${(inX / f.h).toFixed(1)} ${(wrapY / f.w).toFixed(1)}/${(inY / f.w).toFixed(1)}`);
    }
    expect(bad).toEqual([]);
  });
  it('tone families are matched: plain grass variants differ by under 6% in mean brightness, dirt and cobble likewise', async () => {
    const a = await raw('src/art/millbrook/terrain.png'); const mean = (id: string) => { const f = F[id]; let s = 0, n = 0; for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) { const i = ((f.y + y) * a.w + f.x + x) * 4; s += a.d[i] + a.d[i + 1] + a.d[i + 2]; n += 3; } return s / n; };
    for (const re of [/^g_plain_/, /^p_dirt_/, /^s_cob_/, /^w_deep_/, /^f_furrow_/]) { const m = frames(re).map(mean); expect(Math.max(...m) / Math.min(...m), String(re)).toBeLessThan(1.06); }
  });
  it('rejected tiles are recorded and are absent from the atlas; none shipped has a wrap seam worse than the rejection limit', () => {
    const at = JSON.parse(fs.readFileSync('art/manifests/terrain_atlas.json', 'utf8')) as { rejected: { tile: string }[] };
    for (const r of at.rejected) { expect(r.tile).toMatch(/^t\d_\d_\d$/); }
    expect(at.rejected.map(r => r.tile)).toContain('t3_1_2'); expect(F.s_mflag_0, 'the rejected mossy flagstone is not shipped').toBeUndefined();
    const rep = JSON.parse(fs.readFileSync('art/manifests/terrain_report.json', 'utf8')) as { sheet: string; row: number; col: number; mode: string; seamWorstAxis: number }[];
    const rej = new Set(at.rejected.map(r => r.tile)); for (const e of rep.filter(q => q.mode === 'tile')) if (!rej.has(`${e.sheet}_${e.row}_${e.col}`)) expect(e.seamWorstAxis, `${e.sheet}_${e.row}_${e.col}`).toBeGreaterThanOrEqual(0.6);
  });
  it('every frame lies inside the atlas and frames do not overlap', () => {
    const fr = Object.entries(F); for (const [id, f] of fr) expect(f.x >= 0 && f.y >= 0 && f.x + f.w <= TERRAIN_DOC.width && f.y + f.h <= TERRAIN_DOC.height, id).toBe(true);
    for (let i = 0; i < fr.length; i++) for (let j = i + 1; j < fr.length; j++) { const a = fr[i][1], b = fr[j][1]; expect(a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h, `${fr[i][0]} overlaps ${fr[j][0]}`).toBe(false); }
  });
});
