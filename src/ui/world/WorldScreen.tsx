/**
 * The explorable view: canvas, HUD, controls and panels. RunState stays the only authority: this component calls the spatial
 * API (step / face / interact / planTap) and the engine through the `perform` / `act` handed down from Play. The canvas is
 * created once; React never re-renders per frame.
 */
import { useEffect, useReducer, useRef, useState } from 'react';
import { find, type ActionMenuEntry, type RunState } from '../../core';
import { face, interact, planTap, step, worldView, type Facing, type StepResult, type WorldView } from '../../systems/spatial';
import { autosave } from '../game/engine';
import { useToast } from '../game/App';
import { CanvasRenderer } from './canvasRenderer';
import { configFromSearch } from './config';
import Controls from './Controls';
import { MoveDriver } from './driver';
import { livePanel, safeInteractAt, type Panel } from './panelState';
import { InteractPanel, NoMapPanel, TravelPanel, WaitPanel } from './Panels';
import { installTestHooks } from './testHooks';

export interface WorldProps {
  s: RunState;
  perform: (id: string, params?: unknown) => void;
  /** Play's own handler: opens its Picker for entries with options, else performs the action */
  onAction: (a: ActionMenuEntry) => void;
  act: (f: () => void) => void;
  /** a picker, sheet or menu owned by Play is open */
  paused: boolean;
  onShowActions: () => void;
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
  const L = useRef({ p, panel, toast });
  L.current = { p, panel, toast };
  const setPanel = (x: Panel) => { L.current.panel = x; setPanelState(x); };

  // keep the renderer's view in step with RunState after any re-render (an action may have moved time or NPCs)
  useEffect(() => { rend.current?.setView(view); });

  useEffect(() => {
    const cfg = { ...configFromSearch(location.search), reducedMotion: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false };
    const r = new CanvasRenderer(cfg); r.mount(stageRef.current!); rend.current = r;
    r.setView(safeView(L.current.p.s));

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
      if (i.kind === 'none') { L.current.toast('Nothing to interact with here.', 'info'); return 'none'; }
      setPanel(i.kind === 'gate' ? { kind: 'gate', to: i.to } : { kind: 'interact' });
      return i.kind;
    };
    const d = new MoveDriver({
      step: doStep, plan: (x, y) => planTap(L.current.p.s, x, y), face: dir => { face(L.current.p.s, dir); r.setView(safeView(L.current.p.s)); },
      blocked, interact: doInteract, onIdle: () => tick(), stepMs: cfg.stepMs,
    });
    drv.current = d;

    // layout: an integer scale for whatever space the layout gives us
    const measure = () => {
      const el = rootRef.current; if (!el) return;
      const rc = r.getConfig();
      r.setAvailable(el.clientWidth, Math.max(120, el.clientHeight - rc.reservedBelowCss));
    };
    const ro = new ResizeObserver(measure); ro.observe(rootRef.current!); measure();
    window.addEventListener('resize', measure);

    // canvas input
    const cv = stageRef.current!.querySelector('canvas')!;
    const onDown = (e: PointerEvent) => {
      e.preventDefault();
      const t = r.pickTile(e.clientX, e.clientY); if (!t) return;
      if (blocked()) return;
      r.ping(t.x, t.y);
      if (!d.tap(t.x, t.y)) L.current.toast('You cannot get there.', 'info');
    };
    const stop = (e: Event) => e.preventDefault();
    cv.addEventListener('pointerdown', onDown, { passive: false });
    for (const t of ['touchstart', 'touchmove', 'contextmenu'] as const) cv.addEventListener(t, stop, { passive: false });

    // keyboard
    const pressed: Facing[] = [];
    const onKey = (e: KeyboardEvent) => {
      const tg = e.target as HTMLElement | null;
      if (tg && /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName)) return;
      const k = KEYS[e.key]; if (!k || e.ctrlKey || e.metaKey || e.altKey) return;
      if (blocked()) { if (e.type === 'keyup') { const j = pressed.indexOf(k as Facing); if (j >= 0) pressed.splice(j, 1); d.hold(null); } return; } // leave the keys alone while a panel or event is open
      if (k === 'a') { if (tg?.tagName === 'BUTTON') return; e.preventDefault(); if (e.type === 'keydown' && !e.repeat) d.press(); return; }
      e.preventDefault();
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
          location: c.location, clock: c.clock, gold: c.gold, pending: !!c.pending, panel: L.current.panel?.kind ?? null,
          spatial: c.sys.spatial ?? null, canvas: { scale: st.scale, cssW: st.cssW, cssH: st.cssH },
          view: v && { map: v.map.id, mapName: v.map.name, width: v.map.width, height: v.map.height, player: v.player, npcs: v.npcs, hour: v.hour, clock: v.clock, locked: v.locked, placeName: v.placeName },
        }));
      },
      step: dir => doStep(dir).kind,
      tapTile: async (x, y) => { const ok = d.tap(x, y); await d.idle(); return ok; },
      interact: () => doInteract(),
      fps: () => r.stats().fps,
      renderStats: () => r.stats(),
      ready: r.ready,
    });

    return () => {
      unhook(); d.destroy(); ro.disconnect(); r.destroy(); rend.current = null; drv.current = null;
      window.removeEventListener('resize', measure); window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', onKey); window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVis); window.removeEventListener('pagehide', save);
    };
  }, []);

  // ------------------------------------------------------------ panels
  // a panel whose subject has gone (an NPC walked off at a schedule change, the hero was moved) must not keep the controls shut
  useEffect(() => { if (panel?.kind === 'interact' && safeInteract(s).kind === 'none') setPanel(null); });
  const closePanel = () => { setPanel(null); tick(); };
  const safeInteract = safeInteractAt;
  const i = panel?.kind === 'interact' ? safeInteract(s) : null;
  const hint = (() => {
    if (view.locked) return 'Finish what is happening first.';
    const h = safeInteract(s);
    switch (h.kind) {
      case 'talk': return `A: talk to ${h.npc.name}`;
      case 'facility': return `A: ${h.facility.label ?? h.facility.name}`;
      case 'sign': return 'A: read the sign';
      case 'gate': return `A: travel to ${find('location', h.to)?.name ?? h.to}`;
      default: return 'Tap to walk. A interacts.';
    }
  })();
  const mapName = view.map.name !== view.placeName ? `${view.placeName}: ${view.map.name}` : view.placeName;

  return (
    <div className="world-screen" ref={rootRef}>
      <div className="world-stage" ref={stageRef} />
      <div className="world-hud" aria-live="polite">
        <b className="world-place">{mapName}</b>
        <span className="world-clock" aria-label={`time ${view.clock}`}>{view.clock}</span>
        <span className="world-hint">{hint}</span>
      </div>
      <ul className="world-log">{s.log.slice(0, 3).map((l, n) => <li key={n}>{l.text}</li>)}</ul>
      <Controls
        onHold={dir => { if (drv.current) drv.current.hold(dir); }}
        onA={() => drv.current?.press()}
        onWait={() => { if (!p.paused && !panel && !s.pending && !view.locked) setPanel({ kind: 'wait' }); }}
      />

      {i && i.kind !== 'none' && i.kind !== 'gate' && (
        <InteractPanel inter={i} onClose={closePanel}
          onEntry={e => { if (!e.ok && !e.options?.some(o => o.ok)) { toast(e.why ?? 'Not available', 'bad'); return; } setPanel(null); p.onAction(e.options?.length ? { ...e, ok: true, why: undefined } : e); }}
          onTalk={npc => { setPanel(null); p.perform('spatial_talk', { npc }); }} />
      )}
      {panel?.kind === 'gate' && (
        <TravelPanel s={s} to={panel.to} onCancel={closePanel} onConfirm={() => { const to = panel.to; setPanel(null); p.perform('travel', { to }); }} />
      )}
      {panel?.kind === 'wait' && <WaitPanel s={s} onClose={closePanel} onPick={params => { setPanel(null); p.perform('spatial_wait', params); }} />}
    </div>
  );
}
