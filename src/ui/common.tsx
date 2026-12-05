import { createContext, useContext, useState, type ReactNode } from 'react';
import type { GameState } from '../engine/types';
import { Icon } from '../art/Icons';
import { maxHp, maxMana, age, rankName, moralityLabel, xpToNext } from '../engine/core';

export interface GameCtx {
  s: GameState;
  act: (fn: (s: GameState) => unknown, toastOk?: boolean) => void;
  toast: (msg: string) => void;
  goMenu: () => void;
}
export const Ctx = createContext<GameCtx>(null as unknown as GameCtx);
export const useGame = () => useContext(Ctx);

export function Bar({ value, max, color, label }: { value: number; max: number; color: string; label?: string }) {
  const pct = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100));
  return (
    <div className="bar" role="meter" aria-valuenow={value} aria-valuemax={max} aria-label={label}>
      <div className="bar-fill" style={{ width: `${pct}%`, background: color }} />
      {label && <span className="bar-label">{label}</span>}
    </div>
  );
}
export function MoralityMeter({ value }: { value: number }) {
  const pct = (value + 100) / 2;
  return (
    <div className="morality">
      <div className="morality-track"><div className="morality-pin" style={{ left: `${pct}%` }} /></div>
      <div className="row between small muted"><span>Villainous</span><b style={{ color: value >= 25 ? '#f0c419' : value <= -25 ? '#e0304a' : '#ccc' }}>{moralityLabel(value)} ({value})</b><span>Saintly</span></div>
    </div>
  );
}
export function Section({ title, children, right }: { title: ReactNode; children: ReactNode; right?: ReactNode }) {
  return <section className="card"><div className="row between"><h3>{title}</h3>{right}</div>{children}</section>;
}
export function Collapsible({ title, children, open = false }: { title: ReactNode; children: ReactNode; open?: boolean }) {
  const [o, setO] = useState(open);
  return <section className="card"><button className="collapse-head" onClick={() => setO(!o)}><h3>{title}</h3><span>{o ? '▾' : '▸'}</span></button>{o && children}</section>;
}

export function StatusStrip() {
  const { s, goMenu } = useGame();
  const p = s.player;
  return (
    <header className="status">
      <div className="row between">
        <div className="status-name"><b>{p.name}</b> <span className="muted small">· Age {age(s)} · Lv {p.level}</span></div>
        <div className="row gap">
          <span className="chip gold"><Icon name="gold" size={14} color="#f0c419" />{Math.floor(p.gold).toLocaleString()}</span>
          <button className="icon-btn" onClick={goMenu} aria-label="Menu"><Icon name="menu" /></button>
        </div>
      </div>
      <div className="row gap">
        <Bar value={p.hp} max={maxHp(s)} color="linear-gradient(90deg,#b8203a,#ff5a6e)" label={`HP ${Math.ceil(p.hp)}/${maxHp(s)}`} />
        <Bar value={p.mana} max={maxMana(s)} color="linear-gradient(90deg,#2a4ab8,#5ab0ff)" label={`MP ${Math.ceil(p.mana)}/${maxMana(s)}`} />
      </div>
      <div className="row gap small muted status-sub">
        <span><Icon name="star" size={12} color="#f0c419" /> {Math.round(p.prestige)} · {rankName(s)}</span>
        <span><Icon name="scale" size={12} /> {moralityLabel(p.morality)}</span>
        <span className="xp">XP {p.xp}/{xpToNext(p.level)}</span>
      </div>
    </header>
  );
}
export function LogList({ max = 12 }: { max?: number }) {
  const { s } = useGame();
  return <ul className="log">{s.log.slice(0, max).map((l, i) => <li key={i} className={`log-${l.tone ?? 'info'}`}>{l.text}</li>)}</ul>;
}
