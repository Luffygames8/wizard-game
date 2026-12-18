/** Candidate generators (art/candidates): they replicate the production extraction faithfully, never write to production folders, and correct what they claim. */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
// @ts-ignore: plain .mjs tooling modules
import { decalFor, spillMetrics } from '../../tools/assets/candidates_decals.mjs';
// @ts-ignore
import { extractOverlay } from '../../tools/assets/candidates_water.mjs';
// @ts-ignore
import { readImage } from '../../tools/assets/lib.mjs';
// @ts-ignore
import { classify } from '../../tools/assets/integrity.mjs';

const SHEETS = [{ id: 'sheet08_t2_path', short: 't2', cols: 6, rows: 3, est: 48, row: 2 }, { id: 'sheet07_t1_grass', short: 't1', cols: 8, rows: 6, est: 30, row: 2 }, { id: 'sheet09_t3_stone', short: 't3', cols: 6, rows: 3, est: 94, row: 2 }];
describe('decal despill candidates', () => {
  it('with the strict key the replica reproduces every current processed decal pixel for pixel (so the candidate differs only by the colour decision)', async () => {
    for (const sh of SHEETS) {
      const img = await readImage(`art/source/${sh.id}.png`);
      for (let c = 0; c < sh.cols; c++) {
        const f = `art/processed/t/${sh.short}_${sh.row}_${c}.png`; if (!fs.existsSync(f)) continue;
        const cur = await readImage(f), rep = decalFor(img, sh, c, 'strict');
        expect([rep.w, rep.h], f).toEqual([cur.w, cur.h]); expect(Buffer.from(rep.d).equals(Buffer.from(cur.d)), f).toBe(true);
      }
    }
  }, 120000);
  it('the corrected decals have no saturated magenta left, and keep most of their shape', async () => {
    for (const sh of SHEETS) {
      const img = await readImage(`art/source/${sh.id}.png`);
      for (let c = 0; c < sh.cols; c++) {
        const f = `art/processed/t/${sh.short}_${sh.row}_${c}.png`; if (!fs.existsSync(f)) continue;
        const cur = await readImage(f), fix = decalFor(img, sh, c, 'despill'), a = spillMetrics(cur), b = spillMetrics(fix);
        expect(b.lean, f).toBe(0); expect(b.opaque, f).toBeGreaterThan(a.opaque * 0.6);
      }
    }
  }, 120000);
});
describe('water overlay candidates', () => {
  it('recover the three overlays that the current extraction loses (wg_2, wg_3, wg_4) at the water tile grid', async () => {
    const sheet = await readImage('art/source/sheet11_t5_water.png');
    for (const c of [2, 3, 4]) { const e = extractOverlay(sheet, 8, 4, 1, c, 0.15, 18); expect(e.img, `wg_${c}`).toBeTruthy(); expect(e.opaque).toBeGreaterThanOrEqual(4); }
  });
  it('candidates are classified as candidates, never as engine-ready or source', () => {
    expect(classify('art/candidates/t5_overlays/wg_2_tile15.png')).not.toBe('engine-ready'); expect(classify('art/candidates/t5_overlays/wg_2_tile15.png')).not.toBe('generated-source');
  });
});
