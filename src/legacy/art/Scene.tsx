import { LOC } from '../data/locations';
import type { SceneDef } from '../engine/types';
import { hash } from '../engine/rng';
import { shade, prng } from './util';
import { override } from './registry';

/** Illustrated SVG backdrop for a location, built from layered scenery pieces described in the location data. */
export function Scene({ locId, height = 170, children }: { locId: string; height?: number; children?: React.ReactNode }) {
  const L = LOC[locId];
  const ov = override(`scene:${locId}`);
  return (
    <div className="scene" style={{ height }}>
      {ov ? <img src={ov} alt={L.name} className="scene-img" /> : <SceneSvg sc={L.scene} seed={hash(locId)} id={locId} />}
      {children}
    </div>
  );
}

function SceneSvg({ sc, seed, id }: { sc: SceneDef; seed: number; id: string }) {
  const r = prng(seed);
  const W = 400, H = 200;
  const parts: JSX.Element[] = [];
  const fg: JSX.Element[] = []; // drawn in front of the ground
  const hz = 140; // horizon
  let k = 0;
  const key = () => `${id}${k++}`;
  for (const layer of sc.layers) {
    switch (layer) {
      case 'mountains': case 'peaks': {
        const far = shade(sc.sky[0], -0.25);
        for (let pass = 0; pass < 2; pass++) {
          let d = `M0 ${hz}`; const n = layer === 'peaks' ? 6 : 5;
          const pts: [number, number][] = [];
          for (let i = 0; i <= n; i++) { const x = (i / n) * W + (r() - 0.5) * 30; const y = hz - 40 - r() * (layer === 'peaks' ? 80 : 50) + pass * 25; pts.push([x, y]); d += ` L${x} ${y}`; if (i < n) d += ` L${x + W / n / 2} ${hz - 15 - r() * 20 + pass * 20}`; }
          d += ` L${W} ${hz} Z`;
          parts.push(<path key={key()} d={d} fill={pass ? shade(sc.ground2, -0.3) : far} />);
          if (layer === 'peaks' || pass === 0) for (const [x, y] of pts) parts.push(<path key={key()} d={`M${x} ${y} l-10 14 l6 -2 l4 4 l4 -4 l6 2z`} fill="#f4f8ff" opacity={pass ? 0.6 : 0.85} />);
        }
        break;
      }
      case 'hills':
        parts.push(<ellipse key={key()} cx={W * 0.25} cy={hz + 10} rx="180" ry="40" fill={shade(sc.ground, -0.15)} />);
        parts.push(<ellipse key={key()} cx={W * 0.8} cy={hz + 14} rx="200" ry="44" fill={shade(sc.ground, -0.08)} />);
        break;
      case 'forest': {
        for (let row = 0; row < 2; row++) for (let i = 0; i < 16; i++) {
          const x = i * 26 + r() * 14 - 6, h = 30 + r() * 30 + row * 12, y = hz + 6 + row * 14;
          const c = shade(sc.ground2, -0.25 + row * 0.08 + r() * 0.06);
          if (r() < 0.6) parts.push(<path key={key()} d={`M${x} ${y} l${12} ${-h} l${12} ${h}z`} fill={c} />);
          else parts.push(<g key={key()}><rect x={x + 10} y={y - 14} width="4" height="14" fill="#4a3420" /><circle cx={x + 12} cy={y - h * 0.6} r={h * 0.38} fill={c} /></g>);
        }
        break;
      }
      case 'castle': {
        const cx = W * 0.55, base = hz + 4;
        parts.push(<g key={key()}>
          <rect x={cx - 70} y={base - 60} width="140" height="60" fill="#e8e4dc" />
          {[-70, -35, 25, 60].map(dx => <g key={dx}><rect x={cx + dx} y={base - 95} width="12" height="95" fill="#f4f0e8" /><path d={`M${cx + dx - 3} ${base - 95} l9 -22 l9 22z`} fill="#3a5aa8" /><path d={`M${cx + dx + 6} ${base - 117} v-12 l10 4 l-10 4`} fill="#f0c419" className="flag" /></g>)}
          <ellipse cx={cx} cy={base - 70} rx="26" ry="28" fill="#f0c419" /><rect x={cx - 26} y={base - 70} width="52" height="10" fill="#e8e4dc" />
          <rect x={cx - 10} y={base - 28} width="20" height="28" rx="10" fill="#5a4a3a" />
          {[-50, -20, 30, 50].map(dx => <rect key={dx} x={cx + dx} y={base - 48} width="6" height="9" fill="#ffd77a" className="window" />)}
        </g>);
        break;
      }
      case 'town': case 'necropolis': case 'gothic': {
        const n = 9;
        for (let i = 0; i < n; i++) {
          const x = i * (W / n) + r() * 10, w = 28 + r() * 14, h = layer === 'town' ? 22 + r() * 18 : 40 + r() * 50, y = hz + 18;
          const wall = layer === 'necropolis' ? '#1e1e34' : layer === 'gothic' ? '#2a2030' : shade('#c9a77a', -r() * 0.3);
          const roof = layer === 'necropolis' ? '#2a2a4a' : layer === 'gothic' ? '#1a1020' : shade('#a3402a', -r() * 0.3);
          const win = layer === 'necropolis' ? '#7fd6ff' : layer === 'gothic' ? '#e0304a' : '#ffd77a';
          parts.push(<g key={key()}>
            <rect x={x} y={y - h} width={w} height={h} fill={wall} />
            {layer === 'town' ? <path d={`M${x - 4} ${y - h} l${w / 2 + 4} -16 l${w / 2 + 4} 16z`} fill={roof} /> : <path d={`M${x} ${y - h} l${w / 2} ${-(layer === 'gothic' ? 40 : 30)} l${w / 2} ${layer === 'gothic' ? 40 : 30}z`} fill={roof} />}
            {[0, 1].map(j => <rect key={j} x={x + 6 + j * (w - 18)} y={y - h + 8} width="5" height="7" fill={win} className="window" opacity={r() < 0.8 ? 1 : 0.2} />)}
          </g>);
        }
        break;
      }
      case 'sea':
        parts.push(<g key={key()}><rect x="0" y={hz - 10} width={W} height="40" fill="#2f6aa8" /><rect x="0" y={hz - 10} width={W} height="40" fill="url(#waves)" opacity=".4" className="shimmer" />
          {[60, 250].map(x => <g key={x} className="bob"><path d={`M${x} ${hz} h40 l-6 8 h-28z`} fill="#5a3a1a" /><path d={`M${x + 20} ${hz} v-34 l18 30z`} fill="#f4f0e8" /></g>)}</g>);
        break;
      case 'river':
        fg.push(<g key={key()}><path d={`M0 ${hz + 20} Q200 ${hz + 4} 400 ${hz + 22} V${hz + 40} Q200 ${hz + 26} 0 ${hz + 42}Z`} fill="#0e2a30" />{[80, 200, 320].map(x => <circle key={x} cx={x} cy={hz + 22} r="3" fill="#3fffd0" className="window" />)}</g>);
        break;
      case 'treecity':
        for (const x of [60, 200, 330]) parts.push(<g key={key()}>
          <rect x={x - 16} y="10" width="32" height={hz + 20} fill="#5a3e24" /><ellipse cx={x} cy="20" rx="70" ry="40" fill={shade(sc.ground, 0.05)} opacity=".95" />
          <rect x={x - 40} y={hz - 50} width="80" height="6" fill="#8a6a3a" />
          {[-30, 0, 30].map(d => <circle key={d} cx={x + d} cy={hz - 58} r="3" fill="#fff6a0" className="window" />)}</g>);
        break;
      case 'forge':
        parts.push(<g key={key()}><path d={`M150 ${hz + 10} v-40 a50 50 0 0 1 100 0 v40z`} fill="#2a1a10" /><path d={`M165 ${hz + 10} v-32 a35 35 0 0 1 70 0 v32z`} fill="#ff8a2a" className="window" />
          {[110, 290].map(x => <g key={x}><rect x={x} y={hz - 60} width="14" height="70" fill="#3a2a20" /><circle cx={x + 7} cy={hz - 70} r="10" fill="#8a8a8a" opacity=".4" className="smoke" /></g>)}</g>);
        break;
      case 'tents':
        for (let i = 0; i < 6; i++) { const x = 20 + i * 65 + r() * 10; const c = ['#c9483a', '#d8b870', '#8a5a3a', '#e0a040'][i % 4];
          parts.push(<g key={key()}><path d={`M${x} ${hz + 20} l26 -44 l26 44z`} fill={c} /><path d={`M${x + 26} ${hz - 24} v-14 l12 5 l-12 5`} fill="#fff" className="flag" /><path d={`M${x + 20} ${hz + 20} l6 -14 l6 14z`} fill="#2a1a10" /></g>); }
        break;
      case 'lava':
        fg.push(<path key={key()} d={`M0 ${hz + 30} Q100 ${hz + 10} 180 ${hz + 34} T400 ${hz + 26} V${hz + 40} H0z`} fill="#ff5a1a" className="shimmer" />);
        break;
      case 'ruins':
        for (const x of [70, 120, 280, 330]) { const h = 40 + r() * 50; parts.push(<g key={key()}><rect x={x} y={hz + 10 - h} width="16" height={h} fill="#b8ad98" /><rect x={x - 4} y={hz + 10 - h} width="24" height="6" fill="#9a907a" /></g>); }
        parts.push(<g key={key()}><path d={`M175 ${hz + 12} v-60 a25 25 0 0 1 50 0 v60z`} fill="#2a2a3a" /><path d={`M182 ${hz + 12} v-56 a18 18 0 0 1 36 0 v56z`} fill="#3fb8c9" opacity=".5" className="aura-pulse" /></g>);
        break;
      case 'cave':
        parts.push(<path key={key()} d={`M0 0 H${W} V30 ${Array.from({ length: 14 }, (_, i) => `L${W - i * 30 - 15} ${30 + r() * 40} L${W - i * 30 - 30} ${24 + r() * 8}`).join(' ')} L0 30Z`} fill="#0a0a10" />);
        break;
      case 'mushrooms':
        for (let i = 0; i < 6; i++) { const x = 20 + i * 70 + r() * 20, h = 20 + r() * 40, c = r() < 0.5 ? sc.accent : '#7fd6ff';
          parts.push(<g key={key()}><rect x={x - 3} y={hz + 16 - h} width="6" height={h} fill="#d8d2c0" /><ellipse cx={x} cy={hz + 16 - h} rx={12 + h / 4} ry="8" fill={c} className="window" /></g>); }
        break;
      case 'snow':
        for (let i = 0; i < 30; i++) fg.push(<circle key={key()} cx={r() * W} cy={r() * H} r={1 + r() * 1.5} fill="#fff" className="snowflake" style={{ animationDelay: `${r() * 6}s` }} />);
        break;
    }
  }
  const stars = sc.stars ? Array.from({ length: 40 }, (_, i) => <circle key={`s${i}`} cx={r() * W} cy={r() * 90} r={r() * 1.2 + 0.3} fill="#fff" className="twinkle" style={{ animationDelay: `${r() * 4}s` }} />) : null;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" className="scene-svg">
      <defs>
        <linearGradient id={`sky${id}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={sc.sky[0]} /><stop offset="1" stopColor={sc.sky[1]} /></linearGradient>
        <linearGradient id={`gr${id}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={sc.ground} /><stop offset="1" stopColor={sc.ground2} /></linearGradient>
        <pattern id="waves" width="20" height="6" patternUnits="userSpaceOnUse"><path d="M0 3 q5 -3 10 0 t10 0" stroke="#fff" fill="none" /></pattern>
      </defs>
      <rect width={W} height={H} fill={`url(#sky${id})`} />
      {stars}
      {sc.celestial === 'sun' && <><circle cx="330" cy="40" r="34" fill="#fff6c0" opacity=".35" /><circle cx="330" cy="40" r="20" fill="#fff2a0" /></>}
      {sc.celestial === 'moon' && <><circle cx="320" cy="40" r="18" fill="#eef" /><circle cx="328" cy="34" r="16" fill={sc.sky[0]} /></>}
      {sc.celestial === 'bloodmoon' && <><circle cx="310" cy="45" r="40" fill="#c0182a" opacity=".25" /><circle cx="310" cy="45" r="24" fill="#d03040" /></>}
      {sc.celestial === 'aurora' && <g opacity=".5" className="shimmer">{['#7cffc0', '#a080ff', '#7fd6e8'].map((c, i) => <path key={c} d={`M0 ${30 + i * 14} Q100 ${10 + i * 20} 200 ${34 + i * 10} T400 ${20 + i * 16}`} stroke={c} strokeWidth="10" fill="none" />)}</g>}
      {parts}
      <path d={`M0 ${hz + 14} Q100 ${hz + 4} 200 ${hz + 12} T400 ${hz + 10} V${H} H0z`} fill={`url(#gr${id})`} />
      {fg}
      {sc.fog && <rect width={W} height={H} fill={sc.fog} className="fog" />}
    </svg>
  );
}
