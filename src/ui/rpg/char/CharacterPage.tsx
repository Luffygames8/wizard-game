/**
 * The Character dossier. Portrait, sprite with its equipment slots, resources and attributes form one block that is visible at once; deeper
 * information sits in compact internal tabs. Tapping a slot opens a contextual list of compatible gear from the Bag; the highlighted piece
 * previews its net effect in the same attribute and resource figures (before → after, with arrows and signs); Equip confirms through the
 * authoritative action, Cancel changes nothing. Portrait stacks; landscape sets identity, equipment/selection and statistics side by side.
 * All state (chosen slot, highlighted piece, tab) lives here, so rotating the device keeps it.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { ageYears, find, type RunState } from '../../../core';
import { previewEquip, type HeroSlot, type EquipChange } from '../../../systems/smithing';
import { Gold, PageFrame, PixIcon } from '../components';
import { pushInputHandler } from '../input';
import HeroSprite from './HeroSprite';
import { ALL_SLOTS, SLOT_META } from './gear';
import { EquipRing, EquipStrip, PreviewExtras, SelectionPanel, StatsPanel, selectionRows, type SelRow } from './parts';
import { TABS, TabBody, type DossierTab } from './dossier';

export default function CharacterPage({ s, onBack, perform }: { s: RunState; onBack: () => void; perform: (id: string, params?: unknown) => void }) {
  const [focus, setFocus] = useState<HeroSlot>('weapon');
  const [slot, setSlot] = useState<HeroSlot | null>(null);
  const [hi, setHi] = useState(0);
  const [tab, setTab] = useState<DossierTab>('Gifts');
  const rows: SelRow[] = useMemo(() => (slot ? selectionRows(s, slot) : []), [s, slot, s.clock.minute, s.clock.turn, JSON.stringify((s.sys.smithing as { equipped?: unknown } | undefined)?.equipped ?? null)]); // eslint-disable-line react-hooks/exhaustive-deps
  const row = slot ? rows[Math.min(hi, rows.length - 1)] : undefined;
  const change: EquipChange | undefined = !slot || !row ? undefined : row.kind === 'unequip' ? { kind: 'unequip', slot } : row.cand && !row.disabled && !/^Already/.test(row.cand.why ?? '') ? { kind: 'equip', uid: row.cand.uid, offhand: row.cand.offhand } : undefined;
  const preview = useMemo(() => (change ? previewEquip(s, change) : undefined), [s, change?.kind, (change as { uid?: string } | undefined)?.uid, (change as { slot?: string } | undefined)?.slot, row?.cand?.offhand]); // eslint-disable-line react-hooks/exhaustive-deps

  const open = (k: HeroSlot) => {
    setFocus(k); setSlot(k);
    const list = selectionRows(s, k); const firstItem = list.findIndex(r => r.kind === 'item' && !r.disabled && !/^Already/.test(r.cand?.why ?? ''));
    setHi(Math.max(0, firstItem >= 0 ? firstItem : 0));
  };
  const close = () => setSlot(null);
  const confirm = () => {
    if (!slot || !row || !preview?.ok) return;                       // the engine refuses it: nothing to confirm
    if (row.kind === 'unequip') { perform('smith_unequip', { slot }); close(); return; }
    if (row.cand && !row.disabled && !/^Already/.test(row.cand.why ?? '')) { perform('smith_equip', { uid: row.cand.uid, offhand: row.cand.offhand }); close(); }
  };

  // pad while browsing: up/down slot, left/right tab, A open, B back. (The selection list registers its own handler on top while open.)
  const L = useRef({ focus, tab, onBack }); L.current = { focus, tab, onBack };
  useEffect(() => pushInputHandler(k => {
    const c = L.current; const i = ALL_SLOTS.indexOf(c.focus); const ti = TABS.indexOf(c.tab);
    if (k === 'n') setFocus(ALL_SLOTS[(i + ALL_SLOTS.length - 1) % ALL_SLOTS.length]);
    else if (k === 's') setFocus(ALL_SLOTS[(i + 1) % ALL_SLOTS.length]);
    else if (k === 'w') setTab(TABS[(ti + TABS.length - 1) % TABS.length]);
    else if (k === 'e') setTab(TABS[(ti + 1) % TABS.length]);
    else if (k === 'a') open(c.focus);
    else if (k === 'b' || k === 'start') c.onBack();
  }), []); // eslint-disable-line react-hooks/exhaustive-deps

  const race = find('race', s.hero.race)?.name, cls = find('class', s.hero.class)?.name;
  const selecting = !!slot;
  return (
    <PageFrame title="Character" icon="character" onBack={onBack} ownInput fill right={<Gold amount={s.gold} />}>
      <div className={`rpg-char${selecting ? ' selecting' : ''}`}>
        <div className="rpg-char-top">
          <section className="rpg-char-id" aria-label="Identity">
            <div className="rpg-portrait" role="img" aria-label="Portrait (placeholder)"><PixIcon name="character" size={96} /></div>
            <div className="rpg-nameplate"><b>{s.hero.name}</b></div>
            <div className="rpg-idlines"><span>{race} {cls}</span><span>Age {ageYears(s)}</span></div>
          </section>
          <section className="rpg-char-ring" aria-label="Equipment">
            <EquipRing s={s} focus={focus} selected={slot ?? undefined} onPick={open}><HeroSprite scale={5} /></EquipRing>
          </section>
        </div>
        {selecting && <section className="rpg-char-strip" aria-label="Equipment slots"><EquipStrip s={s} focus={focus} selected={slot ?? undefined} onPick={open} /></section>}
        <div className="rpg-char-right">
          <section className="rpg-char-stats" aria-label="Resources and attributes">
            <StatsPanel s={s} preview={preview} />
            {selecting && preview && <PreviewExtras preview={preview} chosen={slot!} />}
            {selecting && !preview && row && <p className="rpg-why">{row.why ?? ''}</p>}
          </section>
          {!selecting && (
            <section className="rpg-char-lower">
              <div className="rpg-tabs-row" role="tablist" aria-label="More about your character">{TABS.map(t => <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t}</button>)}</div>
              <div className="rpg-tab-body"><TabBody s={s} tab={tab} /></div>
            </section>
          )}
        </div>
        {selecting && (
          <section className="rpg-char-lower sel">
            <SelectionPanel s={s} slot={slot!} rows={rows} index={Math.min(hi, Math.max(0, rows.length - 1))} onIndex={setHi} onConfirm={confirm} onCancel={close} preview={preview} />
          </section>
        )}
      </div>
    </PageFrame>
  );
}
void SLOT_META;
