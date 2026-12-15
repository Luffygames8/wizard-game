/**
 * The play shell. A mapped place is a full-screen world with overlay controls and nothing else on screen; every other place (and a
 * dungeon delve) shows the transitional Actions page full screen. Both reach the same interim Start menu, so there is one navigation
 * model. The Start menu here is a flat list on purpose: Step 2 replaces it with the real page stack.
 */
import { useEffect, useReducer, useState, type ReactNode } from 'react';
import {
  actionMenu, doAction, choose, closeEvent, afterChange, find, all, get, getMeter, resMax, seasonName, year, formatTime, ageYears, log,
  SLOTS_PER_SEASON, type RunState, type ActionMenuEntry, type ActionOptionView,
} from '../../core';
import { chooseRoom, closeRoom, dismissReport, delveView } from '../../systems/dungeons';
import { hasMap } from '../../systems/spatial';
import WorldScreen from '../world/WorldScreen';
import { WaitPanel } from '../world/Panels';
import { loadSettings, saveSettings, OPACITY_MIN, OPACITY_MAX, type UiSettings } from '../settings';
import { autosave, ACTION_TABS, CATEGORY_NAMES, slotText, nice } from './engine';
import EventModal from './EventModal';
import Sheet, { Bar } from './Sheet';
import CharSheet from './CharSheet';
import { useToast } from './App';

const RES_COLORS: Record<string, string> = {
  health: '#d9485f', stamina: '#e0a030', sanity: '#5fa8e8', mana: '#8a6cff', vigor: '#e0703a', focus: '#3fbf9f', heat: '#ff7a30',
  bond: '#7cdc8a', devotion: '#f0d060', corruption: '#9a3ad0', toxicity: '#6ac040',
};
const LIMITED = ['corruption', 'toxicity'];
const HEADLINE_METERS = ['fame', 'honor', 'morality', 'infamy', 'prestige', 'influence'];

type Page = null | 'menu' | 'actions' | 'map' | 'log' | 'settings' | 'wait';

export default function Play({ run: s, onEnd, onQuit }: { run: RunState; onEnd: (s: RunState) => void; onQuit: () => void }) {
  const [, force] = useReducer((x: number) => x + 1, 0);
  const { toast } = useToast();
  const [page, setPage] = useState<Page>(null);
  const [settings, setSettings] = useState<UiSettings>(() => loadSettings());
  const [actTab, setActTab] = useState('main');
  const [picker, setPicker] = useState<ActionMenuEntry | null>(null);
  const [sheet, setSheet] = useState(false);
  const [menu, setMenu] = useState(false);

  /** Run an engine call safely, then save and re-render. */
  const act = (f: () => void) => {
    const turn = s.clock.turn;
    try { f(); } catch (e) { console.error(e); toast(`Error: ${(e as Error).message}`, 'bad'); }
    try { autosave(s); } catch { /* ignore */ }
    void turn;
    force();
    if (s.status === 'ended') setTimeout(() => onEnd(s), 50);
  };
  const perform = (id: string, params?: unknown) => act(() => {
    const r = doAction(s, id, params);
    if (!r.ok) { toast(r.msg ?? 'You cannot do that now.', 'bad'); return; }
    const text = [r.msg, ...(r.ctx?.notes ?? [])].filter(Boolean).join(' · ');
    if (r.msg) log(s, r.msg, 'info');
    // routine spatial results (walking, waiting, a chat with nothing new) are not worth a pop-up; the real activity log comes in a later step
    if (text && !s.pending && !id.startsWith('spatial_')) toast(text, 'good');
    setPicker(null);
  });
  const onAction = (a: ActionMenuEntry) => {
    if (!a.ok) { toast(a.why ?? 'Not available', 'bad'); return; }
    if (a.hasOptions && a.options && a.options.length) { setPicker(a); return; }
    perform(a.id);
  };

  let menuList: ActionMenuEntry[] = [];
  try { menuList = actionMenu(s); } catch (e) { console.error(e); }
  const loc = find('location', s.location);
  const region = loc ? find('region', loc.region) : undefined;
  const delve = s.sys.dungeons ? safe(() => delveView(s)) : undefined;
  const mapped = hasMap(s.location);
  const inWorld = mapped && !delve;
  // arriving somewhere new (travel by any route) returns to the game itself
  useEffect(() => { setPage(null); }, [s.location]);
  // Escape steps back out of the interim menu: subpage -> menu -> game
  useEffect(() => {
    if (!page) return;
    const k = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' && e.key !== 'Backspace') return;
      const tg = e.target as HTMLElement | null; if (tg && /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName)) return;
      if (picker || sheet || s.pending) return;
      e.preventDefault(); setPage(p => (p === 'menu' || p === 'wait' ? null : 'menu'));
    };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [page, picker, sheet, s.pending]);
  const setOpacity = (v: number) => { const next = { ...settings, controls: { ...settings.controls, opacity: v } }; setSettings(next); saveSettings(next); };
  const pausedWorld = !!page || !!picker || sheet || menu;

  const header = (
    <div className="menu-head">
      <b>{s.hero.name}</b>
      <span className="small muted">{find('race', s.hero.race)?.name} {find('class', s.hero.class)?.name}, age {ageYears(s)}</span>
      <span className="small">{formatTime(s)} · {s.gold} gold{s.debt.amount > 0 ? ` · debt ${s.debt.amount}${s.debt.overdue ? ' (overdue)' : ''}` : ''}</span>
      <span className="small muted">{loc?.name ?? s.location}</span>
    </div>
  );
  const actionsPage = (
    <>
      {!inWorld && delve && <DelveCard delve={delve} />}
      <ActionsPanel list={menuList} actTab={actTab} setActTab={setActTab} onAction={a => { onAction(a); }} />
    </>
  );

  return (
    <div className={`app play${inWorld ? ' is-world' : ''}`}>
      {inWorld
        ? <WorldScreen s={s} perform={perform} onAction={onAction} act={act} paused={pausedWorld} settings={settings} onStart={() => setPage('menu')} onShowActions={() => setPage('actions')} />
        : (
          <div className="fullpage transitional">
            <div className="fullpage-bar"><b className="grow">{delve ? delve.dungeon.name : loc?.name ?? s.location}</b><button className="btn small" onClick={() => setPage('menu')}>Start</button></div>
            <div className="fullpage-body stack-s">
              <section className="bars">
                {Object.entries(s.res).filter(([id, r]) => !LIMITED.includes(id) || r.cur > 0).map(([id, r]) => {
                  const max = LIMITED.includes(id) ? r.max : resMax(s, id);
                  const ps = all('powerSystem').find(p => p.resource.id === id);
                  return <div key={id} className="bar-row"><span className="bar-name cap">{ps?.resource.name ?? nice(id)}</span><Bar cur={r.cur} max={max} color={RES_COLORS[id] ?? ps?.resource.color ?? '#8a6cff'} /></div>;
                })}
              </section>
              <section className="meters row wrap gap">
                {HEADLINE_METERS.filter(m => find('meter', m)).map(m => <span key={m} className="tag meter-tag">{find('meter', m)!.name} {Math.round(getMeter(s, m))}</span>)}
              </section>
              {actionsPage}
            </div>
          </div>
        )}

      {page && (
        <div className="fullpage" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="fullpage-bar">
            {page !== 'menu' && <button className="btn small" onClick={() => setPage(page === 'wait' ? null : 'menu')}>Back</button>}
            <b className="grow">{PAGE_TITLES[page]}</b>
            <button className="btn small" onClick={() => setPage(null)}>{page === 'menu' ? 'Resume' : 'Close'}</button>
          </div>
          <div className="fullpage-body stack-s">
            {page === 'menu' && (
              <>
                {header}
                <div className="menu-list">
                  <button className="menu-item" onClick={() => setPage(null)}>Resume</button>
                  <button className="menu-item" onClick={() => { setPage(null); setSheet(true); }}>Character</button>
                  <button className="menu-item" onClick={() => setPage('actions')}>Actions</button>
                  <button className="menu-item" onClick={() => setPage('map')}>World map</button>
                  {inWorld && <button className="menu-item" onClick={() => setPage('wait')}>Wait here</button>}
                  <button className="menu-item" onClick={() => setPage('log')}>Log</button>
                  <button className="menu-item" onClick={() => setPage('settings')}>Settings</button>
                  <button className="menu-item" onClick={() => { autosave(s); onQuit(); }}>Save and return to title</button>
                  <button className="menu-item danger" onClick={() => setMenu(true)}>Give up this life…</button>
                </div>
                <p className="small muted">Your life is saved automatically after every action. Opening this menu never moves time.</p>
              </>
            )}
            {page === 'actions' && (inWorld ? actionsPage : <p className="muted">The actions for this place are on the page behind this menu.</p>)}
            {page === 'map' && !delve && <MapPanel s={s} menu={menuList} onTravel={(id, p) => perform(id, p)} region={region?.name} />}
            {page === 'log' && <LogPanel s={s} />}
            {page === 'settings' && (
              <section className="stack-s">
                <label className="field">Control opacity: {Math.round(settings.controls.opacity * 100)}%
                  <input type="range" min={Math.round(OPACITY_MIN * 100)} max={Math.round(OPACITY_MAX * 100)} step={5} value={Math.round(settings.controls.opacity * 100)}
                    aria-label="Control opacity" onChange={e => setOpacity(Number(e.target.value) / 100)} />
                </label>
                <p className="small muted">How see-through the on-screen buttons are. Saved on this device.</p>
              </section>
            )}
            {page === 'wait' && <WaitPanel s={s} inline onClose={() => setPage('menu')} onPick={params => { setPage(null); perform('spatial_wait', params); }} />}
          </div>
        </div>
      )}

      {picker && <Picker entry={picker} onPick={o => perform(picker.id, o.params)} onBare={() => perform(picker.id)} onClose={() => setPicker(null)} />}
      {sheet && <CharSheet s={s} onClose={() => setSheet(false)} />}
      {menu && (
        <Sheet title="Give up this life?" onClose={() => setMenu(false)}>
          <div className="stack-s">
            <p className="small muted">It counts as a death.</p>
            <button className="btn danger" onClick={() => { setMenu(false); setPage(null); act(() => { s.res.health && (s.res.health.cur = 0); afterChange(s); }); }}>End this life now</button>
          </div>
        </Sheet>
      )}
      {s.victoryChoice && !s.pending && s.victory && (
        <div className="modal-back">
          <div className="modal pad stack" role="dialog" aria-modal="true">
            <h2>Victory secured</h2>
            <p className="event-text">{s.victory.text}</p>
            <p className="small muted">The victory is yours whatever happens next. End the story here, or live on and keep writing it: Legacy is awarded once, when this life truly ends.</p>
            <button className="btn primary big" onClick={() => perform('victory_end')}>End my story here</button>
            <button className="btn" onClick={() => perform('victory_continue')}>Live on</button>
          </div>
        </div>
      )}
      <EventModal s={s}
        onChoose={i => act(() => choose(s, i))}
        onClose={() => act(() => closeEvent(s))}
        onRoom={k => act(() => { chooseRoom(s, k); })}
        onRoomClose={() => act(() => closeRoom(s))}
        onReport={() => act(() => dismissReport(s))} />
    </div>
  );
}

const PAGE_TITLES: Record<Exclude<Page, null>, string> = { menu: 'Menu', actions: 'Actions', map: 'World map', log: 'Log', settings: 'Settings', wait: 'Wait here' };

function DelveCard({ delve }: { delve: NonNullable<ReturnType<typeof delveView>> }) {
  return (
    // the dedicated dungeon screen (roadmap §6.14): the world map and log give way to the delve itself
    <section className={`card delve-screen theme-${delve.dungeon.theme} cat-${delve.dungeon.category}`}>
      <div className="row between"><b>{delve.dungeon.name}</b><span className="small cap">{delve.dungeon.category} · tier {delve.dungeon.tier}</span></div>
      <p className="small muted">{delve.dungeon.desc}</p>
      <div className="row between small"><span>Floor {delve.floor} of {delve.floors}</span><span>Room {Math.min(delve.room, delve.roomsOnFloor)} of {delve.roomsOnFloor}</span></div>
      <div className="delve-map">{delve.map.map((k, i) => <span key={i} className={`room-dot ${i < delve.room ? 'seen' : ''}`} title={k}>{k === '?' ? '?' : k.slice(0, 2)}</span>)}</div>
      {delve.dungeon.modifiers.length > 0 && <div className="small">Conditions: <span className="cap">{delve.dungeon.modifiers.join(', ').replace(/_/g, ' ')}</span></div>}
      <div className="small">Supplies: torches {delve.supplies.torches}, food {delve.supplies.food}, potions {delve.supplies.potions}{delve.light ? ' · you carry light' : ''}</div>
      <div className="small">Carrying {delve.carried.gold} gold{delve.carried.items.length ? `, ${delve.carried.items.join('; ')}` : ''}</div>
      {delve.party.length > 0 && <div className="small">With you: {delve.party.map(p => p.name).join(', ')}</div>}
      <div className="small muted">{delve.dungeon.reset === 'once' ? 'What you take from here will not come back.' : delve.dungeon.reset === 'seasonal' ? 'This place refills each year.' : 'This place refills, and changes, every time.'}{delve.clears ? ` Cleared ${delve.clears} time(s).` : ''}</div>
    </section>
  );
}

function ActionsPanel({ list, actTab, setActTab, onAction }: { list: ActionMenuEntry[]; actTab: string; setActTab: (t: string) => void; onAction: (a: ActionMenuEntry) => void }) {
  const known = new Set(ACTION_TABS.flatMap(t => t.cats));
  const tabOf = (cat: string) => ACTION_TABS.find(t => t.cats.includes(cat))?.id ?? 'main';
  const visible = list.filter(a => tabOf(a.category) === actTab || (!known.has(a.category) && actTab === 'main'));
  const cats = [...new Set(visible.map(a => a.category))];
  const order = (a: ActionMenuEntry) => (a.ok ? 0 : 1);
  return (
    <section className="stack-s">
      <div className="seg small-seg">
        {ACTION_TABS.map(t => {
          const n = list.filter(a => tabOf(a.category) === t.id && a.ok).length;
          return <button key={t.id} className={actTab === t.id ? 'on' : ''} onClick={() => setActTab(t.id)}>{t.name}{n ? ` ${n}` : ''}</button>;
        })}
      </div>
      {!visible.length && <p className="muted small pad">Nothing to do here yet.</p>}
      {cats.map(cat => (
        <div key={cat} className="stack-s">
          <h3 className="cat-head">{CATEGORY_NAMES[cat] ?? nice(cat)}</h3>
          {visible.filter(a => a.category === cat).sort((a, b) => order(a) - order(b)).map(a => (
            <button key={a.id} className={`action-row ${a.ok ? '' : 'blocked'}`} onClick={() => onAction(a)} aria-disabled={!a.ok}>
              <div className="row between gap">
                <b>{a.name}{a.hasOptions && a.options?.length ? '...' : ''}</b>
                <span className="tag">{slotText(a.slots)}</span>
              </div>
              {a.ok ? (a.desc && <span className="small muted">{a.desc}</span>) : <span className="small bad">{a.why}</span>}
              {a.ok && a.repeatMult < 1 && <span className="small warn">Repetition: {Math.round(a.repeatMult * 100)}% gains</span>}
            </button>
          ))}
        </div>
      ))}
    </section>
  );
}

function Picker({ entry, onPick, onBare, onClose }: { entry: ActionMenuEntry; onPick: (o: ActionOptionView) => void; onBare: () => void; onClose: () => void }) {
  const opts = entry.options ?? [];
  const groups = [...new Set(opts.map(o => o.group ?? ''))];
  const hasBare = entry.bareOk && !opts.some(o => o.params === undefined || (typeof o.params === 'object' && o.params && !Object.keys(o.params).length));
  const [filter, setFilter] = useState('');
  const shown = opts.filter(o => !filter || o.label.toLowerCase().includes(filter.toLowerCase()));
  const sorted = (xs: ActionOptionView[]) => [...xs].sort((a, b) => Number(b.ok) - Number(a.ok));
  return (
    <Sheet title={entry.name} onClose={onClose}>
      <div className="stack-s">
        {entry.desc && <p className="small muted">{entry.desc}</p>}
        {opts.length > 12 && <input className="filter" placeholder="Filter" value={filter} onChange={e => setFilter(e.target.value)} />}
        {hasBare && <button className="choice" onClick={onBare}><b>Just do it</b><span className="small muted">Let the game pick sensible defaults</span></button>}
        {groups.map(g => {
          const items = sorted(shown.filter(o => (o.group ?? '') === g));
          if (!items.length) return null;
          return (
            <div key={g || '_'} className="stack-s">
              {g && <h3 className="cat-head">{g}</h3>}
              {items.map((o, i) => (
                <button key={i} className={`choice ${o.ok ? '' : 'disabled'}`} disabled={!o.ok} onClick={() => onPick(o)}>
                  <div className="row between gap"><b>{o.label}</b><span className="tag">{slotText(o.slots)}</span></div>
                  {o.hint && <span className="small muted">{o.hint}</span>}
                  {!o.ok && <span className="small bad">{o.why}</span>}
                </button>
              ))}
            </div>
          );
        })}
        {!opts.length && <p className="muted">No choices right now.</p>}
      </div>
    </Sheet>
  );
}

function MapPanel({ s, menu, onTravel, region }: { s: RunState; menu: ActionMenuEntry[]; onTravel: (id: string, params: unknown) => void; region?: string }) {
  const loc = find('location', s.location);
  const travel = menu.find(a => a.id === 'travel');
  const fly = menu.find(a => a.id === 'fly_travel');
  const byRegion = new Map<string, string[]>();
  for (const id of s.discovered) { const l = find('location', id); if (!l) continue; const r = find('region', l.region)?.name ?? l.region; byRegion.set(r, [...(byRegion.get(r) ?? []), id]); }
  return (
    <section className="stack-s">
      {loc && (
        <div className="card">
          <div className="row between"><h3>{loc.name}</h3><span className="tag cap">{loc.kind}</span></div>
          <p className="small muted">{region} · tier {loc.tier} · danger {loc.danger}</p>
          <p className="small">{loc.desc}</p>
          {loc.services.length > 0 && <div className="row wrap gap">{loc.services.map(x => <span key={x} className="tag">{serviceName(x)}</span>)}</div>}
        </div>
      )}
      <h3 className="cat-head">Roads from here</h3>
      {(travel?.options ?? []).map(o => (
        <div key={(o.params as { to: string }).to} className="road">
          <button className={`choice grow ${o.ok ? '' : 'disabled'}`} disabled={!o.ok} onClick={() => onTravel('travel', o.params)}>
            <div className="row between gap"><b>{o.label}</b><span className="tag">{slotText(o.slots)}</span></div>
            <span className="small muted">{o.hint}</span>
            {!o.ok && <span className="small bad">{o.why}</span>}
          </button>
          {fly?.options?.find(f => (f.params as { to: string }).to === (o.params as { to: string }).to && f.ok) && (
            <button className="btn small" onClick={() => onTravel('fly_travel', o.params)}>Fly</button>
          )}
        </div>
      ))}
      {!travel?.options?.length && <p className="small muted">No known roads lead on from here.</p>}
      <h3 className="cat-head">Known places</h3>
      {[...byRegion.entries()].map(([r, ids]) => (
        <div key={r} className="small"><b>{r}:</b> {ids.map(id => find('location', id)?.name ?? id).join(', ')}</div>
      ))}
    </section>
  );
}
function serviceName(x: string) {
  const [k, id] = x.split(':');
  if (!id) return nice(k);
  const type = k === 'temple' ? 'deity' : k === 'guild' ? 'guild' : k === 'academy' ? 'academy' : '';
  const d = type ? find(type as 'guild', id) : undefined;
  return `${nice(k)}: ${d?.name ?? nice(id)}`;
}

function LogPanel({ s }: { s: RunState }) {
  return (
    <ul className="log">
      {s.log.slice(0, 60).map((l, i) => <li key={i} className={l.tone ? `log-${l.tone}` : ''}><span className="muted small">{cap(seasonOf(l.turn))} {Math.floor(l.turn / 4) + 1}: </span>{l.text}</li>)}
    </ul>
  );
}
const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
const seasonOf = (turn: number) => SEASONS[turn % 4];
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
function safe<T>(f: () => T): T | undefined { try { return f(); } catch { return undefined; } }
export type { ReactNode };
void get;
