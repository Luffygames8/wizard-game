import { useEffect, useMemo, useState } from 'react';
import type { RunState } from '../../core';
import { autoHoldsLife, continueSummary, getMeta, hasContinue, nameOf, bootIssues } from './engine';
import { useStorageHealth } from './useStorageHealth';
import { PageFrame, RpgButton } from '../rpg/components';
import { SavesPanel } from '../rpg/SavesPanel';
import { installKeyRouting } from '../rpg/input';
import { lastOpeningSeed } from './openingSeed';

/** The two development entries (the plain placeholder Millbrook and the test-kit bag) are offered only with ?kit=1 in the address. Everyone else sees one button: Explore Millbrook. */
const DEV_KIT = (typeof location !== 'undefined' && new URLSearchParams(location.search).get('kit') === '1');
/** The P1 opening test entry: shown with ?opening=1, or in a build made with VITE_OPENING_TEST=1 (the private test artifact). Everyone else never sees it. */
const OPENING_ENTRY = (typeof location !== 'undefined' && new URLSearchParams(location.search).get('opening') === '1') || import.meta.env.VITE_OPENING_TEST === '1';

export default function Title({ onNew, onContinue, onLegacy, onPrototype, onPrototypeKit, onArtTest, onOpening, onOpeningReplay, onLoadRun }: { onNew: () => void; onContinue: () => void; onLegacy: () => void; onPrototype: () => void; onPrototypeKit: () => void; onArtTest: () => void; onOpening: () => void; onOpeningReplay: () => void; onLoadRun: (run: RunState) => void }) {
  const meta = getMeta();
  const health = useStorageHealth();
  const [saves, setSaves] = useState(false);
  // reading a slot parses its save, so do it once per visit to this screen rather than on every render
  const { can, sum, autoFull } = useMemo(() => ({ can: hasContinue(), sum: continueSummary(), autoFull: autoHoldsLife() }), [saves]); // eslint-disable-line react-hooks/exhaustive-deps   // starting a new life replaces the autosave, so only that needs a second tap
  useEffect(() => saves ? installKeyRouting() : undefined, [saves]);
  // replacing a saved life needs a second tap (window.confirm is ignored in sandboxed viewers, so it is done on the page)
  const [armedWhich, setArmed] = useState<null | 'plain' | 'kit' | 'new' | 'art' | 'opening' | 'openingReplay'>(null);
  const armed = armedWhich !== null;
  useEffect(() => { if (!armed) return; const t = setTimeout(() => setArmed(null), 6000); return () => clearTimeout(t); }, [armed]);
  if (saves) return <PageFrame title="Saved lives" icon="save" onBack={() => setSaves(false)}><SavesPanel onLoad={run => onLoadRun(run)} /></PageFrame>;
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
            <span className="btn-sub">{sum.name}, {sum.race} {sum.className}, age {sum.ageYears}</span>
          </button>
        )}
        <button className={`btn big ${can ? '' : 'primary'}${armedWhich === 'new' ? ' armed' : ''}`} onClick={() => { if (autoFull && armedWhich !== 'new') { setArmed('new'); return; } onNew(); }}>{armedWhich === 'new' ? 'Tap again to replace your autosave' : 'New life'}{armedWhich === 'new' && <span className="btn-sub">The life in your Autosave slot will be overwritten. Lives in Slots 1 to 3 are safe.</span>}</button>
        <button className="btn" onClick={() => setSaves(true)}>Saved lives</button>
        <button className="btn" onClick={onLegacy}>Legacy and unlocks <span className="tag gold-tag">{meta.legacy} Legacy</span></button>
        <div className="card small muted">
          <div>Lives lived: {meta.stats.runs ?? 0} · Victories: {meta.stats.wins ?? 0} · Lifetime Legacy: {meta.totalLegacy}</div>
          {meta.runs.slice(0, 3).map(r => (
            <div key={r.runId}>{r.name}, {nameOf('race', r.race)} {nameOf('class', r.class)}: {r.outcome === 'win' ? `won (${nameOf('winPath', r.path)})` : `died at ${r.ageYears} (${r.cause})`}</div>
          ))}
          {bootIssues.length > 0 && <div className="bad">Content warnings: {bootIssues.length}</div>}
        </div>
        <button className={`btn proto-btn${armedWhich === 'art' ? ' armed' : ''}`} onClick={() => { if (autoFull && armedWhich !== 'art') { setArmed('art'); return; } onArtTest(); }}>{armedWhich === 'art' ? 'Tap again to replace your autosave' : 'Explore Millbrook'}<span className="btn-sub">{armedWhich === 'art' ? 'Your Autosave slot will be overwritten.' : 'Prototype: walk the pixel-art mill quarter (inn, market stall, river, bridge). Starts a new quick life.'}</span></button>
        {OPENING_ENTRY && <button className={`btn proto-btn${armedWhich === 'opening' ? ' armed' : ''}`} onClick={() => { if (autoFull && armedWhich !== 'opening') { setArmed('opening'); return; } onOpening(); }}>{armedWhich === 'opening' ? 'Tap again: replaces your saved life' : 'TEST: NEW character, last evening of the year (age 10)'}</button>}
        {OPENING_ENTRY && lastOpeningSeed() !== null && <button className={`btn proto-btn${armedWhich === 'openingReplay' ? ' armed' : ''}`} onClick={() => { if (autoFull && armedWhich !== 'openingReplay') { setArmed('openingReplay'); return; } onOpeningReplay(); }}>{armedWhich === 'openingReplay' ? 'Tap again: replaces your saved life' : `TEST: REPLAY the same character (seed ${lastOpeningSeed()})`}</button>}
        {DEV_KIT && <button className={`btn proto-btn${armed ? ' armed' : ''}`} onClick={() => { if (autoFull && armedWhich !== 'plain') { setArmed('plain'); return; } onPrototype(); }}>{armedWhich === 'plain' ? 'Tap again to replace your autosave' : 'Spatial prototype (Millbrook)'}<span className="btn-sub">{armedWhich === 'plain' ? 'Your Autosave slot will be overwritten.' : autoFull ? 'Technical prototype: walk around a mapped town. Starts a new quick life (asks before replacing your autosave).' : 'Technical prototype: walk around a mapped town. Starts a new quick life.'}</span></button>}
        {DEV_KIT && <button className={`btn proto-btn${armedWhich === 'art' ? ' armed' : ''}`} onClick={() => { if (autoFull && armedWhich !== 'art') { setArmed('art'); return; } onArtTest(); }}>{armedWhich === 'art' ? 'Tap again to replace your autosave' : 'Art integration test (Millbrook mill quarter)'}<span className="btn-sub">{armedWhich === 'art' ? 'Your Autosave slot will be overwritten.' : 'Evaluation build: the processed artwork inside the real game (terrain, a watermill, an inn, trees, props and an animated hero). Starts a new quick life.'}</span></button>}
        {DEV_KIT && <button className={`btn proto-btn${armedWhich === 'kit' ? ' armed' : ''}`} onClick={() => { if (autoFull && armedWhich !== 'kit') { setArmed('kit'); return; } onPrototypeKit(); }}>{armedWhich === 'kit' ? 'Tap again to replace your autosave' : 'Prototype with test kit (dev)'}<span className="btn-sub">{armedWhich === 'kit' ? 'Your Autosave slot will be overwritten.' : 'Development testing only: the same quick life with a representative bag (gear, consumables, materials, tomes, key and one-of-a-kind items). Normal lives are unaffected.'}</span></button>}
        <div className={`small center ${health === 'ok' ? 'muted' : 'bad'}`} data-testid="save-state">Saves: {health === 'ok' ? 'kept in this browser' : health === 'unavailable' ? 'TEMPORARY (this page blocks storage; progress is lost on reload)' : 'NOT WORKING (the browser is refusing to save; new progress may be lost on reload)'}</div>
        <a className="small muted center" href="#dev">Developer shell</a>
      </div>
    </div>
  );
}
