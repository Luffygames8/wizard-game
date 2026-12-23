/**
 * The warning that progress is not reaching the browser (docs/STORAGE_SAFETY.md). It interrupts once per page load for each kind of problem and
 * then stays as a small marker that reopens it. It never changes the life being played.
 */
import { useEffect, useRef, useState } from 'react';
import { serialize, type RunState } from '../../core';
import { store } from './engine';
import { useStorageHealth } from './useStorageHealth';
import { ExportBox } from '../rpg/ExportBox';
import { Panel, RpgButton } from '../rpg/components';
import { installKeyRouting, pushInputHandler } from '../rpg/input';

const seen = new Set<string>();

const TEXT = {
  unavailable: 'This page cannot use your browser\'s storage, so your progress is held in memory only. Closing or reloading the page may lose it.',
  failing: 'Your browser is refusing to save (its storage may be full or blocked). What you play now is held in memory only, and closing or reloading the page may lose it. Saves made before this are still in the browser.',
};

export default function StorageNotice({ run, onRecovered }: { run?: RunState; onRecovered: () => void }) {
  const health = useStorageHealth();
  const [open, setOpen] = useState(false);
  const [exported, setExported] = useState<string | null>(null);
  const [retried, setRetried] = useState(false);
  const was = useRef(health);
  const close = () => { setOpen(false); setExported(null); setRetried(false); };
  useEffect(() => {
    if (health === 'ok') { if (was.current !== 'ok') { close(); onRecovered(); } }
    else if (!seen.has(health)) { seen.add(health); setOpen(true); }
    was.current = health;
  }, [health]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!open) return;
    (document.activeElement as HTMLElement | null)?.blur?.();   // Enter must not press the button behind the notice
    const stop = installKeyRouting(), pop = pushInputHandler(k => { if (k === 'b') close(); });
    return () => { pop(); stop(); };
  }, [open]);

  if (health === 'ok') return null;
  if (!open) return <button className="storage-mark" data-testid="storage-mark" onClick={() => setOpen(true)} aria-label="Not saved: progress is held in memory only">⚠ Not saved</button>;
  return (
    <div className="rpg storage-back">
      <Panel title="Progress is not being saved" className="storage-box">
        <div role="alertdialog" aria-label="Progress is not being saved" data-testid="storage-notice">
          <p className="rpg-confirm-text">{TEXT[health]}</p>
          <p className="small muted">Legacy and unlocks are affected too, and the text export of a life does not include them.</p>
          {retried && <p className="small bad" role="status">It still cannot save.</p>}
          {exported ? <ExportBox text={exported} fileName="arcane-life-current.json" onClose={() => setExported(null)} /> : (
            <>
              <p className="small muted">{run ? 'You can keep playing. To keep this life, copy its text and bring it back later with Import in Saved lives.' : 'You can still play. To keep a life, use Export in Saved lives before closing the page.'}</p>
              <div className="rpg-row">
                {run && <RpgButton kind="primary" onClick={() => setExported(serialize(run))}>Export this life</RpgButton>}
                {health === 'failing' && <RpgButton onClick={() => setRetried(!store.retry())}>Try saving again</RpgButton>}
                <RpgButton onClick={close}>I understand</RpgButton>
              </div>
            </>
          )}
        </div>
      </Panel>
    </div>
  );
}
