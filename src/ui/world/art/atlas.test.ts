/**
 * The processed artwork as data: source provenance, atlas coordinates, tile and sprite dimensions, transparency, hero alignment, animation tables.
 * These run against the real generated files, so a bad re-export (wrong rect, moved frame, un-quantised atlas, lost alpha) fails here.
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import crypto from 'node:crypto';
import sharp from 'sharp';
import { ENV_DOC, HERO_DOC, HERO_ANIMS, ENV_ANIMS, TILE_PX, type AtlasDoc } from './atlas';

const assets = JSON.parse(fs.readFileSync('art/manifests/assets.json', 'utf8')) as { id: string; sheet: string; kind: string; group?: string; scale: number; rect: number[]; footprint?: number[]; layer?: string }[];
const sources = JSON.parse(fs.readFileSync('art/manifests/sources.json', 'utf8')) as { id: string; file: string; sha256: string; width: number; height: number; format: string; bytes: number; provenance: { class: string; verified: boolean } }[];
const report = JSON.parse(fs.readFileSync('art/manifests/report.json', 'utf8')) as { assets: { id: string; seamAfter?: number; size: number[] }[] };
const raw = async (file: string) => { const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { w: info.width, h: info.height, d: data }; };
const docs: [string, AtlasDoc, string][] = [['env', ENV_DOC, 'src/art/millbrook/env.png'], ['hero', HERO_DOC, 'src/art/millbrook/hero.png']];

describe('source sheets are preserved and recorded', () => {
  it('the twelve originals (six earlier sheets, six terrain collections) exist unchanged (hash, dimensions, format) and are marked generated and unverified', () => {
    expect(sources).toHaveLength(12);
    for (const s of sources) {
      const f = fs.readFileSync(s.file); expect(crypto.createHash('sha256').update(f).digest('hex'), s.id).toBe(s.sha256);
      expect(f.length).toBe(s.bytes); expect(s.format).toBe('png');
      expect(s.provenance).toMatchObject({ class: 'generated', verified: false });
    }
  });
  it('every asset rect lies inside its source sheet', () => {
    for (const a of assets) { const s = sources.find(x => x.id === a.sheet)!; expect(s, a.id).toBeTruthy(); const [x0, y0, x1, y1] = a.rect; expect(x0 >= 0 && y0 >= 0 && x1 <= s.width && y1 <= s.height && x1 > x0 && y1 > y0, a.id).toBe(true); }
  });
});

describe('atlases', () => {
  for (const [name, doc, file] of docs) {
    it(`${name}: the JSON matches the PNG, frames are inside it and never overlap`, async () => {
      const img = await raw(file); expect(img.w).toBe(doc.width); expect(img.h).toBe(doc.height);
      const fr = Object.entries(doc.frames);
      for (const [id, f] of fr) { expect(f.w > 0 && f.h > 0 && f.x >= 0 && f.y >= 0 && f.x + f.w <= doc.width && f.y + f.h <= doc.height, id).toBe(true); expect(f.ax >= 0 && f.ax < f.w && f.ay >= 0 && f.ay < f.h, `${id} anchor`).toBe(true); }
      for (let i = 0; i < fr.length; i++) for (let j = i + 1; j < fr.length; j++) { const a = fr[i][1], b = fr[j][1]; expect(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, `${fr[i][0]} overlaps ${fr[j][0]}`).toBe(true); }
    });
  }
  it('palette: the atlases hold few colours (shared palette), binary alpha', async () => {
    for (const [name, , file] of docs) {
      const img = await raw(file); const cols = new Set<number>(); let soft = 0;
      for (let i = 0; i < img.d.length; i += 4) { if (img.d[i + 3] === 0) continue; if (img.d[i + 3] !== 255) soft++; cols.add((img.d[i] << 16) | (img.d[i + 1] << 8) | img.d[i + 2]); }
      expect(soft, `${name} soft alpha`).toBe(0); expect(cols.size, name).toBeLessThanOrEqual(name === 'hero' ? 96 : 128);
    }
  });
  it('every manifest asset is in exactly one atlas and nothing else is', () => {
    const ids = new Set([...Object.keys(ENV_DOC.frames), ...Object.keys(HERO_DOC.frames)]);
    expect(ids.size).toBe(Object.keys(ENV_DOC.frames).length + Object.keys(HERO_DOC.frames).length);
    const packed = assets.filter(a => (a as { group?: string }).group !== 'study');
    expect([...ids].sort()).toEqual(packed.map(a => a.id).sort());
    for (const a of packed) expect(a.id.startsWith('hero_') ? HERO_DOC.frames[a.id] : ENV_DOC.frames[a.id], a.id).toBeTruthy();
  });
  it('the packed pixels are the processed assets (alpha shape identical frame by frame)', async () => {
    for (const [name, doc, file] of docs) {
      const atlas = await raw(file);
      for (const [id, f] of Object.entries(doc.frames)) {
        const one = await raw(`art/processed/${id}.png`); expect([one.w, one.h], id).toEqual([f.w, f.h]);
        for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) { const a = atlas.d[((f.y + y) * atlas.w + f.x + x) * 4 + 3], b = one.d[(y * one.w + x) * 4 + 3]; if ((a === 0) !== (b === 0)) throw new Error(`${name}/${id}: alpha differs at ${x},${y}`); }
      }
    }
  });
});

describe('tile and sprite dimensions', () => {
  it('every terrain tile is exactly 32x32 and opaque', async () => {
    const tiles = assets.filter(a => a.kind === 'tile'); expect(tiles.length).toBeGreaterThanOrEqual(20);
    for (const t of tiles) { const f = ENV_DOC.frames[t.id]; expect([f.w, f.h], t.id).toEqual([TILE_PX, TILE_PX]); const one = await raw(`art/processed/${t.id}.png`); for (let i = 3; i < one.d.length; i += 4) if (one.d[i] !== 255) throw new Error(`${t.id} has transparency`); }
  });
  it('the seamless ground textures really wrap (seam score after processing)', () => {
    for (const id of ['grass_plain', 'dirt', 'cobble', 'water', 'water_sparkle']) expect(report.assets.find(a => a.id === id)!.seamAfter, id).toBeGreaterThanOrEqual(0.75);
  });
  it('sprites are cut out with hard edges and an intact dark outline (no light or coloured matte left on the rim)', async () => {
    for (const id of ['inn', 'cottage', 'tree_oak', 'bench', 'well', 'hero_s_idle']) {
      const one = await raw(`art/processed/${id}.png`); let rim = 0, dark = 0;
      for (let y = 0; y < one.h; y++) for (let x = 0; x < one.w; x++) {
        const i = (y * one.w + x) * 4; if (one.d[i + 3] === 0) continue; expect(one.d[i + 3]).toBe(255);
        const open = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const X = x + dx, Y = y + dy; return X < 0 || Y < 0 || X >= one.w || Y >= one.h || one.d[(Y * one.w + X) * 4 + 3] === 0; });
        if (!open) continue; rim++; if (0.3 * one.d[i] + 0.59 * one.d[i + 1] + 0.11 * one.d[i + 2] < 95) dark++;
      }
      expect(dark / rim, `${id} dark outline share`).toBeGreaterThan(0.7);
    }
  });
  it('world-scale ladder: buildings are bigger than the hero, props are not, and the hero is a 32x48 cell', () => {
    const h = HERO_DOC.frames.hero_s_idle; expect([h.w, h.h]).toEqual([32, 48]);
    for (const id of ['inn', 'cottage', 'mill']) expect(ENV_DOC.frames[id].h).toBeGreaterThan(h.h * 2.5);
    for (const id of ['bench', 'signpost', 'well', 'barrel']) expect(ENV_DOC.frames[id].h).toBeLessThan(h.h);
    expect(ENV_DOC.frames.tree_oak.h).toBeGreaterThan(h.h);
  });
});

describe('hero sprite sheet', () => {
  const ids = (d: string) => [`hero_${d}_stepA`, `hero_${d}_idle`, `hero_${d}_stepB`];
  it('twelve frames, all 32x48, in the manifest order south west east north', () => {
    for (const d of ['s', 'w', 'e', 'n']) for (const id of ids(d)) { const f = HERO_DOC.frames[id]; expect([f.w, f.h], id).toEqual([32, 48]); expect([f.ax, f.ay]).toEqual([16, 46]); }
    expect(Object.keys(HERO_DOC.frames)).toHaveLength(12);
  });
  it('feet stay on one baseline and the torso on one column in every frame of a direction (no jitter), and the figure keeps its size', async () => {
    const atlas = await raw('src/art/millbrook/hero.png');
    for (const d of ['s', 'w', 'e', 'n']) {
      const m = ids(d).map(id => { const f = HERO_DOC.frames[id]; let low = -1, top = 99, sx = 0, n = 0, px = 0; for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) if (atlas.d[((f.y + y) * atlas.w + f.x + x) * 4 + 3]) { px++; low = Math.max(low, y); top = Math.min(top, y); if (y < 24) { sx += x; n++; } } return { low, top, cx: sx / n, px }; });
      for (const x of m) expect(x.low, `${d} baseline`).toBe(46);
      const idle = m[1]; for (const x of m) { expect(Math.abs(x.cx - idle.cx), `${d} torso column`).toBeLessThanOrEqual(1.5); expect(Math.abs(x.top - idle.top), `${d} figure height`).toBeLessThanOrEqual(3); expect(Math.abs(x.px - idle.px) / idle.px, `${d} clothing/area`).toBeLessThan(0.2); }
    }
  });
  it('each direction has a distinct neutral pose, and walking frames differ from standing (the cycle is a real one)', async () => {
    const atlas = await raw('src/art/millbrook/hero.png'); const px = (id: string) => { const f = HERO_DOC.frames[id]; const o: number[] = []; for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) o.push(...atlas.d.subarray(((f.y + y) * atlas.w + f.x + x) * 4, ((f.y + y) * atlas.w + f.x + x) * 4 + 4)); return o; };
    const diff = (a: number[], b: number[]) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2] || a[i + 3] !== b[i + 3]) n++; return n; };
    for (const d of ['s', 'w', 'e', 'n']) { const [A, I, B] = ids(d).map(px); expect(diff(A, I), `${d} step A vs idle`).toBeGreaterThan(40); expect(diff(B, I), `${d} step B vs idle`).toBeGreaterThan(40); expect(diff(A, B), `${d} A vs B`).toBeGreaterThan(40); }
    expect(diff(px('hero_s_idle'), px('hero_n_idle'))).toBeGreaterThan(200);
  });
  it('walk and idle tables name real frames; the walk cycle is idle, step A, idle, step B', () => {
    for (const d of ['s', 'w', 'e', 'n']) { expect(HERO_ANIMS.walk[d]).toEqual([`hero_${d}_idle`, `hero_${d}_stepA`, `hero_${d}_idle`, `hero_${d}_stepB`]); for (const id of [...HERO_ANIMS.walk[d], ...HERO_ANIMS.idle[d]]) expect(HERO_DOC.frames[id], id).toBeTruthy(); }
    expect(HERO_DOC.walkFrameMs).toBeGreaterThan(0);
  });
});

describe('animated environment', () => {
  it('the waterwheel is one registered frame (static rim and hub) with a three-frame splash at its foot', () => {
    expect(ENV_ANIMS.mill_wheel).toEqual(['mill_wheel_0']); expect(ENV_ANIMS.splash).toHaveLength(3);
    for (const id of [...ENV_ANIMS.mill_wheel, ...ENV_ANIMS.splash]) expect(ENV_DOC.frames[id], id).toBeTruthy();
    expect(Math.abs(ENV_DOC.frames.mill_wheel_0.ax - ENV_DOC.frames.mill_wheel_0.w / 2)).toBeLessThanOrEqual(1);
  });
  it('the experimental rotated-spoke frames keep rim, paddles and hub pixel-identical (nothing wobbles) while the spokes turn', async () => {
    const base = await raw('art/processed/mill_wheel_0.png'); let spokesMoved = 0;
    for (let i = 1; i < 8; i++) {
      const f = await raw(`art/processed/wheel_rot_${i}.png`); expect([f.w, f.h]).toEqual([base.w, base.h]);
      for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
        const r = Math.hypot((x - 41) / 0.92, y - 36); const o = (y * f.w + x) * 4; const same = [0, 1, 2, 3].every(k => f.d[o + k] === base.d[o + k]);
        if (r > 24.5 || r < 6) expect(same, `frame ${i} changed outside the spoke disc at ${x},${y}`).toBe(true); else if (!same) spokesMoved++;
      }
    }
    expect(spokesMoved).toBeGreaterThan(500);
  });
  it('two water frames of tile size', () => { for (const id of ENV_ANIMS.water) expect([ENV_DOC.frames[id].w, ENV_DOC.frames[id].h]).toEqual([32, 32]); });
});
