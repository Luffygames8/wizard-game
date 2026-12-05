import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameState } from './engine/types';
import { Ctx, StatusStrip } from './ui/common';
import { Title } from './ui/Title';
import { Create } from './ui/Create';
import { EventCard } from './ui/EventCard';
import { Combat } from './ui/Combat';
import { Childhood } from './ui/Childhood';
import { Academy } from './ui/Academy';
import { Home } from './ui/Home';
import { MapView } from './ui/MapView';
import { Hero } from './ui/Hero';
import { Bag } from './ui/Bag';
import { Estate } from './ui/Estate';
import { People } from './ui/People';
import { Menu } from './ui/Menu';
import { Ending } from './ui/Ending';
import { Icon } from './art/Icons';
import { saveSlot, setLastSlot, listSlots } from './engine/save';

type Tab = 'home' | 'map' | 'hero' | 'bag' | 'estate' | 'people';

export default function App() {
  const [s, setS] = useState<GameState | null>(null);
  const sRef = useRef<GameState | null>(null);
  const [screen, setScreen] = useState<'title' | 'create' | 'game'>('title');
  const [slot, setSlotState] = useState(1);
  const [tab, setTab] = useState<Tab>('home');
  const [menu, setMenu] = useState(false);
  const [toasts, setToasts] = useState<{ id: number; msg: string }[]>([]);
  const mainRef = useRef<HTMLElement>(null);

  const toast = useCallback((msg: string) => {
    if (!msg) return;
    const id = Date.now() + Math.random();
    setToasts(t => [...t.slice(-2), { id, msg }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 2600);
  }, []);
  const setSlot = (n: number) => { setSlotState(n); setLastSlot(n); };
  const commit = (next: GameState, n = slot) => { sRef.current = next; setS(next); saveSlot(n, next); setLastSlot(n); };

  // Every game action clones the state, mutates the clone, then saves it. Deterministic thanks to the seeded RNG in the state.
  const act = useCallback((fn: (g: GameState) => unknown, toastOk?: boolean) => {
    if (!sRef.current) return;
    const next = structuredClone(sRef.current);
    const r = fn(next) as { ok?: boolean; msg?: string } | undefined;
    commit(next);
    if (r && typeof r === 'object' && 'msg' in r && r.msg && (toastOk || r.ok === false)) toast(r.msg);
  }, [slot, toast]);

  const startGame = (g: GameState, n: number) => { setSlot(n); commit(g, n); setScreen('game'); setTab('home'); };
  useEffect(() => { mainRef.current?.scrollTo(0, 0); }, [tab, s?.phase, s?.academy?.step, s?.childStep]);

  if (screen === 'title' || !s && screen === 'game') return <Title onNew={() => setScreen('create')} onLoad={(g, n) => startGame(g, n)} />;
  if (screen === 'create') return <Create onBack={() => setScreen('title')} onDone={g => { const free = (listSlots().findIndex(x => !x) + 1) || 1; startGame(g, free); }} />;
  if (!s) return null;
  const ctx = { s, act, toast, goMenu: () => setMenu(true) };
  const quit = () => { setMenu(false); setScreen('title'); setS(null); sRef.current = null; };
  if (s.phase === 'ended') return <Ctx.Provider value={ctx}><Ending onQuit={quit} /></Ctx.Provider>;

  const adv = s.phase === 'adventure';
  const tabs: { id: Tab; label: string; icon: string }[] = adv
    ? [{ id: 'home', label: 'Here', icon: 'home' }, { id: 'map', label: 'Travel', icon: 'map' }, { id: 'hero', label: 'Hero', icon: 'hero' }, { id: 'bag', label: 'Bag', icon: 'bag' }, { id: 'estate', label: 'Estate', icon: 'estate' }, { id: 'people', label: 'People', icon: 'people' }]
    : [{ id: 'home', label: 'Story', icon: 'home' }, { id: 'hero', label: 'Hero', icon: 'hero' }, { id: 'bag', label: 'Bag', icon: 'bag' }];
  const cur = tabs.some(t => t.id === tab) ? tab : 'home';
  let body: JSX.Element;
  if (cur === 'home') body = s.phase === 'childhood' ? <Childhood /> : s.phase === 'academy' ? <Academy /> : <Home />;
  else if (cur === 'map') body = <MapView />;
  else if (cur === 'hero') body = <Hero />;
  else if (cur === 'bag') body = <Bag />;
  else if (cur === 'estate') body = <Estate />;
  else body = <People />;

  return (
    <Ctx.Provider value={ctx}>
      <div className="app">
        <StatusStrip />
        <main ref={mainRef} className="main">{body}</main>
        <nav className="bottom-nav">{tabs.map(t => (
          <button key={t.id} className={cur === t.id ? 'on' : ''} onClick={() => setTab(t.id)}><Icon name={t.icon} size={22} /><span>{t.label}</span></button>))}
        </nav>
        {s.combat ? <Combat /> : s.pending ? <EventCard /> : null}
        {menu && <Menu slot={slot} setSlot={setSlot} onQuit={quit} onClose={() => setMenu(false)} onLoad={g => { commit(g); setMenu(false); }} />}
        <div className="toasts">{toasts.map(t => <div key={t.id} className="toast">{t.msg}</div>)}</div>
      </div>
    </Ctx.Provider>
  );
}
