/** Device interface preferences: persisted, repaired, never part of the game state. */
import { describe, it, expect } from 'vitest';
import { DEFAULT_SETTINGS, SETTINGS_KEY, loadSettings, sanitizeSettings, saveSettings, OPACITY_MIN, OPACITY_MAX } from './settings';

const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, m }; };

describe('ui settings', () => {
  it('defaults when nothing is stored', () => { expect(loadSettings(mem())).toEqual(DEFAULT_SETTINGS); expect(loadSettings(null)).toEqual(DEFAULT_SETTINGS); });
  it('control opacity persists across a reload (save, then load from the same store)', () => {
    const st = mem(); const s = sanitizeSettings({ controls: { opacity: 0.3 } });
    expect(saveSettings(s, st)).toBe(true);
    expect(loadSettings(st).controls.opacity).toBeCloseTo(0.3);
    expect(JSON.parse(st.m.get(SETTINGS_KEY)!).v).toBe(1);
  });
  it('clamps opacity so the controls can never be made invisible, and repairs junk field by field', () => {
    expect(sanitizeSettings({ controls: { opacity: 0 } }).controls.opacity).toBe(OPACITY_MIN);
    expect(sanitizeSettings({ controls: { opacity: 9 } }).controls.opacity).toBe(OPACITY_MAX);
    const r = sanitizeSettings({ controls: { opacity: 'x', scale: NaN, actionSide: 'sideways', tapToMove: 3, visible: { a: false, dpad: 'no' } } }).controls;
    expect(r.opacity).toBe(DEFAULT_SETTINGS.controls.opacity); expect(r.scale).toBe(1); expect(r.actionSide).toBe('right'); expect(r.tapToMove).toBe(true);
    expect(r.visible).toEqual({ dpad: true, a: false, b: true, start: true });
    expect(sanitizeSettings(42)).toEqual(DEFAULT_SETTINGS); expect(sanitizeSettings(null)).toEqual(DEFAULT_SETTINGS);
  });
  it('corrupt stored text falls back to defaults instead of throwing', () => {
    const st = mem(); st.setItem(SETTINGS_KEY, '{not json'); expect(loadSettings(st)).toEqual(DEFAULT_SETTINGS);
  });
  it('a storage that refuses writes reports it and does not throw', () => {
    const bad = { getItem: () => null, setItem: () => { throw new Error('quota'); } };
    expect(saveSettings(DEFAULT_SETTINGS, bad)).toBe(false);
  });
  it('holds layout preferences ready for later customisation (side, size, per-control visibility, tap-to-move)', () => {
    const c = sanitizeSettings({ controls: { actionSide: 'left', scale: 1.2, tapToMove: false, visible: { b: false } } }).controls;
    expect(c).toMatchObject({ actionSide: 'left', scale: 1.2, tapToMove: false }); expect(c.visible.b).toBe(false);
  });
});
