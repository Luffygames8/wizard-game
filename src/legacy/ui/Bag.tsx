import { useGame, Section, Bar } from './common';
import { ITEM, ARTIFACT } from '../data/items';
import { CREATURE } from '../data/creatures';
import { AFF } from '../data/affinities';
import { ItemIcon, AffIcon } from '../art/Icons';
import { EggArt, CreatureArt, ArtifactArt } from '../art/Beasts';
import { equip, useItem, sellItem, playWith } from '../engine/adventure';
import { cargoUsed, cargoCap } from '../engine/core';

export function Bag() {
  const { s, act } = useGame();
  const p = s.player;
  const eq = Object.values(p.equipment);
  const inCity = s.phase === 'adventure';
  return (
    <div className="stack">
      <Section title="Equipped">
        <div className="row wrap gap">{(['staff', 'robe', 'hat', 'trinket'] as const).map(slot => (
          <div key={slot} className="equip-slot">{p.equipment[slot] ? <ItemIcon id={p.equipment[slot]!} size={44} /> : <div className="empty-slot" />}<span className="small muted cap">{slot}</span></div>))}</div>
      </Section>
      <Section title={`Inventory · cargo ${cargoUsed(s)}/${cargoCap(s)}`}>
        {!p.inventory.length && <p className="small muted">Empty.</p>}
        <div className="stack-s">{p.inventory.map(x => {
          const it = ITEM[x.id]; const equippable = ['staff', 'robe', 'hat', 'trinket'].includes(it.kind);
          return <div key={x.id} className="market-row">
            <ItemIcon id={x.id} size={38} />
            <div className="grow"><b className="small">{it.name}{x.qty > 1 ? ` ×${x.qty}` : ''}</b><div className="small muted">{it.desc}</div></div>
            {it.kind === 'consumable' && <button className="btn tiny" onClick={() => act(g => useItem(g, x.id), true)}>Use</button>}
            {equippable && <button className="btn tiny" onClick={() => act(g => equip(g, x.id))}>{eq.includes(x.id) ? 'Unequip' : 'Equip'}</button>}
            {inCity && <button className="btn tiny" onClick={() => act(g => sellItem(g, x.id), true)}>Sell</button>}
          </div>;
        })}</div>
      </Section>
      <Section title="Companions & eggs">
        {!s.eggs.length && !s.creatures.length && <p className="small muted">Find dragon eggs and other beast eggs while adventuring. They hatch over time and grow into companions that fight beside you.</p>}
        <div className="egg-grid">{s.eggs.map(e => (
          <div key={e.id} className="egg-card"><EggArt id={e.creature} progress={e.progress} size={70} /><b className="small">{CREATURE[e.creature].name} egg</b>
            <Bar value={e.progress} max={CREATURE[e.creature].hatchDays} color="#f0c419" /><span className="small muted">{Math.round(Math.min(100, e.progress / CREATURE[e.creature].hatchDays * 100))}% incubated</span></div>))}</div>
        <div className="stack-s">{s.creatures.map(c => {
          const d = CREATURE[c.creature];
          return <div key={c.id} className={`creature-card ${s.activeCreature === c.id ? 'active' : ''}`}>
            <CreatureArt id={c.creature} stage={c.stage} size={90} />
            <div className="grow stack-s"><b>{c.name}</b><div className="small">{d.name} · {d.stages[c.stage]} <AffIcon id={d.affinity} size={14} plain /></div>
              <div className="small muted">{d.desc}</div>
              <Bar value={c.bond} max={100} color="#e05ab4" label={`Bond ${Math.floor(c.bond)}`} />
              {c.stage < 2 && <Bar value={c.growth} max={d.growDays[c.stage as 0 | 1]} color="#7cc9a0" label="Growth" />}
              <div className="row gap">
                <button className="btn tiny" onClick={() => act(g => { g.activeCreature = g.activeCreature === c.id ? undefined : c.id; })}>{s.activeCreature === c.id ? 'Rest' : 'Bring along'}</button>
                {inCity && <button className="btn tiny" onClick={() => act(g => playWith(g, c.id), true)}>Play (1 day)</button>}
              </div>
            </div>
          </div>;
        })}</div>
      </Section>
      <Section title="Ancient artifacts">
        {!p.artifacts.length && <p className="small muted">Relics of lost ages hide in ruins, vaults and dragon hoards.</p>}
        <div className="stack-s">{p.artifacts.map(a => (
          <div key={a} className="market-row"><ArtifactArt id={a} size={56} /><div className="grow"><b>{ARTIFACT[a].name}</b><div className="small">{ARTIFACT[a].desc}</div><div className="small muted"><i>{ARTIFACT[a].lore}</i></div></div></div>))}</div>
      </Section>
    </div>
  );
}
export { AFF };
