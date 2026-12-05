import { useState } from 'react';
import { useGame, Section, LogList } from './common';
import { academyOptions, chooseAcademy, declareAffinities, academyClasses, takeClasses, FREE_TIME, freeTime, graduate, graduationRank, gradeLetter } from '../engine/phases';
import { ACADEMY } from '../data/academy';
import { AFFINITIES, AFF } from '../data/affinities';
import { Scene } from '../art/Scene';
import { Portrait, specFromState, specFromNpc } from '../art/Portrait';
import { AffIcon } from '../art/Icons';
import { AffinityList } from './Hero';
import { talent, age, relLabel } from '../engine/core';
import { startRandomEvent } from '../engine/effects';

export function Academy() {
  const { s, act } = useGame();
  const ac = s.academy!;
  const [sel, setSel] = useState<string[]>([]);
  const toggle = (id: string, max: number) => setSel(sel.includes(id) ? sel.filter(x => x !== id) : sel.length < max ? [...sel, id] : sel);
  const A = ac.id ? ACADEMY[ac.id] : undefined;
  const header = (
    <Scene locId={s.location} height={130}>
      <div className="scene-portrait"><Portrait spec={specFromState(s)} size={86} /></div>
      <div className="scene-caption"><b>{A ? A.name : 'Choosing an academy'}</b><div className="small">{A ? `Year ${Math.ceil(ac.term / 2)}, term ${ac.term} of 8 · Age ${age(s)}` : `Age ${age(s)}`}</div></div>
    </Scene>
  );
  if (ac.step === 'choose') {
    return <div className="stack">{header}
      <Section title="Letters of admission"><p className="small muted">Your family's wealth and your talent decide where you can go. You have {s.player.gold} gold.</p>
        <div className="stack-s">{academyOptions(s).map(o => (
          <button key={o.a.id} className={`choice ${o.ok ? '' : 'disabled'}`} disabled={!o.ok} onClick={() => act(g => chooseAcademy(g, o.a.id))}>
            <b>{o.a.name}</b> <span className="small muted">· prestige {o.a.prestige}</span><p className="small">{o.a.desc}</p>
            <div className={`small ${o.ok ? 'good' : 'bad'}`}>{o.reason}</div>
          </button>))}</div>
      </Section></div>;
  }
  if (ac.step === 'affinity') {
    const max = talent(s).slots;
    const sorted = [...AFFINITIES].sort((a, b) => s.player.affinities[b.id].lvl - s.player.affinities[a.id].lvl);
    return <div className="stack">{header}
      <Section title={`Declare ${max} main affinit${max === 1 ? 'y' : 'ies'}`}>
        <p className="small muted">Main affinities learn at full speed. Affinities next to a main one (once it reaches 15) can be branched into at half speed. Others stay locked. Your childhood leanings are shown.</p>
        <div className="grid2">{sorted.map(a => (
          <button key={a.id} className={`choice aff-choice ${sel.includes(a.id) ? 'sel' : ''}`} onClick={() => toggle(a.id, max)} style={{ borderColor: sel.includes(a.id) ? a.color : undefined }}>
            <div className="row gap"><AffIcon id={a.id} size={28} /><div><b>{a.name}</b><div className="small muted">Lv {s.player.affinities[a.id].lvl.toFixed(1)}</div></div></div>
            <div className="small">{a.desc}</div><div className="small muted">Next to: {a.adjacent.map(x => AFF[x].name).join(', ')}</div>
          </button>))}</div>
        <button className="btn primary" disabled={!sel.length} onClick={() => { act(g => declareAffinities(g, sel)); setSel([]); }}>Declare ({sel.length}/{max})</button>
      </Section></div>;
  }
  if (ac.step === 'classes') {
    const cls = academyClasses(s);
    return <div className="stack">{header}
      <Section title={`Term ${ac.term}: choose 3 classes`}>
        <div className="stack-s">{cls.map(c => (
          <button key={c.id} className={`choice ${sel.includes(c.id) ? 'sel' : ''}`} onClick={() => toggle(c.id, 3)}>
            <b>{c.name}</b><span className="small muted"> — {c.desc}</span>
            <div className="row wrap gap small">{Object.keys(c.aff ?? {}).map(k => <span key={k} className="tag"><AffIcon id={k} size={12} plain />{AFF[k].name}</span>)}
              {c.anyMain && <span className="tag">Main affinity drills</span>}{Object.keys(c.stats ?? {}).map(k => <span key={k} className="tag">+{k}</span>)}{c.prestige && <span className="tag">+prestige</span>}</div>
          </button>))}</div>
        <button className="btn primary" disabled={sel.length !== 3} onClick={() => { act(g => takeClasses(g, sel)); setSel([]); }}>Attend classes ({sel.length}/3)</button>
      </Section>
      <Section title="Your magic"><AffinityList compact /></Section></div>;
  }
  if (ac.step === 'event') {
    return <div className="stack">{header}{!s.pending && <button className="btn primary" onClick={() => act(g => { if (!startRandomEvent(g, 'academy')) g.academy!.step = 'free'; })}>Continue</button>}</div>;
  }
  if (ac.step === 'free') {
    return <div className="stack">{header}
      <Section title="Free time">
        <div className="stack-s">{FREE_TIME.map(f => <button key={f.id} className="btn choice-btn" onClick={() => act(g => freeTime(g, f.id))}><b>{f.name}</b><span className="small muted"> — {f.desc}</span></button>)}</div>
      </Section>
      <Section title="Classmates"><div className="stack-s">{ac.classmates.map(id => { const n = s.npcs[id]; return (
        <div key={id} className="row gap npc-row"><Portrait spec={specFromNpc(n)} size={44} /><div className="grow"><b>{n.name}</b><div className="small muted">{n.race} · {AFF[n.affinity ?? 'arcane'].name} · {relLabel(n.rel)} ({n.rel})</div></div>
          <button className="btn small" onClick={() => act(g => freeTime(g, 'social', id))}>Hang out</button></div>); })}</div></Section>
      <Section title="Report card"><div className="row wrap gap">{ac.grades.map((g, i) => <span key={i} className="tag">T{i + 1}: {gradeLetter(g)}</span>)}</div></Section>
      <Section title="Recent"><LogList max={6} /></Section></div>;
  }
  return <div className="stack">{header}
    <Section title="Graduation Day">
      <p>Your years at {A?.name} are over. The headmaster reads your name: <b>{graduationRank(s)}</b>.</p>
      <div className="row wrap gap">{ac.grades.map((g, i) => <span key={i} className="tag">T{i + 1}: {gradeLetter(g)}</span>)}</div>
      <p className="small muted">The adventurer's life awaits: work, mercenary contracts, trade, property, titles, apprentices, and much more.</p>
      <button className="btn primary big" onClick={() => act(g => graduate(g))}>Graduate and set out</button>
    </Section>
    <Section title="Your magic"><AffinityList compact /></Section></div>;
}
