/** Arcane Life v2 app shell: title, creation, play, end of life, legacy. Every engine call is guarded. */
import { Component, createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import type { RunState } from '../../core';
import { advanceMinutes, newRun } from '../../core';
import { enterMap } from '../../systems/spatial';
import { autosave, getMeta, loadAuto, setActiveSlot, store } from './engine';
import StorageNotice from './StorageNotice';
import Title from './Title';
import { applyTestKit } from '../../dev/testKit';
import Create from './Create';
import Play from './Play';
import End from './End';
import Legacy from './Legacy';
import { prewarmBakeWorkers } from '../world/art/prewarm';
import { newOpeningRun } from '../../systems/awakening';
import { lastOpeningSeed, rememberOpeningSeed } from './openingSeed';

export type Screen = { id: 'title' } | { id: 'create' } | { id: 'play'; run: RunState; n?: number } | { id: 'end'; run: RunState } | { id: 'legacy' };

interface ToastApi { toast: (text: string, tone?: 'bad' | 'good' | 'info') => void }
const ToastCtx = createContext<ToastApi>({ toast: () => undefined });
export const useToast = () => useContext(ToastCtx);

class Boundary extends Component<{ children: ReactNode; onReset: () => void }, { err?: Error }> {
  state: { err?: Error } = {};
  static getDerivedStateFromError(err: Error) { return { err }; }
  componentDidCatch(err: Error) { console.error(err); }
  render() {
    if (!this.state.err) return this.props.children;
    return (
      <div className="screen pad stack">
        <h2>Something went wrong</h2>
        <p className="muted small">{this.state.err.message}</p>
        <p className="small">{store.health() === 'ok' ? 'Your last autosave is kept. You can go back to the title screen and continue.' : 'Saving is not working, so keep this page open: you can go back to the title screen and continue.'}</p>
        <button className="btn primary" onClick={() => { this.setState({ err: undefined }); this.props.onReset(); }}>Back to title</button>
      </div>
    );
  }
}

export default function App() {
  const [screen, setScreen] = useState<Screen>({ id: 'title' });
  const [toasts, setToasts] = useState<{ id: number; text: string; tone: string }[]>([]);
  const nextId = useRef(1);
  const toast = useCallback((text: string, tone: 'bad' | 'good' | 'info' = 'info') => {
    const id = nextId.current++;
    setToasts(t => [...t.slice(-2), { id, text, tone }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), tone === 'bad' ? 5000 : 2600);
  }, []);

  const go = (sc: Screen) => setScreen(sc);
  const cont = () => {
    try {
      const s = loadAuto();
      if (!s) { toast('No saved life found.', 'bad'); return; }
      go(s.status === 'ended' ? { id: 'end', run: s } : { id: 'play', run: s });
    } catch (e) { toast(`Could not load: ${(e as Error).message}`, 'bad'); }
  };

  /** A life chosen from the saved lives list (already validated and made the active slot). A fresh key restarts the screen even for the same life. */
  const loadRun = (run: RunState) => go(run.status === 'ended' ? { id: 'end', run } : { id: 'play', run, n: Date.now() });

  /** Dev entry: a quick adult life placed in Millbrook, the one mapped place. */
  const prototype = (kit = false, artTest = false) => {
    void prewarmBakeWorkers();   // overlap the bake workers' start-up with loading the world and its art
    try {
      const run = newRun({ mode: 'custom', seed: Math.floor(Math.random() * 2 ** 31), class: 'wizard', race: 'human', startAge: 16 }, getMeta());
      run.location = 'millbrook';
      advanceMinutes(run, 10 * 60); // start at 10:00 so the town is awake (a new life begins at midnight)
      if (!run.discovered.includes('millbrook')) run.discovered.push('millbrook');
      if (kit) applyTestKit(run);
      if (artTest) enterMap(run, 'millbrook_mill');   // the artwork integration test area (a standalone map of Millbrook); a refusal leaves the ordinary start
      setActiveSlot('auto'); autosave(run); go({ id: 'play', run });
    } catch (e) { toast(`Could not start the prototype: ${(e as Error).message}`, 'bad'); }
  };

  /** P1 test entry: a ten-year-old on the last evening of the year, in Millbrook (the plain town map, which has the inn and the stall). */
  const opening = (replay = false) => {
    try {
      const seed = replay ? lastOpeningSeed() : null; if (replay && seed === null) { toast('There is no earlier opening character to replay.', 'bad'); return; }
      const useSeed = seed ?? Math.floor(Math.random() * 2 ** 31); rememberOpeningSeed(useSeed);
      const run = newOpeningRun({ seed: useSeed }, getMeta());
      setActiveSlot('auto'); autosave(run); go({ id: 'play', run });
      toast('The last evening of the year. The ceremony begins at the paved square now; the awakening comes at midnight, wherever you are.', 'info');
    } catch (e) { toast(`Could not start the opening: ${(e as Error).message}`, 'bad'); }
  };

  let body: ReactNode;
  switch (screen.id) {
    case 'title': body = <Title onNew={() => go({ id: 'create' })} onContinue={cont} onLegacy={() => go({ id: 'legacy' })} onPrototype={() => prototype(false)} onPrototypeKit={() => prototype(true)} onArtTest={() => prototype(false, true)} onOpening={() => opening(false)} onOpeningReplay={() => opening(true)} onLoadRun={loadRun} />; break;
    case 'create': body = <Create onBack={() => go({ id: 'title' })} onStart={run => { setActiveSlot('auto'); autosave(run); go({ id: 'play', run }); toast('The last evening of the year. The ceremony begins at the paved square now; the awakening comes at midnight, wherever you are.', 'info'); }} />; break;
    case 'play': body = <Play key={`${screen.run.runId}:${screen.n ?? 0}`} run={screen.run} onEnd={run => go({ id: 'end', run })} onQuit={() => go({ id: 'title' })} onLoadRun={loadRun} />; break;
    case 'end': body = <End run={screen.run} onDone={() => go({ id: 'title' })} onLegacy={() => go({ id: 'legacy' })} onSucceed={run => { autosave(run); go({ id: 'play', run }); }} />; break;
    case 'legacy': body = <Legacy onBack={() => go({ id: 'title' })} />; break;
  }
  return (
    <ToastCtx.Provider value={{ toast }}>
      <Boundary onReset={() => go({ id: 'title' })}>{body}</Boundary>
      <StorageNotice run={screen.id === 'play' ? screen.run : undefined} onRecovered={() => toast('Saving works again.', 'good')} />
      <div className="toasts">{toasts.map(t => <div key={t.id} className={`toast toast-${t.tone}`}>{t.text}</div>)}</div>
    </ToastCtx.Provider>
  );
}
