/** Meta progression (Phase 12): unlocks with their discovery states, achievements, and the Chronicle of past lives. */
import { useReducer, useState } from 'react';
import { all, availableUnlocks, buyUnlock, achievementProgress, achievementView, type UnlockState } from '../../core';
import { getMeta, persistMeta, nice } from './engine';
import { useToast } from './App';

export default function Legacy({ onBack }: { onBack: () => void }) {
  const meta = getMeta();
  const { toast } = useToast();
  const [, force] = useReducer((x: number) => x + 1, 0);
  const [kind, setKind] = useState('all');
  const [tab, setTab] = useState<'unlocks' | 'achievements' | 'chronicle'>('unlocks');
  let list: ReturnType<typeof availableUnlocks> = [];
  try { list = availableUnlocks(meta); } catch (e) { toast((e as Error).message, 'bad'); }
  const kinds = ['all', ...new Set(list.map(u => u.kind))];
  const shown = list.filter(u => kind === 'all' || u.kind === kind)
    .sort((a, b) => Number(meta.unlocks.includes(a.id)) - Number(meta.unlocks.includes(b.id)) || a.cost - b.cost);
  const buy = (id: string) => {
    if (buyUnlock(meta, id)) { if (persistMeta()) toast('Unlocked.', 'good'); else toast('Unlocked for now, but not saved: it is lost when this page closes.', 'bad'); } else toast('Cannot buy that yet.', 'bad');
    force();
  };
  return (
    <div className="screen rpg rpg-front">
      <div className="create-head">
        <button className="btn small" onClick={onBack}>Back</button>
        <h2 className="grow">Legacy</h2>
        <span className="chip gold-chip">{meta.legacy}</span>
      </div>
      <div className="main stack-s">
        <div className="seg">{(['unlocks', 'achievements', 'chronicle'] as const).map(k => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{k[0].toUpperCase() + k.slice(1)}</button>)}</div>
        {tab === 'achievements' && <Achievements />}
        {tab === 'chronicle' && <Chronicle />}
        {tab === 'unlocks' && <>
        <p className="small muted">Most unlocks are discovered by what your characters do. Once discovered, Legacy (earned at the end of every life) is the last step. Unlocks carry over to all future lives.</p>
        <div className="seg scroll-x">{kinds.map(k => <button key={k} className={kind === k ? 'on' : ''} onClick={() => setKind(k)}>{nice(k.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase())}</button>)}</div>
        {shown.map(u => {
          const owned = meta.unlocks.includes(u.id);
          if (u.state === 'hidden') return (
            <div key={u.id} className="card tight"><div className="row between gap"><b>Undiscovered</b><span className="tag cap">{nice(u.kind)}</span></div>
              <span className="small muted">Something a future life could find. It cannot be bought until it is discovered.</span></div>
          );
          return (
            <div key={u.id} className={`card tight ${owned ? 'owned' : ''}`}>
              <div className="row between gap"><b>{u.name}</b><span className="tag cap">{nice(u.kind)}</span></div>
              <span className="small muted">{u.desc}</span>
              <div className="row between gap">
                <span className="small">{owned ? 'Owned' : `${STATE_TEXT[u.state]} · ${u.cost} Legacy`}{!owned && u.can !== true ? <span className="bad"> · {u.can}</span> : null}</span>
                {!owned && <button className="btn small primary" disabled={u.can !== true} onClick={() => buy(u.id)}>Unlock</button>}
              </div>
            </div>
          );
        })}
        {!shown.length && <p className="muted">No unlocks in content.</p>}
        </>}
      </div>
    </div>
  );
}

const STATE_TEXT: Record<UnlockState, string> = { hidden: 'Undiscovered', discovered: 'Discovered', prerequisites: 'Prerequisites incomplete', available: 'Available', completed: 'Owned' };

function Achievements() {
  const meta = getMeta();
  const list = all('achievement');
  const chains = all('discoveryChain');
  return (
    <div className="stack-s">
      <p className="small muted">{Object.keys(meta.achievements ?? {}).length} of {list.length} achievements earned.</p>
      {list.map(a => {
        const v = achievementView(meta, a.id)!; const done = v.earned;
        const p = a.hidden && !done ? undefined : achievementProgress(meta, a.id);
        return (
          <div key={a.id} className={`card tight ${done ? 'owned' : ''}`}>
            <div className="row between gap"><b>{v.name}</b>{done && <span className="tag">Earned</span>}</div>
            <span className="small muted">{v.desc}</span>
            {p && !done && <span className="small">{p.have} / {p.target}</span>}
          </div>
        );
      })}
      <h3>Discoveries across lives</h3>
      {chains.map(c => {
        const n = meta.chains?.[c.id] ?? 0;
        return (
          <div key={c.id} className="card tight">
            <div className="row between gap"><b>{n ? c.name : '???'}</b><span className="tag">{n} / {c.steps.length}</span></div>
            <span className="small muted">{n ? c.desc : 'Begun by something a life does. Each life can take it one step further.'}</span>
            {c.steps.slice(0, n).map(st => <span key={st.id} className="small">· {st.name}: {st.text}</span>)}
          </div>
        );
      })}
    </div>
  );
}

function Chronicle() {
  const meta = getMeta();
  if (!meta.chronicle?.length) return <p className="muted">No lives are written here yet.</p>;
  return (
    <div className="stack-s">
      {meta.chronicle.map(e => (
        <div key={e.runId} className="card tight">
          <div className="row between gap"><b>{e.name}</b><span className={`tag ${e.outcome === 'win' ? 'gold-chip' : ''}`}>{e.outcome === 'win' ? 'Legend' : 'Died'}</span></div>
          <span className="small">{nice(e.race)} {nice(e.class || 'child')} · ended at age {e.ageYears}{e.year ? ` in the year ${e.year}` : ''}{e.cause ? ` (${e.cause})` : ''} · {e.legacy} Legacy</span>
          {e.successorOf && <span className="small muted">Successor of {e.successorOf}</span>}
          {e.founded && <span className="small muted">Founded {e.founded}</span>}
          {e.deeds.map(d => <span key={d} className="small">· {d}</span>)}
          {e.opened.map(d => <span key={d} className="small gold-text">· {d}</span>)}
        </div>
      ))}
    </div>
  );
}
