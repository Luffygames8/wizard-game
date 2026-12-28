/**
 * The Bag: pockets, a slot grid (or a list), a compact detail pane and the item's own actions. It reads the one authoritative item system
 * (allItems) and performs only the engine's actions; it owns no inventory state. Portrait: pocket strip, the slot grid, the detail pane under it
 * (only as tall as it needs, absent when nothing is selected). Landscape: pockets, slots and detail side by side. Pad: arrows move, left/right
 * (grid: along the row) pockets with L/R on the strip, A actions, B back.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { allItems, formatDuration, type ItemView, type RunState } from '../../core';
import { ConfirmBox, ChoiceRows, Gold, MenuList, PageFrame, PixIcon, RpgButton, SectionHead, type MenuEntry } from './components';
import { pushInputHandler } from './input';
import ItemSlot from './items/ItemSlot';
import Chips from './char/Chips';
import { netChanges } from './char/compare';
import { POCKETS, bagItems, describeItem, iconForItem, itemActions, pocketCounts, rarityOf, type ItemAction, type PocketId } from './items/catalog';

export type BagView = 'grid' | 'list';

export function ItemDetail({ s, item, onAction, actionMode, onActionDone }: { s: RunState; item: ItemView; onAction: (a: ItemAction) => void; actionMode: boolean; onActionDone: () => void }) {
  const info = useMemo(() => describeItem(s, item), [s, item]);
  const [more, setMore] = useState(false);
  const acts = itemActions(s, item);
  const r = rarityOf(item);
  useEffect(() => setMore(false), [item.ref]);
  const rows: (MenuEntry & { act: ItemAction })[] = acts.map(a => ({ id: a.key, label: a.label, meta: a.view.minutes > 0 ? formatDuration(a.view.minutes) : undefined, disabled: !a.view.ok, why: a.view.why, act: a, hint: a.view.ok ? a.view.desc : undefined }));
  const shown = more ? info.facts : info.facts.slice(0, 3);
  return (
    <div className="rpg-detail" style={{ ['--rim' as string]: r.color }}>
      <div className="rpg-detail-head">
        <ItemSlot item={{ ...item, qty: 1 }} size={52} icon={iconForItem(s, item)} />
        <div className="rpg-detail-title">
          <h3>{item.name}</h3>
          <span className="rpg-rarity" style={{ color: r.color }}>◆ {r.word}</span>
        </div>
        <div className="rpg-qtybadge" aria-label={`Quantity ${item.qty}`}><small>Qty</small><b>{item.qty}</b></div>
      </div>
      {item.equipped && <span className="rpg-eqtag">Equipped</span>}
      {info.desc && <p className="rpg-detail-desc">{info.desc}</p>}
      {acts.map(a => a.preview?.ok ? (
        <div key={a.key} className="rpg-compare">
          <b>{a.label === 'Equip' ? 'If equipped' : 'If taken off'}{a.preview.displaced.length ? ` (${a.preview.displaced.join(', ')} comes off)` : ''}:</b>
          <Chips chips={netChanges(a.preview)} none="No change to your figures" />
        </div>
      ) : null)}
      {info.effects.length > 0 && <ul className="rpg-effects">{info.effects.map((e, i) => <li key={i}>{e}</li>)}</ul>}
      {shown.length > 0 && <dl className="rpg-facts">{shown.map((f, i) => <div key={i}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}</dl>}
      {info.facts.length > 3 && <button className="rpg-more" onClick={() => setMore(m => !m)}>{more ? 'Fewer details ▴' : `More details (${info.facts.length - 3}) ▾`}</button>}
      <div className="rpg-detail-foot">
        <span className="rpg-valuechip"><PixIcon name="coin" size={24} />{item.value} G</span>
        {acts.length > 0 && (
          actionMode
            ? <div className="rpg-detail-actionlist"><ChoiceRows items={rows} onCancel={onActionDone} onPick={e => onAction((e as (typeof rows)[number]).act)} /></div>
            : <div className="rpg-actions">{acts.map(a => <RpgButton key={a.key} kind="primary" disabled={!a.view.ok} onClick={() => onAction(a)}>{a.label}{a.view.minutes > 0 ? ` · ${formatDuration(a.view.minutes)}` : ''}</RpgButton>)}</div>
        )}
      </div>
      {acts.some(a => !a.view.ok) && <p className="rpg-why">{acts.find(a => !a.view.ok)?.view.why}</p>}
    </div>
  );
}

/** The traditional grid: framed slots, empty ones behind to give the bag its shape. Capacity is NOT limited; more rows simply appear. */
function SlotGrid({ s, items, index, onIndex, gridRef }: { s: RunState; items: ItemView[]; index: number; onIndex: (i: number) => void; gridRef: React.RefObject<HTMLDivElement> }) {
  const empties = Math.max(0, 25 - items.length);
  return (
    <div className="rpg-grid" ref={gridRef} role="listbox" aria-label="Items">
      {items.map((v, i) => (
        <button key={v.ref} role="option" aria-selected={i === index} aria-label={`${v.name}${v.qty > 1 ? `, ${v.qty}` : ''}, ${rarityOf(v).word}${v.equipped ? ', equipped' : ''}`}
          className={`rpg-gcell ${i === index ? 'on' : ''}`} onClick={() => onIndex(i)}>
          <ItemSlot item={v} size={56} icon={iconForItem(s, v)} />
        </button>
      ))}
      {Array.from({ length: empties }, (_, i) => <span key={`e${i}`} className="rpg-gcell empty" aria-hidden="true"><span className="rpg-slot rpg-slot-empty" style={{ width: 56, height: 56 }} /></span>)}
    </div>
  );
}

export default function BagPage({ s, onBack, perform, view, onView }: { s: RunState; onBack: () => void; perform: (id: string, params?: unknown) => void; view: BagView; onView: (v: BagView) => void }) {
  const [pocket, setPocket] = useState<PocketId>('all');
  const [index, setIndex] = useState(0);
  const [actionMode, setActionMode] = useState(false);
  const [confirm, setConfirm] = useState<ItemAction | null>(null);
  const everything = allItems(s);
  const items = bagItems(everything, pocket);
  const counts = pocketCounts(everything);
  const idx = Math.min(index, Math.max(0, items.length - 1));
  const item: ItemView | undefined = items[idx];
  const gridRef = useRef<HTMLDivElement>(null);

  // the pad. Latest values through a ref; one registration. In the grid, up/down move by a whole row.
  const L = useRef({ pocket, idx, n: items.length, hasActs: false, onBack, view });
  L.current = { pocket, idx, n: items.length, hasActs: !!item && itemActions(s, item).length > 0, onBack, view };
  useEffect(() => pushInputHandler(k => {
    const c = L.current; const pi = POCKETS.findIndex(p => p.id === c.pocket);
    const cols = c.view === 'grid' ? columnsOf(gridRef.current) : 1;
    const go = (to: number) => { setIndex(Math.max(0, Math.min(c.n - 1, to))); setActionMode(false); };
    if (c.n && k === 'n') go(c.view === 'grid' ? c.idx - cols : (c.idx + c.n - 1) % c.n);
    else if (c.n && k === 's') go(c.view === 'grid' ? c.idx + cols : (c.idx + 1) % c.n);
    else if (c.n && c.view === 'grid' && (k === 'w' || k === 'e') && !(k === 'w' && c.idx % cols === 0) && !(k === 'e' && (c.idx % cols === cols - 1 || c.idx === c.n - 1))) go(c.idx + (k === 'e' ? 1 : -1));
    else if (k === 'w' || k === 'e') {   // list view, or the edge of a grid row: change pocket
      setPocket(POCKETS[(pi + (k === 'e' ? 1 : POCKETS.length - 1)) % POCKETS.length].id); setIndex(0); setActionMode(false); }
    else if (k === 'a' && c.hasActs) setActionMode(true);
    else if (k === 'b' || k === 'start') c.onBack();
  }), []);
  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => { listRef.current?.querySelector('.rpg-item.on, .rpg-gcell.on')?.scrollIntoView({ block: 'nearest' }); }, [idx, pocket, view]);

  const run = (a: ItemAction) => { setActionMode(false); setConfirm(null); perform(a.action, a.params); };
  const onAction = (a: ItemAction) => { if (!a.view.ok) return; if (a.confirm) { setConfirm(a); setActionMode(false); } else run(a); };
  const choosePocket = (id: PocketId) => { setPocket(id); setIndex(0); setActionMode(false); };

  const entries: MenuEntry[] = items.map(v => ({ id: v.ref, label: v.name, lead: <ItemSlot item={v} size={44} icon={iconForItem(s, v)} />, hint: rarityOf(v).word + (v.equipped ? ' · equipped' : ''), meta: v.qty > 1 ? `×${v.qty}` : undefined }));
  const cur = POCKETS.find(p => p.id === pocket)!;
  return (
    <PageFrame title="Bag" icon="bag" onBack={onBack} ownInput fill right={<Gold amount={s.gold} />}>
      <div className="rpg-bag">
        <nav className="rpg-pockets" aria-label="Pockets">
          {POCKETS.map(p => (
            <button key={p.id} className={`rpg-pocket ${p.id === pocket ? 'on' : ''}`} aria-label={`${p.name} (${counts[p.id]})`} aria-pressed={p.id === pocket} onClick={() => choosePocket(p.id)}>
              <PixIcon name={p.icon} size={24} /><span className="rpg-pocket-name">{p.name}</span>{counts[p.id] > 0 && <span className="rpg-pocket-n">{counts[p.id]}</span>}
            </button>
          ))}
        </nav>
        <section className="rpg-bag-list" aria-label={cur.name}>
          <h2 className="rpg-bag-title"><span>{cur.name}</span><small>{items.length}</small>
            <span className="rpg-viewtoggle" role="group" aria-label="View">
              <button className={view === 'grid' ? 'on' : ''} aria-pressed={view === 'grid'} aria-label="Slot grid" onClick={() => onView('grid')}>▦</button>
              <button className={view === 'list' ? 'on' : ''} aria-pressed={view === 'list'} aria-label="List" onClick={() => onView('list')}>☰</button>
            </span>
          </h2>
          <div className="rpg-bag-scroll" ref={listRef}>
            {view === 'grid'
              ? <SlotGrid s={s} items={items} index={idx} onIndex={i => { setIndex(i); setActionMode(false); }} gridRef={gridRef} />
              : items.length ? <MenuList items={entries} index={idx} onIndex={i => { setIndex(i); setActionMode(false); }} onChoose={() => undefined} /> : <p className="rpg-sub rpg-empty">{pocket === 'all' ? 'Your bag is empty.' : 'Nothing in this pocket.'}</p>}
          </div>
        </section>
        {item && <section className="rpg-bag-detail"><ItemDetail s={s} item={item} onAction={onAction} actionMode={actionMode} onActionDone={() => setActionMode(false)} /></section>}
      </div>
      {confirm && <ConfirmBox title={confirm.label} text={<>{confirm.confirm} {confirm.view.desc ?? ''}</>} yes={confirm.label} onYes={() => run(confirm)} onNo={() => setConfirm(null)} />}
    </PageFrame>
  );
}

/** How many slots sit on one row of the grid right now (read from the layout, so rotation and screen width just work). */
function columnsOf(el: HTMLElement | null): number {
  if (!el) return 1; const kids = [...el.children] as HTMLElement[]; if (!kids.length) return 1;
  const top = kids[0].offsetTop; let n = 0; for (const k of kids) { if (k.offsetTop !== top) break; n++; } return Math.max(1, n);
}
