/**
 * Device preferences for the interface. NOT game state: never in RunState, never in a save, never migrated with one.
 * Stored under one versioned localStorage key; anything unreadable falls back to the defaults field by field.
 */
export interface ControlSettings {
  /** 0.15 .. 1: how opaque the on-screen buttons are */
  opacity: number;
  /** size multiplier (reserved for the settings page; applied already) */
  scale: number;
  /** which side the action buttons sit on; the D-pad takes the other (left-handed layout) */
  actionSide: 'left' | 'right';
  /** tapping the world walks there */
  tapToMove: boolean;
  visible: { dpad: boolean; a: boolean; b: boolean; start: boolean };
}
export interface UiSettings { v: 1; controls: ControlSettings; /** how the Bag shows items: a slot grid or a list */ bagView: 'grid' | 'list' }

export const OPACITY_MIN = 0.15, OPACITY_MAX = 1, SCALE_MIN = 0.7, SCALE_MAX = 1.5;
export const DEFAULT_SETTINGS: UiSettings = {
  v: 1, bagView: 'grid',
  controls: { opacity: 0.6, scale: 1, actionSide: 'right', tapToMove: true, visible: { dpad: true, a: true, b: true, start: true } },
};
export const SETTINGS_KEY = 'arcane.ui.v1';

const num = (x: unknown, lo: number, hi: number, d: number) => (typeof x === 'number' && Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : d);
const bool = (x: unknown, d: boolean) => (typeof x === 'boolean' ? x : d);

/** Repairs whatever was stored: unknown or invalid fields take their defaults, numbers are clamped. */
export function sanitizeSettings(raw: unknown): UiSettings {
  const D = DEFAULT_SETTINGS.controls;
  const c = (raw && typeof raw === 'object' ? (raw as { controls?: Record<string, unknown> }).controls : undefined) ?? {};
  const vis = (c.visible && typeof c.visible === 'object' ? c.visible : {}) as Record<string, unknown>;
  return {
    v: 1,
    bagView: (raw && typeof raw === 'object' && (raw as { bagView?: unknown }).bagView === 'list') ? 'list' : 'grid',
    controls: {
      opacity: num(c.opacity, OPACITY_MIN, OPACITY_MAX, D.opacity),
      scale: num(c.scale, SCALE_MIN, SCALE_MAX, D.scale),
      actionSide: c.actionSide === 'left' ? 'left' : 'right',
      tapToMove: bool(c.tapToMove, D.tapToMove),
      visible: { dpad: bool(vis.dpad, true), a: bool(vis.a, true), b: bool(vis.b, true), start: bool(vis.start, true) },
    },
  };
}

type Store = Pick<Storage, 'getItem' | 'setItem'>;
const defaultStore = (): Store | null => { try { return globalThis.localStorage ?? null; } catch { return null; } };

export function loadSettings(store: Store | null = defaultStore()): UiSettings {
  try { const t = store?.getItem(SETTINGS_KEY); return sanitizeSettings(t ? JSON.parse(t) : null); } catch { return sanitizeSettings(null); }
}
export function saveSettings(s: UiSettings, store: Store | null = defaultStore()): boolean {
  try { store?.setItem(SETTINGS_KEY, JSON.stringify(sanitizeSettings(s))); return !!store; } catch { return false; }
}
