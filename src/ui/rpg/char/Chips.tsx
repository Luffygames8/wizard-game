import type { Chip } from './compare';

/** Up and down are shown by an arrow and a sign as well as colour. */
export default function Chips({ chips, none }: { chips: Chip[]; none?: string }) {
  if (!chips.length) return none ? <span className="rpg-chips"><span className="rpg-chip">{none}</span></span> : null;
  return <span className="rpg-chips">{chips.map((c, i) => <span key={i} className={`rpg-chip ${c.up ? 'up' : 'down'}`}>{c.up ? '\u25b2' : '\u25bc'} {c.text}</span>)}</span>;
}
