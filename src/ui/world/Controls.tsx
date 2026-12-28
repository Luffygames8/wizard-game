/** Overlay controls: a D-pad (hold to repeat), A, B and Start, drawn over the world. Native non-passive listeners so the page never scrolls or zooms. */
import type { ControlSettings } from '../settings';
import { useEffect, useRef, type CSSProperties } from 'react';
import type { Facing } from '../../systems/spatial';

const ARROW: Record<Facing, string> = { n: '▲', s: '▼', e: '▶', w: '◀' };
const LABEL: Record<Facing, string> = { n: 'Move up', s: 'Move down', e: 'Move right', w: 'Move left' };

function PadButton({ dir, onHold }: { dir: Facing; onHold: (d: Facing | null, released?: Facing) => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  const cb = useRef(onHold); cb.current = onHold;
  useEffect(() => {
    const el = ref.current!;
    const down = (e: PointerEvent) => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch { /* ignore */ } el.classList.add('down'); cb.current(dir); };
    const up = (e: Event) => { e.preventDefault(); el.classList.remove('down'); cb.current(null, dir); };
    const stop = (e: Event) => e.preventDefault();
    el.addEventListener('pointerdown', down, { passive: false });
    el.addEventListener('pointerup', up, { passive: false });
    el.addEventListener('pointercancel', up, { passive: false });
    el.addEventListener('lostpointercapture', up, { passive: false });
    el.addEventListener('touchstart', stop, { passive: false });
    el.addEventListener('contextmenu', stop);
    return () => {
      el.removeEventListener('pointerdown', down); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
      el.removeEventListener('lostpointercapture', up); el.removeEventListener('touchstart', stop); el.removeEventListener('contextmenu', stop);
    };
  }, [dir]);
  // a keyboard "click" (Space/Enter on the focused button) has detail 0: take one step
  return <button ref={ref} className={`pad-btn pad-${dir}`} aria-label={LABEL[dir]} onClick={e => { if (e.detail === 0) { cb.current(dir); setTimeout(() => cb.current(null), 30); } }}>{ARROW[dir]}</button>;
}

/**
 * A and B act as the finger lands, not when it lifts, and also while another finger holds the D-pad (a browser sends no click for a
 * second finger). A keyboard press on the focused button still arrives as a click with detail 0.
 */
function ActButton({ name, label, onPress }: { name: 'a' | 'b'; label: string; onPress: () => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  const cb = useRef(onPress); cb.current = onPress;
  useEffect(() => {
    const el = ref.current!;
    const down = (e: PointerEvent) => { e.preventDefault(); if (e.button > 0) return; try { el.setPointerCapture(e.pointerId); } catch { /* ignore */ } el.classList.add('down'); cb.current(); };
    const up = () => el.classList.remove('down');
    const stop = (e: Event) => e.preventDefault();
    el.addEventListener('pointerdown', down, { passive: false });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) el.addEventListener(t, up);
    el.addEventListener('touchstart', stop, { passive: false }); el.addEventListener('contextmenu', stop);
    return () => {
      el.removeEventListener('pointerdown', down);
      for (const t of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) el.removeEventListener(t, up);
      el.removeEventListener('touchstart', stop); el.removeEventListener('contextmenu', stop);
    };
  }, []);
  return <button ref={ref} className={`ctl act-btn act-${name}`} aria-label={label} onClick={e => { if (e.detail === 0) cb.current(); }}>{name.toUpperCase()}</button>;
}

export default function Controls({ settings, onHold: emit, onA, onB, onStart }: { settings: ControlSettings; onHold: (d: Facing | null) => void; onA: () => void; onB: () => void; onStart: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  // several fingers may be down at once: releasing one button must not stop a movement another is still holding
  const held = useRef<Facing[]>([]);
  const onHold = (d: Facing | null, released?: Facing) => {
    if (d) held.current = [...held.current.filter(x => x !== d), d];
    else if (released) held.current = held.current.filter(x => x !== released);
    else held.current = [];
    emit(held.current.length ? held.current[held.current.length - 1] : null);
  };
  useEffect(() => {
    const el = ref.current!; const stop = (e: Event) => e.preventDefault();
    el.addEventListener('touchmove', stop, { passive: false }); el.addEventListener('contextmenu', stop);
    return () => { el.removeEventListener('touchmove', stop); el.removeEventListener('contextmenu', stop); };
  }, []);
  const v = settings.visible;
  // the preferences are CSS variables: opacity and size change without touching layout code
  const style = { '--ctl-alpha': String(settings.opacity), '--ctl-scale': String(settings.scale) } as CSSProperties;
  return (
    <div className={`world-controls side-${settings.actionSide}`} ref={ref} style={style}>
      {v.start && <button className="ctl ctl-start" aria-label="Start menu" onClick={onStart}>Start</button>}
      {v.dpad && (
        <div className="ctl dpad" role="group" aria-label="Movement">
          <PadButton dir="n" onHold={onHold} /><PadButton dir="w" onHold={onHold} /><PadButton dir="e" onHold={onHold} /><PadButton dir="s" onHold={onHold} />
        </div>
      )}
      <div className="act-btns">
        {v.b && <ActButton name="b" label="Cancel (B)" onPress={onB} />}
        {v.a && <ActButton name="a" label="Interact (A)" onPress={onA} />}
      </div>
    </div>
  );
}
