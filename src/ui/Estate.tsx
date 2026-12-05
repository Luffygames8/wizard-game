import { useGame, Section } from './common';
import * as A from '../engine/adventure';
import { BUSINESS, BUSINESSES } from '../data/economy';
import { LOC } from '../data/locations';
import { BizIcon } from '../art/Icons';
import { rankName } from '../engine/core';
import { RANKS } from '../data/economy';

export function Estate() {
  const { s, act } = useGame();
  const L = LOC[s.location];
  const plots = s.properties.filter(p => p.kind === 'land' && p.location === s.location);
  const weekly = s.properties.reduce((a, p) => a + (p.business ? BUSINESS[p.business].income * p.level : 0), 0);
  return (
    <div className="stack">
      <Section title="Your holdings">
        <p className="small muted">{s.properties.length} properties · base income ~{weekly}/week (scaled by city tier) · Society: {rankName(s)}</p>
        {!s.properties.length && <p className="small">You own nothing yet. Buy land, get a license from the local authority, then build.</p>}
        <div className="stack-s">{s.properties.map(p => {
          const b = p.business ? BUSINESS[p.business] : undefined;
          return <div key={p.id} className="market-row">
            <BizIcon icon={b?.icon ?? 'land'} size={42} color={b?.illegal ? '#a35ad8' : '#c9a26b'} />
            <div className="grow"><b className="small">{p.name}</b><div className="small muted">{LOC[p.location].name.split(',')[0]} · {b ? `Level ${p.level}/${b.maxLevel} · earned ${p.earned}` : 'Empty plot'}</div></div>
            {b && p.level < b.maxLevel && <button className="btn tiny" onClick={() => act(g => A.upgrade(g, p.id), true)}>Upgrade {A.upgradeCost(s, p.id)}g</button>}
            <button className="btn tiny danger" onClick={() => { if (confirm(`Sell ${p.name}?`)) act(g => A.sellProperty(g, p.id), true); }}>Sell</button>
          </div>;
        })}</div>
      </Section>
      {s.phase === 'adventure' && <>
        <Section title={`Land in ${L.name.split(',')[0]}`}>
          <p className="small">Tier {L.tier} · land costs <b>{A.landPrice(s)}</b> gold. {L.tier >= 4 ? 'Grand cities only sell land to Commoners or better.' : ''}</p>
          <button className="btn" onClick={() => act(g => A.buyLand(g), true)}>Buy a plot</button>
        </Section>
        <Section title="Licenses & building">
          <p className="small muted">Licenses come from the local authority. Their cost and prestige requirement scale with the city's status: the Royal Capital is the hardest of all. You have {plots.length} empty plot{plots.length === 1 ? '' : 's'} here.</p>
          <div className="stack-s">{BUSINESSES.map(b => {
            const t = A.licenseTerms(s, b.id); const has = A.hasLicense(s, b.id); const chk = A.buildCheck(s, b.id);
            const notHere = (b.requiresKind && b.requiresKind !== L.kind) || L.tier < b.minTier || (b.maxTier && L.tier > b.maxTier) || (b.locations && !b.locations.includes(L.id));
            if (notHere) return null;
            return <div key={b.id} className="biz-card">
              <div className="row gap"><BizIcon icon={b.icon} size={40} color={b.illegal ? '#a35ad8' : '#c9a26b'} /><div className="grow"><b>{b.name}</b>{b.illegal && <span className="tag neg">illegal</span>}<div className="small">{b.desc}</div></div></div>
              <div className="small muted">Build {b.cost.toLocaleString()}g · income ~{b.income}/wk base{b.license ? ` · license ${t.cost.toLocaleString()}g, ${t.prestige} prestige${t.minRank ? `, ${RANKS[t.minRank]}+` : ''}` : ''}</div>
              <div className="row gap">
                {!has && <button className="btn tiny" onClick={() => act(g => A.buyLicense(g, b.id), true)}>Get license</button>}
                {has && b.license > 0 && !b.illegal && <span className="tag">Licensed</span>}
                <button className="btn tiny primary" disabled={!plots.length || !chk.ok} onClick={() => act(g => A.build(g, plots[0].id, b.id), true)}>Build</button>
                {!chk.ok && has && <span className="small bad">{chk.msg}</span>}
              </div>
            </div>;
          })}</div>
        </Section>
      </>}
    </div>
  );
}
