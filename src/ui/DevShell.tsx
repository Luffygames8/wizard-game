/**
 * Temporary development shell for the v2 engine: start a run, take actions, resolve events.
 * Phase 5 replaces this with the real mobile UI (v1 art/UI is preserved on the `v1-classic` branch for reuse).
 */
import { useMemo, useReducer, useState } from 'react';
import {
  newRun, listActions, doAction, choiceViews, choose, closeEvent, get, find, seasonName, year, ageYears,
  browserStorage, loadMeta, saveMeta, recordRun, saveRun, type RunState,
} from '../core';
import { boot } from '../core/boot';

const issues = boot();
const store = browserStorage();

export default function DevShell() {
  const [s, setS] = useState<RunState | null>(null);
  const [, force] = useReducer(x => x + 1, 0);
  const [err, setErr] = useState('');
  const meta = useMemo(() => loadMeta(store), []);
  const act = (f: () => void) => { try { f(); setErr(''); } catch (e) { setErr(String((e as Error).message)); } if (s) { if (s.status === 'ended') { recordRun(meta, s); saveMeta(store, meta); } else saveRun(store, 'auto', s); } force(); };

  if (!s) return (
    <div className="dev">
      <h1>Arcane Life v2 — engine preview</h1>
      <p>Content issues: {issues.length}</p>
      {issues.slice(0, 20).map((i, k) => <div key={k} className="dev-issue">{i.type}:{i.id} {i.path} — {i.message}</div>)}
      <p>Legacy: {meta.legacy}</p>
      <button onClick={() => { try { setS(newRun({ mode: 'random' }, meta)); } catch (e) { setErr((e as Error).message); } }}>Random run</button>
      {err && <p className="dev-err">{err}</p>}
    </div>
  );
  const pend = s.pending;
  return (
    <div className="dev">
      <h2>{s.hero.name} — {s.hero.race} {s.hero.class}, age {ageYears(s)}</h2>
      <p>{seasonName(s)} {year(s)} · slot {s.clock.slot}/4 · {find('location', s.location)?.name ?? s.location} · gold {s.gold}</p>
      <p>{Object.entries(s.res).map(([k, r]) => `${k} ${r.cur}/${r.max}`).join(' · ')}</p>
      <p>Calamity: {find('calamity', s.calamity.id)?.name ?? 'none'} · doom {Math.round(s.calamity.doom)}</p>
      {s.status === 'ended' && <div><h3>{s.result?.text}</h3><p>Legacy +{s.result?.legacy.total}</p><button onClick={() => setS(null)}>Back</button></div>}
      {pend && (() => { const ev = get('event', pend.id); return (
        <div className="dev-event"><h3>{ev.title}</h3><p>{ev.text}</p>
          {pend.result ? <><p>{pend.result.text}</p><p>{pend.result.notes.join(', ')}</p><button onClick={() => act(() => closeEvent(s))}>Continue</button></>
            : choiceViews(s).map(c => <button key={c.index} disabled={!c.enabled} onClick={() => act(() => choose(s, c.index))}>{c.badge ? `[${c.badge}] ` : ''}{c.text}{c.odds ? ` (${c.odds.text})` : ''}{c.why ? ` — ${c.why}` : ''}</button>)}
        </div>); })()}
      {!pend && s.status === 'active' && <div className="dev-actions">
        {listActions(s).filter(a => a.ok && a.id !== 'travel').map(a => <button key={a.id} onClick={() => act(() => { const r = doAction(s, a.id); if (!r.ok) throw new Error(r.msg); })}>{a.name}</button>)}
        {Object.keys(find('location', s.location)?.connections ?? {}).filter(id => s.discovered.includes(id)).map(id => <button key={id} onClick={() => act(() => { const r = doAction(s, 'travel', { to: id }); if (!r.ok) throw new Error(r.msg); })}>→ {find('location', id)?.name ?? id}</button>)}
      </div>}
      {err && <p className="dev-err">{err}</p>}
      <div className="dev-log">{s.log.slice(0, 15).map((l, i) => <div key={i}>{l.text}</div>)}</div>
    </div>
  );
}
