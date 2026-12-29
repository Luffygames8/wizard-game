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
export type TextSize = 'normal' | 'large' | 'larger';
export const TEXT_ZOOM: Record<TextSize, number> = { normal: 1, large: 1.15, larger: 1.3 };
export interface UiSettings { v: 1; controls: ControlSettings; /** how the Bag shows items: a slot grid or a list */ bagView: 'grid' | 'list'; /** readable-text preference for the menu pages and panels (the world is drawn at its own scale) */ textSize: TextSize; /** S18: show the short introductory hints, and which have been read */ hints: boolean; seenHints: string[]; /** a reply read before passes as a line instead of a page */ quickReplies: boolean }

export const OPACITY_MIN = 0.15, OPACITY_MAX = 1, SCALE_MIN = 0.7, SCALE_MAX = 1.5;
export const DEFAULT_SETTINGS: UiSettings = {
  v: 1, bagView: 'grid', textSize: 'normal', hints: true, seenHints: [], quickReplies: true,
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
  const r = raw && typeof raw === 'object' ? (raw as { bagView?: unknown; textSize?: unknown; hints?: unknown; seenHints?: unknown; quickReplies?: unknown }) : {};
  return {
    v: 1,
    hints: bool(r.hints, true),
    quickReplies: bool(r.quickReplies, true),
    seenHints: Array.isArray(r.seenHints) ? r.seenHints.filter((x): x is string => typeof x === 'string').slice(-100) : [],
    bagView: r.bagView === 'list' ? 'list' : 'grid',
    textSize: r.textSize === 'large' || r.textSize === 'larger' ? r.textSize : 'normal',
    controls: guardControls({
      opacity: num(c.opacity, OPACITY_MIN, OPACITY_MAX, D.opacity),
      scale: num(c.scale, SCALE_MIN, SCALE_MAX, D.scale),
      actionSide: c.actionSide === 'left' ? 'left' : 'right',
      tapToMove: bool(c.tapToMove, D.tapToMove),
      visible: { dpad: bool(vis.dpad, true), a: bool(vis.a, true), b: bool(vis.b, true), start: bool(vis.start, true) },
    }),
  };
}

/**
 * The player can never lock themselves out: Start is always shown (it leads back to these settings), and there is always a way to move
 * (the D-pad or tap-to-move) and a way to act (the A button or tap-to-move). Anything that would break that is repaired, so even a hand-edited
 * or stale stored value cannot leave the game uncontrollable.
 */
export function guardControls(c: ControlSettings): ControlSettings {
  const visible = { ...c.visible, start: true };
  let tapToMove = c.tapToMove;
  if (!visible.dpad && !tapToMove) visible.dpad = true;
  if (!visible.a && !tapToMove) visible.a = true;
  return { ...c, tapToMove, visible };
}
/** Why a control cannot be switched off right now (for the settings screen), or undefined when it can. */
export function controlLock(c: ControlSettings, which: 'dpad' | 'a' | 'tapToMove'): string | undefined {
  if (which === 'dpad' && c.visible.dpad && !c.tapToMove) return 'Tap-to-move is off, so the D-pad must stay.';
  if (which === 'a' && c.visible.a && !c.tapToMove) return 'Tap-to-move is off, so the A button must stay.';
  if (which === 'tapToMove' && c.tapToMove && (!c.visible.dpad || !c.visible.a)) return 'Show the D-pad and A button first.';
  return undefined;
}

type Store = Pick<Storage, 'getItem' | 'setItem'>;
const defaultStore = (): Store | null => { try { return globalThis.localStorage ?? null; } catch { return null; } };

export function loadSettings(store: Store | null = defaultStore()): UiSettings {
  try { const t = store?.getItem(SETTINGS_KEY); return sanitizeSettings(t ? JSON.parse(t) : null); } catch { return sanitizeSettings(null); }
}
export function saveSettings(s: UiSettings, store: Store | null = defaultStore()): boolean {
  try { store?.setItem(SETTINGS_KEY, JSON.stringify(sanitizeSettings(s))); return !!store; } catch { return false; }
}
