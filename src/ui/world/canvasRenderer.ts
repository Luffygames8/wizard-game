/**
 * Canvas 2D implementation of WorldRenderer. Holds PRESENTATION state only (walk interpolation, camera easing, animation frames,
 * tint, fades). It reads the WorldView it is given and never writes to RunState. Integer scale, nearest-neighbour, integer camera.
 */
import type { Facing, ViewNpc, WorldView } from '../../systems/spatial';
import { DEFAULT_CONFIG, logicalSize, type WorldConfig } from './config';
import type { RenderStats, WorldRenderer } from './renderer';
import { drawActor, paletteFor, PLAYER_PAL } from './sprites';
import { drawMark, drawWater, renderMapLayer, type Ctx as Ctx_ } from './tiles';
import { tintCss, tintFor } from './tint';
import { EMPTY_GEOMETRY, drawOverlay } from './overlay';
import { cameraFor, computeScale, fitViewport, pointerToPoint, pointerToTile, type ScaleResult } from './viewport';
import { artMapFor } from './art/artMaps';
import { lookFor } from './art/villagers';
import { loadTrial, trialKey, trialRequested, villagerTrial, type TrialArt } from './art/trial96';
import { loadArt, type ArtPack } from './art/atlas';
import { ArtScene, rowKey, type Actor } from './art/scene';

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
type Layer = { canvas: HTMLCanvasElement | OffscreenCanvas; water: [number, number][] };
const layers = new WeakMap<object, Layer>();
/** baked art scenes, shared by every renderer instance (a remount must not bake again); null = failed, use placeholders */
const artScenes = new WeakMap<object, ArtScene | null>(); // per compiled map, shared by every renderer instance
const makeCanvas = (w: number, h: number): HTMLCanvasElement | OffscreenCanvas => {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
};
const now = () => performance.now();

/** The device's physical short side in device px, when the browser says (it is the screen, not the window: it ignores browser bars). */
function deviceShort(dpr: number): number | undefined { try { if (typeof screen === 'undefined' || !screen.width || !screen.height) return undefined; return Math.min(screen.width, screen.height) * dpr; } catch { return undefined; } }

export class CanvasRenderer implements WorldRenderer {
  private cfg: WorldConfig;
  /** tile size of the placeholder drawing; art maps use their own (32) while their artwork is loaded */
  private baseTilePx: number;
  private lastScene: ArtScene | null = null; private art: ArtPack | null = null; private artAsked = false; 
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private view: WorldView | null = null;
  private avail = { w: 320, h: 240 };
  private rule = 'fixed'; private sc: ScaleResult = computeScale({ availW: 320, availH: 240, dpr: 1, logicalW: 320, logicalH: 240 });
  private dpr = 1;
  /** logical (source-pixel) size of the camera: the whole window in 'window' mode */
  private lw = 320; private lh = 240;
  // presentation state
  private vis = { x: 0, y: 0 };                 // visual player position in tiles
  private walk: { fx: number; fy: number; tx: number; ty: number; t0: number } | null = null;
  private lastMap = ''; private stepCount = 0;
  private cam = { x: 0, y: 0 }; private camF = { x: 0, y: 0 }; private camInit = false;
  private fadeAt = -1; private pingT: { x: number; y: number; t0: number; kind: 'accepted' | 'blocked' } | null = null;
  // loop
  private raf = 0; private timer: ReturnType<typeof setTimeout> | null = null; private running = false; private dirty = true;
  private lastDraw = 0; private lastFrameT = 0;
  /** true while something covers or pauses the world: no animation loop, no idle redraws (a resize still repaints once) */
  private suspended = false;
  /** water is on screen, so the idle timer is worth running */
  private shimmer = false;
  private drawMs: number[] = []; private intervals: number[] = []; private stamps: number[] = [];
  private resolveReady!: () => void; ready: Promise<void> = new Promise(r => { this.resolveReady = r; });
  private onVis = () => { if (document.visibilityState === 'visible') { this.lastFrameT = 0; this.wake(); } };

  /** the 96x144 characters (trial96.ts): with ?hd=full, while its sprites are loaded, the backing picture is drawn at `res` device pixels per logical pixel */
  private trial: TrialArt | null = null; private res = 1; private trialMode = trialRequested(); private trialVillagers = villagerTrial();
  /** the sharper character layer laid over the world canvas (unless ?hd=0), and what was drawn on it last frame */
  private chars: HTMLCanvasElement | null = null; private charsUsed: { x: number; y: number; w: number; h: number }[] = [];

  constructor(cfg: WorldConfig = DEFAULT_CONFIG) { this.cfg = { ...cfg }; this.baseTilePx = cfg.tilePx; }

  mount(el: HTMLElement) {
    const c = document.createElement('canvas');
    c.className = 'world-canvas'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'The world around you');
    c.style.imageRendering = 'pixelated'; c.style.touchAction = 'none';
    el.appendChild(c); this.canvas = c; this.ctx = c.getContext('2d', { alpha: false });
    this.layout();
    document.addEventListener('visibilitychange', this.onVis);
    if (this.trialMode === 'layer') {
      const o = document.createElement('canvas'); o.setAttribute('aria-hidden', 'true'); o.className = 'world-chars';
      o.style.cssText = 'position:absolute;pointer-events:none;image-rendering:pixelated;display:none'; el.appendChild(o); this.chars = o;
    }
    if (this.trialMode) void loadTrial().then(a => { this.trial = a; this.dirty = true; if (this.running) this.wake(); });
    this.running = true; this.wake();
  }

  destroy() {
    this.running = false; this.lastScene?.stopWorker(); this.viewScene?.stopWorker();
    if (this.raf) cancelAnimationFrame(this.raf); this.raf = 0;
    if (this.timer) clearTimeout(this.timer); this.timer = null;
    document.removeEventListener('visibilitychange', this.onVis);
    this.chars?.remove(); this.chars = null; this.canvas?.remove(); this.canvas = null; this.ctx = null;
  }

  setSuspended(on: boolean) { if (this.suspended === on) return; this.suspended = on; if (!on) { this.lastFrameT = 0; this.dirty = true; } this.wake(); }
  getConfig() { return { ...this.cfg }; }
  setConfig(patch: Partial<WorldConfig>) { if (patch.tilePx !== undefined) this.baseTilePx = patch.tilePx; this.cfg = { ...this.cfg, ...patch }; this.layout(); this.wake(); }
  setAvailable(w: number, h: number) { this.avail = { w, h }; this.layout(); this.wake(); }

  private layout() {
    if (!this.canvas) return;
    this.dpr = (typeof window !== 'undefined' && window.devicePixelRatio) || 1;
    if (this.cfg.fit === 'window') {
      const f = fitViewport({ availW: this.avail.w, availH: this.avail.h, dpr: this.dpr, tilePx: this.cfg.tilePx, minTilesShort: this.cfg.minTilesShort, policy: this.cfg.cameraPolicy, landscapeMinTiles: this.cfg.landscapeMinTiles, smallPortraitMinTiles: this.cfg.smallPortraitMinTiles, smallTileCss: this.cfg.smallTileCss, landscapeCap: this.cfg.landscapeCap, deviceShortPx: deviceShort(this.dpr) });
      this.sc = f; this.rule = f.rule; this.lw = f.logicalW; this.lh = f.logicalH;
    } else {
      const l = logicalSize(this.cfg); this.lw = l.w; this.lh = l.h;
      this.sc = computeScale({ availW: this.avail.w, availH: this.avail.h, dpr: this.dpr, logicalW: l.w, logicalH: l.h });
    }
    const c = this.canvas;
    // The backing store is the LOGICAL picture (about 200x330 pixels), not the device resolution: the browser scales it up with
    // nearest-neighbour by exactly k device pixels per source pixel. That is 30-40x fewer pixels to draw and composite per frame.
    if (c.width !== this.lw * this.res) c.width = this.lw * this.res;
    if (c.height !== this.lh * this.res) c.height = this.lh * this.res;
    c.style.width = `${this.sc.cssW}px`; c.style.height = `${this.sc.cssH}px`;
    this.dirty = true;
  }

  setView(view: WorldView | null) {
    const prev = this.view; this.view = view;
    if (view) {
      const p = view.player; const t = now();
      if (!prev || prev.map.id !== view.map.id || this.lastMap !== view.map.id) {
        this.vis = { x: p.x, y: p.y }; this.walk = null; this.camInit = false; this.lastMap = view.map.id;
      } else if (prev.player.x !== p.x || prev.player.y !== p.y) {
        const from = { x: this.vis.x, y: this.vis.y };
        const adjacent = Math.abs(prev.player.x - p.x) + Math.abs(prev.player.y - p.y) === 1;
        if (adjacent) { this.walk = { fx: from.x, fy: from.y, tx: p.x, ty: p.y, t0: t }; this.stepCount++; } else { this.vis = { x: p.x, y: p.y }; this.walk = null; }
      }
    }
    this.refreshArtMode();
    this.dirty = true; this.wake();
  }

  /** Art maps draw at their own tile size once their artwork has loaded; until then (or if it never loads) the placeholder drawing is used. */
  private refreshArtMode() {
    const v = this.view; const am = v ? artMapFor(v.map.id) : undefined;
    if (am && !this.art && !this.artAsked) { this.artAsked = true; void loadArt().then(p => { if (!this.running) return; this.art = p; this.refreshArtMode(); this.dirty = true; this.wake(); }); }
    const want = am && this.art && this.sceneFor(v!) ? am.tilePx : this.baseTilePx;
    if (want !== this.cfg.tilePx) { this.cfg.tilePx = want; this.camInit = false; this.layout(); }
  }
  /** the scene `sceneFor` last handed out for the current view (it may not have been drawn yet); its workers are released when the view moves on or the renderer is destroyed */
  private viewScene: ArtScene | null = null;
  private sceneFor(v: WorldView): ArtScene | null {
    const s = this.sceneForInner(v); if (this.viewScene && this.viewScene !== s) this.viewScene.stopWorker(); this.viewScene = s; return s;
  }
  private sceneForInner(v: WorldView): ArtScene | null {
    if (!this.art) return null; const hit = artScenes.get(v.map); if (hit !== undefined) { if (hit && !hit.complete()) { hit.onChunk = () => { this.dirty = true; this.wake(); }; void hit.startWorker(); } return hit; }
    let s: ArtScene | null = null;
    if (artMapFor(v.map.id)) { try { s = new ArtScene(v.map, this.art); s.onChunk = () => { this.dirty = true; this.wake(); }; s.markStarting(); void s.startWorker(); } catch (e) { console.warn('art scene failed, using placeholders:', e); } }
    artScenes.set(v.map, s); return s;
  }

  pickTile(clientX: number, clientY: number) {
    if (!this.canvas) return null;
    return pointerToTile({ clientX, clientY, rect: this.canvas.getBoundingClientRect(), logicalW: this.lw, logicalH: this.lh, tilePx: this.cfg.tilePx, cam: this.cam });
  }

  fade() { if (!this.cfg.reducedMotion) { this.fadeAt = now(); this.wake(); } }
  /** A brief mark on a tapped tile: 'accepted' is a gold ring that closes in (not shown with reduced motion); 'blocked' is a faint, still grey square (also shown with reduced motion: it moves nothing). */
  ping(x: number, y: number, kind: 'accepted' | 'blocked' = 'accepted') { if (kind === 'accepted' && this.cfg.reducedMotion) return; this.pingT = { x, y, t0: now(), kind }; this.wake(); }
  /** developer overlay (collision, footprints, targets, entrances); off in normal play */
  overlayOn = false; setOverlay(on: boolean) { this.overlayOn = on; this.dirty = true; this.wake(); }
  /** the map-pixel point under a pointer (art or placeholder maps alike) */
  pickPoint(clientX: number, clientY: number) {
    if (!this.canvas) return null;
    return pointerToPoint({ clientX, clientY, rect: this.canvas.getBoundingClientRect(), logicalW: this.lw, logicalH: this.lh, tilePx: this.cfg.tilePx, cam: this.cam });
  }
  /** the artwork target region under a map-pixel point, when an art scene is showing */
  targetAt(px: number, py: number) { return this.viewScene && this.art ? this.viewScene.targetAt(px, py) : null; }
  get tilePx() { return this.cfg.tilePx; }

  stats(): RenderStats {
    const t = now(); const fps = this.stamps.filter(s => t - s < 1000).length;
    const sc = this.lastScene; return { fps, art: sc ? { bakeMs: +sc.bakeMs.toFixed(1), chunks: sc.bakedChunks, totalChunks: sc.totalChunks, shadowMs: +sc.shadowMs.toFixed(1), setupMs: +sc.setupMs.toFixed(1), viewReady: sc.viewReady, live: sc.liveChunks, evicted: sc.evictedChunks, maxChunks: sc.maxChunks, estBytes: sc.estimatedBytes } : undefined, drawMs: this.drawMs.slice(), intervals: this.intervals.slice(), cam: { x: this.cam.x, y: this.cam.y }, tilePx: this.cfg.tilePx, scale: this.sc.k, rule: this.rule, cssW: this.sc.cssW, cssH: this.sc.cssH, logicalW: this.lw, logicalH: this.lh, backingW: this.canvas?.width, backingH: this.canvas?.height, layerW: this.chars?.width, layerH: this.chars?.height };
  }

  // ------------------------------------------------------------------ loop
  private wake() {
    if (!this.running) return;
    if (this.timer) { clearTimeout(this.timer); this.timer = null; }
    if (!this.raf && document.visibilityState !== 'hidden') this.raf = requestAnimationFrame(this.frame);
  }

  private frame = (t: number) => {
    this.raf = 0;
    if (!this.running) return;
    if (document.visibilityState === 'hidden') return; // resumed by visibilitychange
    const tn = now();
    const busy = this.animating(tn);
    if (this.suspended && !busy && !this.dirty) return;                  // paused or covered: nothing to draw until something changes
    if (!busy && !this.dirty && tn - this.lastDraw < this.cfg.idleMs) { this.timer = setTimeout(() => { this.timer = null; this.wake(); }, this.cfg.idleMs - (tn - this.lastDraw)); return; }
    const dt = this.lastFrameT ? Math.min(0.1, (tn - this.lastFrameT) / 1000) : 1 / 60;
    if (this.lastFrameT) { this.intervals.push(tn - this.lastFrameT); if (this.intervals.length > 900) this.intervals.shift(); }
    this.lastFrameT = busy || this.dirty ? tn : 0;
    const t0 = now();
    this.draw(tn, dt);
    const ms = now() - t0; this.drawMs.push(ms); if (this.drawMs.length > 900) this.drawMs.shift();
    this.stamps.push(tn); while (this.stamps.length && tn - this.stamps[0] > 1500) this.stamps.shift();
    this.lastDraw = tn; this.dirty = false;
    if (this.canvas && this.resolveReady) { this.resolveReady(); }
    void t;
    if (this.animating(now())) this.raf = requestAnimationFrame(this.frame);
    else if (this.shimmer && !this.suspended) this.timer = setTimeout(() => { this.timer = null; this.wake(); }, this.cfg.idleMs);
  };

  private animating(t: number) {
    if (this.walk) return true;
    if (this.fadeAt >= 0 && t - this.fadeAt < this.cfg.fadeMs) return true;
    if (this.pingT && t - this.pingT.t0 < (this.pingT.kind === 'blocked' ? 260 : 400)) return true;
    if (Math.abs(this.camF.x - this.camTarget().x) > 0.5 || Math.abs(this.camF.y - this.camTarget().y) > 0.5) return true;
    return false;
  }

  private camTarget() {
    const v = this.view; if (!v) return { x: 0, y: 0 };
    const l = { w: this.lw, h: this.lh }; const T = this.cfg.tilePx;
    return cameraFor({ centreX: this.vis.x * T + T / 2, centreY: this.vis.y * T + T / 2, viewW: l.w, viewH: l.h, mapW: v.map.width * T, mapH: v.map.height * T });
  }

  private draw(t: number, dt: number) {
    const ctx = this.ctx, v = this.view; if (!ctx || !this.canvas) return;
    const T = this.cfg.tilePx; const l = { w: this.lw, h: this.lh };
    // normally 1: the browser enlarges the logical picture. With the trial sprites on an art map it is the display scale, so their extra detail survives.
    const res = this.trialMode === 'full' && this.trial && v && artMapFor(v.map.id) && this.art ? this.sc.k : 1;
    if (this.canvas.width !== l.w * res || this.canvas.height !== l.h * res) { this.canvas.width = l.w * res; this.canvas.height = l.h * res; }
    this.res = res;
    ctx.setTransform(res, 0, 0, res, 0, 0); ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#0c0a14'; ctx.fillRect(0, 0, l.w, l.h);
    if (!v) { if (this.chars) this.chars.style.display = 'none'; return; }
    // walk interpolation (presentation only; the logical position already changed)
    if (this.walk) {
      const f = Math.min(1, (t - this.walk.t0) / this.cfg.stepMs);
      this.vis = { x: this.walk.fx + (this.walk.tx - this.walk.fx) * f, y: this.walk.fy + (this.walk.ty - this.walk.fy) * f };
      if (f >= 1) { this.vis = { x: this.walk.tx, y: this.walk.ty }; this.walk = null; }
    } else if (this.vis.x !== v.player.x || this.vis.y !== v.player.y) this.vis = { x: v.player.x, y: v.player.y };
    // camera: ease toward the target, round to integers
    const tg = this.camTarget();
    if (!this.camInit || this.cfg.reducedMotion) { this.camF = { ...tg }; this.camInit = true; }
    else { const a = 1 - Math.exp(-dt * this.cfg.cameraRate); this.camF.x += (tg.x - this.camF.x) * a; this.camF.y += (tg.y - this.camF.y) * a; }
    this.cam = { x: Math.round(this.camF.x), y: Math.round(this.camF.y) };
    const cx = this.cam.x, cy = this.cam.y;

    const scene = this.sceneFor(v); if (this.lastScene && this.lastScene !== scene) this.lastScene.stopWorker(); this.lastScene = scene;   // a scene we have left releases its bake workers
    const chars = scene && this.trial ? this.charLayer(l) : null;
    if (!chars && this.chars) this.chars.style.display = 'none';
    if (scene) { this.drawArt(ctx as Ctx_, scene, v, cx, cy, l, t, chars); } else {
    let layer = layers.get(v.map);
    if (!layer) { layer = renderMapLayer(v.map, makeCanvas); layers.set(v.map, layer); }
    ctx.drawImage(layer.canvas as CanvasImageSource, -cx, -cy);
    ctx.save(); ctx.translate(-cx, -cy);
    // water shimmer (visible tiles only)
    const x0 = Math.floor(cx / T) - 1, x1 = Math.ceil((cx + l.w) / T) + 1, y0 = Math.floor(cy / T) - 1, y1 = Math.ceil((cy + l.h) / T) + 1;
    let water = 0;
    if (!this.cfg.reducedMotion) for (const [wx, wy] of layer.water) if (wx >= x0 && wx <= x1 && wy >= y0 && wy <= y1) { drawWater(ctx as Ctx_, wx, wy, t); water++; }
    this.shimmer = water > 0;
    for (const m of v.marks) if (m.x >= x0 && m.x <= x1 && m.y >= y0 && m.y <= y1) drawMark(ctx as Ctx_, m, t);
    // actors, back to front
    const walking = !!this.walk; const frame = walking ? this.stepCount % 2 : 0;
    type Actor = { y: number; draw: () => void };
    const actors: Actor[] = v.npcs.map((n: ViewNpc) => ({
      y: n.y, draw: () => drawActor(ctx as Ctx_, n.x * T, n.y * T, this.npcFacing(n, v), 0, paletteFor(n.role), false),
    }));
    actors.push({ y: this.vis.y, draw: () => drawActor(ctx as Ctx_, Math.round(this.vis.x * T), Math.round(this.vis.y * T), v.player.facing as Facing, frame, PLAYER_PAL, true) });
    actors.sort((a, b) => a.y - b.y).forEach(a => a.draw());
    ctx.restore();
    }
    if (this.overlayOn) { const foot = { footX: this.vis.x * T + T / 2, footY: this.vis.y * T + T - 3 }; drawOverlay(ctx, v.map, scene ? scene.debugGeometry() : EMPTY_GEOMETRY, v.npcs, foot, { x: cx, y: cy }, T, l); }
    if (this.pingT) {
      const blocked = this.pingT.kind === 'blocked'; const f = (t - this.pingT.t0) / (blocked ? 260 : 400);
      if (f >= 1) this.pingT = null;
      else if (blocked) { const g = Math.round(3 * (T / 16)); ctx.save(); ctx.translate(-cx, -cy); ctx.strokeStyle = `rgba(190,190,200,${(0.7 * (1 - f)).toFixed(2)})`; ctx.lineWidth = 1; ctx.strokeRect(this.pingT.x * T + T / 2 - g, this.pingT.y * T + T / 2 - g, g * 2, g * 2); ctx.beginPath(); ctx.moveTo(this.pingT.x * T + T / 2 - g, this.pingT.y * T + T / 2 - g); ctx.lineTo(this.pingT.x * T + T / 2 + g, this.pingT.y * T + T / 2 + g); ctx.stroke(); ctx.restore(); }
      else { const g = Math.round(2 + f * 4) * (T / 16); ctx.save(); ctx.translate(-cx, -cy); ctx.strokeStyle = `rgba(255,240,150,${(1 - f).toFixed(2)})`; ctx.lineWidth = 1; ctx.strokeRect(this.pingT.x * T + T / 2 - g, this.pingT.y * T + T / 2 - g, g * 2, g * 2); ctx.restore(); }
    }
    // day/night tint, then the warp fade
    const tint = tintFor(v.hour, v.map.kind === 'interior');
    if (tint.a > 0.004) { ctx.fillStyle = tintCss(tint); ctx.fillRect(0, 0, l.w, l.h); }
    const foot = { x: this.vis.x * T + T / 2, y: this.vis.y * T + T - 3 };
    scene?.drawLife(ctx as Ctx_, cx, cy, l.w, l.h, tint.a, this.cfg.reducedMotion ? 0 : t, foot);
    // the character layer gets the same tint, lamplight and fade, only where something is drawn on it
    const boxes = chars && scene ? scene.boxes : [];
    const wash = (style: string) => { if (!chars || !boxes.length) return; chars.globalCompositeOperation = 'source-atop'; chars.fillStyle = style; chars.beginPath(); for (const b of boxes) chars.rect(b.x, b.y, b.w, b.h); chars.fill(); chars.globalCompositeOperation = 'source-over'; };
    if (tint.a > 0.004) wash(tintCss(tint));
    if (chars && scene) scene.lightCharacters(chars, cx, cy, l.w, l.h, tint.a, foot);
    if (this.fadeAt >= 0) {
      const f = (t - this.fadeAt) / this.cfg.fadeMs;
      if (f >= 1) this.fadeAt = -1; else { ctx.fillStyle = `rgba(0,0,0,${(1 - f).toFixed(2)})`; ctx.fillRect(0, 0, l.w, l.h); wash(ctx.fillStyle as string); }
    }
  }

  /** Size and place the character layer exactly over the world canvas, wipe what it showed last frame, and hand it back in logical coordinates. */
  private charLayer(l: { w: number; h: number }): CanvasRenderingContext2D | null {
    const o = this.chars, c = this.canvas; if (!o || !c) return null;
    const k = this.sc.k, ctx = o.getContext('2d'); if (!ctx) return null;
    o.style.display = 'block';
    const resized = o.width !== l.w * k || o.height !== l.h * k; if (resized) { o.width = l.w * k; o.height = l.h * k; }
    const at = `${c.offsetLeft}px ${c.offsetTop}px ${c.style.width} ${c.style.height}`;
    if (o.dataset.at !== at) { o.dataset.at = at; o.style.left = `${c.offsetLeft}px`; o.style.top = `${c.offsetTop}px`; o.style.width = c.style.width; o.style.height = c.style.height; }
    ctx.setTransform(k, 0, 0, k, 0, 0); ctx.imageSmoothingEnabled = false; ctx.globalCompositeOperation = 'source-over';
    for (const b of this.charsUsed) ctx.clearRect(b.x, b.y, b.w, b.h);
    return ctx;
  }

  /** The art-dressed scene: ground, sprites sorted with the hero by their feet, animated water and mill wheel. */
  private drawArt(ctx: Ctx, scene: ArtScene, v: WorldView, cx: number, cy: number, l: { w: number; h: number }, t: number, chars: CanvasRenderingContext2D | null) {
    const T = this.cfg.tilePx; this.shimmer = !this.cfg.reducedMotion;
    const walk = this.walk ? { f: Math.min(1, (t - this.walk.t0) / this.cfg.stepMs), step: this.stepCount } : null;
    const foot = { x: this.vis.x * T + T / 2, y: this.vis.y * T + T - 3 };
    const actors: Actor[] = v.npcs.map(n => ({
      sortY: rowKey(n.y, T),
      draw: (c: Ctx) => scene.drawVillager(c, cx, cy, n.x * T + T / 2, n.y * T + T - 3, this.npcFacing(n, v), lookFor(n), this.trialVillagers ? trialKey(n) : null),
    }));
    actors.push({ sortY: rowKey(this.walk && this.walk.ty > this.walk.fy ? this.walk.ty : this.vis.y, T), draw: (c: Ctx) => scene.drawHero(c, cx, cy, foot.x, foot.y, v.player.facing, walk, v.young) });
    scene.trial = this.trial;
    scene.setScenery((v as WorldView & { scenery?: readonly string[] }).scenery ?? []);   // lasting changes the world names, if it names any
    scene.draw(ctx, cx, cy, l.w, l.h, this.cfg.reducedMotion ? 0 : t, actors, chars ?? undefined);
    this.charsUsed = chars ? scene.boxes : [];
  }

  private npcFacing(n: ViewNpc, v: WorldView): Facing {
    const dx = v.player.x - n.x, dy = v.player.y - n.y;
    if (Math.abs(dx) + Math.abs(dy) !== 1) return n.facing;
    return dx === 1 ? 'e' : dx === -1 ? 'w' : dy === 1 ? 's' : 'n';
  }
}
