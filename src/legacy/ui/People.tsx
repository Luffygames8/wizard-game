import { useState } from 'react';
import { useGame, Section, Bar } from './common';
import * as A from '../engine/adventure';
import { ITEM } from '../data/items';
import { AFF } from '../data/affinities';
import { RACE } from '../data/races';
import { Portrait, specFromNpc } from '../art/Portrait';
import { relLabel } from '../engine/core';
import type { NpcState } from '../engine/types';

function NpcCard({ n, children }: { n: NpcState; children?: React.ReactNode }) {
  return (
    <div className="npc-card">
      <Portrait spec={specFromNpc(n)} size={64} />
      <div className="grow stack-s">
        <div className="row between"><b>{n.name}</b>{n.dynamic && <span className="tag">{n.dynamic}</span>}</div>
        <div className="small muted">{RACE[n.race]?.name} · {n.role}{n.affinity ? ` · ${AFF[n.affinity].name}` : ''}{n.skill !== undefined && n.generated ? ` · skill ${Math.floor(n.skill)}` : ''}</div>
        <Bar value={n.rel + 100} max={200} color={n.rel >= 0 ? 'linear-gradient(90deg,#3a6a3a,#7cc9a0)' : 'linear-gradient(90deg,#e0304a,#8a1a2a)'} label={`${relLabel(n.rel)} (${n.rel})`} />
        {children}
      </div>
    </div>
  );
}

export function People() {
  const { s, act } = useGame();
  const [giftFor, setGiftFor] = useState<string | null>(null);
  const here = A.npcsHere(s);
  const elsewhere = Object.values(s.npcs).filter(n => n.met && n.location !== s.location && n.dynamic !== 'apprentice' && Math.abs(n.rel) >= 10);
  const giftable = s.player.inventory.filter(x => ITEM[x.id].kind !== 'tool');
  const appr = A.apprenticeCheck(s);
  return (
    <div className="stack">
      <Section title={`Apprentices (${s.apprentices.length}/${A.maxApprentices(s)})`}>
        <p className="small muted">Teach the next generation. Apprentices grow from your skill each week, fight beside you, and graduate for prestige.</p>
        {s.apprentices.map(id => { const n = s.npcs[id]; return (
          <NpcCard key={id} n={n}>
            <div className="row gap wrap">
              <button className="btn tiny" onClick={() => act(g => A.teach(g, id), true)}>Teach (7 days)</button>
              <button className="btn tiny primary" disabled={(n.skill ?? 0) < 60} onClick={() => act(g => A.graduateApprentice(g, id), true)}>Graduate</button>
              <button className="btn tiny danger" onClick={() => { if (confirm(`Dismiss ${n.name}?`)) act(g => A.dismissApprentice(g, id)); }}>Dismiss</button>
            </div>
          </NpcCard>); })}
        {appr.length ? <p className="small bad">To take an apprentice: {appr.join(' · ')}</p>
          : <button className="btn" onClick={() => act(g => A.recruitApprentice(g))}>Seek an apprentice</button>}
      </Section>
      <Section title={`People here`}>
        {!here.length && <p className="small muted">You don't know anyone here yet. Explore to meet people.</p>}
        <div className="stack-s">{here.map(n => (
          <NpcCard key={n.id} n={n}>
            <div className="row gap wrap">
              <button className="btn tiny" onClick={() => act(g => A.talk(g, n.id), true)}>Talk</button>
              <button className="btn tiny" onClick={() => setGiftFor(giftFor === n.id ? null : n.id)}>Gift</button>
              <button className="btn tiny" onClick={() => act(g => A.spar(g, n.id), true)}>Spar</button>
            </div>
            {giftFor === n.id && <div className="row wrap gap">{giftable.length ? giftable.map(x => (
              <button key={x.id} className={`btn tiny ${n.likes.includes(x.id) ? 'primary' : ''}`} onClick={() => { act(g => A.gift(g, n.id, x.id), true); setGiftFor(null); }}>{ITEM[x.id].name}</button>)) : <span className="small muted">Nothing to give.</span>}</div>}
          </NpcCard>))}</div>
      </Section>
      {elsewhere.length > 0 && <Section title="Friends & rivals elsewhere">
        <div className="stack-s">{elsewhere.map(n => <div key={n.id} className="row between small"><span><b>{n.name}</b> · {n.location}</span><span>{relLabel(n.rel)}</span></div>)}</div>
      </Section>}
    </div>
  );
}
