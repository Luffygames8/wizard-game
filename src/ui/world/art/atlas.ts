/**
 * The processed artwork: two palette atlases (environment, hero), a truecolor terrain atlas and their frame tables, produced by tools/assets/build.mjs.
 * Loading can fail or be skipped (a blocked image, a test run without a DOM); every consumer treats a missing pack as "draw the placeholder".
 */
import envUrl from '../../../art/millbrook/env.png';
import heroUrl from '../../../art/millbrook/hero.png';
import terrUrl from '../../../art/millbrook/terrain.png';
import inUrl from '../../../art/millbrook/interior.png';
import inJson from '../../../art/millbrook/interior.json';
import envJson from '../../../art/millbrook/env.json';
import heroJson from '../../../art/millbrook/hero.json';
import terrJson from '../../../art/millbrook/terrain.json';

export type Layer = 'decal' | 'object' | 'overhead';
export interface Frame { x: number; y: number; w: number; h: number; ax: number; ay: number; layer?: Layer; footprint?: [number, number]; group?: string }
export interface AtlasDoc {
  image: string; width: number; height: number; tilePx: number; heroCell?: [number, number]; walkFrameMs?: number;
  frames: Record<string, Frame>; anims?: Record<string, unknown>;
}
export interface Atlas { doc: AtlasDoc; img: CanvasImageSource; pixels(id: string): { w: number; h: number; d: Uint8ClampedArray } }
export interface ArtPack { env: Atlas; hero: Atlas; /** truecolor terrain textures and shoreline sprites */ terrain: Atlas; /** indoor pieces, truecolor (tools/assets/interior.mjs) */ interior: Atlas }

export const ENV_DOC = envJson as unknown as AtlasDoc;
export const HERO_DOC = heroJson as unknown as AtlasDoc;
export const TERRAIN_DOC = terrJson as unknown as AtlasDoc;
export const INTERIOR_DOC = inJson as unknown as AtlasDoc;
export const TILE_PX = ENV_DOC.tilePx;
export const HERO_ANIMS = (HERO_DOC.anims as { walk: Record<string, string[]>; idle: Record<string, string[]> });
export const ENV_ANIMS = (ENV_DOC.anims as { mill_wheel: string[]; splash: string[]; water: string[] });

function load(url: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error(`image failed: ${url}`)); i.src = url; });
}
function makeAtlas(doc: AtlasDoc, img: HTMLImageElement): Atlas {
  let full: Uint8ClampedArray | null = null;   // the whole atlas read back ONCE (one getImageData instead of one per frame), then sliced
  return {
    doc, img,
    pixels(id) {
      const f = doc.frames[id]; if (!f) throw new Error(`no frame ${id}`);
      if (!full) { const c = document.createElement('canvas'); c.width = doc.width; c.height = doc.height; const x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(img, 0, 0); full = x.getImageData(0, 0, doc.width, doc.height).data; c.width = c.height = 0; }
      const d = new Uint8ClampedArray(f.w * f.h * 4); for (let y = 0; y < f.h; y++) d.set(full.subarray(((f.y + y) * doc.width + f.x) * 4, ((f.y + y) * doc.width + f.x + f.w) * 4), y * f.w * 4);
      return { w: f.w, h: f.h, d };
    },
  };
}
let pack: Promise<ArtPack | null> | null = null; let ready: ArtPack | null = null;
/** Starts loading once; resolves to null (never rejects) when the artwork cannot be loaded. */
export function loadArt(urls: { env: string; hero: string; terrain?: string } = { env: envUrl, hero: heroUrl, terrain: terrUrl }): Promise<ArtPack | null> {
  if (typeof Image === 'undefined' || typeof document === 'undefined') return Promise.resolve(null);
  pack ??= Promise.all([load(urls.env), load(urls.hero), load(urls.terrain ?? terrUrl), load(inUrl)]).then(([e, h, tr, inn]) => (ready = { env: makeAtlas(ENV_DOC, e), hero: makeAtlas(HERO_DOC, h), terrain: makeAtlas(TERRAIN_DOC, tr), interior: makeAtlas(INTERIOR_DOC, inn) })).catch(err => { console.warn('art unavailable, using placeholders:', err); return null; });
  return pack;
}
export const artIfReady = () => ready;
/** Forget a failed or test load (tests only). */
export function resetArt() { pack = null; ready = null; }
