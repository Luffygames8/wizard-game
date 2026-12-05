import { ENEMY } from '../data/enemies';
import { CREATURE } from '../data/creatures';
import { ARTIFACT } from '../data/items';
import { AFF } from '../data/affinities';
import { shade } from './util';
import { override } from './registry';

const Eyes = ({ x, y, gap = 10, c = '#ffe45c', r = 3 }: { x: number; y: number; gap?: number; c?: string; r?: number }) =>
  <g className="eye-glow"><circle cx={x - gap / 2} cy={y} r={r} fill={c} /><circle cx={x + gap / 2} cy={y} r={r} fill={c} /></g>;

/** Monster silhouettes by body shape, coloured from the enemy data. */
export function EnemyArt({ id, size = 150, hurt }: { id: string; size?: number; hurt?: boolean }) {
  const e = ENEMY[id]; const ov = override(`enemy:${id}`);
  if (ov) return <img src={ov} width={size} height={size} alt={e.name} />;
  const c = e.color, c2 = e.color2, d = shade(c, -0.35);
  const eye = e.evil ? '#ff3a3a' : '#ffe45c';
  let body: JSX.Element;
  switch (e.shape) {
    case 'beast': body = <g>
      <path d="M22 70 q0 -22 30 -24 h30 q20 0 22 20 l0 24 h-8 v-14 h-50 v14 h-8 v-14 q-14 -2 -16 -6z" fill={c} />
      <path d="M88 48 l10 -20 l6 18 q10 4 10 16 q-2 10 -14 10 h-12z" fill={c} /><path d="M96 30 l2 -12 l6 12z" fill={d} />
      <path d="M22 68 q-12 -8 -14 -22 q8 10 16 12" fill={d} /><Eyes x={104} y={52} gap={0.1} c={eye} r={2.5} />
      <path d="M104 66 l3 4 l3 -4" fill="#fff" /><path d="M40 50 q20 -6 44 0" stroke={c2} strokeWidth="3" fill="none" opacity=".6" />
    </g>; break;
    case 'humanoid': body = <g>
      <path d="M40 112 L46 60 q14 -10 28 0 L80 112z" fill={c} /><circle cx="60" cy="42" r="16" fill={shade(c2, -0.1)} />
      <path d="M42 46 q-2 -26 18 -28 q20 2 18 28 q-4 -12 -18 -12 q-14 0 -18 12z" fill={d} />
      <Eyes x={60} y={44} gap={10} c={eye} r={2.5} /><path d="M82 70 l20 -40" stroke="#ccc" strokeWidth="4" /><path d="M80 74 l6 -6" stroke={c2} strokeWidth="6" />
      <path d="M46 70 q14 8 28 0" stroke={c2} strokeWidth="3" fill="none" />
    </g>; break;
    case 'undead': body = <g>
      <path d="M44 112 l6 -50 h20 l6 50z" fill={shade(c, -0.2)} opacity=".6" />
      {[0, 1, 2, 3].map(i => <path key={i} d={`M48 ${70 + i * 9} q12 -4 24 0`} stroke={c} strokeWidth="4" fill="none" />)}
      <path d="M60 62 v50" stroke={c} strokeWidth="4" /><path d="M48 66 l-14 26 M72 66 l14 26" stroke={c} strokeWidth="4" />
      <path d="M44 40 a16 18 0 1 1 32 0 v8 h-6 v6 h-20 v-6 h-6z" fill={c} />
      <circle cx="53" cy="40" r="5" fill="#111" /><circle cx="67" cy="40" r="5" fill="#111" /><Eyes x={60} y={40} gap={14} c={c2} r={2} />
    </g>; break;
    case 'dragon': body = <g>
      <path d="M30 60 L6 26 L28 38 L22 14 L46 44z" fill={shade(c, -0.15)} /><path d="M90 60 L114 26 L92 38 L98 14 L74 44z" fill={shade(c, -0.15)} />
      <ellipse cx="60" cy="76" rx="30" ry="22" fill={c} /><path d="M60 58 q-4 -20 6 -30 q14 0 16 12 l-10 4z" fill={c} />
      <path d="M66 28 l-6 -10 M74 28 l2 -12" stroke={c2} strokeWidth="3" /><Eyes x={72} y={36} gap={0.1} c={eye} r={2.5} />
      <path d="M88 86 q24 6 26 24 q-12 -8 -22 -10" fill={c} /><ellipse cx="60" cy="80" rx="16" ry="14" fill={c2} opacity=".5" />
      <path d="M44 96 v14 M76 96 v14" stroke={d} strokeWidth="6" strokeLinecap="round" />
    </g>; break;
    case 'spirit': body = <g className="float">
      <path d="M36 60 a24 28 0 1 1 48 0 v40 l-8 -8 l-8 10 l-8 -10 l-8 10 l-8 -10 l-8 8z" fill={c} opacity=".85" />
      <path d="M44 56 a16 18 0 1 1 32 0" fill={c2} opacity=".4" /><Eyes x={60} y={56} gap={14} c={e.evil ? '#ff3a3a' : '#fff'} r={4} />
      <ellipse cx="60" cy="72" rx="5" ry="7" fill="#111" opacity=".6" />
    </g>; break;
    case 'golem': body = <g>
      <rect x="34" y="50" width="52" height="46" rx="6" fill={c} /><rect x="44" y="24" width="32" height="28" rx="4" fill={shade(c, 0.1)} />
      <rect x="16" y="54" width="18" height="40" rx="6" fill={d} /><rect x="86" y="54" width="18" height="40" rx="6" fill={d} />
      <rect x="40" y="96" width="14" height="18" fill={d} /><rect x="66" y="96" width="14" height="18" fill={d} />
      <path d="M50 64 l10 10 l10 -10 M60 74 v12" stroke={c2} strokeWidth="3" fill="none" className="gem-glow" /><Eyes x={60} y={38} gap={14} c={c2} r={3} />
    </g>; break;
    case 'bird': body = <g className="float">
      <path d="M60 60 L8 36 q20 24 40 30z" fill={c} /><path d="M60 60 L112 36 q-20 24 -40 30z" fill={c} />
      <ellipse cx="60" cy="68" rx="16" ry="22" fill={c} /><circle cx="60" cy="46" r="12" fill={c2} />
      <path d="M56 50 l4 10 l4 -10z" fill="#e0a020" /><Eyes x={60} y={44} gap={10} c={eye} r={2.2} />
      <path d="M52 88 l-4 14 M68 88 l4 14" stroke={d} strokeWidth="3" />
    </g>; break;
    case 'insect': body = <g>
      {[-1, 1].map(sd => [0, 1, 2, 3].map(i => <path key={`${sd}${i}`} d={`M60 ${66 + i * 4} q${sd * 26} ${-20 + i * 6} ${sd * 46} ${10 + i * 10}`} stroke={d} strokeWidth="3.5" fill="none" />))}
      <ellipse cx="60" cy="80" rx="22" ry="18" fill={c} /><circle cx="60" cy="58" r="12" fill={c} /><path d="M50 78 h20 M60 70 v20" stroke={c2} strokeWidth="4" />
      {[0, 1, 2, 3].map(i => <circle key={i} cx={52 + i * 5} cy={55 + (i % 2) * 3} r="2" fill={c2} className="eye-glow" />)}
    </g>; break;
    default: body = <g><ellipse cx="60" cy="80" rx="34" ry="26" fill={c} opacity=".85" /><Eyes x={60} y={74} gap={16} c="#111" r={4} /></g>;
  }
  return <svg width={size} height={size} viewBox="0 0 120 120" className={hurt ? 'hurt' : 'idle-bob'}><ellipse cx="60" cy="114" rx="34" ry="5" fill="#000" opacity=".3" />{body}</svg>;
}

/** Hatched companion art. Stage 0 = baby (big eyes), 1 = juvenile, 2 = adult with full features. */
export function CreatureArt({ id, stage, size = 110 }: { id: string; stage: number; size?: number }) {
  const cr = CREATURE[id]; const ov = override(`creature:${id}:${stage}`);
  if (ov) return <img src={ov} width={size} height={size} alt={cr.name} />;
  const c = cr.color, c2 = cr.color2, d = shade(c, -0.3);
  const s = [0.62, 0.82, 1][stage];
  const eyeR = [5, 4, 3][stage];
  let body: JSX.Element;
  const eyes = <g><circle cx="74" cy="44" r={eyeR} fill="#fff" /><circle cx="75" cy="45" r={eyeR * 0.55} fill="#111" /></g>;
  switch (cr.body) {
    case 'dragon': case 'wyrm': body = <g>
      {stage > 0 && <><path d="M44 56 L14 20 L36 30 L32 6 L58 44z" fill={shade(c, -0.1)} opacity=".95" />{cr.body === 'dragon' && stage === 2 && <path d="M54 50 L74 8 L76 30 L92 16 L66 52z" fill={shade(c, -0.2)} />}</>}
      {stage === 0 && <path d="M40 58 l-10 -10 l14 2z" fill={c} />}
      <ellipse cx="54" cy="70" rx="26" ry="20" fill={c} /><ellipse cx="54" cy="74" rx="14" ry="12" fill={c2} opacity=".6" />
      <circle cx="74" cy="46" r={stage === 0 ? 16 : 13} fill={c} />{eyes}
      {stage > 0 && <path d="M70 32 l-4 -12 M78 32 l4 -12" stroke={c2} strokeWidth="3" strokeLinecap="round" />}
      <path d="M30 76 q-22 4 -24 -16 q8 8 18 6" fill={c} /><path d="M44 88 v10 M64 88 v10" stroke={d} strokeWidth="6" strokeLinecap="round" />
      {cr.affinity === 'fire' && stage === 2 && <path d="M88 50 q12 -4 18 4 q-8 0 -6 6 q-6 -6 -12 -2z" fill="#ffb347" className="flicker" />}
    </g>; break;
    case 'bird': body = <g>
      <path d="M50 62 L10 40 q14 26 36 30z" fill={c} /><path d="M50 62 L14 66 q18 14 36 8z" fill={shade(c, -0.15)} />
      <ellipse cx="56" cy="68" rx="20" ry="22" fill={c} /><circle cx="72" cy="44" r="14" fill={c} />{eyes}
      <path d="M84 44 l10 4 l-10 4z" fill="#e0a020" />{stage > 0 && <path d="M66 30 q4 -16 12 -18 q-2 10 4 14 q-8 -2 -16 4z" fill={c2} className="flicker" />}
      {stage === 2 && <path d="M36 84 q-20 10 -30 30 q16 -8 26 -10 q-6 10 -4 20 q8 -16 18 -24z" fill={c2} opacity=".9" className="flicker" />}
    </g>; break;
    case 'feline': body = <g>
      <ellipse cx="54" cy="72" rx="28" ry="16" fill={c} /><circle cx="76" cy="52" r="15" fill={c} />
      <path d="M66 40 l2 -14 l8 10z M82 40 l4 -14 l4 14z" fill={c} />{stage === 2 && <path d="M68 28 v-6 M86 28 v-6" stroke={c2} strokeWidth="2" />}{eyes}
      <path d="M26 70 q-20 -10 -16 -30 q6 16 18 22" fill={c} /><path d="M38 86 v12 M66 86 v12" stroke={d} strokeWidth="6" strokeLinecap="round" />
      <path d="M44 64 q10 -4 20 0" stroke={c2} strokeWidth="2" fill="none" opacity=".7" />
    </g>; break;
    case 'serpent': body = <g>
      <path d="M16 90 q20 -30 40 -10 t40 -16 q4 -14 -6 -22" stroke={c} strokeWidth={14} fill="none" strokeLinecap="round" />
      <path d="M16 90 q20 -30 40 -10 t40 -16" stroke={c2} strokeWidth={3} fill="none" strokeDasharray="4 6" />
      <ellipse cx="86" cy="40" rx="14" ry="11" fill={c} /><circle cx="88" cy="38" r={eyeR} fill="#ffd700" /><ellipse cx="88" cy="38" rx="1" ry={eyeR * 0.7} fill="#111" />
      {stage === 2 && <path d="M76 30 l4 -10 l4 8 l4 -10 l4 10 l4 -8" stroke={c2} strokeWidth="2.5" fill="none" />}
    </g>; break;
    default: body = <g>
      {(id === 'griffin') && stage > 0 && <path d="M50 60 L14 28 q10 28 30 34z" fill={c2} />}
      <ellipse cx="54" cy="70" rx="26" ry="16" fill={c} /><circle cx="76" cy="50" r="13" fill={id === 'griffin' ? c2 : c} />{eyes}
      {id === 'unicorn' && <path d="M80 38 l8 -26 l-2 28z" fill="#f0c419" className="gem-glow" />}
      {id === 'griffin' && <path d="M88 50 l10 4 l-10 4z" fill="#e0a020" />}
      <path d="M38 84 v14 M50 84 v14 M60 84 v14 M70 84 v14" stroke={d} strokeWidth="5" strokeLinecap="round" />
      <path d="M28 66 q-14 0 -18 14" stroke={c} strokeWidth="5" fill="none" />
    </g>;
  }
  return (
    <svg width={size} height={size} viewBox="0 0 120 120">
      <circle cx="60" cy="60" r="56" fill={AFF[cr.affinity].color} opacity=".15" />
      <ellipse cx="60" cy="108" rx="30" ry="4" fill="#000" opacity=".3" />
      <g transform={`translate(60 104) scale(${s}) translate(-60 -104)`} className="idle-bob">{body}</g>
    </svg>
  );
}

export function EggArt({ id, progress = 0, size = 80 }: { id: string; progress?: number; size?: number }) {
  const cr = CREATURE[id]; const ov = override(`egg:${id}`);
  if (ov) return <img src={ov} width={size} height={size} alt="egg" />;
  const pct = Math.min(1, progress / cr.hatchDays);
  return (
    <svg width={size} height={size} viewBox="0 0 80 80" className={pct > 0.7 ? 'wobble' : undefined}>
      <ellipse cx="40" cy="74" rx="18" ry="3" fill="#000" opacity=".3" />
      <path d="M40 6 C56 6 64 34 64 48 a24 24 0 0 1 -48 0 C16 34 24 6 40 6z" fill={cr.eggColor} stroke={shade(cr.eggColor, -0.4)} strokeWidth="1.5" />
      {[[30, 30, 5], [48, 40, 4], [36, 54, 6], [52, 58, 3], [28, 46, 3]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill={cr.eggSpots} opacity=".8" />)}
      <ellipse cx="32" cy="22" rx="5" ry="8" fill="#fff" opacity=".35" />
      {pct > 0.5 && <path d="M26 40 l6 4 l4 -6 l6 6 l5 -5" stroke="#222" strokeWidth="1.5" fill="none" />}
      {pct > 0.8 && <path d="M30 56 l5 -4 l4 5 l6 -5" stroke="#222" strokeWidth="1.5" fill="none" />}
    </svg>
  );
}

export function ArtifactArt({ id, size = 64 }: { id: string; size?: number }) {
  const a = ARTIFACT[id]; const ov = override(`artifact:${id}`);
  if (ov) return <img src={ov} width={size} height={size} alt={a.name} />;
  const c = a.color, l = shade(c, 0.5), d = shade(c, -0.4);
  let g: JSX.Element;
  switch (a.shape) {
    case 'orb': g = <><path d="M24 50 h16 l4 8 H20z" fill="#8a6a3a" /><circle cx="32" cy="32" r="18" fill={c} /><circle cx="26" cy="26" r="6" fill={l} opacity=".7" /></>; break;
    case 'crown': g = <><path d="M12 44 L10 20 L22 32 L32 14 L42 32 L54 20 L52 44z" fill={c} stroke={d} /><circle cx="32" cy="36" r="4" fill="#fff" /></>; break;
    case 'blade': g = <><path d="M46 8 L22 40 l4 4 L52 14z" fill="#e8e8f0" /><path d="M46 8 L24 42" stroke={c} strokeWidth="2" /><path d="M16 38 l12 12 M18 52 l6 -6" stroke="#7a5a2a" strokeWidth="5" /></>; break;
    case 'tome': g = <><rect x="14" y="10" width="36" height="44" rx="3" fill={c} /><rect x="18" y="10" width="3" height="44" fill={d} /><circle cx="34" cy="32" r="8" fill="none" stroke={l} strokeWidth="2" /><path d="M34 24 v16 M26 32 h16" stroke={l} strokeWidth="1.5" /></>; break;
    case 'amulet': g = <><path d="M14 8 Q32 34 50 8" stroke="#d4af37" strokeWidth="2" fill="none" /><path d="M32 26 l12 14 l-12 16 l-12 -16z" fill={c} stroke="#d4af37" strokeWidth="2" /></>; break;
    case 'chalice': g = <><path d="M16 12 h32 q0 22 -16 24 q-16 -2 -16 -24z" fill={c} stroke="#d4af37" strokeWidth="2" /><path d="M32 36 v12 M22 52 h20" stroke="#d4af37" strokeWidth="4" /></>; break;
    case 'mask': g = <path d="M10 18 q22 -10 44 0 q0 26 -22 34 q-22 -8 -22 -34zm10 10 a5 3 0 1 0 10 0zm14 0 a5 3 0 1 0 10 0z" fill={c} fillRule="evenodd" />; break;
    case 'ring': g = <><circle cx="32" cy="38" r="14" fill="none" stroke="#d4af37" strokeWidth="5" /><path d="M24 22 l8 -10 l8 10 l-8 6z" fill={c} /></>; break;
  }
  return <svg width={size} height={size} viewBox="0 0 64 64"><circle cx="32" cy="32" r="30" fill={c} opacity=".18" className="aura-pulse" />{g}</svg>;
}
