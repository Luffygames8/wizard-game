import { useGame, Section, MoralityMeter, Bar } from './common';
import { AFFINITIES, AFF } from '../data/affinities';
import { TITLE } from '../data/economy';
import { ARTIFACT } from '../data/items';
import { STATS } from '../engine/types';
import { AffIcon, StatIcon } from '../art/Icons';
import { Portrait, specFromState } from '../art/Portrait';
import { affStatus, stat, race, lineage, bg, talent, age, lifespan, rankName, rankIndex, maxHp, maxMana, xpToNext } from '../engine/core';
import { spendStat } from '../engine/adventure';
import { LOC } from '../data/locations';
import { RANKS } from '../data/economy';
import { ACADEMY } from '../data/academy';
import { DISCIPLINES, DISCIPLINE_RANKS, disciplineRank } from '../engine/disciplines';

export function AffinityList({ compact }: { compact?: boolean }) {
  const { s } = useGame();
  const list = [...AFFINITIES].sort((a, b) => s.player.affinities[b.id].lvl - s.player.affinities[a.id].lvl);
  return (
    <div className="aff-list">
      {list.map(a => {
        const st = affStatus(s, a.id), lvl = s.player.affinities[a.id].lvl;
        if (compact && lvl < 0.5 && st === 'locked') return null;
        return (
          <div key={a.id} className={`aff-row ${st}`}>
            <AffIcon id={a.id} size={24} />
            <div className="grow">
              <div className="row between small"><b>{a.name}</b><span className="muted">{st === 'main' ? 'Main' : st === 'branch' ? 'Branch' : st === 'open' ? '' : 'Locked'} · {Math.floor(lvl)}</span></div>
              <Bar value={lvl} max={100} color={`linear-gradient(90deg, ${a.color}, ${a.color2})`} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function Hero() {
  const { s, act } = useGame();
  const p = s.player, R = race(s), lin = lineage(s), B = bg(s), T = talent(s);
  return (
    <div className="stack">
      <section className="card hero-card">
        <Portrait spec={specFromState(s)} size={150} />
        <div className="stack-s">
          <h2>{p.name}</h2>
          <div className="small">{R.name}{lin ? ` (${lin.name})` : ''} · Age {age(s)} / ~{lifespan(s)}</div>
          <div className="small">{AFF[AFFINITIES.reduce((b, a) => p.affinities[a.id].lvl > p.affinities[b].lvl ? a.id : b, 'arcane')].archetype} · Level {p.level}</div>
          <div className="small">Born in {LOC[p.birthplace].name.split(',')[0]} · {B.name}</div>
          <div className="small" style={{ color: T.color }}>{T.name} talent</div>
          <div className="small">Society: <b>{rankName(s)}</b> <span className="muted">({rankIndex(s)}/{RANKS.length - 1})</span></div>
          {s.academy?.graduatedRank && <div className="small">{s.academy.graduatedRank}, {ACADEMY[s.academy.id]?.name}</div>}
        </div>
      </section>
      <Section title="Morality"><MoralityMeter value={Math.round(p.morality)} /><div className="row between small muted"><span>Prestige {Math.round(p.prestige)}</span><span>Infamy {Math.round(p.infamy)}</span><span>Deeds {s.stats.deeds} · Crimes {s.stats.crimes}</span></div></Section>
      <Section title="Attributes" right={p.statPoints > 0 ? <span className="chip">{p.statPoints} points</span> : undefined}>
        <div className="stats-grid">{STATS.map(k => (
          <div key={k} className="stat-cell"><StatIcon id={k} /><span className="grow cap">{k}</span><b>{stat(s, k)}</b>
            {p.statPoints > 0 && <button className="btn tiny" onClick={() => act(g => spendStat(g, k))}>+</button>}</div>))}
        </div>
        <div className="small muted">HP {maxHp(s)} · Mana {maxMana(s)} · XP {p.xp}/{xpToNext(p.level)}</div>
      </Section>
      <Section title="Affinities"><p className="small muted">Main affinities grow fastest. Branch into neighbours once a main affinity reaches 15.</p><AffinityList /></Section>
      <Section title="Disciplines">
        <div className="stack-s">{DISCIPLINES.map(id => (
          <div className="row between small" key={id}>
            <span className="cap">{id.replace('_', ' ')}</span>
            <b>{DISCIPLINE_RANKS[disciplineRank(s, id)]}</b>
          </div>
        ))}</div>
      </Section>
      <Section title="Traits"><ul className="traits">{[...R.traits, ...(lin?.traits ?? []), ...B.traits].map(t => <li key={t}>{t}</li>)}</ul></Section>
      {(p.titles.length > 0 || p.artifacts.length > 0) && <Section title="Titles & relics">
        <div className="row wrap gap">{p.titles.map(t => <span key={t} className="tag gold-tag">{TITLE[t]?.name ?? ({ monarch: 'Monarch', sovereign: 'Sovereign of the Dead', dark_lord: 'Dark Lord' } as Record<string, string>)[t] ?? t}</span>)}
          {p.artifacts.map(a => <span key={a} className="tag">{ARTIFACT[a].name}</span>)}</div>
      </Section>}
    </div>
  );
}
