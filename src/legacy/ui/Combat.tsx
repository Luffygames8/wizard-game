import { useEffect, useRef, useState } from 'react';
import { useGame, Bar } from './common';
import { availableSpells, castSpell, strike, defend, flee, useCombatItem, endCombat } from '../engine/combat';
import { ENEMY } from '../data/enemies';
import { ITEM } from '../data/items';
import { AFF } from '../data/affinities';
import { CREATURE } from '../data/creatures';
import { EnemyArt, CreatureArt } from '../art/Beasts';
import { SpellFx } from '../art/SpellFx';
import { AffIcon, ItemIcon } from '../art/Icons';
import { Scene } from '../art/Scene';
import { maxHp, maxMana } from '../engine/core';

export function Combat() {
  const { s, act } = useGame();
  const c = s.combat!; const e = ENEMY[c.enemy];
  const [tab, setTab] = useState<'spells' | 'items'>('spells');
  const logRef = useRef<HTMLDivElement>(null);
  useEffect(() => { logRef.current?.scrollTo(0, 1e6); }, [c.log.length]);
  const spells = availableSpells(s);
  const potions = s.player.inventory.filter(x => ITEM[x.id]?.kind === 'consumable');
  const comp = s.creatures.find(x => x.id === s.activeCreature);
  return (
    <div className="modal-back">
      <div className="modal combat">
        <Scene locId={s.location} height={190}>
          <div className="combat-enemy">
            <EnemyArt id={c.enemy} size={140} hurt={c.turn > 0 && !c.over} key={c.turn} />
            {c.fx && <SpellFx aff={c.fx.aff} fxKey={c.fx.key} target={c.fx.target} />}
          </div>
          {comp && <div className="combat-pet"><CreatureArt id={comp.creature} stage={comp.stage} size={64} /></div>}
        </Scene>
        <div className="pad-s stack-s">
          <div className="row between"><b>{c.name}</b><span className="small muted">Lv {e.level} · weak: {e.weak.map(w => AFF[w].name).join(', ') || '—'}</span></div>
          <Bar value={c.ehp} max={c.emax} color="linear-gradient(90deg,#8a1a2a,#e0304a)" label={`${Math.max(0, c.ehp)}/${c.emax}`} />
          <div className="row gap">
            <Bar value={s.player.hp} max={maxHp(s)} color="linear-gradient(90deg,#b8203a,#ff5a6e)" label={`HP ${Math.ceil(s.player.hp)}`} />
            <Bar value={s.player.mana} max={maxMana(s)} color="linear-gradient(90deg,#2a4ab8,#5ab0ff)" label={`MP ${Math.ceil(s.player.mana)}`} />
          </div>
          {c.shield > 0 && <div className="small">Ward: {c.shield}{comp ? ` · ${comp.name} (${CREATURE[comp.creature].stages[comp.stage]}) fights with you` : ''}</div>}
          <div className="combat-log" ref={logRef}>{c.log.slice(-8).map((l, i) => <div key={i}>{l}</div>)}</div>
          {c.over ? <div className="stack-s">
            <h3 className={c.over === 'win' ? 'good' : 'bad'}>{c.over === 'win' ? 'Victory!' : c.over === 'lose' ? 'Defeat' : 'Escaped'}</h3>
            {c.rewards?.map((r, i) => <div key={i} className="small">• {r}</div>)}
            <button className="btn primary" onClick={() => act(g => endCombat(g))}>Continue</button>
          </div> : <>
            <div className="tabs">
              <button className={tab === 'spells' ? 'on' : ''} onClick={() => setTab('spells')}>Spells</button>
              <button className={tab === 'items' ? 'on' : ''} onClick={() => setTab('items')}>Items ({potions.reduce((a, x) => a + x.qty, 0)})</button>
            </div>
            <div className="combat-actions">
              {tab === 'spells' && <>
                {spells.map(o => (
                  <button key={o.aff + o.spell.name} className="btn spell" disabled={!o.usable} onClick={() => act(g => castSpell(g, o.aff, o.spell.name))} style={{ borderColor: AFF[o.aff].color }}>
                    <AffIcon id={o.aff} size={20} /><span><b>{o.spell.name}</b><span className="small muted"> {o.spell.mana} MP · {o.spell.kind}{e.weak.includes(o.aff) ? ' · weak!' : ''}</span></span>
                  </button>))}
                {!spells.length && <p className="small muted">You know no spells yet.</p>}
              </>}
              {tab === 'items' && potions.map(x => (
                <button key={x.id} className="btn spell" onClick={() => act(g => useCombatItem(g, x.id))}><ItemIcon id={x.id} size={24} /><span>{ITEM[x.id].name} ×{x.qty}</span></button>
              ))}
            </div>
            <div className="row gap">
              <button className="btn grow" onClick={() => act(g => strike(g))}>Staff strike</button>
              <button className="btn grow" onClick={() => act(g => defend(g))}>Defend</button>
              {c.context !== 'event' || s.phase === 'adventure' ? <button className="btn grow" onClick={() => act(g => flee(g))}>Flee</button> : null}
            </div>
          </>}
        </div>
      </div>
    </div>
  );
}
