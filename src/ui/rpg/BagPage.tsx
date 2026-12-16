/**
 * The Bag: pockets, visual item slots, a detail pane and the item's own actions. It reads the one authoritative item system (allItems) and
 * performs only the engine's actions; it owns no inventory state. Portrait: pocket strip on top, list, detail below. Landscape: pockets,
 * list and detail side by side. Pad: up/down item, left/right pocket, A actions, B back. The slot, list and detail pieces are reused by the Character screen.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { allItems, formatDuration, type ItemView, type RunState } from '../../core';
import { ConfirmBox, ChoiceRows, Gold, MenuList, PageFrame, PixIcon, RpgButton, SectionHead, type MenuEntry } from './components';
import { pushInputHandler } from './input';
import ItemSlot from './items/ItemSlot';
import { POCKETS, bagItems, describeItem, iconForItem, itemActions, pocketCounts, rarityOf, type ItemAction, type PocketId } from './items/catalog';

export function ItemDetail({ s, item, onAction, actionMode, onActionDone }: { s: RunState; item: ItemView; onAction: (a: ItemAction) => void; actionMode: boolean; onActionDone: () => void }) {
  const info = useMemo(() => describeItem(s, item), [s, item]);
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => { top.current?.parentElement?.scrollTo({ top: 0 }); }, [item.ref]);   // a new item starts at its top
  const acts = itemActions(s, item);
  const r = rarityOf(item);
  const rows: (MenuEntry & { act: ItemAction })[] = acts.map(a => ({ id: a.key, label: a.label, meta: a.view.minutes > 0 ? formatDuration(a.view.minutes) : undefined, disabled: !a.view.ok, why: a.view.why, act: a, hint: a.view.ok ? a.view.desc : undefined }));
  return (
    <div className="rpg-detail" ref={top}>
      <div className="rpg-detail-head">
        <ItemSlot item={item} size={56} icon={iconForItem(s, item)} />
        <div className="rpg-detail-title">
          <h3>{item.name}</h3>
          <span className="rpg-rarity" style={{ color: r.color }}>{r.word}</span>
          <span className="rpg-sub">Qty: {item.qty}{item.equipped ? ' · equipped' : ''}</span>
        </div>
      </div>
      {info.desc && <p className="rpg-detail-desc">{info.desc}</p>}
      {info.effects.length > 0 && <><SectionHead>Effect</SectionHead><ul className="rpg-effects">{info.effects.map((e, i) => <li key={i}>{e}</li>)}</ul></>}
      {info.facts.length > 0 && <dl className="rpg-facts">{info.facts.map((f, i) => <div key={i}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}</dl>}
      <div className="rpg-kv rpg-value"><span>Value</span><b><PixIcon name="coin" size={24} />{item.value} G</b></div>
      {acts.length > 0 && (
        actionMode
          ? <ChoiceRows items={rows} onCancel={onActionDone} onPick={e => onAction((e as (typeof rows)[number]).act)} />
          : <div className="rpg-actions">{acts.map(a => <RpgButton key={a.key} kind="primary" disabled={!a.view.ok} onClick={() => onAction(a)}>{a.label}{a.view.minutes > 0 ? ` (${formatDuration(a.view.minutes)})` : ''}</RpgButton>)}
            {acts.some(a => !a.view.ok) && <p className="rpg-why">{acts.find(a => !a.view.ok)?.view.why}</p>}</div>
      )}
      {!acts.length && <p className="rpg-sub">Nothing to do with this here.</p>}
    </div>
  );
}

export default function BagPage({ s, onBack, perform }: { s: RunState; onBack: () => void; perform: (id: string, params?: unknown) => void }) {
  const [pocket, setPocket] = useState<PocketId>('all');
  const [index, setIndex] = useState(0);
  const [actionMode, setActionMode] = useState(false);
  const [confirm, setConfirm] = useState<ItemAction | null>(null);
  const everything = allItems(s);
  const items = bagItems(everything, pocket);
  const counts = pocketCounts(everything);
  const idx = Math.min(index, Math.max(0, items.length - 1));
  const item: ItemView | undefined = items[idx];

  // the pad: up/down item, left/right pocket, A the item's actions, B back. Latest values through a ref; one registration.
  const L = useRef({ pocket, idx, n: items.length, hasActs: false, onBack });
  L.current = { pocket, idx, n: items.length, hasActs: !!item && itemActions(s, item).length > 0, onBack };
  useEffect(() => pushInputHandler(k => {
    const c = L.current; const pi = POCKETS.findIndex(p => p.id === c.pocket);
    if (k === 'n' && c.n) setIndex((c.idx + c.n - 1) % c.n);
    else if (k === 's' && c.n) setIndex((c.idx + 1) % c.n);
    else if (k === 'w' || k === 'e') { setPocket(POCKETS[(pi + (k === 'e' ? 1 : POCKETS.length - 1)) % POCKETS.length].id); setIndex(0); setActionMode(false); }
    else if (k === 'a' && c.hasActs) setActionMode(true);
    else if (k === 'b' || k === 'start') c.onBack();
  }), []);
  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => { listRef.current?.querySelector('.rpg-item.on')?.scrollIntoView({ block: 'nearest' }); }, [idx, pocket]);

  const run = (a: ItemAction) => { setActionMode(false); setConfirm(null); perform(a.action, a.params); };
  const onAction = (a: ItemAction) => { if (!a.view.ok) return; if (a.confirm) { setConfirm(a); setActionMode(false); } else run(a); };

  const entries: MenuEntry[] = items.map(v => ({ id: v.ref, label: v.name, lead: <ItemSlot item={v} size={44} icon={iconForItem(s, v)} />, hint: rarityOf(v).word + (v.equipped ? ' · equipped' : '') }));
  const cur = POCKETS.find(p => p.id === pocket)!;
  return (
    <PageFrame title="Bag" icon="bag" onBack={onBack} ownInput fill right={<Gold amount={s.gold} />}>
      <div className="rpg-bag">
        <nav className="rpg-pockets" aria-label="Pockets">
          {POCKETS.map(p => (
            <button key={p.id} className={`rpg-pocket ${p.id === pocket ? 'on' : ''}`} aria-label={`${p.name} (${counts[p.id]})`} aria-pressed={p.id === pocket}
              onClick={() => { setPocket(p.id); setIndex(0); setActionMode(false); }}>
              <PixIcon name={p.icon} size={24} /><span className="rpg-pocket-name">{p.name}</span>{counts[p.id] > 0 && <span className="rpg-pocket-n">{counts[p.id]}</span>}
            </button>
          ))}
        </nav>
        <section className="rpg-bag-list" aria-label={cur.name}>
          <h2 className="rpg-bag-title">{cur.name}<small>{items.length}</small></h2>
          <div className="rpg-bag-scroll" ref={listRef}>
            {items.length
              ? <MenuList items={entries} index={idx} onIndex={i => { setIndex(i); setActionMode(false); }} onChoose={() => undefined} />
              : <p className="rpg-sub rpg-empty">{pocket === 'all' ? 'Your bag is empty.' : 'Nothing in this pocket.'}</p>}
          </div>
        </section>
        <section className="rpg-bag-detail">{item ? <ItemDetail s={s} item={item} onAction={onAction} actionMode={actionMode} onActionDone={() => setActionMode(false)} /> : <p className="rpg-sub rpg-empty">Select an item.</p>}</section>
      </div>
      {confirm && <ConfirmBox title={confirm.label} text={<>{confirm.confirm} {confirm.view.desc ?? ''}</>} yes={confirm.label} onYes={() => run(confirm)} onNo={() => setConfirm(null)} />}
    </PageFrame>
  );
}
