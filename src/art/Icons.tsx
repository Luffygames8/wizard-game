import { AFF } from '../data/affinities';
import { ITEM } from '../data/items';
import { override } from './registry';
import { shade } from './util';

// ---- Affinity glyphs (24x24) ----
const AFF_PATHS: Record<string, string> = {
  fire: 'M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-4-1-6 1-9z',
  water: 'M12 2c3 5 7 9 7 13a7 7 0 0 1-14 0c0-4 4-8 7-13z',
  ice: 'M11 1h2v22h-2zM1 11h22v2H1zM4 3.5l1.4-1.4 15 15-1.4 1.4zM3.5 20l15-15 1.4 1.4-15 15z',
  storm: 'M14 1L4 14h6l-2 9 11-14h-6l3-8z',
  earth: 'M2 20l6-11 4 6 3-4 7 9z',
  wind: 'M3 8h11a3 3 0 1 0-3-3h-2a5 5 0 1 1 5 5H3zM3 13h15a3 3 0 1 1-3 3h2a1 1 0 1 0 1-1H3zM3 18h7v2H3z',
  nature: 'M20 3C9 3 4 9 4 16c0 2 1 4 1 5l2-1c0-1-1-2-1-4 3-4 7-6 10-7-4 2-7 5-8 9 9 1 13-6 12-15z',
  light: 'M12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zM11 0h2v5h-2zM11 19h2v5h-2zM0 11h5v2H0zM19 11h5v2h-5zM3.5 4.9l1.4-1.4 3.5 3.5-1.4 1.4zM15.6 17l1.4-1.4 3.5 3.5-1.4 1.4zM3.5 19.1l3.5-3.5 1.4 1.4-3.5 3.5zM15.6 7l3.5-3.5 1.4 1.4L17 8.4z',
  shadow: 'M15 2a10 10 0 1 0 7 17A9 9 0 0 1 15 2z',
  blood: 'M12 2c3 5 7 9 7 13a7 7 0 0 1-14 0c0-4 4-8 7-13zm-3 13a3 3 0 0 0 3 3v-2a1 1 0 0 1-1-1z',
  arcane: 'M12 1l2.6 7.4H22l-6 4.6 2.3 7.6L12 16l-6.3 4.6L8 13 2 8.4h7.4z',
  death: 'M12 2a8 8 0 0 0-8 8c0 3 1 5 3 6v4h2v-2h2v2h2v-2h2v2h2v-4c2-1 3-3 3-6a8 8 0 0 0-8-8zM8.5 9a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm7 0a2 2 0 1 1 0 4 2 2 0 0 1 0-4z',
  mind: 'M12 5C6 5 2 12 2 12s4 7 10 7 10-7 10-7-4-7-10-7zm0 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8zm0 2a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
};
export function AffIcon({ id, size = 22, plain }: { id: string; size?: number; plain?: boolean }) {
  const a = AFF[id];
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-label={a?.name}>
      {!plain && <circle cx="12" cy="12" r="12" fill={shade(a.color, -0.55)} />}
      <g transform={plain ? undefined : 'translate(4 4) scale(.667)'}><path d={AFF_PATHS[id]} fill={plain ? a.color : a.color2} fillRule="evenodd" /></g>
    </svg>
  );
}

// ---- General UI icons ----
const UI: Record<string, string> = {
  gold: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm1 4v1.2c1.4.3 2.4 1.2 2.5 2.6h-2c-.1-.6-.6-1-1.5-1s-1.4.3-1.4.9c0 .5.4.8 1.8 1.1 2.1.5 3.2 1.2 3.2 2.9 0 1.4-1 2.4-2.6 2.7V17h-2v-1.6c-1.6-.3-2.7-1.3-2.8-2.8h2c.1.8.7 1.2 1.8 1.2 1 0 1.6-.4 1.6-1s-.5-.9-1.9-1.2c-2-.4-3.1-1.2-3.1-2.8 0-1.3 1-2.3 2.4-2.6V7z',
  heart: 'M12 21l-8.5-8.6A5 5 0 0 1 12 6a5 5 0 0 1 8.5 6.4z',
  mana: 'M12 2l6 10-6 10-6-10z',
  star: 'M12 1l2.6 7.4H22l-6 4.6 2.3 7.6L12 16l-6.3 4.6L8 13 2 8.4h7.4z',
  scale: 'M11 3h2v2h6l-3 7a3 3 0 0 0 6 0l-3-7h-1zM2 12a3 3 0 0 0 6 0L5 5h1V5h5V3h2v16h4v2H7v-2h4V7H8l3 0zM5 7.5L3.2 12h3.6z',
  map: 'M9 3L3 5v16l6-2 6 2 6-2V3l-6 2zm0 2.2l6 2v11.6l-6-2z',
  people: 'M8 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm8 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM1 20c0-4 3-7 7-7s7 3 7 7zm15 0c0-2-.6-4-1.7-5.4A6 6 0 0 1 23 20z',
  bag: 'M8 7V6a4 4 0 0 1 8 0v1h4l1 15H3L4 7zm2 0h4V6a2 2 0 0 0-4 0z',
  home: 'M12 3l10 9h-3v9h-5v-6h-4v6H5v-9H2z',
  hero: 'M12 2a5 5 0 1 1 0 10 5 5 0 0 1 0-10zM3 22c0-5 4-8 9-8s9 3 9 8z',
  estate: 'M3 21V9l6-4 6 4v12zm13 0V11h5v10zM6 12h2v2H6zm4 0h2v2h-2zm-4 4h2v2H6zm4 0h2v2h-2z',
  menu: 'M3 5h18v2H3zm0 6h18v2H3zm0 6h18v2H3z',
  swords: 'M3 3l7 1 9 9-2 2-9-9zM21 3l-1 7-4 4-2-2 4-4zM5 15l4 4-2 2-1-1-2 2-1-1 2-2-1-1z',
  egg: 'M12 2c4 0 7 7 7 12a7 7 0 0 1-14 0C5 9 8 2 12 2z',
  hourglass: 'M6 2h12v2l-5 8 5 8v2H6v-2l5-8-5-8z',
  crown: 'M2 7l5 4 5-7 5 7 5-4-2 12H4z',
  skull: AFF_PATHS.death,
};
export function Icon({ name, size = 18, color = 'currentColor' }: { name: string; size?: number; color?: string }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" style={{ verticalAlign: 'middle', flexShrink: 0 }}><path d={UI[name] ?? UI.star} fill={color} fillRule="evenodd" /></svg>;
}

// ---- Item icons ----
export function ItemIcon({ id, size = 36 }: { id: string; size?: number }) {
  const it = ITEM[id]; const ov = override(`item:${id}`);
  if (ov) return <img src={ov} width={size} height={size} alt={it?.name} />;
  const c = it?.color ?? '#999', d = shade(c, -0.4), l = shade(c, 0.4);
  const rare = it?.rarity === 'epic' || it?.rarity === 'legendary' ? '#d18cff' : it?.rarity === 'rare' ? '#3fa0ff' : it?.rarity === 'uncommon' ? '#4caf50' : '#555';
  let g: JSX.Element;
  switch (it?.icon) {
    case 'potion': g = <><path d="M17 6h6v6l6 10a6 6 0 0 1-5 8H16a6 6 0 0 1-5-8l6-10z" fill="#cde" opacity=".5" /><path d="M12.5 21h15l1.5 3a4 4 0 0 1-4 4H15a4 4 0 0 1-4-4z" fill={c} /><rect x="16" y="3" width="8" height="4" rx="1" fill="#8a5a2a" /><circle cx="17" cy="23" r="1.5" fill={l} /></>; break;
    case 'staff': g = <><path d="M24 8L13 34" stroke="#7a5a2a" strokeWidth="3" strokeLinecap="round" /><circle cx="25" cy="8" r="5" fill={c} /><circle cx="24" cy="7" r="2" fill={l} /></>; break;
    case 'robe': g = <path d="M14 5h12l4 6-3 2 3 22H10l3-22-3-2z" fill={c} stroke={d} strokeWidth="1.5" />; break;
    case 'hat': g = <><path d="M20 3l9 24H11z" fill={c} /><ellipse cx="20" cy="28" rx="15" ry="4" fill={d} /><circle cx="20" cy="3" r="2" fill="#f0c419" /></>; break;
    case 'ring': g = <><circle cx="20" cy="23" r="9" fill="none" stroke="#d4af37" strokeWidth="3.5" /><path d="M15 12l5-6 5 6-5 4z" fill={c} /></>; break;
    case 'gem': g = <><path d="M10 15l5-7h10l5 7-10 16z" fill={c} /><path d="M10 15h20M15 8l5 7 5-7M20 15v16" stroke={l} strokeWidth="1" fill="none" /></>; break;
    case 'blade': g = <><path d="M28 5l-3 1-13 17 3 3L32 9z" fill="#ccd" /><path d="M10 22l6 6M8 30l4-4" stroke="#7a5a2a" strokeWidth="3" /></>; break;
    case 'tome': g = <><rect x="9" y="7" width="22" height="27" rx="2" fill={c} /><rect x="12" y="7" width="2" height="27" fill={d} /><path d="M18 15h9M18 19h7" stroke={l} strokeWidth="2" /></>; break;
    case 'crate': g = <><rect x="7" y="11" width="26" height="22" fill={c} stroke={d} strokeWidth="2" /><path d="M7 11l26 22M33 11L7 33" stroke={d} strokeWidth="2" /></>; break;
    case 'sack': g = <><path d="M15 9h10l-2 4c6 3 9 8 9 13 0 5-5 8-12 8S8 31 8 26c0-5 3-10 9-13z" fill={c} /><path d="M15 12h10" stroke={d} strokeWidth="2" /></>; break;
    default: g = <circle cx="20" cy="20" r="10" fill={c} />;
  }
  return <svg width={size} height={size} viewBox="0 0 40 40"><rect x="1" y="1" width="38" height="38" rx="8" fill="#1d1830" stroke={rare} strokeWidth="2" />{g}</svg>;
}

// ---- Business icons ----
const BIZ: Record<string, (c: string) => JSX.Element> = {
  house: c => <path d="M6 20L20 8l14 12v14H6z" fill={c} />,
  manor: c => <><path d="M4 34V18l8-6 8 6 8-6 8 6v16z" fill={c} /><rect x="17" y="24" width="6" height="10" fill="#222" /></>,
  farm: c => <><path d="M4 30h32v6H4z" fill="#6a8a3a" /><path d="M8 30V18l8-6 8 6v12z" fill={c} /><circle cx="30" cy="14" r="4" fill="#f0c419" /></>,
  shop: c => <><rect x="6" y="16" width="28" height="18" fill={c} /><path d="M4 16l4-8h24l4 8z" fill="#e05a4a" /></>,
  tavern: c => <><rect x="10" y="12" width="16" height="22" rx="3" fill={c} /><path d="M26 16h4a3 3 0 0 1 0 10h-4" fill="none" stroke={c} strokeWidth="3" /><rect x="10" y="10" width="16" height="5" rx="2" fill="#fff" /></>,
  potion: c => <><path d="M16 6h8v8l7 12a5 5 0 0 1-4 8H13a5 5 0 0 1-4-8l7-12z" fill={c} /></>,
  forge: c => <><path d="M6 22h24l-4 6H10z" fill="#555" /><rect x="14" y="28" width="8" height="6" fill="#444" /><path d="M20 6c4 4 6 7 2 12-1-3-3-3-4-1-2-3 0-7 2-11z" fill={c} /></>,
  pick: c => <><path d="M8 10c8-6 16-6 24 0l-2 2c-6-4-14-4-20 0z" fill="#aaa" /><path d="M19 9l2 0-1 26h-2z" fill={c} /></>,
  ship: c => <><path d="M4 26h32l-5 8H9z" fill="#7a4a2a" /><path d="M20 4v22M20 6l10 16H20z" stroke="#ddd" fill={c} /></>,
  swords: c => <path d="M6 6l4 0 14 14-3 3L7 10zM34 6l-1 4-8 8-3-3 8-8zM9 27l4 4-3 3-1-1-3 3-2-2 3-3-1-1z" fill={c} />,
  academy: c => <><path d="M20 4l16 8-16 8-16-8z" fill={c} /><path d="M10 15v10c5 4 15 4 20 0V15l-10 5z" fill={shade(c, -0.3)} /><path d="M34 13v12" stroke="#f0c419" strokeWidth="2" /></>,
  mask: c => <path d="M6 12c8-4 20-4 28 0 0 10-6 16-14 16S6 22 6 12zm6 5a3 2 0 1 0 6 0zm10 0a3 2 0 1 0 6 0z" fill={c} fillRule="evenodd" />,
  tower: c => <><path d="M14 34V12l-3-4h18l-3 4v22z" fill={c} /><path d="M11 8l3-5 3 5 3-5 3 5 3-5 3 5" fill={c} /><rect x="18" y="16" width="4" height="6" fill="#e0304a" /></>,
  land: c => <><path d="M2 30c10-6 26-6 36 0v6H2z" fill={c} /><path d="M20 30V14" stroke="#7a5a2a" strokeWidth="2" /><path d="M20 14h10l-3 3 3 3H20z" fill="#e05a4a" /></>,
};
export function BizIcon({ icon, size = 40, color = '#c9a26b' }: { icon: string; size?: number; color?: string }) {
  return <svg width={size} height={size} viewBox="0 0 40 40"><rect width="40" height="40" rx="9" fill="#241d38" />{(BIZ[icon] ?? BIZ.house)(color)}</svg>;
}

const STAT_COLORS: Record<string, string> = { might: '#e8522c', agility: '#7cc9a0', intellect: '#3fb8c9', willpower: '#a35ad8', charisma: '#e05ab4', luck: '#f0c419' };
const STAT_PATHS: Record<string, string> = {
  might: 'M4 10h3V8h2v8H7v-2H4zm16 0h-3V8h-2v8h2v-2h3zM9 11h6v2H9z',
  agility: 'M13 2l-9 12h6l-1 8 9-12h-6z',
  intellect: 'M12 2a7 7 0 0 0-4 12.7V18h8v-3.3A7 7 0 0 0 12 2zM9 20h6v2H9z',
  willpower: 'M12 2l8 3v6c0 5-3.4 9.7-8 11-4.6-1.3-8-6-8-11V5z',
  charisma: 'M12 21l-8.5-8.6A5 5 0 0 1 12 6a5 5 0 0 1 8.5 6.4z',
  luck: 'M12 3a4 4 0 0 1 4 4 4 4 0 0 1-4 4 4 4 0 0 1-4-4 4 4 0 0 1 4-4zM5 10a4 4 0 0 1 4 4 4 4 0 0 1-4 4 4 4 0 0 1 0-8zm14 0a4 4 0 0 1 0 8 4 4 0 0 1 0-8zm-7 4a4 4 0 0 1 4 4 4 4 0 0 1-8 0 4 4 0 0 1 4-4z',
};
export function StatIcon({ id, size = 18 }: { id: string; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" style={{ verticalAlign: 'middle' }}><path d={STAT_PATHS[id]} fill={STAT_COLORS[id]} /></svg>;
}
