/** Procedural placeholder drawing for tiles and marks (no image files). All coordinates are logical pixels. */
import type { CompiledMap, ViewMark } from '../../systems/spatial';

export type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

export function shade(hex: string, amt: number): string {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  let h = m[1]; if (h.length === 3) h = h.split('').map(c => c + c).join('');
  const n = parseInt(h, 16); const f = (v: number) => Math.max(0, Math.min(255, Math.round(v + amt * (amt > 0 ? 255 - v : v))));
  const r = f((n >> 16) & 255), g = f((n >> 8) & 255), b = f(n & 255);
  return `rgb(${r},${g},${b})`;
}
/** Small deterministic hash for speckles. */
export const hash2 = (x: number, y: number, n = 0) => { let h = (x * 374761393 + y * 668265263 + n * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };

const T = 16;
interface TileDef { kind: string; color: string; detail?: string; solid?: boolean }

/** Draw one tile into the static layer at tile (tx, ty). Water is drawn flat here; its shimmer is drawn per frame. */
export function drawTile(c: Ctx, def: TileDef, tx: number, ty: number, baseColor: string) {
  const x = tx * T, y = ty * T, col = def.color;
  const fill = (color: string, ox: number, oy: number, w: number, h: number) => { c.fillStyle = color; c.fillRect(x + ox, y + oy, w, h); };
  fill(col, 0, 0, T, T);
  const dark = shade(col, -0.18), light = shade(col, 0.16);
  switch (def.detail) {
    case 'dots': for (let i = 0; i < 4; i++) fill(hash2(tx, ty, i) > 0.5 ? dark : light, Math.floor(hash2(tx, ty, i + 9) * 15), Math.floor(hash2(tx, ty, i + 19) * 15), 1, 1); break;
    case 'bricks': for (let r = 0; r < 4; r++) { fill(dark, 0, r * 4 + 3, T, 1); const o = r % 2 ? 4 : 0; fill(dark, o, r * 4, 1, 3); fill(dark, o + 8, r * 4, 1, 3); } break;
    case 'tree':
      fill(baseColor, 0, 0, T, T);
      fill('#4a3322', 7, 10, 3, 5); fill('rgba(0,0,0,0.2)', 3, 14, 10, 2);
      fill(shade(col, -0.25), 2, 3, 12, 9); fill(col, 3, 1, 10, 10); fill(shade(col, 0.18), 4, 2, 5, 4); fill(shade(col, -0.1), 6, 8, 6, 3);
      break;
    case 'water': fill(shade(col, -0.05), 0, 0, T, T); break;
    case 'fence': fill(baseColor, 0, 0, T, T); fill(col, 0, 5, T, 2); fill(col, 0, 10, T, 2); fill(shade(col, -0.25), 1, 3, 2, 11); fill(shade(col, -0.25), 12, 3, 2, 11); break;
    case 'roof': for (let r = 0; r < 4; r++) { fill(r % 2 ? dark : col, 0, r * 4, T, 3); fill(light, 0, r * 4, T, 1); fill(dark, 0, r * 4 + 3, T, 1); } break;
    case 'wall': fill(shade(col, -0.1), 0, 12, T, 4); fill(dark, 0, 0, T, 1); for (let i = 0; i < 2; i++) fill(dark, 3 + i * 8, 4, 1, 7);
      fill(shade(col, -0.3), 5, 3, 6, 6); fill('#9fc4e8', 6, 4, 4, 4); fill(shade(col, -0.3), 7, 4, 1, 4); break;
    case 'crops': fill('#6b4a2a', 0, 0, T, T); for (let r = 0; r < 4; r++) { fill(col, 0, r * 4 + 1, T, 2); fill(light, 0, r * 4 + 1, T, 1); } break;
    case 'hedge': fill(baseColor, 0, 0, T, T); fill(col, 0, 2, T, 13); fill(dark, 0, 11, T, 4); for (let i = 0; i < 6; i++) fill(light, Math.floor(hash2(tx, ty, i) * 14), 3 + Math.floor(hash2(tx, ty, i + 5) * 8), 2, 1); break;
    case 'plank': fill(dark, 0, 7, T, 1); fill(dark, 0, 15, T, 1); fill(dark, ((tx + ty) % 2) * 8 + 4, 0, 1, 7); fill(dark, ((tx + ty + 1) % 2) * 8 + 4, 8, 1, 7); break;
    case 'counter': fill(light, 0, 0, T, 6); fill(dark, 0, 6, T, 10); fill(shade(col, -0.35), 0, 15, T, 1); break;
    case 'table': fill('#9b7a47', 0, 0, T, T); fill(dark, 1, 4, 14, 10); fill(col, 1, 3, 14, 9); fill(light, 2, 4, 12, 1); break;
    case 'hearth': fill(shade(col, -0.2), 0, 0, T, T); fill('#1a1210', 3, 4, 10, 12); fill('#ff8a30', 6, 9, 4, 5); fill('#ffd060', 7, 11, 2, 3); break;
    case 'rug': fill(shade(col, -0.2), 0, 0, T, T); fill(col, 1, 1, 14, 14); fill('#e0c070', 2, 2, 12, 1); fill('#e0c070', 2, 13, 12, 1); fill('#e0c070', 7, 6, 2, 4); break;
    default: break;
  }
}

/** Per-frame shimmer on a water tile. */
export function drawWater(c: Ctx, tx: number, ty: number, t: number) {
  const f = Math.floor(t / 380 + hash2(tx, ty) * 4) % 4; const x = tx * T, y = ty * T;
  c.fillStyle = 'rgba(255,255,255,0.35)';
  c.fillRect(x + 2 + f * 3, y + 4, 4, 1); c.fillRect(x + 9 - f * 2, y + 10, 4, 1);
  c.fillStyle = 'rgba(0,30,90,0.18)'; c.fillRect(x + 1 + ((f + 2) % 4) * 3, y + 7, 3, 1);
}

/** The static layer of a map (every tile, no marks), drawn once and blitted per frame. */
export function renderMapLayer(map: CompiledMap, make: (w: number, h: number) => HTMLCanvasElement | OffscreenCanvas): { canvas: HTMLCanvasElement | OffscreenCanvas; water: [number, number][] } {
  const canvas = make(map.width * T, map.height * T);
  const c = canvas.getContext('2d') as Ctx; const water: [number, number][] = [];
  const tiles = map.tileset.tiles; const base = tiles[map.tileset.base];
  for (let y = 0; y < map.height; y++) for (let x = 0; x < map.width; x++) {
    const ch = map.rows[y][x]; const def = tiles[ch] ?? base;
    drawTile(c, def, x, y, base.color);
    if (def.detail === 'water') water.push([x, y]);
  }
  return { canvas, water };
}

/** A visible placeholder for each kind of mark. `t` is time in ms (for gentle pulsing). */
export function drawMark(c: Ctx, m: ViewMark, t: number) {
  const x = m.x * T, y = m.y * T; const pulse = Math.floor(t / 350) % 2;
  const fill = (color: string, ox: number, oy: number, w: number, h: number) => { c.fillStyle = color; c.fillRect(x + ox, y + oy, w, h); };
  switch (m.type) {
    case 'look':
      if (m.id === 'road_end') { fill('#77746a', 10, 1, 3, 3); fill('#99968a', 11, 6, 3, 3); fill('#77746a', 10, 11, 3, 3); fill('#99968a', 10, 1, 3, 1); fill('#99968a', 10, 11, 3, 1); break; }
      if (m.id === 'old_steps') { fill('#4a4740', 1, 0, 14, 16); for (let i = 0; i < 4; i++) { fill('#aaa79a', 2, i * 4, 12, 3); fill('#85827a', 6, i * 4, 4, 2); } break; }
      // the forked rock: two prongs, the left one taller
      fill('#3c3f44', 1, 7, 14, 9); fill('#7d828a', 2, 8, 12, 7); fill('#3c3f44', 2, -5, 6, 13); fill('#7d828a', 3, -4, 4, 12); fill('#3c3f44', 9, 0, 5, 8); fill('#7d828a', 10, 1, 3, 7); fill('#a6abb3', 3, -4, 2, 6); fill('#a6abb3', 10, 1, 1, 4);
      break;
    case 'door':
      if (m.id === 'orchard_gate') { fill('#5a3a1e', 2, 1, 3, 15); fill('#5a3a1e', 11, 1, 3, 15); fill('#8a5a30', 2, 1, 3, 2); fill('#8a5a30', 11, 1, 3, 2); fill('#7a5230', 4, 5, 2, 2); fill('#7a5230', 4, 10, 2, 2); break; }
      fill('#2a1a10', 2, 0, 12, 16); fill('#6a4526', 3, 1, 10, 15); fill('#8a5a30', 4, 2, 8, 6); fill('#8a5a30', 4, 9, 8, 6); fill('#f0d060', 10, 9, 2, 2);
      fill('#2a1a10', 3, 0, 10, 1);
      break;
    case 'exit': {
      // a gate: two posts, a lintel, an open way and a pulsing arrow
      fill('rgba(240,200,80,0.22)', 0, 0, T, T);
      fill('#5a3a1e', 0, 1, 3, 15); fill('#5a3a1e', 13, 1, 3, 15); fill('#7a5230', 0, 0, T, 3); fill('#3a2410', 0, 3, T, 1);
      fill('#c9a24a', 0, 0, 3, 1); fill('#c9a24a', 13, 0, 3, 1);
      const o = pulse ? 1 : 0; fill('#ffe27a', 6, 7 + o, 4, 1); fill('#ffe27a', 5, 8 + o, 6, 1); fill('#ffe27a', 7, 9 + o, 2, 3);
      break;
    }
    case 'facility':
      if (m.id === 'school_seat') { fill('#3a2410', 4, 3, 8, 6); fill('#8a5a30', 5, 4, 6, 4); fill('#b98a4a', 3, 8, 10, 4); fill('#3a2410', 4, 12, 2, 4); fill('#3a2410', 10, 12, 2, 4); break; }
      if (m.id.includes('bench')) { fill('#3a2410', 0, 5, 16, 3); fill('#8a5a30', 0, 5, 16, 2); fill('#b98a4a', 0, 5, 16, 1); fill('#7a5230', 1, 8, 14, 3); fill('#3a2410', 1, 11, 2, 4); fill('#3a2410', 13, 11, 2, 4); fill('#3a2410', 1, 1, 2, 5); fill('#3a2410', 13, 1, 2, 5); fill('#6a4526', 2, 2, 12, 2); }
      else if (m.id.includes('bed')) { fill('#2a1a10', 0, 3, 16, 12); fill('#d8d0c0', 1, 4, 5, 6); fill('#b03a3a', 6, 4, 9, 10); fill('#d05050', 6, 4, 9, 2); fill('#5a3a1e', 0, 13, 2, 3); fill('#5a3a1e', 14, 13, 2, 3); }
      else {
        fill('#5a3a1e', 1, 6, 2, 10); fill('#5a3a1e', 13, 6, 2, 10);
        for (let i = 0; i < 4; i++) fill(i % 2 ? '#f4f0e0' : '#c8403a', i * 4, 1, 4, 5);
        fill('#7a5230', 1, 9, 14, 6); fill('#b98a4a', 1, 9, 14, 2); fill('#e0b040', 3, 7, 3, 2); fill('#c04040', 8, 7, 3, 2); fill('#7ac04a', 12, 7, 2, 2);
      }
      if (!m.id.includes('bench')) { fill('#ffe27a', 7, -3 + pulse, 2, 2); fill('#ffe27a', 7, 0 + pulse, 2, 1); }
      break;
    case 'sign':
      fill('#4a3220', 7, 8, 2, 8); fill('#8a6a3a', 2, 2, 12, 8); fill('#b08a4a', 2, 2, 12, 1); fill('#3a2810', 4, 4, 8, 1); fill('#3a2810', 4, 6, 6, 1);
      break;
    default: break;
  }
}
