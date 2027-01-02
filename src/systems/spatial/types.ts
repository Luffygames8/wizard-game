/** Types for the spatial layer. Nothing here knows about a renderer. */
import type { ActionMenuEntry, ActionView } from '../../core';
import type { MapDef, MapMarkDef, TilesetDef } from '../../data/schemas';

export type Facing = 'n' | 's' | 'e' | 'w';
export const DIRS: Record<Facing, { dx: number; dy: number }> = { n: { dx: 0, dy: -1 }, s: { dx: 0, dy: 1 }, e: { dx: 1, dy: 0 }, w: { dx: -1, dy: 0 } };
export const OPPOSITE: Record<Facing, Facing> = { n: 's', s: 'n', e: 'w', w: 'e' };

export interface CompiledMark { id: string; letter: string; type: MapMarkDef['type']; x: number; y: number; def: MapMarkDef }
/** A map ready to use: expanded from its template, with a collision grid and its marks placed. Pure data, no DOM. */
export interface CompiledMap {
  id: string; name: string; kind: string; location: string; entry: boolean;
  width: number; height: number; tileset: TilesetDef;
  /** the final rows (one character per tile) */
  rows: string[];
  /** 1 = blocked by terrain or a solid mark */
  solid: Uint8Array;
  marks: CompiledMark[];
  byPos: Map<number, CompiledMark>;
  byId: Map<string, CompiledMark>;
  def: MapDef;
}
export interface Pos { x: number; y: number }
export interface Placement extends Pos { facing: Facing }

/** The state this system keeps in `s.sys.spatial`. The hero's tile and nothing else (everything else is derived). */
export interface SpatialState { v: 1; map: string; x: number; y: number; facing: Facing; /** s.location when last reconciled */ loc: string }

export interface ViewNpc { id: string; name: string; role: string; x: number; y: number; facing: Facing; /** a child: drawn smaller */ young?: boolean }
export interface ViewMark { id: string; type: MapMarkDef['type']; x: number; y: number; label?: string }
/** What a renderer needs to draw one frame. Derived from RunState each time it is asked for; never stored. */
export interface WorldView {
  map: CompiledMap;
  player: Placement;
  npcs: ViewNpc[];
  marks: ViewMark[];
  /** hour of day 0-24 (fractional) and a "HH:MM" label from the existing calendar */
  hour: number; clock: string;
  /** input is refused while an event, a victory prompt or an ended run is open */
  locked: boolean;
  placeName: string;
  /** the hero is not yet of age: drawn smaller */
  young?: boolean;
  /** what the hero's doings have changed about a place, for the artwork to draw (flags `scenery:<key>`; unknown keys draw nothing) */
  scenery?: string[];
}

export type StepResult =
  | { kind: 'locked' }
  | { kind: 'blocked'; by: 'edge' | 'wall' | 'object' | 'npc' }
  | { kind: 'moved' }
  | { kind: 'warped'; map: string }
  | { kind: 'gate'; to: string };

export type Interaction =
  | { kind: 'none' }
  | { kind: 'talk'; npc: { id: string; name: string; role: string }; bark?: string; entries: ActionMenuEntry[] }
  | { kind: 'facility'; facility: { id: string; name: string; label?: string; note?: string }; entries: ActionMenuEntry[] }
  | { kind: 'sign'; text: string }
  | { kind: 'look'; spot: string }
  | { kind: 'gate'; to: string; view: ActionView };

export interface TapPlan { path: Facing[]; /** after the path, face this way and interact */ then?: Facing }
