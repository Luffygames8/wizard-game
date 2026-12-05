import { RACE } from '../data/races';
import { ITEM } from '../data/items';
import { AFF } from '../data/affinities';
import type { GameState, NpcState } from '../engine/types';
import { age, lifespan, strongestAff, rankIndex } from '../engine/core';
import { shade, prng } from './util';
import { override } from './registry';

export interface PortraitSpec {
  race: string; lineage?: string; stage: 'child' | 'teen' | 'adult' | 'elder'; wealth: 0 | 1 | 2 | 3;
  aff: string; morality: number; hat?: string; staff?: string | boolean; crown?: 'royal' | 'dark' | 'bone';
  looks: { skin: number; hair: number; hairStyle: number; eyes: number }; id: string;
}

export function specFromState(s: GameState): PortraitSpec {
  const a = age(s), life = lifespan(s), p = s.player;
  const stage = a < 13 ? 'child' : a < 18 ? 'teen' : (a > life * 0.75 && p.race !== 'vampire' && p.race !== 'undead') ? 'elder' : 'adult';
  const r = rankIndex(s);
  const wealth = (r >= 5 || p.gold > 20000 ? 3 : r >= 4 || p.gold > 3000 ? 2 : p.gold > 150 || r >= 3 ? 1 : 0) as PortraitSpec['wealth'];
  return {
    race: p.race, lineage: p.lineage, stage, wealth, aff: strongestAff(s, s.phase !== 'childhood'), morality: p.morality,
    hat: p.equipment.hat, staff: p.equipment.staff ?? (s.phase === 'adventure'),
    crown: p.titles.includes('dark_lord') ? 'dark' : p.titles.includes('sovereign') ? 'bone' : p.titles.includes('monarch') ? 'royal' : undefined,
    looks: p.looks, id: `p${s.seed}`,
  };
}
export function specFromNpc(n: NpcState): PortraitSpec {
  const rnd = prng(n.seed);
  const r = RACE[n.race];
  const lineage = r.lineages ? r.lineages[Math.floor(rnd() * r.lineages.length)].id : undefined;
  const role = n.role;
  const stage = role === 'child' || role === 'friend' ? 'child' : role === 'classmate' || role === 'apprentice' ? 'teen' : role === 'mentor' && rnd() < 0.5 && n.race !== 'vampire' && n.race !== 'undead' ? 'elder' : 'adult';
  const wealth = (role === 'monarch' || role === 'noble' ? 3 : role === 'official' || role === 'priest' || role === 'merchant' ? 2 : role === 'criminal' || role === 'local' ? 0 : 1) as PortraitSpec['wealth'];
  return {
    race: n.race, lineage, stage, wealth, aff: n.affinity ?? 'arcane', morality: n.morality,
    hat: role === 'mentor' ? 'sage_hat' : role === 'priest' ? 'circlet' : undefined, staff: role === 'mentor',
    crown: role === 'monarch' ? (n.race === 'undead' ? 'bone' : 'royal') : undefined,
    looks: { skin: Math.floor(rnd() * 99), hair: Math.floor(rnd() * 99), hairStyle: Math.floor(rnd() * 6), eyes: Math.floor(rnd() * 99) }, id: n.id,
  };
}

/** Layered SVG portrait assembled from parts: background, staff, robe, head, ears, hair, face, horns, hat. */
export function Portrait({ spec, size = 140, round = true }: { spec: PortraitSpec; size?: number; round?: boolean }) {
  const ov = override(`portrait:${spec.race}`);
  if (ov) return <img src={ov} width={size} height={size * 1.1} alt="portrait" style={{ borderRadius: round ? '50%' : 12 }} />;
  const R = RACE[spec.race];
  const lin = R.lineages?.find(l => l.id === spec.lineage);
  const A = AFF[spec.aff] ?? AFF.arcane;
  const L = spec.looks;
  const beast = spec.race === 'beastfolk', dragon = spec.race === 'dragonkin', undead = spec.race === 'undead', vamp = spec.race === 'vampire';
  const skin = beast || dragon ? lin?.color ?? R.skin[0] : R.skin[L.skin % R.skin.length];
  const skinD = shade(skin, -0.25);
  let hair = R.hair[L.hair % R.hair.length];
  if (spec.stage === 'elder') hair = '#d8d8d8';
  if (beast) hair = lin?.color ?? hair;
  const eye = vamp ? '#d01a2a' : undead ? '#3fffd0' : dragon ? '#ffcc33' : beast ? '#e0a020' : R.eyes[L.eyes % R.eyes.length];
  const evil = spec.morality <= -40, good = spec.morality >= 40;
  const child = spec.stage === 'child', teen = spec.stage === 'teen', elder = spec.stage === 'elder';
  const uid = `pt${spec.id.replace(/\W/g, '')}`;
  // head geometry
  const hx = 100, hy = child ? 104 : 96, hrx = child ? 36 : 33, hry = child ? 38 : 41;
  const robe = spec.wealth === 0 ? '#7a6650' : shade(A.color, spec.wealth === 3 ? -0.15 : -0.3);
  const robeL = spec.wealth === 0 ? '#8e7a62' : shade(A.color, 0.05);
  const trim = spec.wealth >= 2 ? '#e8c45a' : spec.wealth === 1 ? shade(A.color2, 0.2) : '#5a4a3a';
  const style = L.hairStyle % 6;
  const bodyScale = child ? 0.82 : teen ? 0.92 : 1;
  return (
    <svg width={size} height={size * 1.1} viewBox="0 0 200 220" style={{ borderRadius: round ? 18 : 0, display: 'block' }}>
      <defs>
        <radialGradient id={`${uid}bg`} cx="50%" cy="40%" r="70%">
          <stop offset="0" stopColor={shade(A.color2, -0.1)} stopOpacity=".9" />
          <stop offset=".55" stopColor={shade(A.color, -0.45)} />
          <stop offset="1" stopColor="#120e1e" />
        </radialGradient>
        <linearGradient id={`${uid}robe`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={robeL} /><stop offset="1" stopColor={robe} /></linearGradient>
        <radialGradient id={`${uid}skin`} cx="45%" cy="40%" r="65%"><stop offset="0" stopColor={shade(skin, 0.12)} /><stop offset="1" stopColor={skinD} /></radialGradient>
      </defs>
      <rect width="200" height="220" fill={`url(#${uid}bg)`} />
      {/* aura reflects morality */}
      {good && <circle cx="100" cy={hy - 10} r="70" fill="none" stroke="#ffe9a0" strokeOpacity=".35" strokeWidth="10" className="aura-pulse" />}
      {evil && <g opacity=".55" className="aura-pulse">{[0, 1, 2, 3, 4].map(i => <circle key={i} cx={40 + i * 30} cy={200 - (i % 2) * 20} r={30} fill="#3a0a2a" />)}</g>}
      {/* staff */}
      {spec.staff && !child && (
        <g>
          <path d="M165 60 L158 220" stroke="#6a4a24" strokeWidth="7" strokeLinecap="round" />
          <circle cx="166" cy="54" r="11" fill={spec.staff === true ? A.color : (ITEM[spec.staff]?.color ?? A.color)} className="gem-glow" />
          <circle cx="163" cy="51" r="4" fill="#fff" opacity=".7" />
        </g>
      )}
      <g transform={`translate(100 220) scale(${bodyScale}) translate(-100 -220)`}>
        {/* back hair */}
        {!beast && style === 1 && <path d={`M${hx - 40} ${hy - 10} Q${hx - 46} ${hy + 60} ${hx - 28} ${hy + 80} L${hx + 28} ${hy + 80} Q${hx + 46} ${hy + 60} ${hx + 40} ${hy - 10}Z`} fill={shade(hair, -0.15)} />}
        {!beast && style === 4 && <path d={`M${hx + 20} ${hy + 10} q30 30 10 80 l-10 -2 q12 -40 -8 -70z`} fill={shade(hair, -0.1)} />}
        {/* body / robe */}
        <path d={`M30 220 Q32 170 70 158 L100 172 L130 158 Q168 170 170 220Z`} fill={`url(#${uid}robe)`} />
        {spec.wealth === 0 && <><rect x="52" y="190" width="14" height="12" fill="#6a5a44" transform="rotate(-8 59 196)" /><rect x="128" y="196" width="12" height="10" fill="#9a8a6a" transform="rotate(6 134 200)" /></>}
        <path d="M70 158 L100 200 L130 158" fill="none" stroke={trim} strokeWidth={spec.wealth >= 2 ? 5 : 3} />
        {spec.wealth >= 3 && <><path d="M30 220 Q36 176 70 160 L64 220Z" fill="#f4f0ea" opacity=".9" /><path d="M170 220 Q164 176 130 160 L136 220Z" fill="#f4f0ea" opacity=".9" />{[46, 58, 142, 154].map(x => <circle key={x} cx={x} cy={200} r="2.5" fill="#222" />)}<circle cx="100" cy="186" r="6" fill="#e8c45a" /><circle cx="100" cy="186" r="3" fill={A.color} /></>}
        {spec.wealth === 2 && <circle cx="100" cy="190" r="4" fill="#e8c45a" />}
        {/* neck */}
        <path d={`M88 ${hy + 30} L88 166 Q100 172 112 166 L112 ${hy + 30}Z`} fill={skinD} />
        {/* ears behind head */}
        {(spec.race === 'human' || spec.race === 'dwarf' || undead) && <><ellipse cx={hx - hrx} cy={hy + 4} rx="7" ry="10" fill={skinD} /><ellipse cx={hx + hrx} cy={hy + 4} rx="7" ry="10" fill={skinD} /></>}
        {(spec.race === 'elf' || vamp) && <><path d={`M${hx - hrx + 4} ${hy - 2} L${hx - hrx - (spec.race === 'elf' ? 30 : 14)} ${hy - (spec.race === 'elf' ? 22 : 12)} L${hx - hrx + 2} ${hy + 14}Z`} fill={skinD} /><path d={`M${hx + hrx - 4} ${hy - 2} L${hx + hrx + (spec.race === 'elf' ? 30 : 14)} ${hy - (spec.race === 'elf' ? 22 : 12)} L${hx + hrx - 2} ${hy + 14}Z`} fill={skinD} /></>}
        {dragon && <><path d={`M${hx - hrx + 2} ${hy} l-20 -6 l6 10 l-8 6 l22 4z`} fill={lin?.color2 ?? '#fc3'} opacity=".85" /><path d={`M${hx + hrx - 2} ${hy} l20 -6 l-6 10 l8 6 l-22 4z`} fill={lin?.color2 ?? '#fc3'} opacity=".85" /></>}
        {/* head */}
        <ellipse cx={hx} cy={hy} rx={hrx} ry={hry} fill={`url(#${uid}skin)`} />
        {spec.lineage === 'owl' && <ellipse cx={hx} cy={hy + 2} rx={hrx - 6} ry={hry - 10} fill={lin?.color2} opacity=".8" />}
        {(spec.lineage === 'fox' || spec.lineage === 'wolf' || spec.lineage === 'cat' || spec.lineage === 'rabbit') && <ellipse cx={hx} cy={hy + 20} rx={hrx - 12} ry={16} fill={lin?.color2} opacity=".9" />}
        {(dragon || spec.lineage === 'serpent') && <g opacity=".35" fill="none" stroke={shade(skin, -0.4)} strokeWidth="1.5">{[0, 1, 2, 3, 4, 5].map(i => <path key={i} d={`M${hx - 28 + (i % 3) * 8} ${hy - 22 + Math.floor(i / 3) * 8} q4 4 8 0`} />)}{[0, 1, 2, 3].map(i => <path key={`r${i}`} d={`M${hx + 10 + (i % 2) * 8} ${hy - 18 + Math.floor(i / 2) * 8} q4 4 8 0`} />)}</g>}
        {undead && <><path d={`M${hx - 20} ${hy - 30} l6 10 l-4 8 l6 8`} stroke="#5a6a5a" fill="none" strokeWidth="1.5" /><path d={`M${hx + 14} ${hy + 22} h14`} stroke="#4a3a3a" strokeWidth="1.5" strokeDasharray="2 2" /></>}
        {/* beast ears */}
        {beast && earPaths(spec.lineage, hx, hy, hrx, hry, lin?.color ?? skin, lin?.color2 ?? '#fff')}
        {/* eyes */}
        {face(spec, hx, hy, eye, skinD, evil, child, elder)}
        {/* hair front */}
        {!beast && hairFront(style, hx, hy, hrx, hry, hair, undead)}
        {beast && <path d={`M${hx - 18} ${hy - hry + 6} q8 -10 18 -4 q10 -6 18 4 q-18 -6 -36 0z`} fill={shade(hair, -0.2)} />}
        {/* dragon horns */}
        {dragon && <><path d={`M${hx - 18} ${hy - hry + 10} q-14 -30 -2 -44 q-4 20 10 40z`} fill={lin?.color2 ?? '#ddd'} /><path d={`M${hx + 18} ${hy - hry + 10} q14 -30 2 -44 q4 20 -10 40z`} fill={lin?.color2 ?? '#ddd'} /></>}
        {/* dwarf beard */}
        {spec.race === 'dwarf' && !child && <path d={`M${hx - 30} ${hy + 10} Q${hx - 34} ${hy + 70} ${hx} ${hy + 80} Q${hx + 34} ${hy + 70} ${hx + 30} ${hy + 10} Q${hx + 20} ${hy + 30} ${hx + 10} ${hy + 26} Q${hx} ${hy + 34} ${hx - 10} ${hy + 26} Q${hx - 20} ${hy + 30} ${hx - 30} ${hy + 10}Z`} fill={hair} />}
        {/* headwear */}
        {spec.crown ? crown(spec.crown, hx, hy - hry) : spec.hat ? hat(spec.hat, hx, hy - hry, hrx) : null}
      </g>
    </svg>
  );
}

function earPaths(lin: string | undefined, hx: number, hy: number, rx: number, ry: number, c: string, c2: string) {
  const top = hy - ry;
  switch (lin) {
    case 'wolf': case 'fox': case 'cat': {
      const h = lin === 'cat' ? 26 : 34;
      return <>{[-1, 1].map(sd => <g key={sd}><path d={`M${hx + sd * 10} ${top + 8} L${hx + sd * 30} ${top - h + 8} L${hx + sd * 34} ${top + 22}Z`} fill={c} /><path d={`M${hx + sd * 15} ${top + 10} L${hx + sd * 29} ${top - h + 18} L${hx + sd * 30} ${top + 18}Z`} fill={lin === 'fox' ? '#fff' : shade(c2, -0.1)} /></g>)}</>;
    }
    case 'bear': return <>{[-1, 1].map(sd => <g key={sd}><circle cx={hx + sd * 26} cy={top + 6} r="12" fill={c} /><circle cx={hx + sd * 26} cy={top + 6} r="6" fill={c2} /></g>)}</>;
    case 'rabbit': return <>{[-1, 1].map(sd => <g key={sd}><ellipse cx={hx + sd * 14} cy={top - 26} rx="9" ry="30" fill={c} transform={`rotate(${sd * 10} ${hx + sd * 14} ${top})`} /><ellipse cx={hx + sd * 14} cy={top - 24} rx="4" ry="22" fill={c2} transform={`rotate(${sd * 10} ${hx + sd * 14} ${top})`} /></g>)}</>;
    case 'owl': return <>{[-1, 1].map(sd => <path key={sd} d={`M${hx + sd * 16} ${top + 10} l${sd * 18} -22 l${sd * -2} 26z`} fill={shade(c, -0.2)} />)}</>;
    case 'hawk': return <>{[0, 1, 2].map(i => <path key={i} d={`M${hx - 10 + i * 10} ${top + 6} q${-6 + i * 6} -30 ${4 + i * 2} -36 q2 18 2 36z`} fill={i === 1 ? c2 : c} />)}</>;
    case 'serpent': return <path d={`M${hx - rx - 6} ${hy + 10} Q${hx - rx - 10} ${top - 10} ${hx} ${top - 6} Q${hx + rx + 10} ${top - 10} ${hx + rx + 6} ${hy + 10} Q${hx + rx} ${top + 10} ${hx} ${top + 8} Q${hx - rx} ${top + 10} ${hx - rx - 6} ${hy + 10}Z`} fill={shade(c, -0.15)} />;
  }
  return null;
}

function face(sp: PortraitSpec, hx: number, hy: number, eye: string, skinD: string, evil: boolean, child: boolean, elder: boolean) {
  const ey = hy + 2, ex = child ? 14 : 13, er = child ? 7 : sp.lineage === 'owl' ? 8 : 5.5;
  const undead = sp.race === 'undead', dragon = sp.race === 'dragonkin', vamp = sp.race === 'vampire';
  const happy = sp.morality > 20, sly = sp.morality < -20;
  const beastNose = sp.race === 'beastfolk' && sp.lineage !== 'owl' && sp.lineage !== 'hawk' && sp.lineage !== 'serpent';
  return (
    <g>
      {[-1, 1].map(sd => (
        <g key={sd}>
          {undead ? <ellipse cx={hx + sd * ex} cy={ey} rx={er + 1.5} ry={er + 2} fill="#1a2a2a" /> : <ellipse cx={hx + sd * ex} cy={ey} rx={er} ry={er * 0.85} fill="#fff" />}
          <circle cx={hx + sd * ex} cy={ey} r={er * 0.62} fill={eye} className={undead || evil ? 'eye-glow' : undefined} />
          {dragon || sp.lineage === 'cat' || sp.lineage === 'serpent' ? <ellipse cx={hx + sd * ex} cy={ey} rx="1.2" ry={er * 0.55} fill="#111" /> : !undead && <circle cx={hx + sd * ex} cy={ey} r={er * 0.3} fill="#111" />}
          {!undead && <circle cx={hx + sd * ex - 1.5} cy={ey - 1.5} r="1.3" fill="#fff" />}
          <path d={`M${hx + sd * (ex - 7)} ${ey - er - 4 + (evil ? sd * -0 : 0)} L${hx + sd * (ex + 6)} ${ey - er - (evil ? 1 : 6)}`} stroke={shade(skinD, -0.4)} strokeWidth="2.5" strokeLinecap="round" transform={evil ? `rotate(${sd * 12} ${hx + sd * ex} ${ey - er - 4})` : undefined} />
        </g>
      ))}
      {beastNose ? <><path d={`M${hx - 5} ${hy + 16} h10 l-5 6z`} fill="#2a1a1a" />{[-1, 1].map(sd => [0, 1].map(i => <path key={`${sd}${i}`} d={`M${hx + sd * 8} ${hy + 20 + i * 4} l${sd * 18} ${-2 + i * 4}`} stroke="#3a2a2a" strokeWidth="1" opacity=".6" />))}</>
        : sp.lineage === 'hawk' ? <path d={`M${hx - 6} ${hy + 10} q6 -4 12 0 l-6 14z`} fill="#e0b020" />
        : <path d={`M${hx} ${hy + 8} q-3 8 0 11 q2 1 4 0`} stroke={shade(skinD, -0.3)} strokeWidth="1.5" fill="none" />}
      {undead ? <path d={`M${hx - 10} ${hy + 27} h20 M${hx - 6} ${hy + 24} v6 M${hx} ${hy + 24} v6 M${hx + 6} ${hy + 24} v6`} stroke="#3a3a3a" strokeWidth="1.5" />
        : <path d={happy ? `M${hx - 9} ${hy + 25} q9 8 18 0` : sly ? `M${hx - 9} ${hy + 27} q12 2 18 -5` : `M${hx - 8} ${hy + 27} h16`} stroke="#6a2a2a" strokeWidth="2.5" fill="none" strokeLinecap="round" />}
      {vamp && <><path d={`M${hx - 6} ${hy + 27} l2 6 l2 -6`} fill="#fff" /><path d={`M${hx + 2} ${hy + 27} l2 6 l2 -6`} fill="#fff" /></>}
      {child && <><circle cx={hx - 22} cy={hy + 16} r="6" fill="#ff8a8a" opacity=".35" /><circle cx={hx + 22} cy={hy + 16} r="6" fill="#ff8a8a" opacity=".35" /></>}
      {elder && <><path d={`M${hx - 24} ${hy - 22} q6 -3 12 0 M${hx + 12} ${hy - 22} q6 -3 12 0 M${hx - 26} ${hy + 12} q4 4 2 10 M${hx + 26} ${hy + 12} q-4 4 -2 10`} stroke={shade(skinD, -0.3)} fill="none" strokeWidth="1.2" /></>}
    </g>
  );
}

function hairFront(style: number, hx: number, hy: number, rx: number, ry: number, c: string, undead: boolean) {
  const top = hy - ry;
  const d = shade(c, -0.2);
  if (undead && style % 2 === 0) return <path d={`M${hx - 20} ${top + 8} q10 -14 26 -6`} stroke={c} strokeWidth="3" fill="none" />;
  switch (style) {
    case 0: return <path d={`M${hx - rx - 2} ${hy - 4} Q${hx - rx} ${top - 8} ${hx} ${top - 6} Q${hx + rx} ${top - 8} ${hx + rx + 2} ${hy - 4} Q${hx + 10} ${top + 10} ${hx - 6} ${top + 14} Q${hx - 20} ${top + 18} ${hx - rx - 2} ${hy - 4}Z`} fill={c} />;
    case 1: return <path d={`M${hx - rx - 6} ${hy + 30} Q${hx - rx - 6} ${top - 10} ${hx} ${top - 8} Q${hx + rx + 6} ${top - 10} ${hx + rx + 6} ${hy + 30} L${hx + rx - 2} ${hy} Q${hx + 4} ${top + 16} ${hx - rx + 2} ${hy}Z`} fill={c} />;
    case 2: return <><circle cx={hx} cy={top - 12} r="14" fill={d} /><path d={`M${hx - rx} ${hy - 6} Q${hx - rx} ${top - 6} ${hx} ${top - 4} Q${hx + rx} ${top - 6} ${hx + rx} ${hy - 6} Q${hx} ${top + 12} ${hx - rx} ${hy - 6}Z`} fill={c} /></>;
    case 3: return <path d={`M${hx - rx - 2} ${hy - 4} L${hx - 30} ${top - 12} L${hx - 18} ${top} L${hx - 10} ${top - 18} L${hx} ${top - 2} L${hx + 10} ${top - 20} L${hx + 16} ${top} L${hx + 30} ${top - 12} L${hx + rx + 2} ${hy - 4} Q${hx} ${top + 14} ${hx - rx - 2} ${hy - 4}Z`} fill={c} />;
    case 4: return <path d={`M${hx - rx - 2} ${hy} Q${hx - rx} ${top - 8} ${hx} ${top - 6} Q${hx + rx} ${top - 8} ${hx + rx + 2} ${hy} Q${hx + rx - 6} ${top + 12} ${hx + 4} ${top + 10} Q${hx - 14} ${top + 14} ${hx - rx - 2} ${hy}Z`} fill={c} />;
    default: return <path d={`M${hx - rx + 4} ${top + 16} Q${hx} ${top - 4} ${hx + rx - 4} ${top + 16}`} stroke={c} strokeWidth="6" fill="none" opacity=".7" />;
  }
}

function hat(id: string, hx: number, top: number, rx: number) {
  const it = ITEM[id]; const c = it?.color ?? '#3a3a6a';
  if (id === 'circlet') return <><path d={`M${hx - rx + 2} ${top + 18} Q${hx} ${top + 10} ${hx + rx - 2} ${top + 18}`} stroke="#d0d8e0" strokeWidth="4" fill="none" /><circle cx={hx} cy={top + 13} r="4" fill="#7fd6ff" /></>;
  return <g><path d={`M${hx - rx - 14} ${top + 14} Q${hx} ${top + 2} ${hx + rx + 14} ${top + 14} Q${hx} ${top + 24} ${hx - rx - 14} ${top + 14}Z`} fill={shade(c, -0.25)} /><path d={`M${hx - rx + 2} ${top + 12} Q${hx - 6} ${top - 30} ${hx + 26} ${top - 52} Q${hx + 8} ${top - 20} ${hx + rx - 2} ${top + 12}Z`} fill={c} /><path d={`M${hx - rx + 4} ${top + 6} Q${hx} ${top} ${hx + rx - 4} ${top + 6}`} stroke="#e8c45a" strokeWidth="4" fill="none" /><circle cx={hx + 26} cy={top - 52} r="3" fill="#f0c419" /></g>;
}
function crown(kind: 'royal' | 'dark' | 'bone', hx: number, top: number) {
  const c = kind === 'royal' ? '#f0c419' : kind === 'bone' ? '#d8d2c0' : '#2a1a2a';
  const gem = kind === 'royal' ? '#c0182a' : kind === 'bone' ? '#3fffd0' : '#e0304a';
  const spikes = kind === 'dark' ? `M${hx - 30} ${top + 14} L${hx - 34} ${top - 26} L${hx - 18} ${top} L${hx - 10} ${top - 34} L${hx} ${top} L${hx + 10} ${top - 34} L${hx + 18} ${top} L${hx + 34} ${top - 26} L${hx + 30} ${top + 14}Z`
    : `M${hx - 28} ${top + 14} L${hx - 30} ${top - 12} L${hx - 15} ${top} L${hx} ${top - 18} L${hx + 15} ${top} L${hx + 30} ${top - 12} L${hx + 28} ${top + 14}Z`;
  return <g className="gem-glow"><path d={spikes} fill={c} stroke={shade(c, -0.4)} strokeWidth="1.5" /><circle cx={hx} cy={top + 6} r="4" fill={gem} /></g>;
}
