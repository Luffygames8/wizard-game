/**
 * The play shell. A mapped place is a full-screen world with overlay controls and nothing else on screen. Start opens the compact menu
 * (Character, Bag, Map, Journal, Records, Save, Settings); each entry is a themed page with its own Back. The general Actions page is only the
 * temporary compatibility screen for places that have no map yet (and dungeon delves); it is not reachable from a mapped place.
 */
import { useEffect, useReducer, useState, type ReactNode } from 'react';
import {
  actionMenu, doAction, choose, closeEvent, afterChange, find, all, get, getMeter, resMax, seasonName, year, formatTime, ageYears, log,
  SLOTS_PER_SEASON, type RunState, type ActionMenuEntry, type ActionOptionView,
} from '../../core';
import { chooseRoom, closeRoom, dismissReport, delveView } from '../../systems/dungeons';
import { hasMap } from '../../systems/spatial';
import WorldScreen from '../world/WorldScreen';
import { loadSettings, saveSettings, type UiSettings } from '../settings';
import { autosave, ACTION_TABS, CATEGORY_NAMES, slotText, nice } from './engine';
import EventModal from './EventModal';
import Sheet, { Bar } from './Sheet';
import CharSheet, { type T as SheetTab } from './CharSheet';
import StartMenu, { type StartPage } from '../rpg/StartMenu';
import { BagPage, CharacterPage, JournalPage, MapPage, RecordsPage, SavePage, SettingsPage } from '../rpg/pages';
import { installKeyRouting } from '../rpg/input';
import { useToast } from './App';

const RES_COLORS: Record<string, string> = {
  health: '#d9485f', stamina: '#e0a030', sanity: '#5fa8e8', mana: '#8a6cff', vigor: '#e0703a', focus: '#3fbf9f', heat: '#ff7a30',
  bond: '#7cdc8a', devotion: '#f0d060', corruption: '#9a3ad0', toxicity: '#6ac040',
};
const LIMITED = ['corruption', 'toxicity'];
const HEADLINE_METERS = ['fame', 'honor', 'morality', 'infamy', 'prestige', 'influence'];

type Page = null | StartPage;

export default function Play({ run: s, onEnd, onQuit }: { run: RunState; onEnd: (s: RunState) => void; onQuit: () => void }) {
  const [, force] = useReducer((x: number) => x + 1, 0);
  const { toast } = useToast();
  const [menuOpen, setMenuOpen] = useState(false);
  const [page, setPage] = useState<Page>(null);
  const [sheetTab, setSheetTab] = useState<SheetTab>('Self');
  const [settings, setSettings] = useState<UiSettings>(() => loadSettings());
  const [actTab, setActTab] = useState('main');
  const [picker, setPicker] = useState<ActionMenuEntry | null>(null);
  const [sheet, setSheet] = useState(false);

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
  useEffect(() => { setPage(null); setMenuOpen(false); }, [s.location]);
  useEffect(() => installKeyRouting(), []);
  const setOpacity = (v: number) => { const next = { ...settings, controls: { ...settings.controls, opacity: v } }; setSettings(next); saveSettings(next); };
  const openSheet = (tab: SheetTab) => { setSheetTab(tab); setSheet(true); };
  const pausedWorld = menuOpen || !!page || !!picker || sheet;
  const closeAll = () => { setMenuOpen(false); setPage(null); };
  const backToMenu = () => { setPage(null); setMenuOpen(true); };

  return (
    <div className={`app play${inWorld ? ' is-world' : ''}`}>
      {inWorld
        ? <WorldScreen s={s} perform={perform} onAction={onAction} act={act} paused={pausedWorld} settings={settings} onStart={() => setMenuOpen(true)} onShowActions={() => setMenuOpen(true)} />
        : (
          <div className="fullpage transitional">
            <div className="fullpage-bar"><b className="grow">{delve ? delve.dungeon.name : loc?.name ?? s.location}</b><button className="btn small" onClick={() => setMenuOpen(true)}>Start</button></div>
            <div className="fullpage-body stack-s">
              {delve && <DelveCard delve={delve} />}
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
              <ActionsPanel list={menuList} actTab={actTab} setActTab={setActTab} onAction={onAction} />
            </div>
          </div>
        )}

      {menuOpen && !page && <StartMenu onClose={closeAll} onPage={p => { setMenuOpen(false); setPage(p); }} />}
      {page === 'character' && <CharacterPage s={s} onBack={backToMenu} onSheet={() => openSheet('Self')} />}
      {page === 'bag' && <BagPage s={s} onBack={backToMenu} onSheet={openSheet} />}
      {page === 'map' && <MapPage s={s} menu={menuList} mapped={inWorld} onTravel={(id, p) => perform(id, p)} onBack={backToMenu} />}
      {page === 'journal' && <JournalPage s={s} onBack={backToMenu} />}
      {page === 'records' && <RecordsPage s={s} onBack={backToMenu} />}
      {page === 'save' && <SavePage s={s} onBack={backToMenu}
        onSave={() => { autosave(s); toast('Game saved.', 'good'); }}
        onTitle={() => { autosave(s); onQuit(); }}
        onGiveUp={() => { closeAll(); act(() => { s.res.health && (s.res.health.cur = 0); afterChange(s); }); }} />}
      {page === 'settings' && <SettingsPage settings={settings} onOpacity={setOpacity} onBack={backToMenu} />}

      {picker && <Picker entry={picker} onPick={o => perform(picker.id, o.params)} onBare={() => perform(picker.id)} onClose={() => setPicker(null)} />}
      {sheet && <CharSheet s={s} initial={sheetTab} onClose={() => setSheet(false)} />}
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
