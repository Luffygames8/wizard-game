/**
 * The Map page. Three parts, all read-only: a local map of the settlement or room the hero is in (drawn straight from the game's tile map), a
 * schematic route diagram of the discovered world (see schematic.ts: arranged by roads away, never by geography), and the roads from here.
 * Looking never moves the hero: selecting a place only shows its details. Travel stays where it was, in the contextual road buttons.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { find, type ActionMenuEntry, type RunState } from '../../../core';
import { mapById } from '../../../systems/spatial';
import { slotText } from '../../game/engine';
import { PageFrame, Panel, SectionHead, RpgButton } from '../components';
import { buildSchematic, roadsOf, NODE_H, NODE_W } from './schematic';

const KIND_FILL: Record<string, string> = { city: '#e7c46a', town: '#d9d3a0', wild: '#a9d08a', dungeon: '#b9a7c9', special: '#a9d0e8' };
const KIND_WORD: Record<string, string> = { city: 'City', town: 'Town', wild: 'Wilds', dungeon: 'Dungeon', special: 'Special place' };

function lines(name: string): string[] {
  if (name.length <= 11) return [name];
  const parts = name.split(' '); if (parts.length === 1) return [name.slice(0, 10) + '…'];
  let a = ''; let i = 0; while (i < parts.length && (a + ' ' + parts[i]).trim().length <= 11) a = (a + ' ' + parts[i++]).trim();
  const b = parts.slice(i).join(' '); return [a || parts[0], b.length > 11 ? b.slice(0, 10) + '…' : b];
}

/** The tile map the hero is standing in, drawn from the same rows and colours the game uses, with the hero and the labelled places marked. */
export function LocalMap({ s }: { s: RunState }) {
  const sp = s.sys.spatial as { map?: string; x?: number; y?: number } | undefined;
  const map = useMemo(() => { try { return sp?.map ? mapById(sp.map) : undefined; } catch { return undefined; } }, [sp?.map]);
  const cv = useRef<HTMLCanvasElement>(null);
  const K = 10;
  const spots = useMemo(() => (map?.marks ?? []).flatMap(m => {
    let label: string | undefined; const door = m.type !== 'facility';
    if (m.type === 'facility') label = (m.def as { label?: string }).label;
    else if (m.type === 'door') { const to = mapById((m.def as { to: { map: string } }).to.map)?.name; label = to && `Door to ${to}`; }
    else if (m.type === 'exit') { const id = (m.def as { travel: string }).travel; label = s.discovered.includes(id) ? `Road out to ${find('location', id)?.name}` : undefined; }
    return label ? [{ x: m.x, y: m.y, door, label }] : [];
  }), [map, s.discovered]);
  useEffect(() => {
    const c = cv.current; if (!map || !c) return; const g = c.getContext('2d'); if (!g) return;
    c.width = map.width * K; c.height = map.height * K;
    for (let y = 0; y < map.height; y++) for (let x = 0; x < map.width; x++) {
      const ch = map.rows[y][x]; const t = map.tileset.tiles[ch] ?? map.tileset.tiles[map.tileset.base];
      g.fillStyle = t?.color ?? '#444'; g.fillRect(x * K, y * K, K, K);
    }
    if (typeof sp?.x === 'number' && typeof sp?.y === 'number') {
      g.fillStyle = '#c0392b'; g.fillRect(sp.x * K - 3, sp.y * K - 3, K + 6, K + 6); g.fillStyle = '#fff'; g.fillRect(sp.x * K + 1, sp.y * K + 1, K - 2, K - 2);
    }
    // each listed place carries its own number, the same one as in the key below
    g.font = 'bold 15px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 2; g.strokeStyle = '#3a2410';
    spots.forEach((p, i) => {
      const x = Math.min(c.width - 11, Math.max(11, p.x * K + K / 2)), y = Math.min(c.height - 11, Math.max(11, p.y * K + K / 2));
      g.fillStyle = p.door ? '#fff3b0' : '#e7c46a'; g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#2a1a08'; g.fillText(String(i + 1), x, y + 1);
    });
  }, [map, sp?.x, sp?.y, spots]);
  if (!map) return null;
  return (
    <Panel title={`Local map: ${map.name}`} icon="map">
      <canvas ref={cv} className="rpg-localmap" role="img" aria-label={`Plan of ${map.name}. You are marked in red.`} />
      <ul className="small rpg-legend">
        <li><span className="rpg-dot you" /> You</li>
        {spots.map((p, i) => <li key={i}><span className={`rpg-num ${p.door ? 'door' : ''}`}>{i + 1}</span> {p.label}</li>)}
      </ul>
    </Panel>
  );
}

export function MapPage({ s, menu, mapped, onTravel, onBack }: { s: RunState; menu: ActionMenuEntry[]; mapped: boolean; onTravel: (id: string, params: unknown) => void; onBack: () => void }) {
  const loc = find('location', s.location);
  const region = loc ? find('region', loc.region)?.name : undefined;
  const travel = menu.find(a => a.id === 'travel');
  const sc = useMemo(() => buildSchematic(s), [s.discovered.length, s.location]); // eslint-disable-line react-hooks/exhaustive-deps
  const order = useMemo(() => [...sc.nodes].sort((a, b) => a.y - b.y || a.x - b.x).map(n => n.id), [sc]);
  const [sel, setSel] = useState(s.location);
  const cur = sc.nodes.find(n => n.id === sel) ?? sc.nodes.find(n => n.here);
  const selDef = cur && find('location', cur.id);
  const roads = cur ? roadsOf(sc, cur.id) : [];
  const stepSel = (d: 'e' | 'w') => { const i = Math.max(0, order.indexOf(cur?.id ?? '')); setSel(order[(i + (d === 'e' ? 1 : order.length - 1)) % order.length]); };
  const byRegion = new Map<string, string[]>();
  for (const id of s.discovered) { const l = find('location', id); if (!l) continue; const r = find('region', l.region)?.name ?? l.region; byRegion.set(r, [...(byRegion.get(r) ?? []), l.name]); }
  const adjacent = !!cur && !cur.here && !!loc && (loc.connections[cur.id] !== undefined);
  return (
    <PageFrame title="Map" icon="map" onBack={onBack} onSide={order.length > 1 ? stepSel : undefined}>
      <Panel title="You are here" icon="map">
        <h2>{loc?.name ?? s.location}</h2>
        <p className="small muted">{region}{loc ? ` · ${KIND_WORD[loc.kind] ?? loc.kind}` : ''}</p>
        {loc?.desc && <p>{loc.desc}</p>}
      </Panel>
      {mapped && <LocalMap s={s} />}
      <Panel title="The wider world" icon="map">
        <p className="small muted" data-testid="schematic-note">A route diagram of the places you know, not a picture of the land. Places are arranged by how many known roads they are from you.</p>
        {sc.nodes.length > 0 && (
          <svg className="rpg-schematic" viewBox={`0 0 ${sc.width} ${sc.height}`} role="group" aria-label="Route diagram of known places" data-testid="schematic">
            {sc.rows.map(r => <text key={r.hops} x={8} y={r.y + 8} className="rpg-sch-cap">{r.caption}</text>)}
            {sc.edges.map(e => {
              const A = sc.nodes.find(n => n.id === e.a), B = sc.nodes.find(n => n.id === e.b); if (!A || !B) return null;
              const on = cur && (e.a === cur.id || e.b === cur.id);
              return <line key={`${e.a}|${e.b}`} x1={A.x + NODE_W / 2} y1={A.y + NODE_H / 2} x2={B.x + NODE_W / 2} y2={B.y + NODE_H / 2} className={`rpg-sch-edge ${on ? 'on' : ''}`} />;
            })}
            {sc.nodes.map(n => (
              <g key={n.id} className={`rpg-sch-node ${n.id === cur?.id ? 'sel' : ''} ${n.here ? 'here' : ''}`} transform={`translate(${n.x} ${n.y})`} role="button" tabIndex={0} aria-pressed={n.id === cur?.id}
                aria-label={`${n.name}${n.here ? ', you are here' : ''}. ${n.hops === 0 ? '' : n.hops === 1 ? '1 road away' : `${n.hops} roads away`}`} data-node={n.id}
                onClick={() => setSel(n.id)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSel(n.id); } }}>
                <rect width={NODE_W} height={NODE_H} rx={4} fill={KIND_FILL[n.kind] ?? '#ddd'} />
                {lines(n.name).map((t, i, a) => <text key={i} x={NODE_W / 2} y={NODE_H / 2 + (i - (a.length - 1) / 2) * 13 + 4} textAnchor="middle" className="rpg-sch-label">{t}</text>)}
                {n.here && <text x={NODE_W - 4} y={11} textAnchor="end" className="rpg-sch-you">★</text>}
              </g>
            ))}
          </svg>
        )}
        {cur && selDef && (
          <div className="rpg-sch-detail" data-testid="map-detail" aria-live="polite">
            <SectionHead>{cur.name}{cur.here ? ' (you are here)' : ''}</SectionHead>
            <p className="small muted">{cur.region} · {KIND_WORD[cur.kind] ?? cur.kind}</p>
            {cur.here && selDef.desc && <p className="small">{selDef.desc}</p>}
            {roads.length ? <div className="small"><span className="muted">Known roads (on foot):</span>{roads.map(r => <div key={r.other} className="rpg-kv"><span>{r.name}</span><b>{r.label}</b></div>)}</div> : <p className="small muted">No known road leads on from here.</p>}
            {adjacent && <p className="small muted">You can set out for {cur.name} from the roads below. Looking at a place on the map never moves you.</p>}
          </div>
        )}
        {!sc.nodes.length && <p className="small muted">Nothing charted yet.</p>}
      </Panel>
      <Panel title="Roads from here">
        {mapped && <p className="small muted">Travel by walking to the road out of the settlement. The costs below are what the journey will take.</p>}
        {(travel?.options ?? []).map(o => {
          const to = (o.params as { to: string }).to; const known = find('location', to)?.name ?? o.label;
          return mapped ? (
            <div key={to} className="rpg-kv"><span>{known}</span><b>{slotText(o.slots)}</b></div>
          ) : (
            <RpgButton key={to} onClick={() => onTravel('travel', o.params)} disabled={!o.ok} ariaLabel={`Travel to ${known}`}>
              <span className="rpg-kv"><span>{o.label}</span><b>{slotText(o.slots)}</b></span>{!o.ok && <small className="bad">{o.why}</small>}
            </RpgButton>
          );
        })}
        {!travel?.options?.length && <p className="small muted">No known roads lead on from here.</p>}
      </Panel>
      <Panel title="Known places, by region">
        <details><summary className="rpg-sum">Show the list ({s.discovered.length})</summary>
          {[...byRegion.entries()].map(([r, names]) => <div key={r}><SectionHead>{r}</SectionHead><p className="small">{names.join(', ')}</p></div>)}
        </details>
        {!byRegion.size && <p className="small muted">Nothing charted yet.</p>}
      </Panel>
    </PageFrame>
  );
}
