/**
 * Contextual interfaces for the explorable world, in the RPG look: a person you face (talk), a counter (merchant), a bed (sleep), a bench
 * (wait), a sign, a gate. Each is a presentation of actions the engine already owns: eligibility, cost and time come from the engine
 * (`actionView`, `listActionOptions`), nothing is decided here. There is no general actions list.
 */
import { useState } from 'react';
import { actionView, calendar, find, formatDuration, listActionOptions, type ActionMenuEntry, type ActionOptionView, type RunState } from '../../core';
import type { Interaction } from '../../systems/spatial';
import { buyPriceOf, lineName, merchantsAt, offerFrom, stockLeft } from '../../systems/trade';
import { allItems, canSellItem } from '../../core';
import type { Listed, Place } from '../rpg/places/goTo';
import { CHILD_REFUSAL } from '../game/childActions';
import { BottomPanel, ChoiceRows, Gold, useDismissInput, type MenuEntry } from '../rpg/components';

const cost = (minutes: number) => (minutes <= 0 ? '' : formatDuration(minutes));
const clock = (s: RunState) => { const c = calendar(s); return `${String(c.hour).padStart(2, '0')}:${String(c.minute).padStart(2, '0')}`; };

export type Perform = (id: string, params?: unknown, keepOpen?: boolean) => void;

/** Rows for an option list: the engine's own label, time cost, and reason when it is not allowed. */
function optionRows(entryName: string | undefined, opts: ActionOptionView[], showEntry: boolean): (MenuEntry & { opt: ActionOptionView })[] {
  return opts.map((o, i) => ({ id: `${o.label}:${i}`, label: o.label, hint: showEntry ? entryName : o.hint, meta: cost(o.minutes) || undefined, disabled: !o.ok, why: o.why, opt: o }));
}

/** The panel already names the person, so "Name (bond, role): 15 gold" under "Give a gift" reads "Give a gift: 15 gold". */
export function optionLabel(entry: string, label: string, person: string): string {
  if (!label.startsWith(`${person} (`)) return label;
  const rest = label.slice(label.indexOf(')', person.length) + 1).replace(/^:\s*/, '');
  return rest ? `${entry}: ${rest}` : entry;
}

/** A person: Talk first (it opens an ordinary event), then only brief things the engine offers with them (a gift). Long engagements are not offered here. */
/** The rows under Talk for one person. `folded` counts grown-up refusals hidden from a child. */
export function talkRows(inter: Extract<Interaction, { kind: 'talk' }>, perform: Perform) {
  const rows: (MenuEntry & { go: () => void })[] = [];
  let folded = 0;
  for (const e of inter.entries) {
    if (e.options?.length) for (const o of e.options) {
      if (!o.ok && o.why === CHILD_REFUSAL) { folded++; continue; }
      rows.push({ id: `${e.id}:${o.label}`, label: optionLabel(e.name, o.label, inter.npc.name), meta: cost(o.minutes) || undefined, disabled: !o.ok, why: o.why, go: () => perform(e.id, o.params) });
    }
    else if (!e.ok && e.why === CHILD_REFUSAL) folded++;
    else rows.push({ id: e.id, label: e.name, meta: cost(e.minutes) || undefined, disabled: !e.ok, why: e.why, go: () => perform(e.id) });
  }
  // gifts come last, and one that cannot be afforded is left off while another can
  const gift = (r: { id: string }) => r.id.startsWith('social_gift');
  const canGive = rows.some(r => gift(r) && !r.disabled);
  return { rows: [...rows.filter(r => !gift(r)), ...rows.filter(r => gift(r) && !(canGive && r.disabled))], folded };
}
/** Gifts are the only other thing on offer: someone who set out to speak to this person can be taken straight to it. */
export const onlyGifts = (inter: Extract<Interaction, { kind: 'talk' }>) => talkRows(inter, () => undefined).rows.every(r => r.id.startsWith('social_gift'));
/** Nothing to choose but talking: a menu with one button is only an extra tap. */
export const onlyTalk = (inter: Extract<Interaction, { kind: 'talk' }>) => talkRows(inter, () => undefined).rows.length === 0;

function TalkPanel({ tag, inter, onClose, onTalk, perform }: { tag: string; inter: Extract<Interaction, { kind: 'talk' }>; onClose: () => void; onTalk: (npc: string) => void; perform: Perform }) {
  const more = talkRows(inter, perform); const folded = more.folded;
  const [all, setAll] = useState(false);
  const rows = foldRefused<MenuEntry & { go: () => void }>([{ id: 'talk', label: 'Talk', go: () => onTalk(inter.npc.id) }, ...more.rows], all, () => setAll(true));
  return (
    <BottomPanel title={inter.npc.name} tag={tag} onClose={onClose}>
      {inter.bark && <p className="rpg-quote">&ldquo;{inter.bark}&rdquo;</p>}
      <ChoiceRows items={rows} onCancel={onClose} onPick={e => (e as MenuEntry & { go: () => void }).go()} />
      {folded > 0 && <p className="rpg-sub">Some things wait until you are older.</p>}
    </BottomPanel>
  );
}

type ActRow = MenuEntry & { go: () => void };
/** The engine's entries as rows, each option a row. */
function entryRows(entries: ActionMenuEntry[], perform: Perform): ActRow[] {
  return entries.flatMap(e => e.options?.length
    ? e.options.map(o => ({ id: `${e.id}:${o.label}`, label: o.label, hint: e.name, meta: cost(o.minutes) || undefined, disabled: !o.ok, why: o.why, go: () => perform(e.id, o.params) }))
    : [{ id: e.id, label: e.name, meta: cost(e.minutes) || undefined, disabled: !e.ok, why: e.why, go: () => perform(e.id) }]);
}

/** A bed: what the night costs, when you wake, and why not if it is too early. */
function BedPanel({ s, title, onClose, perform }: { s: RunState; title: string; onClose: () => void; perform: Perform }) {
  let opts: ActionOptionView[] = []; try { opts = listActionOptions(s, 'sleep'); } catch { opts = []; }
  const rows = optionRows(undefined, opts, false);
  const wake = opts[0]?.ok ? opts[0] : undefined;
  return (
    <BottomPanel title={title} tag="Bed" onClose={onClose}>
      <p className="rpg-info">It is {clock(s)}.{wake ? ` You would sleep ${cost(wake.minutes)} and wake at 06:00 or later.` : ''}</p>
      <ChoiceRows items={rows} onCancel={onClose} onPick={e => perform('sleep', (e as (typeof rows)[number]).opt.params)} />
      {!rows.length && <p className="rpg-info">There is nothing to do here right now.</p>}
    </BottomPanel>
  );
}

/** A bench: wait, nothing else. It does not rest you. */
function BenchPanel({ s, onClose, perform }: { s: RunState; onClose: () => void; perform: Perform }) {
  let opts: ActionOptionView[] = []; try { opts = listActionOptions(s, 'spatial_wait'); } catch { opts = []; }
  const rows = optionRows(undefined, opts, false);
  return (
    <BottomPanel title="Bench" tag="Wait" onClose={onClose}>
      <p className="rpg-info">It is {clock(s)}. Sitting here passes the time; it does not rest you.</p>
      <ChoiceRows items={rows} onCancel={onClose} onPick={e => perform('spatial_wait', (e as (typeof rows)[number]).opt.params)} />
    </BottomPanel>
  );
}

/** A merchant's counter: Buy and Sell tabs built from the trade system's own stock, prices and offers; purchases and sales are its actions. */
function MerchantPanel({ s, title, onClose, perform }: { s: RunState; title: string; onClose: () => void; perform: Perform }) {
  const [tab, setTab] = useState<'buy' | 'sell'>('buy');
  const ms = merchantsAt(s); const many = ms.length > 1;
  const buy: (MenuEntry & { go: () => void })[] = ms.flatMap(m => m.stock.map((l, line) => ({ m, l, line }))).filter(x => (stockLeft(s, x.m)[x.line] ?? 0) > 0).map(x => {
    const p = { merchant: x.m.id, line: x.line }; const v = actionView(s, 'merchant_buy', p);
    return { id: `b${x.m.id}:${x.line}`, label: lineName(x.l), hint: `${stockLeft(s, x.m)[x.line]} left${many ? ` · ${x.m.name}` : ''}`, meta: `${buyPriceOf(s, x.m, x.l)} g`, disabled: !v.ok, why: v.why, go: () => perform('merchant_buy', p, true) };
  });
  const sell: (MenuEntry & { go: () => void })[] = ms.flatMap(m => allItems(s).filter(v => canSellItem(s, v.ref) === true).map(v => {
    const p = { merchant: m.id, ref: v.ref };
    return { id: `s${m.id}:${v.ref}`, label: v.qty > 1 ? `${v.name} ×${v.qty}` : v.name, hint: many ? m.name : v.unique ? 'One of a kind' : undefined, meta: `${offerFrom(s, m, v)} g`, go: () => perform('sell_to_merchant', p, true) };
  }));
  const items = tab === 'buy' ? buy : sell;
  return (
    <BottomPanel title={title} tag="Merchant" onClose={onClose} right={<Gold amount={s.gold} />}>
      <div className="rpg-tabs" role="tablist">
        <button className={`rpg-tab ${tab === 'buy' ? 'on' : ''}`} role="tab" onClick={() => setTab('buy')}>Buy</button>
        <button className={`rpg-tab ${tab === 'sell' ? 'on' : ''}`} role="tab" onClick={() => setTab('sell')}>Sell</button>
      </div>
      <ChoiceRows key={tab} items={items} onCancel={onClose} onSide={() => setTab(t => (t === 'buy' ? 'sell' : 'buy'))} onPick={e => (e as (typeof items)[number]).go()} />
      {!items.length && <p className="rpg-info">{tab === 'buy' ? 'Nothing left to sell you today.' : 'You have nothing they will buy.'}</p>}
      <p className="rpg-sub">Left and right switch between buying and selling. Each deal takes about half an hour.</p>
    </BottomPanel>
  );
}

/** Refusals worth folding: three or more, beside at least one thing that can be done. Their reasons are one tap away. */
export function foldRefused<R extends MenuEntry & { go: () => void }>(rows: R[], all: boolean, show: () => void): (R | (MenuEntry & { go: () => void }))[] {
  const can = rows.filter(r => !r.disabled), cannot = rows.filter(r => r.disabled);
  if (all || cannot.length < 3 || !can.length) return [...can, ...cannot];
  return [...can, { id: 'show-refused', label: `Show ${cannot.length} you cannot do yet`, go: show }];
}

/** Anything else a facility offers: the engine's entries, each option a row. */
function GenericFacility({ inter, onClose, perform }: { inter: Extract<Interaction, { kind: 'facility' }>; onClose: () => void; perform: Perform }) {
  // what can be done now comes first; a long board of refusals is folded behind one row until asked for
  const [all, setAll] = useState(false);
  const rows = foldRefused(entryRows(inter.entries, perform), all, () => setAll(true));
  return (
    <BottomPanel title={inter.facility.label ?? inter.facility.name} tag={inter.facility.name} onClose={onClose}>
      {inter.facility.note && <p className="rpg-info">{inter.facility.note}</p>}
      <ChoiceRows items={rows} onCancel={onClose} onPick={e => (e as ActRow).go()} />
    </BottomPanel>
  );
}

function SignPanel({ text, onClose }: { text: string; onClose: () => void }) {
  useDismissInput(onClose);
  return <BottomPanel title="Sign" onClose={onClose}><p className="rpg-dialogue-text">{text}</p></BottomPanel>;
}

export function InteractPanel({ s, inter, onClose, perform, onTalk }: { s: RunState; inter: Interaction; onClose: () => void; perform: Perform; onTalk: (npc: string) => void }) {
  if (inter.kind === 'talk') return <TalkPanel tag={s.flags['opening:life'] && s.npcs[inter.npc.id]?.young && inter.npc.role !== 'child' ? 'classmate' : inter.npc.role} inter={inter} onClose={onClose} onTalk={onTalk} perform={perform} />;
  if (inter.kind === 'sign') return <SignPanel text={inter.text} onClose={onClose} />;
  if (inter.kind === 'facility') {
    const acts = find('facility', inter.facility.id)?.actions ?? [];
    const title = inter.facility.label ?? inter.facility.name;
    if (acts.includes('sleep')) return <BedPanel s={s} title={title} onClose={onClose} perform={perform} />;
    if (acts.includes('spatial_wait')) return <BenchPanel s={s} onClose={onClose} perform={perform} />;
    if (acts.includes('merchant_buy') || acts.includes('sell_to_merchant')) return <MerchantPanel s={s} title={title} onClose={onClose} perform={perform} />;
    return <GenericFacility inter={inter} onClose={onClose} perform={perform} />;
  }
  return null;
}

/** "Travel to X?" with the cost and, if the engine refuses, why. Uses the existing `travel` action's view. */
export function TravelPanel({ s, to, onConfirm, onCancel }: { s: RunState; to: string; onConfirm: () => void; onCancel: () => void }) {
  const name = find('location', to)?.name ?? to;
  const v = actionView(s, 'travel', { to });
  const rows: MenuEntry[] = [{ id: 'go', label: 'Travel', meta: cost(v.minutes) || undefined, disabled: !v.ok, why: v.why ?? 'You cannot go there now.' }, { id: 'stay', label: 'Stay here' }];
  return (
    <BottomPanel title={`Travel to ${name}?`} tag="Road" onClose={onCancel}>
      <p className="rpg-info">The road takes about {cost(v.minutes) || 'no time'}.</p>
      <ChoiceRows items={rows} onCancel={onCancel} onPick={e => (e.id === 'go' ? onConfirm() : onCancel())} />
    </BottomPanel>
  );
}

/** Places already visited: picking one walks there. */
export function PlacesPanel({ places, onPick, onCancel }: { places: Listed[]; onPick: (p: Place) => void; onCancel: () => void }) {
  const rows: MenuEntry[] = places.map(p => ({ id: p.key, label: p.label, meta: p.where }));
  return (
    <BottomPanel title="Walk to" tag="Places you know" onClose={onCancel}>
      <ChoiceRows items={rows} onCancel={onCancel} onPick={e => onPick(places.find(p => p.key === e.id)!.place)} />
    </BottomPanel>
  );
}

export function NoMapPanel({ place, onActions }: { place: string; onActions: () => void }) {
  return (
    <div className="card world-nomap" role="status">
      <h3>{place} has no map yet</h3>
      <p className="world-p muted">Only Millbrook can be explored on foot so far.</p>
      <button className="btn primary big" onClick={onActions}>Open the menu</button>
    </div>
  );
}
