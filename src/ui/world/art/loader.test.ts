/** Asset-loading fallbacks: the game must keep working with placeholders when the artwork cannot load. */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { loadArt, artIfReady, resetArt } from './atlas';

const g = globalThis as Record<string, unknown>;
afterEach(() => { resetArt(); delete g.Image; delete g.document; vi.restoreAllMocks(); });

describe('artwork loading', () => {
  it('without a browser (tests, the simulator) it resolves to null and does nothing', async () => { expect(await loadArt()).toBeNull(); expect(artIfReady()).toBeNull(); });
  it('an image that fails to load resolves to null (never rejects) and warns once', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    g.document = {}; g.Image = class { onload: (() => void) | null = null; onerror: (() => void) | null = null; set src(_: string) { queueMicrotask(() => this.onerror?.()); } };
    expect(await loadArt({ env: 'x.png', hero: 'y.png' })).toBeNull(); expect(artIfReady()).toBeNull(); expect(warn).toHaveBeenCalledTimes(1);
    expect(await loadArt({ env: 'x.png', hero: 'y.png' })).toBeNull();            // the failure is remembered: no retry storm
    expect(warn).toHaveBeenCalledTimes(1);
  });
  it('when both images load it returns the atlases with their frame tables', async () => {
    g.document = {}; g.Image = class { onload: (() => void) | null = null; onerror: (() => void) | null = null; set src(_: string) { queueMicrotask(() => this.onload?.()); } };
    const p = await loadArt({ env: 'a.png', hero: 'b.png' }); expect(p).not.toBeNull(); expect(artIfReady()).toBe(p);
    expect(p!.env.doc.frames.inn).toBeTruthy(); expect(p!.hero.doc.frames.hero_s_idle).toBeTruthy();
  });
  it('asking for a frame that does not exist is an error, not a silent blank', async () => {
    g.document = {}; g.Image = class { onload: (() => void) | null = null; onerror: (() => void) | null = null; set src(_: string) { queueMicrotask(() => this.onload?.()); } };
    const p = (await loadArt({ env: 'a.png', hero: 'b.png' }))!; expect(() => p.env.pixels('nope')).toThrow(/no frame/);
  });
});
