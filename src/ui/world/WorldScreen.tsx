/**
 * The explorable view: canvas, HUD, controls and panels. RunState stays the only authority: this component calls the spatial
 * API (step / face / interact / planTap) and the engine through the `perform` / `act` handed down from Play. The canvas is
 * created once; React never re-renders per frame.
 */
import { useEffect, useReducer, useRef, useState } from 'react';
import { applyEffects, find, type ActionMenuEntry, type RunState } from '../../core';
import { DIRS, explainTap, face, interact, planTap, step, worldView, type Facing, type StepResult, type WorldView } from '../../systems/spatial';
import { autosave } from '../game/engine';
import { useToast } from '../game/App';
import { CanvasRenderer } from './canvasRenderer';
import { configFromSearch } from './config';
import Controls from './Controls';
import { MoveDriver, type DriverFeedback } from './driver';
import { resolveTap } from './tapResolve';
import { livePanel, safeInteractAt, type Panel } from './panelState';
import { InteractPanel, NoMapPanel, onlyGifts, onlyTalk, PlacesPanel, TravelPanel } from './Panels';
import { knownPlaces, knownWithSchool, listPlaces, nextLeg, placeAt, remember, type Place } from '../rpg/places/goTo';
import { installTestHooks } from './testHooks';
import { overlaps, pennantBox } from '../rpg/places/marker';
import type { UiSettings } from '../settings';
import { hasInputHandler, routeInput } from '../rpg/input';

export interface WorldProps {
  s: RunState;
  perform: (id: string, params?: unknown) => void;
  /** Play's own handler: opens its Picker for entries with options, else performs the action */
  onAction: (a: ActionMenuEntry) => void;
  act: (f: () => void) => void;
  /** a picker, sheet, menu or page owned by Play is open */
  paused: boolean;
  onShowActions: () => void;
  /** the Start button (or Escape with nothing else open) */
  onStart: () => void;
  settings: UiSettings;
  /** a walk asked for from a page: started once the world is in front again, then reported with `onWalked` */
  walkTo?: Place | null;
  onWalked?: () => void;
}

const safeView = (s: RunState): WorldView | null => { try { return worldView(s); } catch (e) { console.error(e); return null; } };

export default function WorldScreen(p: WorldProps) {
  const view = safeView(p.s);
  if (!view) return <NoMapPanel place={find('location', p.s.location)?.name ?? p.s.location} onActions={p.onShowActions} />;
  return <WorldStage {...p} view={view} />;
}

const KEYS: Record<string, Facing | 'a'> = {
  ArrowUp: 'n', ArrowDown: 's', ArrowLeft: 'w', ArrowRight: 'e', w: 'n', s: 's', a: 'w', d: 'e', W: 'n', S: 's', A: 'w', D: 'e', ' ': 'a', Enter: 'a',
};
/** B (cancel/back) and Start on the keyboard. Escape is B while something is open and Start otherwise. */
const KEY_B = new Set(['Escape', 'Backspace', 'x', 'X']);
const KEY_START = new Set(['m', 'M', 'Tab']);

function WorldStage(p: WorldProps & { view: WorldView }) {
  const { s } = p;
  // always derive the view fresh: this component re-renders on its own (panels, hints) without its parent
  const view = safeView(s) ?? p.view;
  const { toast } = useToast();
  const [, tick] = useReducer((x: number) => x + 1, 0);
  const [panel, setPanelState] = useState<Panel>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const rend = useRef<CanvasRenderer | null>(null);
  const drv = useRef<MoveDriver | null>(null);
  // latest props for the long-lived callbacks below (refreshed every render; never a source of truth for the game)
  // a walk to a known place: any other input gives it up
  const trip = useRef(0);
  /** the person a walk was asked for: arriving there speaks to them, with no menu in between */
  const seeking = useRef<string | null>(null);
  const goTo = useRef<(place: Place) => Promise<void>>(async () => undefined);
  const L = useRef({ p, panel, toast });
  L.current = { p, panel, toast };
  // a place-name banner shows briefly on arrival and goes away; it is never permanent
  // compact arrival notice: the map's own name as the title, the settlement as a small line only when the title does not already say it
  const placeLabel = view.map.name;
  const placeSub = view.map.name.toLowerCase().includes(view.placeName.toLowerCase()) ? '' : view.placeName;
  const [banner, setBanner] = useState<{ text: string; sub: string; n: number } | null>(null);
  useEffect(() => {
    setBanner(b => ({ text: placeLabel, sub: placeSub, n: (b?.n ?? 0) + 1 }));
    const t = setTimeout(() => setBanner(null), 2800);
    return () => clearTimeout(t);
  }, [view.map.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const setPanel = (x: Panel) => { L.current.panel = x; setPanelState(x); };
  // one brief line for a destination that cannot be reached or a target that is gone; the same line is not repeated within 1.5 s, and it never appears for a successful tap
  const [notice, setNotice] = useState<{ text: string; n: number } | null>(null);
  const lastSaid = useRef({ text: '', at: -1e9 });
  const say = (text: string) => {
    const now = Date.now(); if (lastSaid.current.text === text && now - lastSaid.current.at < 1500) return; lastSaid.current = { text, at: now };
    setNotice(x => ({ text, n: (x?.n ?? 0) + 1 })); if (noticeTimer.current) clearTimeout(noticeTimer.current); noticeTimer.current = setTimeout(() => { noticeTimer.current = null; setNotice(null); }, 1700);
  };
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (noticeTimer.current) clearTimeout(noticeTimer.current); }, []);
  const sayRef = useRef(say); sayRef.current = say;

  // a control lying over a waiting pennant turns see-through (the camera eases, so it is looked at a few times a second)
  useEffect(() => {
    const clear = () => rootRef.current?.querySelectorAll('.under-mark').forEach(e => e.classList.remove('under-mark'));
    const look = () => {
      const root = rootRef.current, r = rend.current, cv = root?.querySelector('canvas'); if (!root || !r || !cv) return;
      const st = L.current.p.s; const v = safeView(st); const marks = v ? [...v.map.byId.values()].filter(m => st.flags[`scenery:matter_${m.id}`]) : [];
      if (!marks.length) { clear(); return; }
      const { cam, tilePx, cssW, logicalW } = r.stats(); if (!cam || !tilePx || !cssW || !logicalW) return;
      const boxes = marks.map(m => pennantBox(m, { cam, tilePx, cssW, logicalW }, cv.getBoundingClientRect()));
      root.querySelectorAll<HTMLElement>('.pad-btn, .act-btn, .ctl-start, .world-places').forEach(e => { const b = e.getBoundingClientRect(); e.classList.toggle('under-mark', boxes.some(x => overlaps(x, b))); });
    };
    const id = setInterval(look, 200);
    return () => { clearInterval(id); clear(); };
  }, []);

  // keep the renderer's view in step with RunState after any re-render (an action may have moved time or NPCs)
  useEffect(() => { rend.current?.setView(view); });
  // a paused or covered world does no work at all (no frames, no shimmer)
  useEffect(() => { rend.current?.setSuspended(p.paused); }, [p.paused]);

  useEffect(() => {
    const cfg = { ...configFromSearch(location.search), reducedMotion: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false };
    const r = new CanvasRenderer(cfg); r.mount(stageRef.current!); rend.current = r;
    if (new URLSearchParams(location.search).get('debug') === 'collision') r.setOverlay(true);   // developer overlay: off unless asked for in the address
    r.setView(safeView(L.current.p.s));

    const s0 = () => L.current.p.s;
    const blocked = () => { const c = L.current; return c.p.paused || !!livePanel(c.panel, c.p.s) || !!c.p.s.pending || !!safeView(c.p.s)?.locked; };
    const doStep = (dir: Facing): StepResult => {
      const c = L.current.p; const res = step(c.s, dir);
      r.setView(safeView(c.s));
      if (res.kind === 'warped') { r.fade(); c.act(() => undefined); }
      else if (res.kind === 'gate') setPanel({ kind: 'gate', to: res.to });
      return res;
    };
    const doInteract = (): string => {
      const c = L.current.p; const i = interact(c.s);
      if (i.kind === 'none') return 'none';           // nothing there: no message
      const before = safeView(c.s);
      if (before) { const { x, y, facing } = before.player; const at = placeAt(before, x + DIRS[facing].dx, y + DIRS[facing].dy); if (at) remember(c.s.runId, at); }
      if (i.kind === 'look') { c.perform('spatial_look', { spot: i.spot }); return i.kind; }   // straight to the scene: no panel in between
      const sought = seeking.current; seeking.current = null;
      if (i.kind === 'talk' && (onlyTalk(i) || (sought === i.npc.id && onlyGifts(i)))) {
        if (i.bark) L.current.toast(`${i.npc.name}: \u201c${i.bark}\u201d`, 'info');   // the passing remark the menu used to carry
        c.perform('spatial_talk', { npc: i.npc.id }); return i.kind;
      }
      setPanel(i.kind === 'gate' ? { kind: 'gate', to: i.to } : { kind: 'interact' });
      return i.kind;
    };
    const feedback = (e: DriverFeedback) => {
      if (e.kind === 'blocked') r.ping(e.x, e.y, 'blocked');             // a wall, water or decoration: a faint mark, no reason claimed
      else if (e.kind === 'unreachable') { r.ping(e.x, e.y, 'blocked'); sayRef.current('No way there'); }
      else sayRef.current('Not there any more');
    };
    const d = new MoveDriver({
      step: doStep, plan: (x, y) => planTap(L.current.p.s, x, y), face: dir => { face(L.current.p.s, dir); r.setView(safeView(L.current.p.s)); },
      why: (x, y) => { const e = explainTap(L.current.p.s, x, y); return 'fail' in e ? e.fail : null; },
      // on arrival: is the person or thing the player tapped still the one in front of the hero?
      validate: (intent, facing) => {
        const v = safeView(L.current.p.s); if (!v || !facing) return { ok: true };
        const fx = v.player.x + DIRS[facing].dx, fy = v.player.y + DIRS[facing].dy;
        if (intent.kind === 'mark') { const m = v.map.byId.get(intent.id); return m && m.x === fx && m.y === fy ? { ok: true } : { ok: false, reason: 'gone' }; }
        const n = v.npcs.find(q => q.id === intent.id); if (!n) return { ok: false, reason: 'gone' };
        return n.x === fx && n.y === fy ? { ok: true } : { ok: false, reason: 'moved', replan: { x: n.x, y: n.y } };
      },
      feedback,
      blocked, interact: doInteract, onIdle: () => tick(), stepMs: cfg.stepMs,
    });
    drv.current = d;
    goTo.current = async place => {
      const mine = ++trip.current;
      seeking.current = place.kind === 'npc' ? place.id : null;
      for (let legs = 0; legs < 5; legs++) {
        const v = safeView(L.current.p.s); if (!v || blocked()) return;
        const leg = nextLeg(L.current.p.s, v.map.id, place);
        if (!leg || !d.tap(leg.x, leg.y, leg.intent)) { sayRef.current('No way there'); return; }
        await d.idle();
        if (leg.last || trip.current !== mine || safeView(L.current.p.s)?.map.id === v.map.id) return;
        await new Promise(res => setTimeout(res, 0));   // let the new map reach the screen
      }
    };

    // layout: an integer scale for whatever space the layout gives us
    const measure = () => {
      const el = rootRef.current; if (!el) return;
      r.setAvailable(el.clientWidth, el.clientHeight);
    };
    const ro = new ResizeObserver(measure); ro.observe(rootRef.current!); measure();
    window.addEventListener('resize', measure);

    // canvas input
    const cv = stageRef.current!.querySelector('canvas')!;
    const onDown = (e: PointerEvent) => {
      e.preventDefault();
      const pt = r.pickPoint(e.clientX, e.clientY); if (!pt) return;
      if (blocked()) return;
      if (!L.current.p.settings.controls.tapToMove) return;
      // what the tap means: a person's figure, an artwork target (door, stall, bench, sign) or the tile under the finger
      const v = safeView(L.current.p.s); if (!v) return;
      const res = resolveTap({ px: pt.px, py: pt.py, tilePx: r.tilePx, npcs: v.npcs, targetAt: (x, y) => r.targetAt(x, y), markTile: id => { const m = v.map.byId.get(id); return m ? { x: m.x, y: m.y } : null; } });
      trip.current++; seeking.current = null;
      if (res.note) sayRef.current(res.note);   // an entrance the artwork shows but the game does not support yet: say so, and still walk to the front of it
      if (d.tap(res.x, res.y, res.intent)) r.ping(res.x, res.y);
    };
    const stop = (e: Event) => e.preventDefault();
    cv.addEventListener('pointerdown', onDown, { passive: false });
    for (const t of ['touchstart', 'touchmove', 'contextmenu'] as const) cv.addEventListener(t, stop, { passive: false });

    // keyboard
    const pressed: Facing[] = [];
    const onKey = (e: KeyboardEvent) => {
      const tg = e.target as HTMLElement | null;
      if (tg && /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName)) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.defaultPrevented || hasInputHandler()) return;                // already handled elsewhere, or a menu/page owns the pad (the shared key router handles it)
      if (e.type === 'keydown' && !e.repeat && (KEY_B.has(e.key) || KEY_START.has(e.key))) {
        if (L.current.p.paused) return;                                 // a Play-owned page handles its own keys
        if (KEY_START.has(e.key)) { if (!(tg?.tagName === 'BUTTON' && e.key === 'Tab')) { e.preventDefault(); d.cancel(); L.current.p.onStart(); } return; }
        e.preventDefault(); d.cancel();
        if (L.current.panel) setPanel(null); else if (e.key === 'Escape') L.current.p.onStart();
        return;
      }
      const k = KEYS[e.key]; if (!k) return;
      if (blocked()) { if (e.type === 'keyup') { const j = pressed.indexOf(k as Facing); if (j >= 0) pressed.splice(j, 1); d.hold(null); } return; } // leave the keys alone while a panel or event is open
      if (k === 'a') { if (tg?.tagName === 'BUTTON') return; e.preventDefault(); trip.current++; seeking.current = null; if (e.type === 'keydown' && !e.repeat) d.press(); return; }
      e.preventDefault(); trip.current++; seeking.current = null;
      if (e.type === 'keydown') { if (e.repeat) return; const i = pressed.indexOf(k); if (i >= 0) pressed.splice(i, 1); pressed.push(k); }
      else { const i = pressed.indexOf(k); if (i >= 0) pressed.splice(i, 1); }
      d.hold(pressed.length ? pressed[pressed.length - 1] : null);
    };
    window.addEventListener('keydown', onKey); window.addEventListener('keyup', onKey);
    const onBlur = () => { pressed.length = 0; d.hold(null); };     // a key released while the window had no focus would otherwise keep the hero walking
    window.addEventListener('blur', onBlur);

    // autosave when the page is hidden (not on every step)
    const save = () => { try { autosave(L.current.p.s); } catch { /* ignore */ } };
    const onVis = () => { if (document.visibilityState === 'hidden') save(); };
    document.addEventListener('visibilitychange', onVis); window.addEventListener('pagehide', save);

    const unhook = installTestHooks({
      snapshot: () => {
        const c = L.current.p.s; const v = safeView(c); const st = r.stats();
        return JSON.parse(JSON.stringify({
          location: c.location, clock: c.clock, gold: c.gold, pending: !!c.pending, scene: c.pending?.id ?? null, panel: L.current.panel?.kind ?? null,
          spatial: c.sys.spatial ?? null, awakening: c.sys.awakening ?? null, age: Math.floor(c.hero.ageSeasons / 4), flags: c.flags, activity: (c.sys.activity as { e: { x: string }[] } | undefined)?.e.map(e => e.x) ?? [], canvas: { scale: st.scale, cssW: st.cssW, cssH: st.cssH, logicalW: st.logicalW, logicalH: st.logicalH },
          view: v && { map: v.map.id, mapName: v.map.name, width: v.map.width, height: v.map.height, player: v.player, npcs: v.npcs, hour: v.hour, clock: v.clock, locked: v.locked, placeName: v.placeName },
        }));
      },
      step: dir => (blocked() && !s0().pending ? 'paused' : doStep(dir).kind),
      tapTile: async (x, y) => { const ok = d.tap(x, y); await d.idle(); return ok; },
      interact: () => doInteract(),
      perform: (id, params) => L.current.p.perform(id, params),
      apply: effects => L.current.p.act(() => { applyEffects(L.current.p.s, effects as never); }),
      fps: () => r.stats().fps,
      renderStats: () => r.stats(),
      overlay: on => r.setOverlay(on),
      ready: r.ready,
    });

    return () => {
      unhook(); d.destroy(); ro.disconnect(); r.destroy(); rend.current = null; drv.current = null;
      window.removeEventListener('resize', measure); window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', onKey); window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVis); window.removeEventListener('pagehide', save);
    };
  }, []);

  const { walkTo, onWalked, paused } = p;
  useEffect(() => { if (walkTo && !paused) { onWalked?.(); void goTo.current(walkTo); } }, [walkTo, paused, onWalked]);

  // ------------------------------------------------------------ panels
  // a panel whose subject has gone (an NPC walked off at a schedule change, the hero was moved) must not keep the controls shut
  useEffect(() => { if (panel && (s.pending || (panel.kind === 'interact' && safeInteract(s).kind === 'none'))) setPanel(null); });     // an event that starts (even from a purchase) takes over the screen
  const closePanel = () => { setPanel(null); tick(); };
  const safeInteract = safeInteractAt;
  const i = panel?.kind === 'interact' ? safeInteract(s) : null;
  // the only standing text: a small prompt, and only while there is something to act on
  const prompt = (() => {
    if (view.locked || panel || p.paused) return null;
    const h = safeInteract(s);
    switch (h.kind) {
      case 'talk': return `A: talk to ${h.npc.name}`;
      case 'facility': return `A: ${h.facility.label ?? h.facility.name}`;
      case 'sign': return 'A: read the sign';
      case 'look': return 'A: look closer';
      case 'gate': return `A: go to ${find('location', h.to)?.name ?? h.to}`;
      default: return null;
    }
  })();

  const places = !view.locked && !p.paused ? listPlaces(s, view.map.id, knownWithSchool(s, knownPlaces(s.runId))) : [];

  return (
    <div className="world-screen" ref={rootRef}>
      <div className="world-stage" ref={stageRef} />
      {banner && <div key={banner.n} className="world-arrival" aria-live="polite"><b>{banner.text}</b>{banner.sub && <small>{banner.sub}</small>}</div>}
      {prompt && <div className="world-prompt">{prompt}</div>}
      {notice && <div key={notice.n} className="world-notice" role="status" aria-live="polite">{notice.text}</div>}
      <Controls
        settings={p.settings.controls}
        // while a menu or page is open the same on-screen pad drives it (cursor, A, B, Start) instead of the hero
        onHold={dir => { if (dir && routeInput(dir)) return; if (dir) { trip.current++; seeking.current = null; } if (!hasInputHandler() && drv.current) drv.current.hold(dir); else if (!dir) drv.current?.hold(null); }}
        onA={() => { if (routeInput('a')) return; trip.current++; seeking.current = null; drv.current?.press(); }}
        onB={() => { if (routeInput('b')) return; trip.current++; seeking.current = null; drv.current?.cancel(); if (L.current.panel) setPanel(null); }}
        onStart={() => { if (routeInput('start')) return; trip.current++; drv.current?.cancel(); setPanel(null); p.onStart(); }}
      />

      {places.length > 0 && !panel && (
        <button className="world-places" onClick={() => { drv.current?.cancel(); trip.current++; setPanel({ kind: 'places' }); }}>Go to</button>
      )}
      {panel?.kind === 'places' && (
        <PlacesPanel places={places} onCancel={closePanel} onPick={place => { setPanel(null); void goTo.current(place); }} />
      )}
      {i && i.kind !== 'none' && i.kind !== 'gate' && (
        <InteractPanel s={s} inter={i} onClose={closePanel}
          perform={(id, params, keepOpen) => { if (!keepOpen) setPanel(null); p.perform(id, params); }}
          onTalk={npc => { setPanel(null); p.perform('spatial_talk', { npc }); }} />
      )}
      {panel?.kind === 'gate' && (
        <TravelPanel s={s} to={panel.to} onCancel={closePanel} onConfirm={() => { const to = panel.to; setPanel(null); p.perform('travel', { to }); }} />
      )}
    </div>
  );
}
