/** Procedural 16x16 characters: 4 facings, a 2-frame walk, colour by role. Placeholder art only (no image files). */
import type { Facing } from '../../systems/spatial';
import { shade, type Ctx } from './tiles';

export interface Palette { body: string; trim: string; hair: string; skin: string; hat?: string }
const SKIN = '#e8bd96';
const ROLE: Record<string, Palette> = {
  merchant: { body: '#b8862e', trim: '#7a5518', hair: '#5a3a22', skin: SKIN },
  noble: { body: '#7a3a8a', trim: '#e0c050', hair: '#2a2024', skin: SKIN },
  alchemist: { body: '#3a8a5a', trim: '#d8e8c0', hair: '#c88a4a', skin: '#f0c9a4' },
  tamer: { body: '#6a7a3a', trim: '#8a5a30', hair: '#9a9a9a', skin: '#d8a888' },
  guard: { body: '#7a8290', trim: '#c8ccd4', hair: '#3a2a20', skin: SKIN },
  priest: { body: '#e8e4d8', trim: '#d0a838', hair: '#6a5a4a', skin: SKIN },
  innkeeper: { body: '#a8443a', trim: '#e8d8b0', hair: '#4a2a1a', skin: SKIN },
};
const DEFAULT_PAL: Palette = { body: '#4a6aa8', trim: '#a8b8d8', hair: '#4a3a2a', skin: SKIN };
export const PLAYER_PAL: Palette = { body: '#3a56c8', trim: '#f0d060', hair: '#e8e8f0', skin: SKIN, hat: '#5a3ac0' };
export const paletteFor = (role: string): Palette => ROLE[role] ?? DEFAULT_PAL;

/** Draw a character with its top-left at integer pixel (px, py). `frame` is 0 or 1 (the walk cycle; 0 when standing). */
export function drawActor(c: Ctx, px: number, py: number, facing: Facing, frame: number, pal: Palette, player: boolean) {
  const r = (color: string, x: number, y: number, w: number, h: number) => { c.fillStyle = color; c.fillRect(px + x, py + y, w, h); };
  r('rgba(0,0,0,0.28)', 3, 13, 10, 3);                                 // shadow
  const dark = shade(pal.body, -0.3);
  // legs: alternate while walking
  const lx = facing === 'e' || facing === 'w' ? [6, 8] : [5, 9];
  r('#2a2230', lx[0], 12, 3, 3 - (frame ? 1 : 0)); r('#2a2230', lx[1], 12, 3, 3 - (frame ? 0 : 1));
  // body
  r(pal.body, 4, 7, 8, 6); r(dark, 4, 12, 8, 1); r(pal.trim, 4, 8, 8, 1);
  if (facing === 'e') r(dark, 4, 7, 2, 5); else if (facing === 'w') r(dark, 10, 7, 2, 5);
  if (facing === 'n' && player) r(shade(pal.body, 0.2), 5, 8, 6, 4);   // cloak back
  // arms
  if (facing === 's' || facing === 'n') { r(pal.body, 3, 8, 1, 4); r(pal.body, 12, 8, 1, 4); r(pal.skin, 3, 12, 1, 1); r(pal.skin, 12, 12, 1, 1); }
  // head
  r(pal.skin, 5, 1, 6, 6);
  if (facing === 'n') r(pal.hair, 5, 1, 6, 6);
  else {
    r(pal.hair, 5, 1, 6, 2);
    if (facing === 's') { r('#2a2030', 6, 4, 1, 1); r('#2a2030', 9, 4, 1, 1); }
    else if (facing === 'e') { r(pal.hair, 5, 1, 2, 5); r('#2a2030', 9, 4, 1, 1); }
    else { r(pal.hair, 9, 1, 2, 5); r('#2a2030', 6, 4, 1, 1); }
  }
  if (pal.hat) { r(pal.hat, 4, 1, 8, 2); r(pal.hat, 6, -1, 4, 2); r(pal.hat, 7, -3, 2, 2); r('#f0d060', 5, 2, 6, 1); }
}
