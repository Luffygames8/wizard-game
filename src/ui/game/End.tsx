/** End of a life: cause, age, itemized Legacy, credited to meta exactly once. */
import { useMemo } from 'react';
import { find, type RunState } from '../../core';
import { finishLife, getMeta, nameOf } from './engine';

const PART_NAMES: Record<string, string> = {
  years: 'Years lived', discoveries: 'Places discovered', fame: 'Fame', depth: 'Mastery and depths', chains: 'Storylines finished',
  deeds: 'Deeds and feats', calamity: 'Calamity endured', victory: 'Victory', multiplier: 'Bonus (ascension, random life)',
};

export default function End({ run: s, onDone, onLegacy }: { run: RunState; onDone: () => void; onLegacy: () => void }) {
  const awarded = useMemo(() => finishLife(s), [s]);
  const r = s.result;
  const meta = getMeta();
  return (
    <div className="screen">
      <div className="pad stack">
        <div className={`end-banner ${r?.kind === 'win' ? 'win' : 'loss'}`}>
          <h1>{r?.kind === 'win' ? 'A legend is made' : 'A life ends'}</h1>
          <p className="event-text">{r?.text}</p>
        </div>
        <div className="card small">
          <div><b>{s.hero.name}</b>, {nameOf('race', s.hero.race)} {nameOf('class', s.hero.class)}</div>
          <div>Age {r?.ageYears ?? Math.floor(s.hero.ageSeasons / 4)} · {s.clock.turn} seasons lived · {s.gold} gold</div>
          {r?.kind === 'win' ? <div>Path: {find('winPath', r.path)?.name ?? r.path}</div> : <div>Cause: {r?.cause}</div>}
        </div>
        <div className="card">
          <h3>Legacy</h3>
          {Object.entries(r?.legacy.parts ?? {}).filter(([, v]) => v).map(([k, v]) => (
            <div key={k} className="row between small"><span>{PART_NAMES[k] ?? k}</span><b>{v > 0 ? `+${v}` : v}</b></div>
          ))}
          <div className="row between"><b>Total</b><b className="gold-text">{r?.legacy.total ?? 0}</b></div>
          <p className="small muted">{awarded ? `Added to your Legacy. You now have ${meta.legacy} to spend.` : 'Already recorded.'}</p>
        </div>
        <button className="btn primary big" onClick={onLegacy}>Spend Legacy</button>
        <button className="btn" onClick={onDone}>Back to title</button>
      </div>
    </div>
  );
}
