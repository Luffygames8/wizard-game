/** Pure helpers of the explorable view: scale, camera, pointer mapping, tint, path following and the input driver. */
import { describe, it, expect, vi } from 'vitest';
import { cameraAxis, cameraFor, computeScale, fitViewport, pointerToTile } from './viewport';
import { dayTint, tintFor } from './tint';
import { abortFollow, afterStep, nextAction, startFollow } from './follower';
import { MoveDriver, type DriverDeps } from './driver';
import { configFromSearch, DEFAULT_CONFIG, logicalSize } from './config';
import type { StepResult } from '../../systems/spatial';

describe('integer scale', () => {
  const base = { logicalW: 320, logicalH: 240 };
  it('picks the largest integer that fits and sizes the canvas exactly', () => {
    const r = computeScale({ ...base, availW: 390, availH: 600, dpr: 3 });
    expect(r.k).toBe(3); expect(r.cssW).toBe(320); expect(r.cssH).toBe(240); expect(r.backW).toBe(960); expect(r.backH).toBe(720);
  });
  it('handles a fractional device pixel ratio (css = logical * k / dpr)', () => {
    const r = computeScale({ ...base, availW: 412, availH: 800, dpr: 2.625 });
    expect(r.k).toBe(3); expect(r.cssW).toBeCloseTo(320 * 3 / 2.625, 6); expect(r.cssW * 2.625).toBeCloseTo(960, 6);
    expect(Number.isInteger(r.backW)).toBe(true);
  });
  it('is limited by the smaller dimension', () => {
    expect(computeScale({ ...base, availW: 1000, availH: 250, dpr: 1 }).k).toBe(1);
    expect(computeScale({ ...base, availW: 1000, availH: 500, dpr: 1 }).k).toBe(2);
  });
  it('never overflows: below 1x it shrinks fractionally', () => {
    const r = computeScale({ ...base, availW: 200, availH: 200, dpr: 1 });
    expect(r.k).toBeLessThan(1); expect(r.cssW).toBeLessThanOrEqual(200);
  });
  it('works for another viewport size and aspect ratio', () => {
    const r = computeScale({ logicalW: 16 * 16, logicalH: 24 * 16, availW: 390, availH: 700, dpr: 3 });
    expect(r.k).toBe(4); expect(r.cssW).toBeCloseTo(256 * 4 / 3, 6); expect(r.cssH).toBeCloseTo(384 * 4 / 3, 6);
  });
  it('config: the viewport comes from config, optionally from ?view=', () => {
    expect(logicalSize(DEFAULT_CONFIG)).toEqual({ w: 320, h: 240 });
    const c = configFromSearch('?test=1&view=16x24');
    expect(c.viewTilesW).toBe(16); expect(c.viewTilesH).toBe(24); expect(logicalSize(c)).toEqual({ w: 256, h: 384 });
    expect(configFromSearch('?x=1')).toEqual(DEFAULT_CONFIG);
  });
  it('config: ?mintiles= overrides only the short-side tile rule (clamped), and leaves the default policy alone', () => {
    expect(configFromSearch('?test=1&mintiles=9').minTilesShort).toBe(9); expect(configFromSearch('?mintiles=99').minTilesShort).toBe(24); expect(configFromSearch('?mintiles=1').minTilesShort).toBe(6);
    expect(configFromSearch('?mintiles=9')).toEqual({ ...DEFAULT_CONFIG, minTilesShort: 9 }); expect(DEFAULT_CONFIG.minTilesShort).toBe(11);
  });
});

describe('camera', () => {
  it('follows the centre and clamps to the map', () => {
    expect(cameraAxis(300, 320, 512)).toBe(140);
    expect(cameraAxis(10, 320, 512)).toBe(0);
    expect(cameraAxis(500, 320, 512)).toBe(192);
  });
  it('centres a map smaller than the view', () => {
    expect(cameraAxis(50, 320, 192)).toBe(-64);
    expect(cameraFor({ centreX: 10, centreY: 10, viewW: 320, viewH: 240, mapW: 192, mapH: 128 })).toEqual({ x: -64, y: -56 });
  });
  it('always yields integers', () => { expect(Number.isInteger(cameraAxis(123.4, 321, 777))).toBe(true); });
});

describe('pointer to tile', () => {
  const rect = { left: 35, top: 100, width: 320, height: 240 };
  const args = { rect, logicalW: 320, logicalH: 240, tilePx: 16, cam: { x: 0, y: 0 } };
  it('maps CSS pixels to tiles at 1x', () => {
    expect(pointerToTile({ ...args, clientX: 35, clientY: 100 })).toEqual({ x: 0, y: 0 });
    expect(pointerToTile({ ...args, clientX: 35 + 17, clientY: 100 + 33 })).toEqual({ x: 1, y: 2 });
  });
  it('accounts for the CSS scale (a canvas drawn larger than its logical size)', () => {
    const big = { left: 0, top: 0, width: 640, height: 480 };
    expect(pointerToTile({ ...args, rect: big, clientX: 70, clientY: 70 })).toEqual({ x: 2, y: 2 });
  });
  it('accounts for the camera, including a negative (centring) camera', () => {
    expect(pointerToTile({ ...args, cam: { x: 160, y: 32 }, clientX: 35 + 16, clientY: 100 + 1 })).toEqual({ x: 11, y: 2 });
    expect(pointerToTile({ ...args, cam: { x: -64, y: 0 }, clientX: 35 + 64, clientY: 100 })).toEqual({ x: 0, y: 0 });
    expect(pointerToTile({ ...args, cam: { x: -64, y: 0 }, clientX: 35 + 10, clientY: 100 })).toEqual({ x: -4, y: 0 });
  });
  it('is null outside the canvas', () => {
    expect(pointerToTile({ ...args, clientX: 34, clientY: 120 })).toBeNull();
    expect(pointerToTile({ ...args, clientX: 35 + 320, clientY: 120 })).toBeNull();
  });
  it('works for another viewport size', () => {
    const r = { left: 0, top: 0, width: 256, height: 384 };
    expect(pointerToTile({ rect: r, logicalW: 256, logicalH: 384, tilePx: 16, cam: { x: 0, y: 48 }, clientX: 250, clientY: 380 })).toEqual({ x: 15, y: 26 });
  });
});

describe('day and night tint', () => {
  it('is clear at midday and dark and bluish at night', () => {
    expect(dayTint(12).a).toBe(0);
    const n = dayTint(1); expect(n.a).toBeGreaterThan(0.4); expect(n.b).toBeGreaterThan(n.r);
  });
  it('ramps smoothly through dawn and dusk', () => {
    let prev = dayTint(4).a; let maxStep = 0;
    for (let h = 4; h <= 10; h += 0.05) { const a = dayTint(h).a; maxStep = Math.max(maxStep, Math.abs(a - prev)); prev = a; }
    expect(maxStep).toBeLessThan(0.03);
    expect(dayTint(19).a).toBeGreaterThan(dayTint(17.5).a);
  });
  it('wraps at midnight and is softer indoors', () => {
    expect(dayTint(24)).toEqual(dayTint(0)); expect(dayTint(-1)).toEqual(dayTint(23));
    expect(tintFor(1, true).a).toBeLessThan(tintFor(1, false).a);
  });
});

describe('path follower', () => {
  it('walks the path then arrives', () => {
    let f = startFollow({ path: ['e', 'e', 'n'], then: 'n' });
    expect(nextAction(f)).toEqual({ type: 'step', dir: 'e' });
    f = afterStep(f, 'moved'); f = afterStep(f, 'moved');
    expect(nextAction(f)).toEqual({ type: 'step', dir: 'n' });
    f = afterStep(f, 'moved');
    expect(f.phase).toBe('arrived'); expect(nextAction(f)).toEqual({ type: 'interact', face: 'n' });
  });
  it('an empty path interacts straight away', () => {
    expect(nextAction(startFollow({ path: [] }))).toEqual({ type: 'interact', face: undefined });
  });
  it.each(['blocked', 'locked', 'warped', 'gate'] as const)('aborts on %s', kind => {
    const f = afterStep(startFollow({ path: ['e', 'e'] }), kind);
    expect(f.phase).toBe('aborted'); expect(f.reason).toBe(kind); expect(nextAction(f)).toEqual({ type: 'stop' });
  });
  it('aborts when cancelled from outside and stays aborted', () => {
    const f = abortFollow(startFollow({ path: ['e'] }));
    expect(f.phase).toBe('aborted'); expect(afterStep(f, 'moved').phase).toBe('aborted');
  });
});

describe('move driver', () => {
  function rig(over: Partial<DriverDeps> = {}) {
    const log: string[] = []; let t = 0; let blocked = false;
    const deps: DriverDeps = {
      step: d => { log.push(`step:${d}`); return { kind: 'moved' }; }, plan: () => ({ path: ['e', 'e'], then: 'n' }), face: d => { log.push(`face:${d}`); },
      blocked: () => blocked, interact: () => { log.push('interact'); }, stepMs: 100, now: () => t, ...over,
    };
    return { log, deps, drv: new MoveDriver(deps), block: (b: boolean) => { blocked = b; }, advance: (ms: number) => { t += ms; vi.advanceTimersByTime(ms); } };
  }
  it('walks one tile per interval, then faces and interacts', () => {
    vi.useFakeTimers();
    const r = rig(); expect(r.drv.tap(5, 5)).toBe(true);
    r.advance(1); r.advance(100); r.advance(100); r.advance(100);
    expect(r.log).toEqual(['step:e', 'step:e', 'face:n', 'interact']);
    vi.useRealTimers();
  });
  it('a plain walk ends quietly; a tap on your own tile interacts', () => {
    vi.useFakeTimers();
    let r = rig({ plan: () => ({ path: ['e'] }) }); r.drv.tap(1, 1); r.advance(1); r.advance(100); r.advance(100);
    expect(r.log).toEqual(['step:e']);
    r = rig({ plan: () => ({ path: [] }) }); r.drv.tap(1, 1); r.advance(1); expect(r.log).toEqual(['interact']);
    vi.useRealTimers();
  });
  it('aborts when a modal opens, on a blocked step, and on a new tap', () => {
    vi.useFakeTimers();
    let r = rig(); r.drv.tap(1, 1); r.advance(1); r.block(true); r.advance(200);
    expect(r.log).toEqual(['step:e']); expect(r.drv.busy).toBe(false);
    r = rig({ step: d => ({ kind: 'blocked', by: 'wall' }) as StepResult }); r.drv.tap(1, 1); r.advance(500);
    expect(r.drv.busy).toBe(false); expect(r.log).toEqual([]);
    r = rig(); r.drv.tap(1, 1); r.advance(1); r.deps.plan = () => ({ path: ['s'] }); r.drv.tap(2, 2); r.advance(300);
    expect(r.log).toEqual(['step:e', 'step:s']);
    vi.useRealTimers();
  });
  it('repeats a held direction and stops on release or a warp', () => {
    vi.useFakeTimers();
    const r = rig(); r.drv.hold('w'); r.advance(1); r.advance(100); r.advance(100); r.drv.hold(null); r.advance(300);
    expect(r.log).toEqual(['step:w', 'step:w', 'step:w']);
    const w = rig({ step: () => ({ kind: 'warped', map: 'x' }) as StepResult }); w.drv.hold('n'); w.advance(500);
    expect(w.drv.busy).toBe(false);
    vi.useRealTimers();
  });
  it('the A button interacts and refuses while blocked', () => {
    const r = rig(); r.drv.press(); r.block(true); r.drv.press();
    expect(r.log).toEqual(['interact']);
  });
  it('refuses a tap with no plan', () => {
    const r = rig({ plan: () => null }); expect(r.drv.tap(0, 0)).toBe(false);
  });
});

// The UI may READ the run and call the engine; it must never write authoritative state itself.
const UI_SRC = import.meta.glob('./*.{ts,tsx}', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
describe('the world UI never writes authoritative state', () => {
  it('has no assignments to RunState, the spatial block or the clock, and imports no writers', () => {
    for (const [file, src] of Object.entries(UI_SRC)) {
      if (file.includes('.test.')) continue;
      const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
      for (const re of [/\.sys(\.\w+|\[[^\]]+\])+\s*=[^=]/, /\.location\s*=[^=]/, /\.clock(\.\w+)*\s*=[^=]/, /\bst\.(x|y|map|facing)\s*=[^=]/, /systems\/spatial\/state/, /\.pending\s*=[^=]/]) {
        expect(re.test(code), `${file} matches ${re}`).toBe(false);
      }
    }
  });
});

describe('full-window viewport', () => {
  const base = { tilePx: 16, minTilesShort: 11 };
  it('iPhone portrait: whole window, integer scale, at least 11 tiles across the short side, no stretching', () => {
    const r = fitViewport({ ...base, availW: 390, availH: 844, dpr: 3 });
    expect(Number.isInteger(r.k)).toBe(true); expect(r.k).toBe(6);
    expect(r.logicalW / 16).toBeGreaterThanOrEqual(11);
    expect(r.backW).toBe(r.logicalW * r.k); expect(r.cssW * 3).toBeCloseTo(r.backW, 6);
    expect(r.cssW).toBeLessThanOrEqual(390); expect(r.cssW).toBeGreaterThan(390 - r.k / 3 - 1);   // fills it to within one scaled pixel
    expect(r.cssH).toBeLessThanOrEqual(844); expect(r.cssH).toBeGreaterThan(844 - r.k / 3 - 1);
  });
  it('shows more world, not bigger tiles, on a bigger or wider screen of the same scale class', () => {
    const phone = fitViewport({ ...base, availW: 390, availH: 844, dpr: 3 });
    const land = fitViewport({ ...base, availW: 844, availH: 390, dpr: 3 });
    expect(land.k).toBe(phone.k); expect(land.logicalW).toBeGreaterThan(phone.logicalW); expect(land.logicalH).toBeLessThan(phone.logicalH);
  });
  it('fractional dpr (Android) still gives an integer device-pixel scale', () => {
    const r = fitViewport({ ...base, availW: 360, availH: 740, dpr: 2.625 });
    expect(Number.isInteger(r.k)).toBe(true); expect(r.backW).toBe(r.logicalW * r.k); expect(r.logicalW / 16).toBeGreaterThanOrEqual(11);
  });
  it('desktop and tiny windows stay valid', () => {
    expect(fitViewport({ ...base, availW: 1440, availH: 900, dpr: 1 }).k).toBe(5);
    const t = fitViewport({ ...base, availW: 120, availH: 120, dpr: 1 }); expect(t.k).toBe(1); expect(t.logicalW).toBeGreaterThanOrEqual(64);
  });
  it('config: window fit by default; ?view= asks for a fixed camera', () => {
    expect(DEFAULT_CONFIG.fit).toBe('window'); expect(configFromSearch('?view=16x24').fit).toBe('fixed');
  });
});

describe('camera policy (Stage 4A.1)', () => {
  const fit = (w: number, h: number, dpr: number, extra: Record<string, unknown> = {}) => fitViewport({ availW: w, availH: h, dpr, tilePx: 32, minTilesShort: 11, policy: 'orientation', ...extra });
  const leg = (w: number, h: number, dpr: number) => fitViewport({ availW: w, availH: h, dpr, tilePx: 32, minTilesShort: 11 });
  const STANDARD: [string, number, number, number][] = [['iPhone SE', 375, 667, 2], ['iPhone 13 in browser', 390, 664, 3], ['iPhone 13 full', 390, 844, 3], ['Android', 360, 740, 3], ['Android in browser', 360, 640, 3], ['Pixel', 412, 915, 2.625], ['large 430x932', 430, 932, 3], ['iPad', 768, 1024, 2]];
  it('C1: normal portrait is the legacy result exactly on standard, large and tablet portrait screens', () => {
    for (const [n, w, h, d] of STANDARD) { const a = fit(w, h, d), b = leg(w, h, d); expect(a.k, n).toBe(b.k); expect([a.logicalW, a.logicalH, a.cssW, a.cssH], n).toEqual([b.logicalW, b.logicalH, b.cssW, b.cssH]); expect(a.rule, n).toBe('portrait'); }
  });
  it('C3: very small portrait screens use the rule of 10 only where the tile would otherwise be under 24 css px and the lower rule gives a larger integer scale', () => {
    const a = fit(320, 568, 2); expect(a.rule).toBe('small-portrait'); expect(a.k).toBe(2); expect(leg(320, 568, 2).k).toBe(1); expect((a.logicalW / 32)).toBeCloseTo(10, 5);
    expect(fit(320, 568, 3).k).toBe(3); expect(leg(320, 568, 3).k).toBe(2); expect(fit(351, 640, 2).k).toBe(2);
    for (const [, w, h, d] of STANDARD) expect(fit(w, h, d).rule).not.toBe('small-portrait');   // no standard phone is touched
    expect(fit(375, 667, 2.625).rule).toBe('portrait');   // a 24.4 css px tile is already comfortable
  });
  it('C2: landscape uses a rule of 8 on the window height (chosen from the artifact-viewer comparison: it keeps k=3 down to 256 css px of height where rule 9 fell to k=2 below 288), so a phone browser keeps portrait-size characters', () => {
    const a = fit(844, 340, 3); expect(a.rule).toBe('landscape'); expect(a.k).toBe(3); expect(leg(844, 340, 3).k).toBe(2);
    expect(fit(740, 320, 3).k).toBe(3); expect(leg(740, 320, 3).k).toBe(2); expect(fit(667, 310, 2).k).toBe(2); expect(leg(667, 310, 2).k).toBe(1);
    for (const h of [256, 260, 280, 287, 290, 340]) expect(fit(750, h, 3).k, `750x${h}`).toBe(3);   // the artifact viewer's landscape sizes: no cliff at 288
    expect(fit(750, 255, 3).k).toBe(2);
    expect(fit(664, 390, 3).k).toBe(4);   // uncapped: a full-screen phone would zoom in beyond its portrait scale (3)
  });
  it('C2 guard: with the device short side known, landscape never zooms in beyond what the same device uses in portrait', () => {
    const a = fit(664, 390, 3, { deviceShortPx: 390 * 3 }); expect(a.k).toBe(3); expect(a.rule).toBe('landscape-capped');
    expect(fit(1024, 768, 2, { deviceShortPx: 768 * 2 }).k).toBe(4); expect(fit(1024, 768, 2).k).toBe(6);   // tablet: portrait 4, uncapped 6
    expect(fit(844, 340, 3, { deviceShortPx: 390 * 3 }).k).toBe(3);   // a browser window under the device short side still gets rule 9 (3), not less
    expect(fit(664, 390, 3, { deviceShortPx: 390 * 3, landscapeCap: false }).k).toBe(4);
    // a screen that under-reports (smaller than the window) can never push landscape below what the legacy rule gives the same window
    for (const [w, h, d] of [[844, 340, 3], [740, 320, 3], [1024, 768, 2], [667, 310, 2]] as const) for (const dev of [100, 200, 300, 500]) expect(fit(w, h, d, { deviceShortPx: dev * d }).k, `${w}x${h} screen ${dev}`).toBeGreaterThanOrEqual(leg(w, h, d).k);
  });
  it('C4: the scale is always an integer, the picture is whole-window, and logical size times k fits the window', () => {
    for (const [, w, h, d] of [...STANDARD, ['x', 320, 568, 2] as [string, number, number, number]]) for (const [aw, ah] of [[w, h], [h, w]]) {
      const r = fit(aw, ah, d, { deviceShortPx: Math.min(w, h) * d }); expect(Number.isInteger(r.k)).toBe(true); expect(r.backW).toBe(r.logicalW * r.k); expect(r.cssW * d).toBeLessThanOrEqual(aw * d + 1e-6);
    }
  });
  it('C4: `?camera=legacy` restores the old policy exactly, `?camera=uncapped` drops the guard, the default is the orientation policy', () => {
    expect(configFromSearch('?x=1').cameraPolicy).toBe('orientation'); expect(configFromSearch('?camera=legacy').cameraPolicy).toBe('legacy'); expect(configFromSearch('?camera=uncapped')).toMatchObject({ cameraPolicy: 'orientation', landscapeCap: false });
    const c = configFromSearch('?camera=legacy'); for (const [, w, h, d] of STANDARD) for (const [aw, ah] of [[w, h], [h, w]]) { const r = fitViewport({ availW: aw, availH: ah, dpr: d, tilePx: 32, minTilesShort: c.minTilesShort, policy: c.cameraPolicy }); expect(r).toEqual({ ...leg(aw, ah, d) }); }
  });
});

describe('move driver: targets, feedback, cancellation and revalidation (Stage 4A.2)', () => {
  type Fb = import('./driver').DriverFeedback;
  function rig(over: Partial<DriverDeps> = {}) {
    const log: string[] = []; let t = 0; const fb: Fb[] = [];
    const deps: DriverDeps = { step: d => { log.push(`step:${d}`); return { kind: 'moved' }; }, plan: () => ({ path: ['e'], then: 'n' }), face: d => { log.push(`face:${d}`); }, blocked: () => false, interact: () => { log.push('interact'); }, feedback: e => fb.push(e), stepMs: 100, now: () => t, ...over };
    return { log, fb, deps, drv: new MoveDriver(deps), advance: (ms: number) => { t += ms; vi.advanceTimersByTime(ms); } };
  }
  it('a tap that cannot be planned gives the right feedback and no walk: wall/decoration is "blocked" (no reason claimed), a boxed-in or cut-off place is "unreachable", off the map says nothing', () => {
    for (const [why, want] of [['inert', 'blocked'], ['boxed', 'unreachable'], ['unreachable', 'unreachable']] as const) {
      const r = rig({ plan: () => null, why: () => why }); expect(r.drv.tap(3, 4)).toBe(false); expect(r.fb).toEqual([{ kind: want, x: 3, y: 4 }]); expect(r.drv.busy).toBe(false);
    }
    const off = rig({ plan: () => null, why: () => 'invalid' }); off.drv.tap(0, 0); expect(off.fb).toEqual([]);
    const none = rig({ plan: () => null }); none.drv.tap(0, 0); expect(none.fb).toEqual([]);
  });
  it('a successful tap gives no negative feedback; arrival revalidates the target and interacts when it is still there', () => {
    vi.useFakeTimers(); const seen: unknown[] = []; const r = rig({ validate: (i, f) => { seen.push([i, f]); return { ok: true }; } });
    expect(r.drv.tap(1, 1, { kind: 'mark', id: 'stall' })).toBe(true); r.advance(1); r.advance(100); r.advance(100);
    expect(r.log).toEqual(['step:e', 'face:n', 'interact']); expect(seen).toEqual([[{ kind: 'mark', id: 'stall' }, 'n']]); expect(r.fb).toEqual([]); vi.useRealTimers();
  });
  it('a person who walked off is followed: the walk is re-planned to where they are now, at most twice, then it ends with "gone" and no interaction', () => {
    vi.useFakeTimers(); let calls = 0; const plans: [number, number][] = [];
    const r = rig({ plan: (x, y) => { plans.push([x, y]); return { path: ['e'], then: 'n' }; }, validate: () => { calls++; return { ok: false, reason: 'moved', replan: { x: 20 + calls, y: 9 } }; } });
    r.drv.tap(5, 5, { kind: 'npc', id: 'odo' }); for (let i = 0; i < 12; i++) r.advance(100);
    expect(plans).toEqual([[5, 5], [21, 9], [22, 9]]); expect(r.log.filter(l => l === 'interact')).toEqual([]); expect(r.fb).toEqual([{ kind: 'gone' }]); expect(r.drv.busy).toBe(false); vi.useRealTimers();
  });
  it('a person who has left the map ends the walk with "gone" immediately, and nothing is interacted with', () => {
    vi.useFakeTimers(); const r = rig({ validate: () => ({ ok: false, reason: 'gone' }) }); r.drv.tap(5, 5, { kind: 'npc', id: 'odo' }); for (let i = 0; i < 5; i++) r.advance(100);
    expect(r.fb).toEqual([{ kind: 'gone' }]); expect(r.log).toEqual(['step:e']); vi.useRealTimers();
  });
  it('a replan that finds no way ends with "gone", not an endless retry', () => {
    vi.useFakeTimers(); let n = 0; const r = rig({ plan: () => (n++ === 0 ? { path: ['e'], then: 'n' } : null), validate: () => ({ ok: false, reason: 'moved', replan: { x: 9, y: 9 } }) });
    r.drv.tap(5, 5, { kind: 'npc', id: 'odo' }); for (let i = 0; i < 6; i++) r.advance(100); expect(r.fb).toEqual([{ kind: 'gone' }]); vi.useRealTimers();
  });
  it('held movement, a new tap, the A button and cancel() each drop a pending interaction: nothing is validated or interacted with afterwards', () => {
    vi.useFakeTimers();
    for (const interrupt of [(r: ReturnType<typeof rig>) => r.drv.hold('s'), (r: ReturnType<typeof rig>) => r.drv.cancel(), (r: ReturnType<typeof rig>) => r.drv.tap(9, 9)]) {
      let validated = 0; const r = rig({ plan: () => ({ path: ['e', 'e'], then: 'n' }), validate: () => { validated++; return { ok: true }; } });
      r.drv.tap(1, 1, { kind: 'mark', id: 'stall' }); r.advance(1); r.advance(100); interrupt(r); r.deps.plan = () => ({ path: [] });
      for (let i = 0; i < 5; i++) r.advance(100); r.drv.hold(null);
      expect(validated).toBe(0);
    }
    vi.useRealTimers();
  });
  it('a modal opening mid-walk cancels the walk and the pending interaction', () => {
    vi.useFakeTimers(); let blocked = false; let validated = 0; const r = rig({ blocked: () => blocked, plan: () => ({ path: ['e', 'e'], then: 'n' }), validate: () => { validated++; return { ok: true }; } });
    r.drv.tap(1, 1, { kind: 'npc', id: 'a' }); r.advance(1); blocked = true; r.advance(300); expect(validated).toBe(0); expect(r.log).toEqual(['step:e']); vi.useRealTimers();
  });
  it('without an intent (an ordinary tap on a tile) nothing is validated and a walk to a thing still interacts as before', () => {
    vi.useFakeTimers(); let validated = 0; const r = rig({ validate: () => { validated++; return { ok: true }; } }); r.drv.tap(1, 1); r.advance(1); r.advance(100); r.advance(100); expect(validated).toBe(0); expect(r.log).toEqual(['step:e', 'face:n', 'interact']); vi.useRealTimers();
  });
});
