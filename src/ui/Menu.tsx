import { useRef, useState } from 'react';
import { useGame, Section } from './common';
import { listSlots, saveSlot, exportSave, importSave, SLOTS } from '../engine/save';
import { retire } from '../engine/adventure';

export function Menu({ slot, setSlot, onQuit, onClose, onLoad }: { slot: number; setSlot: (n: number) => void; onQuit: () => void; onClose: () => void; onLoad: (s: import('../engine/types').GameState) => void }) {
  const { s, act, toast } = useGame();
  const [slots, setSlots] = useState(listSlots());
  const file = useRef<HTMLInputElement>(null);
  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal pad stack" onClick={e => e.stopPropagation()}>
        <div className="row between"><h2>Menu</h2><button className="btn small" onClick={onClose}>Close</button></div>
        <Section title={`Saving to slot ${slot}`}>
          <p className="small muted">The game autosaves after every action. Copy this life into another slot:</p>
          <div className="row wrap gap">{Array.from({ length: SLOTS }, (_, i) => i + 1).map(n => (
            <button key={n} className={`btn tiny ${n === slot ? 'primary' : ''}`} onClick={() => {
              if (slots[n - 1] && n !== slot && !confirm(`Overwrite slot ${n} (${slots[n - 1]!.name})?`)) return;
              saveSlot(n, s); setSlot(n); setSlots(listSlots()); toast(`Saved to slot ${n}`);
            }}>Slot {n}{slots[n - 1] ? `: ${slots[n - 1]!.name}` : ''}</button>))}</div>
        </Section>
        <Section title="Backup">
          <div className="row gap wrap">
            <button className="btn" onClick={() => exportSave(s)}>Export save file</button>
            <button className="btn" onClick={() => file.current?.click()}>Import save file</button>
          </div>
          <input ref={file} type="file" accept=".json,application/json" hidden onChange={async e => {
            const f = e.target.files?.[0]; if (!f) return;
            try { onLoad(await importSave(f)); toast('Save imported'); } catch (x) { toast((x as Error).message); }
          }} />
          <p className="small muted">Seed: {s.seed} · Day {s.day}</p>
        </Section>
        {s.phase === 'adventure' && <button className="btn danger" onClick={() => { if (confirm('Retire and end this life?')) { act(g => retire(g)); onClose(); } }}>Retire (end this life)</button>}
        <button className="btn" onClick={onQuit}>Quit to title</button>
      </div>
    </div>
  );
}
