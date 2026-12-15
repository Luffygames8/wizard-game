/** Panels for the explorable view: talk, facility, sign, gate (travel confirm), wait and the no-map fallback. Reuses Sheet and existing classes. */
import { actionView, find, formatDuration, listActionOptions, type ActionMenuEntry, type RunState } from '../../core';
import type { Interaction } from '../../systems/spatial';
import Sheet from '../game/Sheet';

const entryOk = (e: ActionMenuEntry) => (e.options?.length ? e.options.some(o => o.ok) : e.ok);
const entryWhy = (e: ActionMenuEntry) => (e.options?.length ? e.options.find(o => !o.ok)?.why : e.why);
const cost = (minutes: number) => (minutes <= 0 ? 'no time' : formatDuration(minutes));

function EntryList({ entries, onEntry }: { entries: ActionMenuEntry[]; onEntry: (e: ActionMenuEntry) => void }) {
  if (!entries.length) return <p className="muted world-p">Nothing to do here right now.</p>;
  return (
    <div className="stack-s">
      {entries.map(e => {
        const ok = entryOk(e);
        return (
          <button key={e.id} className={`action-row world-entry ${ok ? '' : 'blocked'}`} onClick={() => onEntry(e)} aria-disabled={!ok}>
            <div className="row between gap"><b>{e.name}{e.options?.length ? '...' : ''}</b><span className="tag">{cost(e.minutes)}</span></div>
            {ok ? (e.desc && <span className="world-p muted">{e.desc}</span>) : <span className="world-p bad">{entryWhy(e)}</span>}
          </button>
        );
      })}
    </div>
  );
}

export function InteractPanel({ inter, onClose, onEntry, onTalk }: {
  inter: Interaction; onClose: () => void; onEntry: (e: ActionMenuEntry) => void; onTalk: (npc: string) => void;
}) {
  if (inter.kind === 'talk') {
    return (
      <Sheet title={inter.npc.name} onClose={onClose}>
        <div className="stack-s">
          <span className="tag cap">{inter.npc.role}</span>
          {inter.bark && <p className="event-text">&ldquo;{inter.bark}&rdquo;</p>}
          <button className="btn primary big" onClick={() => onTalk(inter.npc.id)}>Talk</button>
          {inter.entries.length > 0 && <h3 className="cat-head">Other business</h3>}
          {inter.entries.length > 0 && <EntryList entries={inter.entries} onEntry={onEntry} />}
        </div>
      </Sheet>
    );
  }
  if (inter.kind === 'facility') {
    return (
      <Sheet title={inter.facility.label ?? inter.facility.name} onClose={onClose}>
        <div className="stack-s">
          {inter.facility.label && <span className="tag">{inter.facility.name}</span>}
          <EntryList entries={inter.entries} onEntry={onEntry} />
        </div>
      </Sheet>
    );
  }
  if (inter.kind === 'sign') {
    return (
      <Sheet title="Sign" onClose={onClose}>
        <p className="event-text">{inter.text}</p>
      </Sheet>
    );
  }
  return null;
}

/** "Travel to X?" with the cost and, if the engine refuses, why. Uses the existing `travel` action's view. */
export function TravelPanel({ s, to, onConfirm, onCancel }: { s: RunState; to: string; onConfirm: () => void; onCancel: () => void }) {
  const name = find('location', to)?.name ?? to;
  const v = actionView(s, 'travel', { to });
  return (
    <Sheet title={`Travel to ${name}?`} onClose={onCancel}>
      <div className="stack-s">
        <p className="world-p">The road takes about <b>{cost(v.minutes)}</b>.</p>
        {!v.ok && <p className="world-p bad">{v.why ?? 'You cannot go there now.'}</p>}
        <div className="row gap">
          <button className="btn grow" onClick={onCancel}>Stay</button>
          <button className="btn primary grow" disabled={!v.ok} onClick={onConfirm}>Travel</button>
        </div>
      </div>
    </Sheet>
  );
}

export function WaitPanel({ s, onPick, onClose, inline }: { s: RunState; onPick: (params: unknown) => void; onClose: () => void; inline?: boolean }) {
  let opts: ReturnType<typeof listActionOptions> = [];
  try { opts = listActionOptions(s, 'spatial_wait'); } catch { opts = []; }
  const body = (
      <div className="stack-s">
        <p className="world-p muted">Let time pass. People keep their own hours.</p>
        {opts.map((o, i) => (
          <button key={i} className="choice" disabled={!o.ok} onClick={() => onPick(o.params)}>
            <div className="row between gap"><b>{o.label}</b><span className="tag">{cost(o.minutes)}</span></div>
            {!o.ok && <span className="world-p bad">{o.why}</span>}
          </button>
        ))}
        {!opts.length && <p className="world-p muted">You cannot wait right now.</p>}
      </div>
  );
  return inline ? body : <Sheet title="Wait" onClose={onClose}>{body}</Sheet>;
}

export function NoMapPanel({ place, onActions }: { place: string; onActions: () => void }) {
  return (
    <div className="card world-nomap" role="status">
      <h3>{place} has no map yet</h3>
      <p className="world-p muted">Only Millbrook can be explored on foot so far. Everything here still works from the menus.</p>
      <button className="btn primary big" onClick={onActions}>Open the Actions tab</button>
    </div>
  );
}
