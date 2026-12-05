import { useGame } from './common';
import { Portrait, specFromState } from '../art/Portrait';
import { Scene } from '../art/Scene';
import { exportSave } from '../engine/save';

export function Ending({ onQuit }: { onQuit: () => void }) {
  const { s } = useGame();
  const e = s.ending!;
  return (
    <div className="screen">
      <Scene locId={s.location} height={180}><div className="scene-portrait center-portrait"><Portrait spec={specFromState(s)} size={110} /></div></Scene>
      <div className="pad stack center">
        <div className="small muted">The life of</div>
        <h1>{s.player.name}</h1>
        <h2 className="gold-text">{e.title}</h2>
        {e.text.split('\n').map((l, i) => <p key={i}>{l}</p>)}
        <div className="talent-badge">Legacy score {e.score.toLocaleString()}</div>
        <button className="btn" onClick={() => exportSave(s)}>Export this life</button>
        <button className="btn primary big" onClick={onQuit}>Begin a new life</button>
      </div>
    </div>
  );
}
