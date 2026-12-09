/** Event card: core events (s.pending), dungeon rooms (roomView) and the end-of-delve report. */
import { get, find, choiceViews, type RunState, type ChoiceView } from '../../core';
import { roomView, ds, type RoomChoiceView } from '../../systems/dungeons';
import { costText } from './engine';

type Odds = NonNullable<ChoiceView['odds']>;
function OddsTag({ o }: { o?: Odds }) {
  if (!o) return null;
  const word = o.mode === 'exact' ? o.text : o.band;
  const cls = o.pSuccess >= 0.7 ? 'odds-good' : o.pSuccess >= 0.45 ? 'odds-mid' : 'odds-bad';
  return <span className={`tag ${cls}`}>{word}</span>;
}
const TIER_WORD: Record<string, string> = { crit: 'Triumph', success: 'Success', partial: 'Partial success', fail: 'Failure' };

function Result({ r, onContinue }: { r: { text: string; notes: string[]; tone: string; tier?: string }; onContinue: () => void }) {
  return (
    <div className="stack-s">
      {r.tier && <div className={`tier tier-${r.tier}`}>{TIER_WORD[r.tier] ?? r.tier}</div>}
      <div className={`result ${r.tone}`}>{r.text}</div>
      {r.notes.length > 0 && <ul className="notes">{r.notes.map((n, i) => <li key={i}>{n}</li>)}</ul>}
      <button className="btn primary big" onClick={onContinue}>Continue</button>
    </div>
  );
}

function ChoiceList({ choices, onPick }: { choices: (ChoiceView | RoomChoiceView)[]; onPick: (key: number | string) => void }) {
  return (
    <div className="stack-s">
      {choices.map(c => {
        const key = 'key' in c ? c.key : c.index;
        const cost = costText(c.cost);
        return (
          <button key={String(key)} className={`choice ${c.enabled ? '' : 'disabled'}`} disabled={!c.enabled} onClick={() => onPick(key)}>
            <div className="row gap wrap">
              {c.badge && <span className="tag badge">{c.badge}</span>}
              <span className="grow">{c.text}</span>
              <OddsTag o={c.odds} />
            </div>
            {(cost || c.why || c.hint) && (
              <div className="small muted">
                {cost && <span>Cost: {cost}. </span>}
                {c.why ? <span className="bad">{c.why}</span> : c.hint && <span>{c.hint}</span>}
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Returns null when there is nothing to show. */
export default function EventModal({ s, onChoose, onClose, onRoom, onRoomClose, onReport }: {
  s: RunState;
  onChoose: (index: number) => void; onClose: () => void;
  onRoom: (key: number | string) => void; onRoomClose: () => void; onReport: () => void;
}) {
  if (s.status !== 'active') return null;
  if (s.pending) {
    const ev = get('event', s.pending.id);
    const npc = s.pending.npc ? s.npcs[s.pending.npc] : undefined;
    const r = s.pending.result;
    return (
      <div className="modal-back">
        <div className="modal event" role="dialog" aria-modal="true">
          <div className="event-head">
            <span className="tag cap">{ev.kind}</span>
            <h2>{ev.title}</h2>
            {npc && <div className="small muted">With {npc.name}, {npc.role}{s.relations[npc.id] ? ` (${s.relations[npc.id].value >= 0 ? '+' : ''}${s.relations[npc.id].value})` : ''}</div>}
          </div>
          <div className="pad stack">
            <p className="event-text">{ev.text}</p>
            {r ? <Result r={r} onContinue={onClose} /> : (() => {
              const cs = choiceViews(s);
              return cs.length ? <ChoiceList choices={cs} onPick={k => onChoose(k as number)} /> : <button className="btn primary" onClick={onClose}>Continue</button>;
            })()}
          </div>
        </div>
      </div>
    );
  }
  const room = s.sys.dungeons ? roomView(s) : undefined;
  if (room) {
    const d = ds(s).delve;
    return (
      <div className="modal-back">
        <div className="modal event" role="dialog" aria-modal="true">
          <div className="event-head">
            <span className="tag cap">{room.kind}</span>
            <h2>{room.title}</h2>
            <div className="small muted">{find('dungeon', d?.dungeon)?.name} · floor {room.floor}/{room.floors}{room.enemy ? ` · ${room.enemy.name} (level ${room.enemy.level})` : ''}</div>
          </div>
          <div className="pad stack">
            <p className="event-text">{room.text}</p>
            {room.upkeep.length > 0 && <p className="small muted">{room.upkeep.join(', ')}</p>}
            {room.requirement && <p className="small">Needs: {room.requirement.label}</p>}
            {room.result ? <Result r={room.result} onContinue={onRoomClose} /> : <ChoiceList choices={room.choices} onPick={onRoom} />}
          </div>
        </div>
      </div>
    );
  }
  const rep = s.sys.dungeons ? ds(s).report : undefined;
  if (rep) {
    return (
      <div className="modal-back">
        <div className="modal event" role="dialog" aria-modal="true">
          <div className="event-head"><h2>{find('dungeon', rep.dungeon)?.name ?? 'The delve'} is behind you</h2></div>
          <div className="pad stack">
            {rep.firstClear && <div className="tier tier-crit">First clear</div>}
            <div className={`result ${rep.tone}`}>{rep.text}</div>
            <p className="small">Banked {rep.banked.gold} gold and {rep.banked.bundles} finds{rep.lost.gold || rep.lost.bundles ? `; lost ${rep.lost.gold} gold and ${rep.lost.bundles} finds` : ''}. Deepest floor: {rep.floorReached}.</p>
            <button className="btn primary big" onClick={onReport}>Continue</button>
          </div>
        </div>
      </div>
    );
  }
  return null;
}
