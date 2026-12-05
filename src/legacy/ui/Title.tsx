import { useRef, useState } from 'react';
import { listSlots, deleteSlot, importSave, getLastSlot, loadSlot } from '../engine/save';
import type { GameState } from '../engine/types';
import { Scene } from '../art/Scene';

export function Title({ onNew, onLoad }: { onNew: () => void; onLoad: (s: GameState, slot: number) => void }) {
  const [slots, setSlots] = useState(listSlots());
  const [err, setErr] = useState('');
  const file = useRef<HTMLInputElement>(null);
  const last = getLastSlot();
  const lastState = last ? loadSlot(last) : null;
  const freeSlot = () => (slots.findIndex(x => !x) + 1) || 1;
  return (
    <div className="screen title-screen">
      <Scene locId="aurelion" height={220}>
        <div className="title-overlay"><h1>Arcane Life</h1><p>A wizard's life, from cradle to legend</p></div>
      </Scene>
      <div className="pad stack">
        {lastState && lastState.phase !== 'ended' && <button className="btn primary big" onClick={() => onLoad(lastState, last!)}>Continue: {lastState.player.name}</button>}
        <button className="btn big" onClick={onNew}>New Life</button>
        <h3>Saved lives</h3>
        {slots.map((m, i) => (
          <div key={i} className="slot">
            {m ? <>
              <button className="slot-main" onClick={() => { const s = loadSlot(i + 1); if (s) onLoad(s, i + 1); }}>
                <b>Slot {i + 1}: {m.name}</b><span className="small muted">{m.desc}</span><span className="small muted">{new Date(m.savedAt).toLocaleString()}</span>
              </button>
              <button className="btn danger small" onClick={() => { if (confirm(`Delete ${m.name}?`)) { deleteSlot(i + 1); setSlots(listSlots()); } }}>Delete</button>
            </> : <span className="muted small pad-s">Slot {i + 1}: empty</span>}
          </div>
        ))}
        <button className="btn" onClick={() => file.current?.click()}>Import save file…</button>
        <input ref={file} type="file" accept=".json,application/json" hidden onChange={async e => {
          const f = e.target.files?.[0]; if (!f) return;
          try { const s = await importSave(f); onLoad(s, freeSlot()); } catch (x) { setErr((x as Error).message); }
          e.target.value = '';
        }} />
        {err && <p className="error">{err}</p>}
        <p className="small muted center">Progress saves automatically. Add this page to your home screen to play offline.</p>
      </div>
    </div>
  );
}
