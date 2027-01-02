/**
 * Stand-in looks for villagers until their own artwork arrives (docs/ART_BACKLOG.md, brief 1): the hero's sprite with the tunic and hair recoloured,
 * and whole pixel rows or columns repeated to make a grown-up taller or a big man broader (rows left out for a child). No resampling, so the pixels stay crisp. PRESENTATION ONLY.
 */
import type { ViewNpc } from '../../../systems/spatial';
import { paletteFor } from '../sprites';
import { hash } from './hash';

/** `young` is not sent by every provider yet; when it is missing, only people known to be grown are drawn as grown. */
export type Villager = ViewNpc & { young?: boolean };
export interface Look { dye: string; hair: string; tall: number; wide: number }

/** none is the hero's own brown */
const HAIR = ['#2b2530', '#e2b65a', '#c4552c', '#8a8a96', '#5a3550', '#d9cbb0'];
const NAMED: Record<string, Look> = {
  hl_reeve_hollis: { dye: '#a33a3a', hair: '#57505c', tall: 5, wide: 0 },
  hl_miller_odo: { dye: '#d8cfb8', hair: '#6b4a34', tall: 5, wide: 6 },
  hl_herbalist_wren: { dye: '#4f8a4a', hair: '#d9702e', tall: 0, wide: 0 },
  hl_tamer_bramble: { dye: '#7a5a3a', hair: '#9a948c', tall: 7, wide: 3 },
};
export function lookFor(n: Villager): Look {
  if (NAMED[n.id]) return NAMED[n.id];
  let k = 0; for (const c of n.id) k = (k * 31 + c.charCodeAt(0)) | 0;
  const grown = n.young === false || (n.young === undefined && n.role === 'scholar');
  return { dye: n.role === 'scholar' && grown ? '#34467e' : paletteFor(n.role).body, hair: HAIR[Math.floor(hash(k, 1, 51) * HAIR.length)], tall: grown ? 5 : n.young === true ? -5 : 0, wide: 0 };
}

/** Rows of the 48-row hero cell that can be repeated without breaking the face, belt or feet: legs first, then torso. */
const TALL_ROWS = [42, 35, 41, 34, 43, 33, 40];
const WIDE_COLS = [15, 16, 14, 17, 13, 18];
const rgb = (hex: string) => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };

export function villagerPixels(d: Uint8ClampedArray, w: number, h: number, look: Look): { w: number; h: number; d: Uint8ClampedArray } {
  const src = new Uint8ClampedArray(d); const dye = rgb(look.dye), hair = rgb(look.hair);
  let top = h; for (let i = 3; i < d.length; i += 4) if (d[i]) { top = Math.floor(i / 4 / w); break; }
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2]; if (!d[i + 3]) continue; const lum = (r + g + b) / 3;
    const tunic = g >= r && g > b * 1.15 && g > 45;
    // hair: the warm browns of the head, darker than skin and lighter than the outline
    const onHead = Math.floor(i / 4 / w) < top + 17 && r > g * 1.18 && g >= b && lum > 45 && lum < 128;
    if (tunic) for (let k = 0; k < 3; k++) src[i + k] = dye[k] * (lum / 95);
    else if (onHead) for (let k = 0; k < 3; k++) src[i + k] = hair[k] * (lum / 85);
  }
  const rows: number[] = [], cols: number[] = []; const extraRows = new Set(TALL_ROWS.slice(0, Math.max(0, look.tall))), cutRows = new Set(TALL_ROWS.slice(0, Math.max(0, -look.tall))), extraCols = new Set(WIDE_COLS.slice(0, look.wide));
  for (let y = 0; y < h; y++) { if (cutRows.has(y)) continue; rows.push(y); if (extraRows.has(y)) rows.push(y); }
  for (let x = 0; x < w; x++) { cols.push(x); if (extraCols.has(x)) cols.push(x); }
  const out = new Uint8ClampedArray(rows.length * cols.length * 4);
  rows.forEach((sy, y) => cols.forEach((sx, x) => out.set(src.subarray((sy * w + sx) * 4, (sy * w + sx) * 4 + 4), (y * cols.length + x) * 4)));
  return { w: cols.length, h: rows.length, d: out };
}
