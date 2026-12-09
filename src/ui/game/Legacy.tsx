/** Meta progression: spend Legacy on unlocks. */
import { useReducer, useState } from 'react';
import { availableUnlocks, buyUnlock } from '../../core';
import { getMeta, persistMeta, nice } from './engine';
import { useToast } from './App';

export default function Legacy({ onBack }: { onBack: () => void }) {
  const meta = getMeta();
  const { toast } = useToast();
  const [, force] = useReducer((x: number) => x + 1, 0);
  const [kind, setKind] = useState('all');
  let list: ReturnType<typeof availableUnlocks> = [];
  try { list = availableUnlocks(meta); } catch (e) { toast((e as Error).message, 'bad'); }
  const kinds = ['all', ...new Set(list.map(u => u.kind))];
  const shown = list.filter(u => kind === 'all' || u.kind === kind)
    .sort((a, b) => Number(meta.unlocks.includes(a.id)) - Number(meta.unlocks.includes(b.id)) || a.cost - b.cost);
  const buy = (id: string) => {
    if (buyUnlock(meta, id)) { persistMeta(); toast('Unlocked.', 'good'); } else toast('Cannot buy that yet.', 'bad');
    force();
  };
  return (
    <div className="screen">
      <div className="create-head">
        <button className="btn small" onClick={onBack}>Back</button>
        <h2 className="grow">Legacy</h2>
        <span className="chip gold-chip">{meta.legacy}</span>
      </div>
      <div className="main stack-s">
        <p className="small muted">Legacy is earned at the end of every life, win or lose. Unlocks carry over to all future lives.</p>
        <div className="seg scroll-x">{kinds.map(k => <button key={k} className={kind === k ? 'on' : ''} onClick={() => setKind(k)}>{nice(k)}</button>)}</div>
        {shown.map(u => {
          const owned = meta.unlocks.includes(u.id);
          return (
            <div key={u.id} className={`card tight ${owned ? 'owned' : ''}`}>
              <div className="row between gap"><b>{u.name}</b><span className="tag cap">{nice(u.kind)}</span></div>
              <span className="small muted">{u.desc}</span>
              <div className="row between gap">
                <span className="small">{owned ? 'Owned' : `${u.cost} Legacy`}{!owned && u.can !== true ? <span className="bad"> · {u.can}</span> : null}</span>
                {!owned && <button className="btn small primary" disabled={u.can !== true} onClick={() => buy(u.id)}>Unlock</button>}
              </div>
            </div>
          );
        })}
        {!shown.length && <p className="muted">No unlocks in content.</p>}
      </div>
    </div>
  );
}
