/** The thin renderer interface. The game talks to this and nothing else, so Canvas 2D can be swapped for another backend later. */
import type { WorldView } from '../../systems/spatial';
import type { WorldConfig } from './config';

export interface RenderStats {
  /** frames drawn in the last second */
  fps: number;
  /** camera top-left in logical pixels and the tile size in use (test and assessment tools map tiles to screen positions with these) */
  cam?: { x: number; y: number }; tilePx?: number; /** which camera rule chose the scale */ rule?: string;
  /** draw time of recent frames in ms (newest last) */
  drawMs: number[];
  /** intervals between recent drawn frames in ms (newest last) */
  intervals: number[];
  /** art scene cost, when an art map is showing (ms and counts) */
  art?: { bakeMs: number; chunks: number; totalChunks: number; shadowMs: number; setupMs: number; viewReady?: boolean; live?: number; evicted?: number; maxChunks?: number; estBytes?: number };
  scale: number; cssW: number; cssH: number; logicalW: number; logicalH: number; backingW?: number; backingH?: number; layerW?: number; layerH?: number;
}

export interface WorldRenderer {
  /** Attach the canvas to `el`. Safe to call once; `destroy()` detaches and stops the loop. */
  mount(el: HTMLElement): void;
  /** Give the renderer the latest derived view (or null). Cheap: call after every logical change. The renderer never mutates it. */
  setView(view: WorldView | null): void;
  /** Tell the renderer how much CSS space it may fill. It picks an integer scale and sizes the canvas. */
  setAvailable(cssW: number, cssH: number): void;
  /** Stop animating and idle-redrawing while the world is paused or covered. It keeps its last picture and repaints once on a resize. */
  setSuspended(on: boolean): void;
  setConfig(patch: Partial<WorldConfig>): void;
  getConfig(): WorldConfig;
  /** The tile under a pointer position (client coordinates), or null outside the canvas. */
  pickTile(clientX: number, clientY: number): { x: number; y: number } | null;
  /** Presentation-only cues. */
  fade(): void;
  ping(x: number, y: number): void;
  stats(): RenderStats;
  /** Resolves after the first frame has been drawn. */
  ready: Promise<void>;
  destroy(): void;
}
