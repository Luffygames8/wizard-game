/** On-screen controls: a D-pad (hold to repeat), an A button and a Wait button. Native non-passive listeners so the page never scrolls or zooms. */
import { useEffect, useRef } from 'react';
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

export default function Controls({ onHold: emit, onA, onWait }: { onHold: (d: Facing | null) => void; onA: () => void; onWait: () => void }) {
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
  return (
    <div className="world-controls" ref={ref}>
      <div className="dpad" role="group" aria-label="Movement">
        <PadButton dir="n" onHold={onHold} /><PadButton dir="w" onHold={onHold} /><PadButton dir="e" onHold={onHold} /><PadButton dir="s" onHold={onHold} />
      </div>
      <div className="act-btns">
        <button className="act-btn act-a" aria-label="Interact (A)" onClick={onA}>A</button>
        <button className="act-btn act-wait" aria-label="Wait" onClick={onWait}>Wait</button>
      </div>
    </div>
  );
}
