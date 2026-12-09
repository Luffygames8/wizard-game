/** Character creation: quick random, preset bundles, or custom (each part pickable or Random), with locked options shown. */
import { useMemo, useState } from 'react';
import { creationCost, raceBudget, MAX_ATTR_BUY, newRun, find, type NewRunOpts, type RunState } from '../../core';
import { ATTRS, type Attr } from '../../data/schemas';
import { creationOptions, startRun, RANDOM, type CreationOption, type CreationPart } from '../../systems/creation';
import { getMeta } from './engine';
import Sheet from './Sheet';
import { useToast } from './App';

type Mode = 'random' | 'preset' | 'custom';
const PARTS: { part: Exclude<CreationPart, 'preset'>; label: string }[] = [
  { part: 'race', label: 'Race' }, { part: 'lineage', label: 'Lineage' }, { part: 'background', label: 'Upbringing' },
  { part: 'family', label: 'Family' }, { part: 'gift', label: 'Gift' }, { part: 'flaw', label: 'Flaw' },
];
const ATTR_NAMES: Record<string, string> = { might: 'Might', agility: 'Agility', intellect: 'Intellect', willpower: 'Willpower', charisma: 'Charisma', luck: 'Luck' };

function unlockHint(o: CreationOption) {
  const u = o.unlock ? find('metaUnlock', o.unlock) : undefined;
  return u ? `Locked. Unlock "${u.name}" for ${u.cost} Legacy.` : 'Locked.';
}

export default function Create({ onBack, onStart }: { onBack: () => void; onStart: (s: RunState) => void }) {
  const meta = getMeta();
  const { toast } = useToast();
  const [mode, setMode] = useState<Mode>('custom');
  const [name, setName] = useState('');
  const [pick, setPick] = useState<Record<string, string>>({ class: RANDOM, race: RANDOM, lineage: RANDOM, background: RANDOM, family: RANDOM, gift: RANDOM, flaw: '' });
  const [preset, setPreset] = useState<string>('');
  const [attrBuy, setAttrBuy] = useState<Partial<Record<Attr, number>>>({});
  const [open, setOpen] = useState<CreationPart | null>(null);

  const optsFor = (part: CreationPart) => creationOptions(part, meta, { mode: 'custom', race: pick.race });
  const presets = useMemo(() => creationOptions('preset', meta, { mode: 'preset' }), [meta]);

  const opts: NewRunOpts = {
    mode: 'custom', name,
    ...Object.fromEntries(Object.entries(pick).filter(([, v]) => v)),
    attrBuy,
  } as NewRunOpts;
  if (!optsFor('lineage').some(o => o.id === pick.lineage)) delete opts.lineage;
  const fixedCost = creationCost({ ...opts, ...Object.fromEntries(Object.entries(pick).filter(([, v]) => v === RANDOM).map(([k]) => [k, undefined])) });

  const start = () => {
    try {
      let s: RunState;
      if (mode === 'random') s = newRun({ mode: 'random', name }, meta);
      else if (mode === 'preset') { if (!preset) { toast('Choose a preset.', 'bad'); return; } s = newRun({ mode: 'preset', preset, name }, meta); }
      else s = startRun(opts, meta);
      onStart(s);
    } catch (e) { toast((e as Error).message, 'bad'); }
  };

  const selected = (part: CreationPart) => {
    const id = part === 'preset' ? preset : pick[part];
    if (!id) return part === 'flaw' ? 'None' : 'Choose';
    return optsFor(part).find(o => o.id === id)?.name ?? (id === RANDOM ? 'Random' : id);
  };
  const choose = (part: CreationPart, o: CreationOption | null) => {
    if (o?.locked) { toast(unlockHint(o), 'info'); return; }
    if (part === 'preset') setPreset(o?.id ?? '');
    else setPick(p => ({ ...p, [part]: o?.id ?? '', ...(part === 'race' ? { lineage: RANDOM } : {}) }));
    setOpen(null);
  };
  const buy = (a: Attr, d: number) => setAttrBuy(b => ({ ...b, [a]: Math.max(0, Math.min(MAX_ATTR_BUY, (b[a] ?? 0) + d)) }));
  const cls = find('class', pick.class);
  const race = find('race', pick.race);

  return (
    <div className="screen">
      <div className="create-head">
        <button className="btn small" onClick={onBack}>Back</button>
        <h2 className="grow">A new life</h2>
      </div>
      <div className="main stack">
        <div className="seg" role="tablist">
          {(['custom', 'preset', 'random'] as Mode[]).map(m => (
            <button key={m} role="tab" className={mode === m ? 'on' : ''} onClick={() => setMode(m)}>{m === 'custom' ? 'Custom' : m === 'preset' ? 'Preset' : 'Fully random'}</button>
          ))}
        </div>
        <label className="field">Name (optional)
          <input value={name} maxLength={24} onChange={e => setName(e.target.value)} placeholder="Leave empty for a random name" />
        </label>

        {mode === 'random' && <div className="card"><p>Fate picks everything: race, upbringing, family, gift and maybe a flaw.</p><p className="small gold-text">Fully random lives earn +15% Legacy.</p></div>}

        {mode === 'preset' && (
          <div className="stack-s">
            {presets.map(o => (
              <button key={o.id} className={`choice ${preset === o.id ? 'sel' : ''} ${o.locked ? 'disabled' : ''}`} onClick={() => choose('preset', o)}>
                <div className="row between"><b>{o.name}</b>{o.locked && <span className="tag neg">Locked</span>}</div>
                <span className="small muted">{o.locked ? unlockHint(o) : o.desc}</span>
              </button>
            ))}
          </div>
        )}

        {mode === 'custom' && (
          <>
            <div className="stack-s">
              {PARTS.map(({ part, label }) => {
                const list = optsFor(part);
                if (part === 'lineage' && list.length <= 1) return null;
                return (
                  <button key={part} className="slot-btn" onClick={() => setOpen(part)}>
                    <span className="muted small">{label}</span>
                    <b>{selected(part)}</b>
                  </button>
                );
              })}
            </div>
            {(cls || race) && (
              <div className="card small">
                {cls && <div><b>{cls.name}</b>: {cls.desc}</div>}
                {race && <div><b>{race.name}</b>: {race.desc} <span className="muted">Trait: {race.trait.name}, {race.trait.desc}</span></div>}
              </div>
            )}
            <div className="card">
              <div className="row between"><h3>Attributes</h3><span className={`small ${fixedCost.cost > fixedCost.budget ? 'bad' : 'muted'}`}>Points {fixedCost.cost}/{fixedCost.budget}</span></div>
              {race && <p className="small muted">{race.name} budget {raceBudget(race.id).budget}: {raceBudget(race.id).why.join('; ')}.</p>}
              {ATTRS.map(a => (
                <div key={a} className="row gap between">
                  <span>{ATTR_NAMES[a] ?? a}</span>
                  <div className="row gap">
                    <button className="btn tiny" aria-label={`less ${a}`} onClick={() => buy(a, -1)}>-</button>
                    <span className="num">+{attrBuy[a] ?? 0}</span>
                    <button className="btn tiny" aria-label={`more ${a}`} onClick={() => buy(a, 1)}>+</button>
                  </div>
                </div>
              ))}
              <p className="small muted">You are born, not made: your profession is chosen when you come of age at 16. Upbringing, family and gift cost points; a flaw refunds some. Parts left on Random are rolled within the budget.</p>
            </div>
          </>
        )}
      </div>
      <div className="footer-btns">
        <button className="btn primary big" onClick={start}>Begin this life</button>
      </div>

      {open && (
        <Sheet title={PARTS.find(p => p.part === open)?.label ?? 'Choose'} onClose={() => setOpen(null)}>
          <div className="stack-s">
            {open === 'flaw' && <button className={`choice ${!pick.flaw ? 'sel' : ''}`} onClick={() => choose('flaw', null)}><b>No flaw</b></button>}
            {optsFor(open).map(o => (
              <button key={o.id} className={`choice ${pick[open] === o.id ? 'sel' : ''} ${o.locked ? 'disabled' : ''}`} onClick={() => choose(open, o)}>
                <div className="row between gap">
                  <b>{o.name}</b>
                  <span className="row gap">
                    {o.cost !== 0 && <span className="tag">{o.cost > 0 ? `${o.cost} pts` : `refund ${-o.cost}`}</span>}
                    {o.locked && <span className="tag neg">Locked</span>}
                  </span>
                </div>
                <span className="small muted">{o.locked ? unlockHint(o) : o.desc}</span>
              </button>
            ))}
          </div>
        </Sheet>
      )}
    </div>
  );
}
