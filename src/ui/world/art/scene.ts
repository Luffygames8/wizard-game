/**
 * One art-dressed map: the baked ground (two water frames), the static sprites, and the drawing order. PRESENTATION ONLY. It reads the compiled map
 * and the art description; it never changes either and knows nothing about RunState. Layers, back to front:
 *   ground -> decals (flowers, bridge deck) -> objects and actors sorted by the y of their feet -> overhead.
 * An actor standing north of a sprite's base is drawn before it (so it walks behind trees, roofs and walls); south of it, after.
 */
import type { CompiledMap } from '../../../systems/spatial';
import { artMapFor, hash, type ArtMap, type ArtProp } from './artMaps';
import { ENV_ANIMS, HERO_ANIMS, TILE_PX, type ArtPack, type Frame } from './atlas';
import { bakeGround, groundGrid, retargetWater, type Tex } from './ground';

type Canvas = HTMLCanvasElement | OffscreenCanvas;
type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
const make = (w: number, h: number): Canvas => { if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h); const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

export const WHEEL_MS = 150, WATER_MS = 650;

/** Which hero frame to show: standing = the neutral pose; walking = a step frame in the first half of each tile step and the neutral pose in the second,
 *  with the step foot alternating every tile, so the cycle is idle, step A, idle, step B. */
export function heroFrameId(facing: string, walk: { f: number; step: number } | null): string {
  const set = HERO_ANIMS.walk[facing] ?? HERO_ANIMS.walk.s;
  return !walk ? set[0] : walk.f < 0.5 ? (walk.step % 2 ? set[3] : set[1]) : set[0];
}
/** Drawing order: objects and actors merged by the y of their feet; at equal y an actor is drawn after the object. */
export function drawOrder<O extends { sortY: number }, A extends { sortY: number }>(objects: O[], actors: A[]): ({ kind: 'object'; item: O } | { kind: 'actor'; item: A })[] {
  const out: ({ kind: 'object'; item: O } | { kind: 'actor'; item: A })[] = []; let i = 0;
  const objs = [...objects].sort((a, b) => a.sortY - b.sortY); const acts = [...actors].sort((a, b) => a.sortY - b.sortY);
  for (const a of acts) { while (i < objs.length && objs[i].sortY <= a.sortY) out.push({ kind: 'object', item: objs[i++] }); out.push({ kind: 'actor', item: a }); }
  while (i < objs.length) out.push({ kind: 'object', item: objs[i++] });
  return out;
}
export interface Actor { sortY: number; draw: (c: Ctx) => void }
interface Drawable { f: Frame; x: number; y: number; sortY: number; layer: string; wheel?: { f: Frame[]; x: number; y: number } }

export class ArtScene {
  readonly art: ArtMap; private ground: [Canvas, Canvas]; private decals: Drawable[] = []; private objects: Drawable[] = []; private overhead: Drawable[] = [];
  /** how long the one-time bake took (ms), for the performance report */
  bakeMs = 0;
  constructor(readonly map: CompiledMap, private pack: ArtPack, art?: ArtMap) {
    const a = art ?? artMapFor(map.id); if (!a) throw new Error(`no art for map ${map.id}`); this.art = a;
    const t0 = performance.now(); this.ground = this.bake(); this.bakeMs = performance.now() - t0;
    this.layout();
  }
  private tex(id: string): Tex { return this.pack.env.pixels(id); }
  private bake(): [Canvas, Canvas] {
    const T = this.art.tilePx; const g = groundGrid(this.map.rows, this.art.ground);
    const base = bakeGround({ cols: this.map.width, rows: this.map.height, tile: T, ground: g, seed: 7,
      tex: { grass: this.tex('grass_plain'), path: this.tex('dirt'), stone: this.tex('cobble'), water: [this.tex('water'), this.tex('water_sparkle')],
        patches: ['grass_a', 'grass_b', 'grass_c', 'grass_flowers_white', 'grass_flowers_yellow'].map(id => this.tex(id)) } });
    const out: Canvas[] = [];
    const frames = [base.d, retargetWater(base, this.tex('water_sparkle'))];
    for (const d of frames) {
      const c = make(base.w, base.h); const x = c.getContext('2d') as Ctx; x.putImageData(new ImageData(d as Uint8ClampedArray<ArrayBuffer>, base.w, base.h), 0, 0);
      for (const o of this.art.overrides) { const f = this.pack.env.doc.frames[o.frame]; x.drawImage(this.pack.env.img, f.x, f.y, f.w, f.h, o.tx * T, o.ty * T, T, T); }
      out.push(c);
    }
    return [out[0], out[1]];
  }
  private layout() {
    const T = this.art.tilePx; const env = this.pack.env.doc.frames;
    for (const p of this.art.props(this.map) as ArtProp[]) {
      const f = env[p.frame]; if (!f) continue;
      const ax = p.tx * T + T / 2 + (p.ox ?? 0), ay = p.ty * T + T + (p.oy ?? 0);
      const d: Drawable = { f, x: ax - f.ax, y: ay - f.ay, sortY: ay, layer: p.layer ?? f.layer ?? 'object' };
      if (p.wheel) { const wf = ENV_ANIMS.mill_wheel.map(id => env[id]); d.wheel = { f: wf, x: ax + p.wheel.dx, y: ay + p.wheel.dy }; }
      (d.layer === 'decal' ? this.decals : d.layer === 'overhead' ? this.overhead : this.objects).push(d);
    }
    this.objects.sort((a, b) => a.sortY - b.sortY || a.x - b.x);
  }
  /** is any open water inside the view (so the idle redraw timer is worth running) */
  hasAnimation() { return true; }

  draw(c: Ctx, cx: number, cy: number, w: number, h: number, t: number, actors: Actor[]) {
    const img = this.pack.env.img;
    c.drawImage(this.ground[Math.floor(t / WATER_MS) % 2] as CanvasImageSource, -cx, -cy);
    const vis = (d: Drawable) => d.x + d.f.w > cx && d.x < cx + w && d.y + d.f.h > cy && d.y < cy + h;
    const blit = (d: Drawable) => { c.drawImage(img, d.f.x, d.f.y, d.f.w, d.f.h, d.x - cx, d.y - cy, d.f.w, d.f.h); };
    for (const d of this.decals) if (vis(d)) blit(d);
    const list = this.objects.filter(vis);
    for (const e of drawOrder(list, actors)) {
      if (e.kind === 'actor') { e.item.draw(c); continue; }
      const d = e.item; blit(d);
      if (d.wheel) { const wf = d.wheel.f[Math.floor(t / WHEEL_MS) % d.wheel.f.length]; c.drawImage(img, wf.x, wf.y, wf.w, wf.h, d.wheel.x - wf.ax - cx, d.wheel.y - wf.ay - cy, wf.w, wf.h); }
    }
    for (const d of this.overhead) if (vis(d)) blit(d);
  }
  /** Draw the hero at the foot point (px, py) in map pixels. `walk` is the progress through the current tile step (0..1) or null when standing. */
  drawHero(c: Ctx, cx: number, cy: number, px: number, py: number, facing: string, walk: { f: number; step: number } | null) {
    const id = heroFrameId(facing, walk);
    const f = this.pack.hero.doc.frames[id]; if (!f) return;
    c.drawImage(this.pack.hero.img, f.x, f.y, f.w, f.h, Math.round(px - f.ax - cx), Math.round(py - f.ay - cy), f.w, f.h);
  }
  /** Foot point of a hero standing in tile (tx, ty): the middle of the tile, a little above its bottom edge. */
  static foot(tx: number, ty: number) { return { x: tx * TILE_PX + TILE_PX / 2, y: ty * TILE_PX + TILE_PX - 3 }; }
  static hash = hash;
}
