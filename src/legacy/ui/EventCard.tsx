import { useGame } from './common';
import { eventText, chooseOption, choiceAvailable } from '../engine/effects';
import { Portrait, specFromNpc } from '../art/Portrait';
import { Scene } from '../art/Scene';
import { relLabel } from '../engine/core';

export function EventCard() {
  const { s, act } = useGame();
  const info = eventText(s); if (!info) return null;
  const npc = s.pending?.npc ? s.npcs[s.pending.npc] : undefined;
  const res = s.pending?.result;
  const close = () => act(g => {
    g.pending = undefined;
    if (g.phase === 'childhood' && g.childStep === 'event') g.childStep = 'focus';
    if (g.phase === 'academy' && g.academy?.step === 'event') g.academy.step = 'free';
  });
  return (
    <div className="modal-back">
      <div className="modal event">
        <Scene locId={s.location} height={90} />
        <div className="pad stack">
          <h2>{info.title}</h2>
          {npc && <div className="row gap npc-inline"><Portrait spec={specFromNpc(npc)} size={52} /><div><b>{npc.name}</b><div className="small muted">{npc.race} · {relLabel(npc.rel)}</div></div></div>}
          <p className="event-text">{info.text}</p>
          {!res ? info.ev.choices.map((c, i) => {
            const ok = choiceAvailable(s, c);
            return <button key={i} className="btn choice-btn" disabled={!ok} onClick={() => act(g => chooseOption(g, i))}>
              {info.fill(c.text)}{c.check && <span className="small muted"> · {c.check.stat ?? (c.check.aff === '*' ? 'magic' : c.check.aff)} check</span>}
            </button>;
          }) : <>
            <p className={`result ${s.pending?.resultTone}`}>{res}</p>
            <button className="btn primary" onClick={close}>Continue</button>
          </>}
        </div>
      </div>
    </div>
  );
}
