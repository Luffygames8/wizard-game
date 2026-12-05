import { useMemo, useState } from 'react';
import { RACES, RACE } from '../data/races';
import { BACKGROUNDS } from '../data/backgrounds';
import { TALENT } from '../data/backgrounds';
import { LOCATIONS, LOC } from '../data/locations';
import { AFFINITIES } from '../data/affinities';
import { newGame, rollTalent } from '../engine/phases';
import { seedFromString } from '../engine/rng';
import type { GameState } from '../engine/types';
import { Portrait, type PortraitSpec } from '../art/Portrait';
import { Scene } from '../art/Scene';
import { AffIcon, StatIcon } from '../art/Icons';

const STEPS = ['Name', 'Race', 'Birthplace', 'Family', 'Talent'];

export function Create({ onDone, onBack }: { onDone: (s: GameState) => void; onBack: () => void }) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [seedText, setSeedText] = useState(() => String(Math.floor(Math.random() * 1e9)));
  const [race, setRace] = useState('human');
  const [lineage, setLineage] = useState<string | undefined>();
  const [birth, setBirth] = useState('thornvale');
  const [bgId, setBg] = useState('farm');
  const [reroll, setReroll] = useState(0);
  const seed = useMemo(() => /^\d+$/.test(seedText) ? +seedText | 0 : seedFromString(seedText), [seedText]);
  const talent = rollTalent(seed, reroll);
  const R = RACE[race];
  const realm = R.realm === 'underworld' ? 'underworld' : 'surface';
  const births = LOCATIONS.filter(l => l.birthplace && l.realm === realm);
  const bgs = BACKGROUNDS.filter(b => (b.realm === realm || b.realm === 'any') && (!b.regions || b.regions.includes(birth)));
  const spec: PortraitSpec = { race, lineage, stage: 'child', wealth: BACKGROUNDS.find(b => b.id === bgId)?.econ === 'rich' ? 3 : BACKGROUNDS.find(b => b.id === bgId)?.econ === 'middle' ? 1 : 0,
    aff: Object.entries(R.affinity).sort((a, b) => b[1] - a[1])[0]?.[0] ?? (R.lineages?.find(l => l.id === lineage) ? Object.keys(R.lineages.find(l => l.id === lineage)!.affinity)[0] : 'arcane'),
    morality: 0, looks: { skin: seed % 97, hair: (seed >> 3) % 97, hairStyle: (seed >> 5) % 6, eyes: (seed >> 7) % 97 }, id: 'create' };

  const pickRace = (id: string) => {
    setRace(id); const r = RACE[id]; setLineage(r.lineages?.[0].id);
    const rr = r.realm === 'underworld' ? 'underworld' : 'surface';
    const b = LOCATIONS.find(l => l.birthplace && l.realm === rr && (l.culture === id)) ?? LOCATIONS.find(l => l.birthplace && l.realm === rr)!;
    setBirth(b.id);
    setBg(BACKGROUNDS.find(x => x.realm === rr || x.realm === 'any')!.id);
  };
  const canNext = step !== 0 || name.trim().length > 0;
  const finish = () => onDone(newGame({ name: name.trim(), seed, race, lineage, background: bgs.some(b => b.id === bgId) ? bgId : bgs[0].id, birthplace: birth, talent }));

  return (
    <div className="screen create">
      <div className="create-head">
        <Portrait spec={spec} size={92} />
        <div>
          <div className="small muted">Step {step + 1} of {STEPS.length}</div>
          <h2>{STEPS[step]}</h2>
          <div className="small">{name || 'Unnamed'} · {R.name}{lineage ? ` (${R.lineages?.find(l => l.id === lineage)?.name})` : ''} · {LOC[birth].name.split(',')[0]}</div>
        </div>
      </div>
      <div className="pad stack scroll">
        {step === 0 && <>
          <label className="field">Your wizard's name<input value={name} maxLength={24} onChange={e => setName(e.target.value)} placeholder="e.g. Elara Moonwhisper" autoFocus /></label>
          <label className="field">World seed (same seed = same rolls)<input value={seedText} onChange={e => setSeedText(e.target.value)} /></label>
          <p className="small muted">You'll live through childhood, the academy, and a lifetime of adventure. There is no romance or family-building: your legacy is your deeds, property and apprentices.</p>
        </>}
        {step === 1 && <>
          {RACES.map(r => (
            <button key={r.id} className={`choice ${race === r.id ? 'sel' : ''}`} onClick={() => pickRace(r.id)}>
              <b>{r.name}</b> <span className="small muted">· lives ~{r.lifespan} yrs</span>
              <p className="small">{r.desc}</p>
              <div className="row wrap gap small">{Object.entries(r.stats).map(([k, v]) => <span key={k} className="tag"><StatIcon id={k} size={12} />{v! > 0 ? '+' : ''}{v} {k}</span>)}
                {Object.entries(r.affinity).filter(([, v]) => v).map(([k, v]) => <span key={k} className={`tag ${v < 0 ? 'neg' : ''}`}><AffIcon id={k} size={12} plain />{v > 0 ? '+' : ''}{v}</span>)}</div>
              <ul className="traits">{r.traits.map(t => <li key={t}>{t}</li>)}</ul>
            </button>
          ))}
          {R.lineages && <>
            <h3>{R.lineageLabel}</h3>
            <div className="grid2">{R.lineages.map(l => (
              <button key={l.id} className={`choice ${lineage === l.id ? 'sel' : ''}`} onClick={() => setLineage(l.id)}>
                <b>{l.name}</b><p className="small">{l.desc}</p>
                <div className="row wrap gap small">{Object.entries(l.affinity).map(([k, v]) => <span key={k} className={`tag ${v < 0 ? 'neg' : ''}`}><AffIcon id={k} size={12} plain />{v > 0 ? '+' : ''}{v}</span>)}</div>
                <div className="small muted">{l.traits.join(', ')}</div>
              </button>))}
            </div>
          </>}
        </>}
        {step === 2 && births.map(l => (
          <button key={l.id} className={`choice scene-choice ${birth === l.id ? 'sel' : ''}`} onClick={() => setBirth(l.id)}>
            <Scene locId={l.id} height={70} />
            <div className="pad-s"><b>{l.name}</b> <span className="small muted">· Tier {l.tier} · {l.culture}</span>
              <p className="small">{l.desc}</p>
              <div className="row wrap gap small">{Object.entries(l.affinityBonus ?? {}).map(([k, v]) => <span key={k} className="tag"><AffIcon id={k} size={12} plain />+{v}</span>)}
                {(l.attitudes[race] ?? 0) !== 0 && <span className={`tag ${(l.attitudes[race] ?? 0) < 0 ? 'neg' : ''}`}>Locals {(l.attitudes[race] ?? 0) > 0 ? 'like' : 'distrust'} your race</span>}</div>
            </div>
          </button>
        ))}
        {step === 3 && bgs.map(b => (
          <button key={b.id} className={`choice ${bgId === b.id ? 'sel' : ''}`} onClick={() => setBg(b.id)}>
            <b>{b.name}</b> <span className={`tag econ-${b.econ}`}>{b.econ}</span> <span className="small muted">{b.gold} gold</span>
            <p className="small">{b.desc}</p>
            <div className="row wrap gap small">{Object.entries(b.stats).map(([k, v]) => <span key={k} className={`tag ${v! < 0 ? 'neg' : ''}`}><StatIcon id={k} size={12} />{v! > 0 ? '+' : ''}{v}</span>)}
              {Object.entries(b.affinity).map(([k, v]) => <span key={k} className="tag"><AffIcon id={k} size={12} plain />+{v}</span>)}</div>
            <ul className="traits">{b.traits.map(t => <li key={t}>{t}</li>)}</ul>
          </button>
        ))}
        {step === 4 && <div className="stack center">
          <p>The stars are read at your birth…</p>
          <div className="talent-badge" style={{ borderColor: TALENT[talent].color, color: TALENT[talent].color }}>{TALENT[talent].name}</div>
          <p>{TALENT[talent].desc}</p>
          <p className="small muted">Learning speed ×{TALENT[talent].learn}. At the academy you will declare {TALENT[talent].slots >= 99 ? 'every' : TALENT[talent].slots} main affinit{TALENT[talent].slots === 1 ? 'y' : 'ies'}; you can later branch into neighbouring affinities.</p>
          <div className="aff-ring">{AFFINITIES.map(a => <AffIcon key={a.id} id={a.id} size={26} />)}</div>
          <button className="btn" onClick={() => setReroll(reroll + 1)}>Reroll destiny ({reroll} rerolls)</button>
        </div>}
      </div>
      <div className="footer-btns">
        <button className="btn" onClick={() => step ? setStep(step - 1) : onBack()}>Back</button>
        {step < STEPS.length - 1 ? <button className="btn primary" disabled={!canNext} onClick={() => setStep(step + 1)}>Next</button>
          : <button className="btn primary" onClick={finish}>Begin Life</button>}
      </div>
    </div>
  );
}
