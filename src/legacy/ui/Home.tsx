import { useState } from 'react';
import { useGame, Section, LogList } from './common';
import * as A from '../engine/adventure';
import { LOC } from '../data/locations';
import { ITEM, GOODS } from '../data/items';
import { AFFINITIES, AFF } from '../data/affinities';
import { ENEMY } from '../data/enemies';
import { Scene } from '../art/Scene';
import { Portrait, specFromState } from '../art/Portrait';
import { AffIcon, ItemIcon, Icon } from '../art/Icons';
import { EnemyArt } from '../art/Beasts';
import { goodPrice, itemCount, cargoUsed, cargoCap, affStatus, attitude } from '../engine/core';

type View = 'main' | 'work' | 'contracts' | 'train' | 'market' | 'shop' | 'court';

export function Home() {
  const { s, act } = useGame();
  const [view, setView] = useState<View>('main');
  const L = LOC[s.location];
  const city = L.kind === 'city';
  const back = <button className="btn small" onClick={() => setView('main')}>← Back</button>;
  const actions: { id: View | 'explore' | 'rest'; label: string; sub: string; icon: JSX.Element; show: boolean }[] = [
    { id: 'explore', label: city ? 'Explore the city' : 'Explore the wilds', sub: city ? '1 day · events, people' : '2 days · loot, monsters', icon: <Icon name="map" size={26} />, show: true },
    { id: 'work', label: city ? 'Find work' : 'Hunt & forage', sub: 'Earn gold', icon: <Icon name="gold" size={26} color="#f0c419" />, show: true },
    { id: 'contracts', label: 'Mercenary board', sub: 'Paid combat contracts', icon: <Icon name="swords" size={26} color="#e8522c" />, show: true },
    { id: 'train', label: 'Study & train', sub: '7 days · grow an affinity', icon: <AffIcon id="arcane" size={26} />, show: true },
    { id: 'rest', label: city ? 'Rest at an inn' : 'Make camp', sub: A.restCost(s) ? `${A.restCost(s)} gold` : 'Free', icon: <Icon name="heart" size={26} color="#ff5a6e" />, show: true },
    { id: 'market', label: 'Trade market', sub: 'Buy low, sell high', icon: <Icon name="scale" size={26} color="#c9a26b" />, show: city },
    { id: 'shop', label: 'Shops', sub: 'Gear & potions', icon: <Icon name="bag" size={26} color="#7cc9a0" />, show: city },
    { id: 'court', label: L.realm === 'underworld' ? 'Grave Court' : 'Royal Court', sub: 'Titles & the crown', icon: <Icon name="crown" size={26} color="#f0c419" />, show: !!L.court },
  ];
  return (
    <div className="stack">
      <Scene locId={s.location} height={150}>
        <div className="scene-portrait"><Portrait spec={specFromState(s)} size={80} /></div>
        <div className="scene-caption"><b>{L.name}</b><div className="small">{L.kind === 'city' ? `Tier ${L.tier} city` : `Wilds · danger ${L.danger}`}{attitude(s) ? ` · locals ${attitude(s) > 0 ? 'friendly' : 'wary'}` : ''}</div></div>
      </Scene>
      {view === 'main' && <>
        <p className="small muted pad-x">{L.desc}</p>
        <div className="action-grid">
          {actions.filter(a => a.show).map(a => (
            <button key={a.id} className="action" onClick={() => a.id === 'explore' ? act(g => A.explore(g), true) : a.id === 'rest' ? act(g => A.rest(g), true) : setView(a.id as View)}>
              {a.icon}<b>{a.label}</b><span className="small muted">{a.sub}</span>
            </button>))}
        </div>
        <Section title="Chronicle"><LogList max={10} /></Section>
      </>}
      {view === 'work' && <Section title="Work" right={back}>
        <div className="stack-s">{A.jobs(s).map(j => (
          <button key={j.id} className="btn choice-btn" onClick={() => act(g => A.work(g, j.id), true)}><b>{j.name}</b><span className="small muted"> · {j.days} days · {j.pay ? `~${j.pay} gold` : 'goods'} · {j.desc}</span></button>))}</div>
      </Section>}
      {view === 'contracts' && <Section title="Mercenary contracts" right={back}>
        <div className="stack-s">{A.contracts(s).map(k => (
          <div key={k.id} className={`contract ${k.evil ? 'evil' : ''}`}>
            <EnemyArt id={k.enemy} size={60} />
            <div className="grow"><b>{k.title}</b><div className="small">{k.desc}</div><div className="small muted">{ENEMY[k.enemy].name} · {k.days} days · <span className="gold-text">{k.pay} gold</span>{k.morality ? ` · morality ${k.morality > 0 ? '+' : ''}${k.morality}` : ''}</div></div>
            <button className="btn small primary" onClick={() => act(g => A.acceptContract(g, k.id))}>Accept</button>
          </div>))}
          {!A.contracts(s).length && <p className="small muted">The board is empty. New contracts are posted weekly.</p>}
        </div>
      </Section>}
      {view === 'train' && <Section title={`Study (library fee ${A.trainCost(s)} gold)`} right={back}>
        <div className="stack-s">{AFFINITIES.filter(a => affStatus(s, a.id) !== 'locked').sort((a, b) => s.player.affinities[b.id].lvl - s.player.affinities[a.id].lvl).map(a => {
          const m = A.mentorsHere(s, a.id)[0];
          return <button key={a.id} className="btn choice-btn row gap" onClick={() => act(g => A.train(g, a.id), true)}><AffIcon id={a.id} size={22} /><span><b>{a.name}</b> <span className="small muted">Lv {Math.floor(s.player.affinities[a.id].lvl)} · {affStatus(s, a.id)}{m ? ` · mentor: ${m.name}` : ''}</span></span></button>;
        })}</div>
        <p className="small muted">Befriend local masters (relationship 30+) to study with them for faster progress.</p>
      </Section>}
      {view === 'market' && <Section title={`Market · cargo ${cargoUsed(s)}/${cargoCap(s)}`} right={back}>
        <p className="small muted">Produces: {L.produces.map(g => ITEM[g].name).join(', ') || '—'} · Wants: {L.demands.map(g => ITEM[g].name).join(', ') || '—'}</p>
        <div className="market">{GOODS.map(g => {
          const buy = goodPrice(s, g.id), sell = goodPrice(s, g.id, s.location, true), have = itemCount(s, g.id);
          const mult = s.market[s.location][g.id];
          return <div key={g.id} className="market-row">
            <ItemIcon id={g.id} size={32} />
            <div className="grow"><b className="small">{g.name}</b><div className="small muted">Buy {buy} · Sell {sell} {mult > 1.25 ? '▲' : mult < 0.8 ? '▼' : ''}{have ? ` · have ${have}` : ''}</div></div>
            <button className="btn tiny" onClick={() => act(g2 => A.buyGood(g2, g.id, 1), true)}>+1</button>
            <button className="btn tiny" onClick={() => act(g2 => A.buyGood(g2, g.id, 10), true)}>+10</button>
            <button className="btn tiny" disabled={!have} onClick={() => act(g2 => A.sellGood(g2, g.id, have), true)}>Sell</button>
          </div>;
        })}</div>
      </Section>}
      {view === 'shop' && <Section title="Shops" right={back}>
        <div className="stack-s">{A.shopStock(s).map(it => (
          <div key={it.id} className="market-row"><ItemIcon id={it.id} size={36} /><div className="grow"><b className="small">{it.name}</b><div className="small muted">{it.desc}</div></div>
            <button className="btn small" disabled={s.player.gold < A.shopPrice(s, it.id)} onClick={() => act(g => A.buyItem(g, it.id), true)}>{A.shopPrice(s, it.id)}g</button></div>))}</div>
      </Section>}
      {view === 'court' && <Court back={back} />}
    </div>
  );
}

function Court({ back }: { back: JSX.Element }) {
  const { s, act } = useGame();
  const titles = A.titleOptions(s), crown = A.crownOptions(s), dark = A.darkLordCheck(s);
  return <>
    <Section title="Titles of nobility" right={back}>
      {!titles.length && <p className="small muted">No further titles to earn at this court.</p>}
      <div className="stack-s">{titles.map(o => (
        <div key={o.t.id} className="market-row"><Icon name="crown" size={28} color="#f0c419" /><div className="grow"><b>{o.t.name}</b><div className="small">{o.t.desc}</div><div className="small muted">{o.t.prestige} prestige · {o.t.gold.toLocaleString()} gold{o.t.needsProperty ? ` · ${o.t.needsProperty} buildings` : ''}</div>{!o.ok && <div className="small bad">{o.reason}</div>}</div>
          <button className="btn small primary" disabled={!o.ok} onClick={() => act(g => A.buyTitle(g, o.t.id), true)}>Claim</button></div>))}</div>
    </Section>
    {crown.length > 0 && <Section title="The Crown">
      <div className="stack-s">{crown.map(c => (
        <div key={c.id} className="choice"><b>{c.name}</b><p className="small">{c.desc}</p>
          {c.reasons.length ? <div className="small bad">Requires: {c.reasons.join(' · ')}</div> : <button className="btn primary" onClick={() => act(g => A.claimCrown(g, c.id as 'heir' | 'coup'), true)}>{c.id === 'heir' ? 'Accept the crown' : 'Begin the coup'}</button>}
        </div>))}</div>
    </Section>}
    <Section title="The path of villainy">
      {dark[0] === 'already' ? <p>You are the Dark Lord. Paladins will hunt you; tribute pours in.</p>
        : <><p className="small">Proclaim yourself Dark Lord to rule through fear: weekly tribute, but heroes will come for you.</p>
          {dark.length ? <div className="small bad">Requires: {dark.join(' · ')}</div> : <button className="btn danger" onClick={() => act(g => A.proclaimDarkLord(g), true)}>Proclaim yourself Dark Lord</button>}</>}
    </Section>
  </>;
}
export { AFF };
