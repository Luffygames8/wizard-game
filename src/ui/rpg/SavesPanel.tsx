/**
 * Save slots: view, save, load, delete, export and import. Used by the Save page in the game and by "Saved lives" on the title screen.
 * Every change to a slot asks first; an import is fully checked (the real loader and migrations) before any slot is touched, and a failed
 * check or write leaves every existing save as it was.
 */
import { useMemo, useRef, useState } from 'react';
import type { Slot, RunState } from '../../core';
import { SLOTS, deleteRun } from '../../core';
import { store, getActiveSlot, loadChosen, saveToSlot, autosave } from '../game/engine';
import { MANUAL_SLOTS, SLOT_NAMES, describeSlots, exportText, friendlyError, lifeLine, placeLine, previewImport, type ImportPreview, type SlotInfo } from '../game/saves';
import { ConfirmBox, Panel, RpgButton } from './components';

type Ask =
  | { kind: 'save' | 'load' | 'delete'; slot: Slot }
  | { kind: 'import'; slot: Slot };

/** The hosted single-page build runs in a sandboxed viewer that ignores downloads, so it offers copying only (set by scripts/build-single-file.mjs). */
const HOSTED = !!import.meta.env.VITE_HOSTED;

const when = (t?: number) => (t ? new Date(t).toLocaleString() : 'unknown time');

function SlotBody({ i }: { i: SlotInfo }) {
  if (i.state === 'empty') return <p className="small muted">Empty.</p>;
  if (i.state === 'damaged') return <p className="small bad">This save cannot be read ({i.error}) It can still be exported or deleted.</p>;
  return (
    <>
      <div className="rpg-slot-main">{lifeLine(i)}</div>
      <div className="small">{placeLine(i)}</div>
      <div className="small muted">Saved {when(i.savedAt)}{i.state === 'ended' ? ' · this life has ended' : ''}</div>
    </>
  );
}

export function SavesPanel({ s, onLoad }: { s?: RunState; onLoad: (run: RunState, slot: Slot) => void }) {
  const [tick, setTick] = useState(0);
  const refresh = () => setTick(n => n + 1);
  const [ask, setAsk] = useState<Ask | null>(null);
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);
  const [exp, setExp] = useState<{ slot: Slot; text: string } | null>(null);
  const [expNote, setExpNote] = useState<{ text: string; bad?: boolean } | null>(null);
  const [imp, setImp] = useState<{ text: string; preview?: ImportPreview; error?: string; slot: Slot } | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const expBox = useRef<HTMLTextAreaElement>(null);
  const slots = useMemo(() => describeSlots(store), [tick]); // eslint-disable-line react-hooks/exhaustive-deps
  const info = (slot: Slot) => slots.find(x => x.slot === slot)!;
  const active = getActiveSlot();

  const doSave = (slot: Slot) => {
    if (!s) return;
    const err = saveToSlot(s, slot);
    setNote(err ? { text: err, bad: true } : { text: `Saved to ${SLOT_NAMES[slot]}.` });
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
    setNote({ text: `Imported ${imp.preview.info.name} into ${SLOT_NAMES[slot]}. Choose Load to play it.` });
    setImp(null); refresh();
  };
  const check = (text: string) => {
    // validate here, never inside a state updater (an updater runs during render, where a throw would take the screen down)
    let preview: ImportPreview | undefined; let error: string | undefined;
    try { preview = previewImport(text); } catch (e) { error = (e as Error).message; }
    setImp(p => ({ slot: p?.slot ?? '1', text, preview, error }));
  };
  const download = (slot: Slot, text: string) => {
    try {
      const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
      const a = document.createElement('a'); a.href = url; a.download = `arcane-life-${slot === 'auto' ? 'autosave' : `slot-${slot}`}.json`; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setExpNote({ text: 'File downloaded (check your downloads).' });
    } catch { setExpNote({ text: 'This browser would not download the file. Copy the text instead.', bad: true }); }
  };
  const copy = async (text: string) => {
    const done = () => setExpNote({ text: `Copied all ${text.length.toLocaleString()} characters.` });
    try { await navigator.clipboard.writeText(text); done(); return; } catch { /* refused: try the older way, then leave the text selected */ }
    const box = expBox.current;
    try { if (box) { box.focus(); box.setSelectionRange(0, box.value.length); if (document.execCommand('copy')) { done(); return; } } } catch { /* reported below */ }
    setExpNote({ text: 'Copying is blocked here. The text in the box is selected: copy it from the menu that appears, or hold inside the box and choose Select All, then Copy.', bad: true });
  };

  const askInfo = ask ? info(ask.slot) : undefined;
  const askName = ask ? SLOT_NAMES[ask.slot] : '';
  return (
    <>
      <Panel title="Saved lives">
        <p className="small muted" data-testid="autosave-note">
          {s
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
                <SlotBody i={i} />
                <div className="rpg-slot-btns">
                  {s && slot !== 'auto' && <RpgButton kind="primary" ariaLabel={`Save to ${SLOT_NAMES[slot]}`} onClick={() => (i.state === 'empty' ? doSave(slot) : setAsk({ kind: 'save', slot }))}>Save here</RpgButton>}
                  {i.state === 'ok' && <RpgButton ariaLabel={`Load ${SLOT_NAMES[slot]}`} onClick={() => setAsk({ kind: 'load', slot })}>Load</RpgButton>}
                  {i.state !== 'empty' && <RpgButton ariaLabel={`Export ${SLOT_NAMES[slot]}`} onClick={() => { const text = exportText(store, slot); setExpNote(null); setExp(text ? { slot, text } : null); }}>Export</RpgButton>}
                  {i.state !== 'empty' && <RpgButton kind="danger" ariaLabel={`Delete ${SLOT_NAMES[slot]}`} onClick={() => (isActive ? setNote({ text: `${SLOT_NAMES[slot]} holds the life you are playing, so it cannot be deleted now. Load or start another life first.`, bad: true }) : setAsk({ kind: 'delete', slot }))}>Delete</RpgButton>}
                </div>
              </li>
            );
          })}
        </ul>
      </Panel>

      {exp && (
        <Panel title={`Export: ${SLOT_NAMES[exp.slot]}`}>
          <p className="small muted">This text is the whole save ({exp.text.length.toLocaleString()} characters). Copy all of it into a note or message to yourself; Import brings it back, here or on another device.</p>
          <textarea ref={expBox} className="rpg-textarea" readOnly value={exp.text} aria-label="Exported save text" onFocus={e => e.currentTarget.select()} rows={4} />
          <div className="rpg-row">
            <RpgButton onClick={() => copy(exp.text)}>Copy text</RpgButton>
            {!HOSTED && <RpgButton onClick={() => download(exp.slot, exp.text)}>Download file</RpgButton>}
            <RpgButton onClick={() => setExp(null)}>Close</RpgButton>
          </div>
          {expNote && <p className={`small ${expNote.bad ? 'bad' : 'good'}`} data-testid="export-note" role="status">{expNote.text}</p>}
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
      {ask?.kind === 'load' && askInfo && <ConfirmBox title={`Load ${askName}?`} text={<>Play {lifeLine(askInfo)}.{s ? <> Your current life stays saved in {SLOT_NAMES[active]}.</> : null} {askName} will be kept up to date as you play.</>} yes="Load" onYes={() => { const sl = ask.slot; setAsk(null); doLoad(sl); }} onNo={() => setAsk(null)} />}
      {ask?.kind === 'delete' && askInfo && <ConfirmBox title={`Delete ${askName}?`} text={<>{askInfo.state === 'damaged' ? 'This damaged save' : lifeLine(askInfo)} will be erased for good. Export it first if you might want it back.</>} yes="Delete" danger onYes={() => { const sl = ask.slot; setAsk(null); doDelete(sl); }} onNo={() => setAsk(null)} />}
      {ask?.kind === 'import' && askInfo && <ConfirmBox title={`Replace ${askName}?`} text={<>{askName} holds {askInfo.state === 'damaged' ? 'a damaged save' : lifeLine(askInfo)}. Importing will replace it. This cannot be undone.</>} yes="Replace" danger onYes={() => { const sl = ask.slot; setAsk(null); doImport(sl); }} onNo={() => setAsk(null)} />}
    </>
  );
}
