/**
 * Save slots: view, save, load, delete, export and import. Used by the Save page in the game and by "Saved lives" on the title screen.
 * Every change to a slot asks first; an import is fully checked (the real loader and migrations) before any slot is touched, and a failed
 * check or write leaves every existing save as it was.
 */
import { useMemo, useRef, useState } from 'react';
import type { Slot, RunState } from '../../core';
import { SLOTS, deleteRun, slotKey } from '../../core';
import { store, getActiveSlot, loadChosen, saveToSlot, autosave } from '../game/engine';
import { MANUAL_SLOTS, SLOT_NAMES, describeSlots, exportText, friendlyError, lifeLine, placeLine, previewImport, type ImportPreview, type SlotInfo } from '../game/saves';
import { ConfirmBox, Panel, RpgButton } from './components';
import { ExportBox } from './ExportBox';
import { useStorageHealth } from '../game/useStorageHealth';

type Ask =
  | { kind: 'save' | 'load' | 'delete'; slot: Slot }
  | { kind: 'import'; slot: Slot };

const when = (t?: number) => (t ? new Date(t).toLocaleString() : 'unknown time');

function SlotBody({ i, held }: { i: SlotInfo; held: boolean }) {
  if (i.state === 'empty') return <p className="small muted">Empty.</p>;
  if (i.state === 'damaged') return <p className="small bad">This save cannot be read ({i.error}) It can still be exported or deleted.</p>;
  return (
    <>
      <div className="rpg-slot-main">{lifeLine(i)}</div>
      <div className="small">{placeLine(i)}</div>
      <div className={`small ${held ? 'bad' : 'muted'}`}>{held ? 'Memory only, not saved' : 'Saved'} {when(i.savedAt)}{i.state === 'ended' ? (i.heirs ? ' · this life has ended; an apprentice can carry it on' : ' · this life has ended') : ''}</div>
    </>
  );
}

export function SavesPanel({ s, onLoad }: { s?: RunState; onLoad: (run: RunState, slot: Slot) => void }) {
  const [tick, setTick] = useState(0);
  const refresh = () => setTick(n => n + 1);
  const [ask, setAsk] = useState<Ask | null>(null);
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);
  const opened = useRef(0);   // each press of Export starts a fresh box, with no old "copied" message
  const [exp, setExp] = useState<{ slot: Slot; text: string; n: number } | null>(null);
  const [imp, setImp] = useState<{ text: string; preview?: ImportPreview; error?: string; slot: Slot } | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const health = useStorageHealth();   // also re-reads the cards when saving stops or starts working
  const slots = useMemo(() => describeSlots(store), [tick, health]); // eslint-disable-line react-hooks/exhaustive-deps
  const info = (slot: Slot) => slots.find(x => x.slot === slot)!;
  const active = getActiveSlot();

  const doSave = (slot: Slot) => {
    if (!s) return;
    const err = saveToSlot(s, slot);
    setNote(err ? { text: `${err} ${SLOT_NAMES[slot]} was not changed. Export keeps a copy of a life as text.`, bad: true } : store.held(slotKey(slot)) ? { text: `Held in ${SLOT_NAMES[slot]} in memory only: it is lost when this page closes. Export it to keep it.`, bad: true } : { text: `Saved to ${SLOT_NAMES[slot]}.` });
    refresh();
  };
  const doLoad = (slot: Slot) => {
    try { if (s) autosave(s); const run = loadChosen(slot); onLoad(run, slot); } catch (e) { setNote({ text: `Could not load ${SLOT_NAMES[slot]}: ${friendlyError(e)}`, bad: true }); }
  };
  const doDelete = (slot: Slot) => {
    try { deleteRun(store, slot); setNote({ text: `${SLOT_NAMES[slot]} deleted.` }); if (exp?.slot === slot) setExp(null); } catch { setNote({ text: 'Could not delete that slot.', bad: true }); }
    refresh();
  };
  const doImport = (slot: Slot) => {
    if (!imp?.preview) return;
    const err = saveToSlot(imp.preview.run, slot);
    if (err) { setNote({ text: `${err} Your existing saves were not changed.`, bad: true }); return; }
    setNote(store.held(slotKey(slot))
      ? { text: `Imported ${imp.preview.info.name} into ${SLOT_NAMES[slot]}, in memory only: it is lost when this page closes. Choose Load to play it, and keep your copied text.`, bad: true }
      : { text: `Imported ${imp.preview.info.name} into ${SLOT_NAMES[slot]}. Choose Load to play it.` });
    setImp(null); refresh();
  };
  const check = (text: string) => {
    // validate here, never inside a state updater (an updater runs during render, where a throw would take the screen down)
    let preview: ImportPreview | undefined; let error: string | undefined;
    try { preview = previewImport(text); } catch (e) { error = (e as Error).message; }
    setImp(p => ({ slot: p?.slot ?? '1', text, preview, error }));
  };
  const askInfo = ask ? info(ask.slot) : undefined;
  const askName = ask ? SLOT_NAMES[ask.slot] : '';
  return (
    <>
      <Panel title="Saved lives">
        {health !== 'ok' && <p className="small bad" data-testid="saves-unsaved">Saving to this browser is not working. What is marked "memory only" is lost when this page closes: export it to keep it.</p>}
        <p className="small muted" data-testid="autosave-note">
          {health !== 'ok' ? <>Loading a life never overwrites a different one.</> : s
            ? <>The game saves by itself after everything you do, into <b>{SLOT_NAMES[active]}</b>. Saving to another slot keeps a copy of this moment, and loading a slot makes it the one that is kept up to date.</>
            : <>The Autosave slot is written automatically while you play. Slots 1 to 3 are only written when you save to them. Loading a life never overwrites a different one.</>}
        </p>
        {note && <p className={`small ${note.bad ? 'bad' : 'good'}`} role="status">{note.text}</p>}
        <ul className="rpg-slots">
          {SLOTS.map(slot => {
            const i = info(slot);
            const isActive = !!s && slot === active;
            return (
              <li key={slot} className={`rpg-slotcard ${isActive ? 'on' : ''}`} data-slot={slot}>
                <div className="rpg-slot-head"><b>{SLOT_NAMES[slot]}</b>{isActive && <span className="rpg-tag">Playing now</span>}{slot === 'auto' && <span className="rpg-tag dim">Automatic</span>}</div>
                <SlotBody i={i} held={store.held(slotKey(slot))} />
                <div className="rpg-slot-btns">
                  {s && slot !== 'auto' && <RpgButton kind="primary" ariaLabel={`Save to ${SLOT_NAMES[slot]}`} onClick={() => (i.state === 'empty' ? doSave(slot) : setAsk({ kind: 'save', slot }))}>Save here</RpgButton>}
                  {(i.state === 'ok' || i.heirs) && <RpgButton ariaLabel={`Load ${SLOT_NAMES[slot]}`} onClick={() => setAsk({ kind: 'load', slot })}>Load</RpgButton>}
                  {i.state !== 'empty' && <RpgButton ariaLabel={`Export ${SLOT_NAMES[slot]}`} onClick={() => { const text = exportText(store, slot); setExp(text ? { slot, text, n: ++opened.current } : null); }}>Export</RpgButton>}
                  {i.state !== 'empty' && <RpgButton kind="danger" ariaLabel={`Delete ${SLOT_NAMES[slot]}`} onClick={() => (isActive ? setNote({ text: `${SLOT_NAMES[slot]} holds the life you are playing, so it cannot be deleted now. Load or start another life first.`, bad: true }) : setAsk({ kind: 'delete', slot }))}>Delete</RpgButton>}
                </div>
              </li>
            );
          })}
        </ul>
      </Panel>

      {exp && (
        <Panel title={`Export: ${SLOT_NAMES[exp.slot]}`}>
          <ExportBox key={exp.n} text={exp.text} fileName={`arcane-life-${exp.slot === 'auto' ? 'autosave' : `slot-${exp.slot}`}.json`} onClose={() => setExp(null)} />
        </Panel>
      )}

      {imp ? (
        <Panel title="Import a saved life">
          <textarea className="rpg-textarea" value={imp.text} aria-label="Saved text to import" rows={4} placeholder="Paste saved text here" onChange={e => setImp({ slot: imp.slot, text: e.target.value })} />
          <input ref={file} type="file" accept=".json,.txt,application/json,text/plain" hidden aria-label="Choose a save file"
            onChange={async e => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; try { check(await f.text()); } catch { setImp({ slot: imp.slot, text: '', error: 'That file could not be read.' }); } }} />
          <div className="rpg-row">
            <RpgButton onClick={() => file.current?.click()}>Choose file…</RpgButton>
            <RpgButton onClick={() => check(imp.text)}>Check text</RpgButton>
          </div>
          {imp.error && <p className="small bad" role="alert">{imp.error} Nothing was changed.</p>}
          {imp.preview && (
            <div className="rpg-importok" role="status">
              <div className="rpg-slot-main">{lifeLine(imp.preview.info)}</div>
              <div className="small">{placeLine(imp.preview.info)}</div>
              <div className="small muted" id="import-slot-label">Import into:</div>
              <div className="rpg-seg" role="radiogroup" aria-labelledby="import-slot-label">
                {MANUAL_SLOTS.map(sl => <button key={sl} role="radio" aria-checked={imp.slot === sl} className={imp.slot === sl ? 'on' : ''} disabled={!!s && sl === active} title={!!s && sl === active ? 'This slot holds the life you are playing' : undefined} onClick={() => setImp({ ...imp, slot: sl })}>{SLOT_NAMES[sl]}{info(sl).state === 'empty' ? '' : ' (used)'}</button>)}
              </div>
              <RpgButton kind="primary" onClick={() => (info(imp.slot).state === 'empty' ? doImport(imp.slot) : setAsk({ kind: 'import', slot: imp.slot }))}>Import</RpgButton>
            </div>
          )}
          <div className="rpg-row"><RpgButton onClick={() => setImp(null)}>Cancel import</RpgButton></div>
        </Panel>
      ) : (
        <RpgButton onClick={() => { setImp({ slot: '1', text: '' }); setNote(null); }}>Import a saved life…</RpgButton>
      )}

      {ask?.kind === 'save' && askInfo && <ConfirmBox title={`Replace ${askName}?`} text={<>{askName} holds {askInfo.state === 'damaged' ? 'a damaged save' : lifeLine(askInfo)}. It will be replaced by this moment of {s?.hero.name}. This cannot be undone.</>} yes="Replace" danger onYes={() => { const sl = ask.slot; setAsk(null); doSave(sl); }} onNo={() => setAsk(null)} />}
      {ask?.kind === 'load' && askInfo && <ConfirmBox title={`Load ${askName}?`} text={<>Play {lifeLine(askInfo)}.{s ? (store.held(slotKey(active)) ? <> Your current life is in {SLOT_NAMES[active]} in memory only.</> : health === 'ok' ? <> Your current life stays saved in {SLOT_NAMES[active]}.</> : null) : null} {askName} will be kept up to date as you play.</>} yes="Load" onYes={() => { const sl = ask.slot; setAsk(null); doLoad(sl); }} onNo={() => setAsk(null)} />}
      {ask?.kind === 'delete' && askInfo && <ConfirmBox title={`Delete ${askName}?`} text={<>{askInfo.state === 'damaged' ? 'This damaged save' : lifeLine(askInfo)} will be erased for good. Export it first if you might want it back.</>} yes="Delete" danger onYes={() => { const sl = ask.slot; setAsk(null); doDelete(sl); }} onNo={() => setAsk(null)} />}
      {ask?.kind === 'import' && askInfo && <ConfirmBox title={`Replace ${askName}?`} text={<>{askName} holds {askInfo.state === 'damaged' ? 'a damaged save' : lifeLine(askInfo)}. Importing will replace it. This cannot be undone.</>} yes="Replace" danger onYes={() => { const sl = ask.slot; setAsk(null); doImport(sl); }} onNo={() => setAsk(null)} />}
    </>
  );
}
