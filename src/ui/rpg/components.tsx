/** The shared look: forest-green headers, parchment panels, antique-gold borders, pixel icons and a selection cursor. Every menu page is built from these. */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { iconUrl } from './pixicons';
import { pushInputHandler, type PadKey } from './input';
import { activateFocus, adjustFocus, moveFocus } from './padfocus';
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

export interface MenuEntry { id: string; label: string; icon?: string; /** replaces the icon (an item slot, for example) */ lead?: ReactNode; hint?: string; /** right-aligned detail (a price, a duration) */ meta?: string; /** a line of its own under the label (equipment comparison) */ extra?: ReactNode; /** shown greyed with `why` under it; choosing it does nothing */ disabled?: boolean; why?: string }
/** A vertical list with a cursor. Tapping a row moves the cursor and chooses it; the pad moves the cursor and A chooses (see useListInput). */
export function MenuList({ items, index, onIndex, onChoose, iconPx = 36 }: { items: MenuEntry[]; index: number; onIndex: (i: number) => void; onChoose: (e: MenuEntry) => void; iconPx?: number }) {
  return (
    <ul className="rpg-list" role="menu">
      {items.map((e, i) => (
        <li key={e.id} role="none">
          <button role="menuitem" className={`rpg-item ${i === index ? 'on' : ''} ${e.disabled ? 'disabled' : ''}`} aria-disabled={e.disabled || undefined} onClick={() => { onIndex(i); onChoose(e); }}>
            <span className="rpg-cursor" aria-hidden="true" />
            {e.lead ?? (e.icon && <PixIcon name={e.icon} size={iconPx} />)}
            <span className="rpg-item-label">{e.label}{e.disabled && e.why ? <small className="rpg-why">{e.why}</small> : e.hint && <small>{e.hint}</small>}{e.extra}</span>
            {e.meta && <span className="rpg-item-meta">{e.meta}</span>}
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Pad control for a list: north/south move the cursor (wrapping), A chooses, B cancels. */
export function useListInput(opts: { count: number; index: number; setIndex: (i: number) => void; onChoose: () => void; onCancel: () => void; onSide?: (dir: 'e' | 'w') => void; active?: boolean }) {
  const ref = useRef(opts); ref.current = opts;
  useEffect(() => {
    if (opts.active === false) return;
    return pushInputHandler((k: PadKey) => {
      const o = ref.current; const n = Math.max(1, o.count);
      if (k === 'n') o.setIndex((o.index + n - 1) % n);
      else if (k === 's') o.setIndex((o.index + 1) % n);
      else if (k === 'a') o.onChoose();
      else if ((k === 'e' || k === 'w') && o.onSide) o.onSide(k);
      else if (k === 'b' || k === 'start') o.onCancel();
    });
  }, [opts.active]); // eslint-disable-line react-hooks/exhaustive-deps
}

/** A full-screen page: green title bar with its own Back, parchment body. B goes back; up/down scroll. No permanent navigation bar. */
export function PageFrame({ title, icon, onBack, right, children, ownInput, fill, onSide }: { title: string; icon?: string; onBack: () => void; right?: ReactNode; children: ReactNode; /** the page handles the pad itself (a Bag-style screen): no default Back/scroll handler */ ownInput?: boolean; /** the body does not scroll; the page lays itself out to the screen */ fill?: boolean; /** left/right on the pad (a page with tabs) */ onSide?: (dir: 'e' | 'w') => void }) {
  const body = useRef<HTMLDivElement>(null);
  const back = useRef(onBack); back.current = onBack;
  const side = useRef(onSide); side.current = onSide;
  useEffect(() => ownInput ? undefined : pushInputHandler(k => {
    const b = body.current;
    if (k === 'b' || k === 'start') back.current();
    else if (k === 'n') { if (!b || !moveFocus(b, -1)) b?.scrollBy({ top: -80 }); }
    else if (k === 's') { if (!b || !moveFocus(b, 1)) b?.scrollBy({ top: 80 }); }
    else if (k === 'a') { if (b) activateFocus(b); }
    else if (k === 'e' || k === 'w') { if (!(b && adjustFocus(b, k === 'e' ? 1 : -1)) && side.current) side.current(k); }
  }), []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="rpg rpg-page" role="dialog" aria-modal="true" aria-label={title}>
      <header className="rpg-pagebar">
        <button className="rpg-back" onClick={onBack} aria-label="Back">◀ Back</button>
        <h1 className="grow">{icon && <PixIcon name={icon} size={24} />}{title}</h1>
        {right}
      </header>
      <div className={`rpg-pagebody${fill ? ' fill' : ''}`} ref={body}>{children}</div>
    </div>
  );
}

/** A small yes/no box over a page. B cancels. */
export function ConfirmBox({ title, text, yes, no = 'Cancel', danger, onYes, onNo }: { title: string; text: ReactNode; yes: string; no?: string; danger?: boolean; onYes: () => void; onNo: () => void }) {
  const cancel = useRef(onNo); cancel.current = onNo;
  const confirm = useRef(onYes); confirm.current = onYes;
  // the pad highlights one of the two buttons; it starts on the safe one (Cancel)
  const [pick, setPick] = useState<'no' | 'yes'>('no');
  useEffect(() => { (document.activeElement as HTMLElement | null)?.blur?.(); }, []); // the opening button must not keep Enter
  const pickRef = useRef(pick); pickRef.current = pick;
  useEffect(() => pushInputHandler(k => {
    if (k === 'b') cancel.current();
    else if (k === 'e' || k === 's') setPick('yes');
    else if (k === 'w' || k === 'n') setPick('no');
    else if (k === 'a') (pickRef.current === 'yes' ? confirm : cancel).current();
  }), []);
  return (
    <div className="rpg rpg-confirm-back" onClick={e => { if (e.target === e.currentTarget) onNo(); }}>
      <Panel title={title} className="rpg-confirm">
        <div className="rpg-confirm-text">{text}</div>
        <div className="rpg-row">
          <button className={`rpg-btn rpg-btn-plain${pick === 'no' ? ' padsel' : ''}`} onClick={onNo}>{no}</button>
          <button className={`rpg-btn rpg-btn-${danger ? 'danger' : 'primary'}${pick === 'yes' ? ' padsel' : ''}`} onClick={onYes}>{yes}</button>
        </div>
      </Panel>
    </div>
  );
}

/**
 * A list of choices driven by touch, the pad and the keyboard: up/down move the cursor, A chooses, B cancels. Disabled rows are shown with their
 * reason and ignore A. `onSide` (left/right) lets a panel switch tabs.
 */
export function ChoiceRows({ items, onPick, onCancel, onSide, iconPx = 24, start = 0, controlled }: {
  items: MenuEntry[]; onPick: (e: MenuEntry) => void; onCancel?: () => void; onSide?: (dir: 'e' | 'w') => void; iconPx?: number; start?: number;
  /** the parent owns the highlighted row (it previews it): tapping only highlights, A confirms */
  controlled?: { index: number; setIndex: (i: number) => void; onChoose: () => void };
}) {
  const first = items.findIndex(x => !x.disabled);
  const [i, setI] = useState(Math.max(0, Math.min(start, items.length - 1)) || Math.max(0, first));
  const cur = controlled ? controlled.index : i;
  const set = controlled ? controlled.setIndex : setI;
  const idx = Math.min(cur, Math.max(0, items.length - 1));
  const pick = (e?: MenuEntry) => { if (e && !e.disabled) onPick(e); };
  useListInput({ count: items.length, index: idx, setIndex: set, onChoose: controlled ? controlled.onChoose : () => pick(items[idx]), onCancel: onCancel ?? (() => undefined), onSide });
  if (!items.length) return <p className="small muted">Nothing here right now.</p>;
  return <MenuList items={items} index={idx} onIndex={set} onChoose={controlled ? () => undefined : pick} iconPx={iconPx} />;
}

/** A framed panel that rises from the bottom over the world, with a name plate. The world stays visible above it; touches outside do nothing. */
export function BottomPanel({ title, tag, onClose, children, right, modal }: { title: string; tag?: string; onClose?: () => void; children: ReactNode; right?: ReactNode; /** swallow touches outside it (an event that must be answered) */ modal?: boolean }) {
  return (
    <div className={`rpg rpg-sheet-back${modal ? ' blocking' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
      <section className="rpg-panel rpg-sheet">
        <header className="rpg-head">
          <h2 className="grow">{title}</h2>{tag && <span className="rpg-tag">{tag}</span>}{right}
          {onClose && <button className="rpg-x" onClick={onClose} aria-label="Close">✕</button>}
        </header>
        <div className="rpg-body rpg-sheet-body">{children}</div>
      </section>
    </div>
  );
}

/** For panels with no list: A or B dismisses. */
export function useDismissInput(onClose: () => void) {
  const f = useRef(onClose); f.current = onClose;
  useEffect(() => pushInputHandler(k => { if (k === 'a' || k === 'b') f.current(); }), []);
}
