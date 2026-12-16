import { useEffect, useState } from 'react';
import { continueSummary, getMeta, hasContinue, nameOf, bootIssues, storagePersistent } from './engine';

/** The development test kit is offered only in development builds, the prototype artifact (VITE_DEV_KIT=1) or with ?kit=1 in the address. */
const DEV_KIT = (import.meta.env.DEV || import.meta.env.VITE_DEV_KIT === '1' || (typeof location !== 'undefined' && new URLSearchParams(location.search).get('kit') === '1'));

export default function Title({ onNew, onContinue, onLegacy, onPrototype, onPrototypeKit }: { onNew: () => void; onContinue: () => void; onLegacy: () => void; onPrototype: () => void; onPrototypeKit: () => void }) {
  const meta = getMeta();
  const can = hasContinue();
  const sum = continueSummary();
  // replacing a saved life needs a second tap (window.confirm is ignored in sandboxed viewers, so it is done on the page)
  const [armedWhich, setArmed] = useState<null | 'plain' | 'kit'>(null);
  const armed = armedWhich !== null;
  useEffect(() => { if (!armed) return; const t = setTimeout(() => setArmed(null), 6000); return () => clearTimeout(t); }, [armed]);
  return (
    <div className="screen title-screen">
      <div className="title-hero">
        <div className="title-sigil" aria-hidden="true" />
        <h1>Arcane Life</h1>
        <p className="muted">A life of magic, steel and consequence</p>
      </div>
      <div className="pad stack">
        {can && sum && (
          <button className="btn primary big" onClick={onContinue}>
            Continue
            <span className="btn-sub">{sum.name}, {nameOf('race', sum.race)} {nameOf('class', sum.class)}, age {sum.ageYears}</span>
          </button>
        )}
        <button className={`btn big ${can ? '' : 'primary'}`} onClick={onNew}>New life</button>
        <button className="btn" onClick={onLegacy}>Legacy and unlocks <span className="tag gold-tag">{meta.legacy} Legacy</span></button>
        <div className="card small muted">
          <div>Lives lived: {meta.stats.runs ?? 0} · Victories: {meta.stats.wins ?? 0} · Lifetime Legacy: {meta.totalLegacy}</div>
          {meta.runs.slice(0, 3).map(r => (
            <div key={r.runId}>{r.name}, {nameOf('race', r.race)} {nameOf('class', r.class)}: {r.outcome === 'win' ? `won (${nameOf('winPath', r.path)})` : `died at ${r.ageYears} (${r.cause})`}</div>
          ))}
          {bootIssues.length > 0 && <div className="bad">Content warnings: {bootIssues.length}</div>}
        </div>
        <button className={`btn proto-btn${armed ? ' armed' : ''}`} onClick={() => { if (can && armedWhich !== 'plain') { setArmed('plain'); return; } onPrototype(); }}>{armedWhich === 'plain' ? 'Tap again to replace your saved life' : 'Spatial prototype (Millbrook)'}<span className="btn-sub">{armedWhich === 'plain' ? 'Your Continue save will be overwritten.' : can ? 'Technical prototype: walk around a mapped town. Starts a new quick life (asks before replacing your Continue save).' : 'Technical prototype: walk around a mapped town. Starts a new quick life.'}</span></button>
        {DEV_KIT && <button className={`btn proto-btn${armedWhich === 'kit' ? ' armed' : ''}`} onClick={() => { if (can && armedWhich !== 'kit') { setArmed('kit'); return; } onPrototypeKit(); }}>{armedWhich === 'kit' ? 'Tap again to replace your saved life' : 'Prototype with test kit (dev)'}<span className="btn-sub">{armedWhich === 'kit' ? 'Your Continue save will be overwritten.' : 'Development testing only: the same quick life with a representative bag (gear, consumables, materials, tomes, key and one-of-a-kind items). Normal lives are unaffected.'}</span></button>}
        <div className={`small center ${storagePersistent ? 'muted' : 'bad'}`}>Saves: {storagePersistent ? 'kept in this browser' : 'TEMPORARY (this page blocks storage; progress is lost on reload)'}</div>
        <a className="small muted center" href="#dev">Developer shell</a>
      </div>
    </div>
  );
}
