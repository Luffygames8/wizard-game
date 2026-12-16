/**
 * The Start menu's pages. Map, Journal, Records, Save and Settings are final in structure; Character and Bag are deliberately thin placeholders
 * (portrait/summary and a pointer to the old sheet) until the dossier and bag steps replace them.
 */
import { useState } from 'react';
import { find, attr, formatTime, ageYears, resMax, listSlots, type RunState, type ActionMenuEntry } from '../../core';
import { ATTRS } from '../../data/schemas';
import { Bar } from '../game/Sheet';
import { journalContent } from '../game/CharSheet';
import { slotText, store, nice } from '../game/engine';
import { OPACITY_MAX, OPACITY_MIN, type UiSettings } from '../settings';
import { ConfirmBox, Gold, PageFrame, Panel, PixIcon, RpgButton, SectionHead } from './components';

const ATTR_NAMES: Record<string, string> = { might: 'Might', agility: 'Agility', intellect: 'Intellect', willpower: 'Willpower', charisma: 'Charisma', luck: 'Luck' };
const RES_COLORS: Record<string, string> = { health: '#c0394f', stamina: '#d49a2a', sanity: '#4f95d6', mana: '#7a5cd6', vigor: '#d06a30', focus: '#34a98a' };

export function CharacterPage({ s, onBack, onSheet }: { s: RunState; onBack: () => void; onSheet: () => void }) {
  const race = find('race', s.hero.race)?.name, cls = find('class', s.hero.class)?.name;
  return (
    <PageFrame title="Character" icon="character" onBack={onBack}>
      <Panel>
        <div className="rpg-row" style={{ justifyContent: 'flex-start', flexWrap: 'nowrap' }}>
          <div className="rpg-portrait" aria-label="Portrait (placeholder)"><PixIcon name="character" size={96} /></div>
          <div className="stack-s grow">
            <h2>{s.hero.name}</h2>
            <div className="rpg-kv"><span>Race</span><b>{race}</b></div>
            <div className="rpg-kv"><span>Calling</span><b>{cls}</b></div>
            <div className="rpg-kv"><span>Age</span><b>{ageYears(s)}</b></div>
          </div>
        </div>
      </Panel>
      <Panel title="Resources">
        {Object.entries(s.res).filter(([id, r]) => !['corruption', 'toxicity'].includes(id) || r.cur > 0).map(([id]) => (
          <div key={id} className="bar-row"><span className="bar-name cap">{nice(id)}</span><Bar cur={s.res[id].cur} max={resMax(s, id)} color={RES_COLORS[id] ?? '#7a5cd6'} /></div>
        ))}
      </Panel>
      <Panel title="Attributes">
        {ATTRS.map(a => <div key={a} className="rpg-kv"><span>{ATTR_NAMES[a] ?? nice(a)}</span><b>{attr(s, a)}</b></div>)}
      </Panel>
      <p className="small muted">The full dossier (equipment slots, talents, affinities, qualifications, conditions) replaces this page in a later step. Until then:</p>
      <RpgButton onClick={onSheet}>Open the old character sheet</RpgButton>
    </PageFrame>
  );
}

export function BagPage({ s, onBack, onSheet }: { s: RunState; onBack: () => void; onSheet: (tab: 'Items' | 'Gear') => void }) {
  return (
    <PageFrame title="Bag" icon="bag" onBack={onBack} right={<Gold amount={s.gold} />}>
      <Panel title="Pockets">
        <p>The pocketed bag with item slots, rarity and detail panel is the next step. Until then the old lists are reachable here.</p>
        <div className="rpg-row" style={{ justifyContent: 'flex-start' }}>
          <RpgButton onClick={() => onSheet('Items')}>Old item list</RpgButton>
          <RpgButton onClick={() => onSheet('Gear')}>Old gear list</RpgButton>
        </div>
      </Panel>
    </PageFrame>
  );
}

export function MapPage({ s, menu, mapped, onTravel, onBack }: { s: RunState; menu: ActionMenuEntry[]; mapped: boolean; onTravel: (id: string, params: unknown) => void; onBack: () => void }) {
  const loc = find('location', s.location);
  const region = loc ? find('region', loc.region)?.name : undefined;
  const travel = menu.find(a => a.id === 'travel');
  const byRegion = new Map<string, string[]>();
  for (const id of s.discovered) { const l = find('location', id); if (!l) continue; const r = find('region', l.region)?.name ?? l.region; byRegion.set(r, [...(byRegion.get(r) ?? []), id]); }
  return (
    <PageFrame title="Map" icon="map" onBack={onBack}>
      <Panel title="You are here" icon="map">
        <h2>{loc?.name ?? s.location}</h2>
        <p className="small muted">{region}{loc ? ` · ${loc.kind}` : ''}</p>
        {loc?.desc && <p>{loc.desc}</p>}
      </Panel>
      <Panel title="Roads from here">
        {mapped && <p className="small muted">Travel by walking to the road out of the settlement. The costs below are what the journey will take.</p>}
        {(travel?.options ?? []).map(o => {
          const to = (o.params as { to: string }).to; const known = find('location', to)?.name ?? o.label;
          return mapped ? (
            <div key={to} className="rpg-kv"><span>{known}</span><b>{slotText(o.slots)}</b></div>
          ) : (
            <button key={to} className="rpg-btn" disabled={!o.ok} onClick={() => onTravel('travel', o.params)}>
              <span className="rpg-kv"><span>{o.label}</span><b>{slotText(o.slots)}</b></span>{!o.ok && <small className="bad">{o.why}</small>}
            </button>
          );
        })}
        {!travel?.options?.length && <p className="small muted">No known roads lead on from here.</p>}
      </Panel>
      <Panel title="Known places">
        {[...byRegion.entries()].map(([r, ids]) => <div key={r}><SectionHead>{r}</SectionHead><p>{ids.map(id => find('location', id)?.name ?? id).join(', ')}</p></div>)}
        {!byRegion.size && <p className="small muted">Nothing charted yet.</p>}
      </Panel>
    </PageFrame>
  );
}

export function JournalPage({ s, onBack }: { s: RunState; onBack: () => void }) {
  return (
    <PageFrame title="Journal" icon="journal" onBack={onBack}>
      <Panel>{journalContent(s) ?? <p className="muted">Nothing is written here yet.</p>}</Panel>
    </PageFrame>
  );
}

export function RecordsPage({ s, onBack }: { s: RunState; onBack: () => void }) {
  return (
    <PageFrame title="Records" icon="records" onBack={onBack}>
      <Panel title="Activity">
        <p className="small muted">The categorised activity record (battles, trades, training, discoveries) arrives in a later step. Until then this is the engine's own log, unfiltered.</p>
        <ul className="log">
          {s.log.slice(0, 40).map((l, i) => <li key={i} className={l.tone ? `log-${l.tone}` : ''}>{l.text}</li>)}
          {!s.log.length && <li className="muted">Nothing recorded yet.</li>}
        </ul>
      </Panel>
      <Panel title="Chronicle"><p className="small muted">Lifetime deeds and accomplishments will be kept here.</p></Panel>
    </PageFrame>
  );
}

type Ask = null | 'save' | 'title' | 'giveup';
export function SavePage({ s, onBack, onSave, onTitle, onGiveUp }: { s: RunState; onBack: () => void; onSave: () => void; onTitle: () => void; onGiveUp: () => void }) {
  const [ask, setAsk] = useState<Ask>(null);
  const slot = listSlots(store).find(x => x.slot === 'auto');
  const when = slot?.savedAt ? new Date(slot.savedAt).toLocaleString() : undefined;
  return (
    <PageFrame title="Save" icon="save" onBack={onBack}>
      <Panel title="Your life">
        <div className="rpg-kv"><span>{s.hero.name}</span><b>Age {ageYears(s)}</b></div>
        <div className="rpg-kv"><span>{formatTime(s)}</span><b>{find('location', s.location)?.name ?? s.location}</b></div>
        <p className="small muted">The game also saves by itself after everything you do. Last saved: {when ?? 'not yet on this device'}.</p>
      </Panel>
      <RpgButton kind="primary" onClick={() => setAsk('save')}>Save game</RpgButton>
      <RpgButton onClick={() => setAsk('title')}>Save and return to title</RpgButton>
      <RpgButton kind="danger" onClick={() => setAsk('giveup')}>Give up this life…</RpgButton>
      {ask === 'save' && <ConfirmBox title="Save game" text={<>Replace your saved life{when ? ` (saved ${when})` : ''} with this moment?</>} yes="Save" onYes={() => { setAsk(null); onSave(); }} onNo={() => setAsk(null)} />}
      {ask === 'title' && <ConfirmBox title="Return to title" text="Save this moment, replacing your saved life, and go back to the title screen?" yes="Save and leave" onYes={() => { setAsk(null); onTitle(); }} onNo={() => setAsk(null)} />}
      {ask === 'giveup' && <ConfirmBox title="Give up this life?" text="It counts as a death. This cannot be undone." yes="End this life" danger onYes={() => { setAsk(null); onGiveUp(); }} onNo={() => setAsk(null)} />}
    </PageFrame>
  );
}

export function SettingsPage({ settings, onOpacity, onBack }: { settings: UiSettings; onOpacity: (v: number) => void; onBack: () => void }) {
  return (
    <PageFrame title="Settings" icon="settings" onBack={onBack}>
      <Panel title="Controls">
        <label className="field">Control opacity: {Math.round(settings.controls.opacity * 100)}%
          <input type="range" min={Math.round(OPACITY_MIN * 100)} max={Math.round(OPACITY_MAX * 100)} step={5} value={Math.round(settings.controls.opacity * 100)}
            aria-label="Control opacity" onChange={e => onOpacity(Number(e.target.value) / 100)} />
        </label>
        <p className="small muted">How see-through the on-screen buttons are. Saved on this device.</p>
      </Panel>
      <Panel title="More to come"><p className="small muted">Control size and position, left-handed layout, tap-to-move, audio and display options will be added here.</p></Panel>
    </PageFrame>
  );
}
