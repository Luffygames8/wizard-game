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
import { DEFAULT_SETTINGS, OPACITY_MAX, OPACITY_MIN, SCALE_MAX, SCALE_MIN, controlLock, sanitizeSettings, type TextSize, type UiSettings } from '../settings';
import Controls from '../world/Controls';
import { ConfirmBox, Gold, PageFrame, Panel, PixIcon, RpgButton, SectionHead } from './components';

const ATTR_NAMES: Record<string, string> = { might: 'Might', agility: 'Agility', intellect: 'Intellect', willpower: 'Willpower', charisma: 'Charisma', luck: 'Luck' };
const RES_COLORS: Record<string, string> = { health: '#c0394f', stamina: '#d49a2a', sanity: '#4f95d6', mana: '#7a5cd6', vigor: '#d06a30', focus: '#34a98a' };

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

const SIZES: { id: TextSize; label: string }[] = [{ id: 'normal', label: 'Normal' }, { id: 'large', label: 'Large' }, { id: 'larger', label: 'Larger' }];
function Switch({ label, on, locked, onChange }: { label: string; on: boolean; locked?: string; onChange: (v: boolean) => void }) {
  return (
    <button className={`rpg-switch ${on ? 'on' : ''}`} role="switch" aria-checked={on} aria-disabled={!!locked && on} onClick={() => { if (locked && on) return; onChange(!on); }}>
      <span className="rpg-switch-label">{label}{locked && on && <small>{locked}</small>}</span><span className="rpg-switch-knob" aria-hidden="true">{on ? 'On' : 'Off'}</span>
    </button>
  );
}
/** Every device setting the game supports. All are device-local (never part of a save); none can lock the player out of the controls. */
export function SettingsPage({ settings, onChange, onBack }: { settings: UiSettings; onChange: (next: UiSettings) => void; onBack: () => void }) {
  const c = settings.controls;
  const setC = (patch: Omit<Partial<typeof c>, 'visible'> & { visible?: Partial<typeof c.visible> }) => onChange(sanitizeSettings({ ...settings, controls: { ...c, ...patch, visible: { ...c.visible, ...patch.visible } } }));
  return (
    <PageFrame title="Settings" icon="settings" onBack={onBack}>
      <Panel title="Controls">
        <div className="rpg-ctlpreview" aria-label="Preview of the on-screen controls"><Controls settings={c} onHold={() => undefined} onA={() => undefined} onB={() => undefined} onStart={() => undefined} /></div>
        <label className="field">Opacity: {Math.round(c.opacity * 100)}%
          <input type="range" min={Math.round(OPACITY_MIN * 100)} max={Math.round(OPACITY_MAX * 100)} step={5} value={Math.round(c.opacity * 100)} aria-label="Control opacity" onChange={e => setC({ opacity: Number(e.target.value) / 100 })} />
        </label>
        <label className="field">Size: {Math.round(c.scale * 100)}%
          <input type="range" min={Math.round(SCALE_MIN * 100)} max={Math.round(SCALE_MAX * 100)} step={5} value={Math.round(c.scale * 100)} aria-label="Control size" onChange={e => setC({ scale: Number(e.target.value) / 100 })} />
        </label>
        <div className="rpg-seg" role="radiogroup" aria-label="Layout">
          <button role="radio" aria-checked={c.actionSide === 'right'} className={c.actionSide === 'right' ? 'on' : ''} onClick={() => setC({ actionSide: 'right' })}>Right-handed</button>
          <button role="radio" aria-checked={c.actionSide === 'left'} className={c.actionSide === 'left' ? 'on' : ''} onClick={() => setC({ actionSide: 'left' })}>Left-handed</button>
        </div>
        <Switch label="Tap the world to walk" on={c.tapToMove} locked={controlLock(c, 'tapToMove')} onChange={v => setC({ tapToMove: v })} />
        <Switch label="Show the D-pad" on={c.visible.dpad} locked={controlLock(c, 'dpad')} onChange={v => setC({ visible: { dpad: v } })} />
        <Switch label="Show the A button" on={c.visible.a} locked={controlLock(c, 'a')} onChange={v => setC({ visible: { a: v } })} />
        <Switch label="Show the B button" on={c.visible.b} onChange={v => setC({ visible: { b: v } })} />
        <p className="small muted">The Start button is always shown: it leads back here. Settings are kept on this device only and never change your game.</p>
        <RpgButton onClick={() => onChange(sanitizeSettings({ ...settings, controls: DEFAULT_SETTINGS.controls }))}>Restore default controls</RpgButton>
      </Panel>
      <Panel title="Reading">
        <div className="rpg-seg" role="radiogroup" aria-label="Text size">
          {SIZES.map(z => <button key={z.id} role="radio" aria-checked={settings.textSize === z.id} className={settings.textSize === z.id ? 'on' : ''} onClick={() => onChange({ ...settings, textSize: z.id })}>{z.label}</button>)}
        </div>
        <p className="rpg-sample">Sample: “The road east is long, and the market closes at dusk.”</p>
        <p className="small muted">Applies to menus, lists and dialogue. The world picture scales to your screen by itself.</p>
      </Panel>
    </PageFrame>
  );
}
