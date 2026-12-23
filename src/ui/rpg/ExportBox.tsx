/** The text export of one saved life: the whole save, to copy (or download where the page allows it). Used by Saved lives and the storage notice. */
import { useRef, useState } from 'react';
import { RpgButton } from './components';

/** The hosted single-page build runs in a sandboxed viewer that ignores downloads, so it offers copying only (set by scripts/build-single-file.mjs). */
const HOSTED = !!import.meta.env.VITE_HOSTED;

export function ExportBox({ text, fileName, onClose }: { text: string; fileName: string; onClose: () => void }) {
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const download = () => {
    try {
      const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
      const a = document.createElement('a'); a.href = url; a.download = fileName; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNote({ text: 'File downloaded (check your downloads).' });
    } catch { setNote({ text: 'This browser would not download the file. Copy the text instead.', bad: true }); }
  };
  const copy = async () => {
    const done = () => setNote({ text: `Copied all ${text.length.toLocaleString()} characters.` });
    try { await navigator.clipboard.writeText(text); done(); return; } catch { /* refused: try the older way, then leave the text selected */ }
    const b = box.current;
    try { if (b) { b.focus(); b.setSelectionRange(0, b.value.length); if (document.execCommand('copy')) { done(); return; } } } catch { /* reported below */ }
    setNote({ text: 'Copying is blocked here. The text in the box is selected: copy it from the menu that appears, or hold inside the box and choose Select All, then Copy.', bad: true });
  };
  return (
    <>
      <p className="small muted">This text is the whole save ({text.length.toLocaleString()} characters). Copy all of it into a note or message to yourself; Import brings it back, here or on another device.</p>
      <textarea ref={box} className="rpg-textarea" readOnly value={text} aria-label="Exported save text" onFocus={e => e.currentTarget.select()} rows={4} />
      <div className="rpg-row">
        <RpgButton onClick={copy}>Copy text</RpgButton>
        {!HOSTED && <RpgButton onClick={download}>Download file</RpgButton>}
        <RpgButton onClick={onClose}>Close</RpgButton>
      </div>
      {note && <p className={`small ${note.bad ? 'bad' : 'good'}`} data-testid="export-note" role="status">{note.text}</p>}
    </>
  );
}
