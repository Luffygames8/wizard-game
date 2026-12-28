/** The Character screen's building blocks: equipment slots, the stats panel (with live preview columns), and the item selection list. */
import { find, formatDuration, resMax, type RunState } from '../../../core';
import { ATTRS } from '../../../data/schemas';
import { breakdown, candidatesFor, previewEquip, wornIn, type Candidate, type HeroSlot, type Preview } from '../../../systems/smithing';
import { ChoiceRows, PixIcon, RpgButton, type MenuEntry } from '../components';
import ItemSlot from '../items/ItemSlot';
import Chips from './Chips';
import { netChanges } from './compare';
import { ALL_SLOTS, RING_LEFT, RING_RIGHT, SLOT_META, gradeInfo, iconForGear } from './gear';

const ATTR_NAMES: Record<string, string> = { might: 'Might', agility: 'Agility', intellect: 'Intellect', willpower: 'Willpower', charisma: 'Charisma', luck: 'Luck' };
const RES_NAMES: Record<string, string> = { health: 'Health', stamina: 'Stamina', sanity: 'Sanity', mana: 'Mana', corruption: 'Corruption', toxicity: 'Toxicity' };
const RES_COLORS: Record<string, string> = { health: '#c0394f', stamina: '#d49a2a', sanity: '#4f95d6', mana: '#7a5cd6', vigor: '#d06a30', focus: '#34a98a', corruption: '#8a3ab0', toxicity: '#5aa83a' };
const resName = (id: string) => RES_NAMES[id] ?? id.replace(/_/g, ' ').replace(/^./, c => c.toUpperCase());

/** One equipment slot: the worn item's icon with its grade rim, or the empty-slot silhouette. */
export function SlotButton({ s, slot, focused, selected, onPick }: { s: RunState; slot: HeroSlot; focused: boolean; selected: boolean; onPick: () => void }) {
  const g = wornIn(s, slot); const meta = SLOT_META[slot];
  const rim = g ? gradeInfo(g.grade).color : '#6a5a3a';
  return (
    <button className={`rpg-eqslot ${selected ? 'selected' : ''} ${focused ? 'focused' : ''} ${g ? 'filled' : 'empty'}`} style={{ ['--rim' as string]: rim }}
      onClick={onPick} aria-label={`${meta.label}: ${g ? g.name : 'empty'}`} aria-pressed={selected}>
      <PixIcon name={g ? iconForGear(g) : meta.icon} size={24} className={g ? '' : 'ghost'} />
      {g && <span className="rpg-eqslot-name">{g.name}</span>}
    </button>
  );
}

/** The sprite with its slots on either side (the engine's nine slots, arranged around the figure). */
export function EquipRing({ s, focus, selected, onPick, children }: { s: RunState; focus: HeroSlot; selected?: HeroSlot; onPick: (slot: HeroSlot) => void; children: React.ReactNode }) {
  return (
    <div className="rpg-ring">
      <div className="rpg-ring-col">{RING_LEFT.map(k => <SlotButton key={k} s={s} slot={k} focused={focus === k} selected={selected === k} onPick={() => onPick(k)} />)}</div>
      <div className="rpg-ring-figure">{children}</div>
      <div className="rpg-ring-col">{RING_RIGHT.map(k => <SlotButton key={k} s={s} slot={k} focused={focus === k} selected={selected === k} onPick={() => onPick(k)} />)}</div>
    </div>
  );
}
/** The same slots in one row, used while choosing (portrait): the chosen one stays highlighted. */
export function EquipStrip({ s, focus, selected, onPick }: { s: RunState; focus: HeroSlot; selected?: HeroSlot; onPick: (slot: HeroSlot) => void }) {
  return <div className="rpg-strip">{ALL_SLOTS.map(k => <SlotButton key={k} s={s} slot={k} focused={focus === k} selected={selected === k} onPick={() => onPick(k)} />)}</div>;
}

const sign = (n: number) => (n > 0 ? `+${n}` : `${n}`);
/** A before/after figure that does not rely on colour: arrows and signs as well. */
function Change({ before, after }: { before: number; after: number }) {
  const d = after - before;
  if (!d) return <span className="rpg-same" aria-label="unchanged">{after}</span>;
  return <span className={`rpg-chg ${d > 0 ? 'up' : 'down'}`} aria-label={`${before} to ${after}, ${d > 0 ? 'up' : 'down'} ${Math.abs(d)}`}>{before}<i>→</i><b>{after}</b> <em>{d > 0 ? '▲' : '▼'}{sign(d)}</em></span>;
}

/** Resources and attributes. Normally: base, gear, other, total. While a replacement is highlighted the totals preview: before → after (net). */
export function StatsPanel({ s, preview }: { s: RunState; preview?: Preview }) {
  const bd = breakdown(s);                       // the run changes in place, so this is recomputed every render (about 1 ms)
  const pa = new Map(preview?.ok ? preview.attrs.map(a => [a.id, a]) : []);
  const pm = new Map(preview?.ok ? preview.maxes.map(a => [a.id, a]) : []);
  const resIds = Object.keys(s.res).filter(id => !['corruption', 'toxicity'].includes(id) || s.res[id].cur > 0);
  return (
    <div className={`rpg-stats ${preview?.ok ? 'previewing' : ''}`}>
      <div className="rpg-res">
        {resIds.map(id => {
          const max = resMax(s, id); const p = pm.get(id);
          return (
            <div key={id} className="rpg-res-row">
              <span className="rpg-res-name">{resName(id)}</span>
              <span className="rpg-bar"><i style={{ width: `${Math.max(0, Math.min(100, (s.res[id].cur / Math.max(1, max)) * 100))}%`, background: RES_COLORS[id] ?? '#7a5cd6' }} /></span>
              <span className="rpg-res-num">{p && p.delta ? <Change before={p.before} after={p.after} /> : <>{Math.round(s.res[id].cur)}/{max}</>}</span>
            </div>
          );
        })}
      </div>
      <table className="rpg-attrs" aria-label="Attributes">
        <thead><tr><th /><th>Base</th><th>Gear</th><th>Other</th><th>Total</th></tr></thead>
        <tbody>
          {bd.attrs.map(a => {
            const p = pa.get(a.id);
            return (
              <tr key={a.id} className={p && p.delta ? (p.delta > 0 ? 'up' : 'down') : ''}>
                <th scope="row">{ATTR_NAMES[a.id] ?? a.id}</th>
                <td>{a.base}</td><td>{a.gear ? sign(a.gear) : '–'}</td><td>{a.other ? sign(a.other) : '–'}</td>
                <td className="rpg-total">{p && p.delta ? <Change before={p.before} after={p.after} /> : <b>{a.total}</b>}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function Delta({ label, d }: { label: string; d: { added: string[]; removed: string[] } }) {
  if (!d.added.length && !d.removed.length) return null;
  return (
    <div className="rpg-pv-group"><b>{label}</b>
      {d.added.map((x, i) => <div key={`a${i}`} className="rpg-pv-line up">▲ + {x}</div>)}
      {d.removed.map((x, i) => <div key={`r${i}`} className="rpg-pv-line down">▼ − {x}</div>)}
    </div>
  );
}
/** What the stat columns do not show: combat figures, abilities, passives, set bonuses, displaced pieces, and where it would really go. */
export function PreviewExtras({ preview, chosen }: { preview: Preview; chosen: HeroSlot }) {
  if (!preview.ok) return <p className="rpg-why">{preview.why}</p>;
  const noteSlot = preview.slot && preview.slot !== chosen;
  const c = preview.consequences;
  return (
    <div className="rpg-pv">
      {(preview.attack.delta !== 0 || preview.defence.delta !== 0) && (
        <div className="rpg-pv-group"><b>Combat</b>
          {preview.attack.delta !== 0 && <div className={`rpg-pv-line ${preview.attack.delta > 0 ? 'up' : 'down'}`}>Attack <Change before={preview.attack.before} after={preview.attack.after} /></div>}
          {preview.defence.delta !== 0 && <div className={`rpg-pv-line ${preview.defence.delta > 0 ? 'up' : 'down'}`}>Defence <Change before={preview.defence.before} after={preview.defence.after} /></div>}
        </div>)}
      <Delta label="Abilities" d={preview.abilities} /><Delta label="Passive effects" d={preview.passives} /><Delta label="Set bonuses" d={preview.sets} />
      {preview.displaced.length > 0 && <div className="rpg-pv-line down">▼ Comes off: {preview.displaced.join(', ')}</div>}
      {noteSlot && <div className="rpg-pv-line">It would go in your {SLOT_META[preview.slot as HeroSlot]?.label.toLowerCase() ?? preview.slot} slot instead of this one.</div>}
      <div className="rpg-pv-line muted">
        Changing equipment takes {formatDuration(c.minutes)}.{c.seasonTurns ? ' The season turns as it does, and the figures include that.' : ''}
        {c.notes.length > 0 && <> Confirming would also: {c.notes.join(' · ')}</>}
        {c.victory && ' It would secure a victory.'}{c.pending && ' Something would happen as you do.'}
      </div>
    </div>
  );
}

export type SelRow = MenuEntry & { kind: 'unequip' | 'item'; cand?: Candidate };
export function selectionRows(s: RunState, slot: HeroSlot): SelRow[] {
  const rows: SelRow[] = [];
  const cur = wornIn(s, slot);
  if (cur) rows.push({ id: 'unequip', kind: 'unequip', label: `Take off ${cur.name}`, lead: <span className="rpg-slot rpg-slot-off" style={{ width: 44, height: 44 }}><PixIcon name={SLOT_META[slot].icon} size={24} className="ghost" /></span>, hint: 'Leave the slot empty' });
  for (const c of candidatesFor(s, slot)) {
    const g = gradeInfo(c.grade);
    const bits = [c.powerLabel, ...c.abilities.slice(0, 2), ...c.effects.slice(0, 2)];
    const req = c.requires ? `Needs ${c.requires}` : undefined;
    rows.push({
      id: c.uid, kind: 'item', cand: c, label: c.name, disabled: !!c.why && !/^Already/.test(c.why ?? ''), why: c.why,
      lead: <ItemSlotGear c={c} />,
      // the net difference against what is worn now, on every row, so pieces can be compared without tapping through them
      extra: c.why ? undefined : <Chips chips={netChanges(previewEquip(s, { kind: 'equip', uid: c.uid, offhand: c.offhand }))} none="No change to your figures" />,
      hint: [g.word, c.set ? `Set: ${c.set}` : undefined, bits.join(' · '), req, c.equippedIn ? 'worn' : undefined].filter(Boolean).join(' · '),
    });
  }
  return rows;
}
function ItemSlotGear({ c }: { c: Candidate }) {
  const g = gradeInfo(c.grade);
  return <span className="rpg-slot" style={{ width: 44, height: 44, ['--rim' as string]: g.color }}><PixIcon name={iconForGear({ kind: c.kind, type: c.type, slot: c.type as never })} size={24} />{c.equippedIn && <span className="rpg-slot-eq">E</span>}</span>;
}

/** The item list for one slot, with Equip / Take off and Cancel. The highlighted row drives the preview in the stats panel (computed by the caller). */
export function SelectionPanel({ s, slot, rows, index, onIndex, onConfirm, onCancel, preview }: { s: RunState; slot: HeroSlot; rows: SelRow[]; index: number; onIndex: (i: number) => void; onConfirm: () => void; onCancel: () => void; /** the engine's verdict for the highlighted row: a refusal disables Equip and says why */ preview?: Preview }) {
  const row = rows[index];
  const canGo = !!row && !row.disabled && !(row.cand && /^Already/.test(row.cand.why ?? '')) && !!preview?.ok;
  return (
    <section className="rpg-selpanel" aria-label={`Choose for ${SLOT_META[slot].label}`}>
      <header className="rpg-bag-title">{SLOT_META[slot].label}<small>{rows.filter(r => r.kind === 'item').length} to choose from</small></header>
      <div className="rpg-sel-scroll">
        {rows.length
          ? <ChoiceRows items={rows} start={index} onPick={() => undefined} onCancel={onCancel} controlled={{ index, setIndex: onIndex, onChoose: onConfirm }} />
          : <p className="rpg-sub rpg-empty">Nothing you own fits here.</p>}
      </div>
      <footer className="rpg-sel-foot">
        {preview && !preview.ok && row && !row.disabled && <span className="rpg-why rpg-sel-why">{preview.why}</span>}
        <RpgButton onClick={onCancel}>Cancel</RpgButton>
        <RpgButton kind="primary" disabled={!canGo} onClick={onConfirm}>{row?.kind === 'unequip' ? 'Take off' : 'Equip'}</RpgButton>
      </footer>
    </section>
  );
}
void find; void ATTRS;
