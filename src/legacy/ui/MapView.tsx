import { useGame, Section } from './common';
import { LOC, LOCATIONS } from '../data/locations';
import { travel, travelCheck } from '../engine/adventure';
import { Scene } from '../art/Scene';
import { attitude } from '../engine/core';

// Node positions on a hand-laid world map (0-100 coordinates).
const POS: Record<string, [number, number]> = {
  aurelion: [50, 30], thornvale: [30, 42], greywood: [38, 22], sylvaran: [22, 12], saltmere: [70, 44], khazgrund: [16, 60],
  wildmarch: [12, 34], emberspire: [36, 72], frostfang: [14, 82], duskmoor: [86, 62], ruins: [74, 66],
  bonehollow: [66, 84], velmor: [52, 94], styx: [84, 94], palelands: [70, 96],
};

export function MapView() {
  const { s, act } = useGame();
  const here = LOC[s.location];
  const edges: [string, string][] = [];
  for (const l of LOCATIONS) for (const c of Object.keys(l.connections)) if (l.id < c) edges.push([l.id, c]);
  return (
    <div className="stack">
      <section className="card map-card">
        <svg viewBox="0 0 100 100" className="worldmap">
          <rect x="0" y="0" width="100" height="78" fill="#2a3a2a" rx="3" />
          <rect x="0" y="78" width="100" height="22" fill="#141020" rx="3" />
          <text x="2" y="82" fontSize="3" fill="#7fd6ff" opacity=".7">UNDERWORLD</text>
          {edges.map(([a, b]) => <line key={a + b} x1={POS[a][0]} y1={POS[a][1]} x2={POS[b][0]} y2={POS[b][1]} stroke={(a === s.location || b === s.location) ? '#f0c419' : '#8a8a7a'} strokeWidth={(a === s.location || b === s.location) ? 0.8 : 0.4} strokeDasharray="1.5 1" />)}
          {LOCATIONS.map(l => {
            const [x, y] = POS[l.id]; const cur = l.id === s.location;
            return <g key={l.id}>
              <circle cx={x} cy={y} r={cur ? 3.2 : l.kind === 'city' ? 2.4 : 2} fill={l.kind === 'wild' ? '#5a8a4a' : l.realm === 'underworld' ? '#3fb8a0' : '#e8d8a8'} stroke={cur ? '#f0c419' : '#222'} strokeWidth={cur ? 1 : 0.4} />
              <text x={x} y={y - 3.6} fontSize="2.7" textAnchor="middle" fill="#fff" stroke="#000" strokeWidth=".25" paintOrder="stroke">{l.name.split(/[,']/)[0].replace('Port ', '').replace('The ', '').slice(0, 12)}</text>
            </g>;
          })}
        </svg>
      </section>
      <Section title={`Routes from ${here.name.split(',')[0]}`}>
        <div className="stack-s">{Object.entries(here.connections).map(([id, days]) => {
          const L = LOC[id]; const chk = travelCheck(s, id); const att = attitude(s, id);
          return (
            <button key={id} className={`choice scene-choice ${chk.ok ? '' : 'disabled'}`} disabled={!chk.ok} onClick={() => act(g => travel(g, id), true)}>
              <Scene locId={id} height={56} />
              <div className="pad-s"><b>{L.name}</b> <span className="small muted">· {days} days · {L.kind === 'wild' ? `Wilds, danger ${L.danger}` : `Tier ${L.tier} city`}</span>
                <div className="small">{chk.ok ? L.desc : <span className="bad">{chk.msg}</span>}</div>
                {att !== 0 && <div className={`small ${att > 0 ? 'good' : 'bad'}`}>Locals {att > 0 ? 'welcome' : 'distrust'} your kind.</div>}
              </div>
            </button>);
        })}</div>
      </Section>
    </div>
  );
}
