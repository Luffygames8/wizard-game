/** The shared look: forest-green headers, parchment panels, antique-gold borders, pixel icons and a selection cursor. Every menu page is built from these. */
import { useEffect, useRef, type ReactNode } from 'react';
import { iconUrl } from './pixicons';
import { pushInputHandler, type PadKey } from './input';
import '@fontsource/pixelify-sans/latin-400.css';
import '@fontsource/pixelify-sans/latin-700.css';
import '@fontsource/atkinson-hyperlegible/latin-400.css';
import '@fontsource/atkinson-hyperlegible/latin-700.css';
import './rpg.css';

export function PixIcon({ name, size = 32, className = '' }: { name: string; size?: number; className?: string }) {
  const url = iconUrl(name);
  return <img className={`rpg-icon ${className}`} src={url} width={size} height={size} alt="" aria-hidden="true" draggable={false} />;
}

/** A framed parchment panel with an optional green title bar. */
export function Panel({ title, icon, right, children, className = '' }: { title?: ReactNode; icon?: string; right?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rpg-panel ${className}`}>
      {title && <header className="rpg-head">{icon && <PixIcon name={icon} size={24} />}<h2 className="grow">{title}</h2>{right}</header>}
      <div className="rpg-body">{children}</div>
    </section>
  );
}

export function SectionHead({ children }: { children: ReactNode }) { return <h3 className="rpg-section">{children}</h3>; }

export function Gold({ amount }: { amount: number }) { return <span className="rpg-gold"><PixIcon name="coin" size={24} />{amount} Gold</span>; }

export function RpgButton({ children, onClick, kind = 'plain', disabled, ariaLabel }: { children: ReactNode; onClick: () => void; kind?: 'plain' | 'primary' | 'danger'; disabled?: boolean; ariaLabel?: string }) {
  return <button className={`rpg-btn rpg-btn-${kind}`} onClick={onClick} disabled={disabled} aria-label={ariaLabel}>{children}</button>;
}

export interface MenuEntry { id: string; label: string; icon?: string; hint?: string }
/** A vertical list with a cursor. Tapping a row moves the cursor and chooses it; the pad moves the cursor and A chooses (see useListInput). */
export function MenuList({ items, index, onIndex, onChoose, iconPx = 36 }: { items: MenuEntry[]; index: number; onIndex: (i: number) => void; onChoose: (e: MenuEntry) => void; iconPx?: number }) {
  return (
    <ul className="rpg-list" role="menu">
      {items.map((e, i) => (
        <li key={e.id} role="none">
          <button role="menuitem" className={`rpg-item ${i === index ? 'on' : ''}`} onClick={() => { onIndex(i); onChoose(e); }} onPointerEnter={() => undefined}>
            <span className="rpg-cursor" aria-hidden="true" />
            {e.icon && <PixIcon name={e.icon} size={iconPx} />}
            <span className="rpg-item-label">{e.label}{e.hint && <small>{e.hint}</small>}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Pad control for a list: north/south move the cursor (wrapping), A chooses, B cancels. */
export function useListInput(opts: { count: number; index: number; setIndex: (i: number) => void; onChoose: () => void; onCancel: () => void; active?: boolean }) {
  const ref = useRef(opts); ref.current = opts;
  useEffect(() => {
    if (opts.active === false) return;
    return pushInputHandler((k: PadKey) => {
      const o = ref.current; const n = Math.max(1, o.count);
      if (k === 'n') o.setIndex((o.index + n - 1) % n);
      else if (k === 's') o.setIndex((o.index + 1) % n);
      else if (k === 'a') o.onChoose();
      else if (k === 'b' || k === 'start') o.onCancel();
    });
  }, [opts.active]); // eslint-disable-line react-hooks/exhaustive-deps
}

/** A full-screen page: green title bar with its own Back, parchment body. B goes back; up/down scroll. No permanent navigation bar. */
export function PageFrame({ title, icon, onBack, right, children }: { title: string; icon?: string; onBack: () => void; right?: ReactNode; children: ReactNode }) {
  const body = useRef<HTMLDivElement>(null);
  const back = useRef(onBack); back.current = onBack;
  useEffect(() => pushInputHandler(k => {
    if (k === 'b' || k === 'start') back.current();
    else if (k === 'n') body.current?.scrollBy({ top: -80 });
    else if (k === 's') body.current?.scrollBy({ top: 80 });
  }), []);
  return (
    <div className="rpg rpg-page" role="dialog" aria-modal="true" aria-label={title}>
      <header className="rpg-pagebar">
        <button className="rpg-back" onClick={onBack} aria-label="Back">◀ Back</button>
        <h1 className="grow">{icon && <PixIcon name={icon} size={24} />}{title}</h1>
        {right}
      </header>
      <div className="rpg-pagebody" ref={body}>{children}</div>
    </div>
  );
}

/** A small yes/no box over a page. B cancels. */
export function ConfirmBox({ title, text, yes, no = 'Cancel', danger, onYes, onNo }: { title: string; text: ReactNode; yes: string; no?: string; danger?: boolean; onYes: () => void; onNo: () => void }) {
  const cancel = useRef(onNo); cancel.current = onNo;
  useEffect(() => pushInputHandler(k => { if (k === 'b') cancel.current(); }), []);
  return (
    <div className="rpg rpg-confirm-back" onClick={e => { if (e.target === e.currentTarget) onNo(); }}>
      <Panel title={title} className="rpg-confirm">
        <div className="rpg-confirm-text">{text}</div>
        <div className="rpg-row">
          <RpgButton onClick={onNo}>{no}</RpgButton>
          <RpgButton kind={danger ? 'danger' : 'primary'} onClick={onYes}>{yes}</RpgButton>
        </div>
      </Panel>
    </div>
  );
}
