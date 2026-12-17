import { continueSummary, getMeta, hasContinue, nameOf, bootIssues } from './engine';

export default function Title({ onNew, onContinue, onLegacy }: { onNew: () => void; onContinue: () => void; onLegacy: () => void }) {
  const meta = getMeta();
  const can = hasContinue();
  const sum = continueSummary();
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
        <a className="small muted center" href="#dev">Developer shell</a>
      </div>
    </div>
  );
}
