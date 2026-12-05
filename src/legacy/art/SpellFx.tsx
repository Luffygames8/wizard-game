import { AFF } from '../data/affinities';
import { AffIcon } from './Icons';
import { prng } from './util';

/** CSS/SVG spell animation. Re-mounts (and replays) whenever `fxKey` changes. */
export function SpellFx({ aff, fxKey, target }: { aff: string; fxKey: number; target: 'enemy' | 'self' }) {
  const a = AFF[aff]; if (!a) return null;
  const r = prng(fxKey * 7919 + aff.length);
  const n = 14;
  const special = aff === 'storm' ? 'bolt' : aff === 'ice' ? 'shard' : aff === 'fire' ? 'flame' : 'orb';
  return (
    <div key={fxKey} className={`spellfx ${target}`} aria-hidden>
      {target === 'enemy' && <div className="spell-projectile" style={{ background: `radial-gradient(circle, ${a.color2}, ${a.color} 60%, transparent 70%)` }} />}
      {target === 'enemy' && special === 'bolt' && (
        <svg className="spell-bolt" viewBox="0 0 40 120"><path d="M24 0 L8 54 h12 L6 120 L34 46 h-12 L32 0z" fill={a.color2} stroke={a.color} strokeWidth="2" /></svg>
      )}
      <div className="spell-burst">
        {Array.from({ length: n }, (_, i) => {
          const ang = (i / n) * Math.PI * 2 + r() * 0.4, dist = 40 + r() * 50;
          const style = { '--dx': `${Math.cos(ang) * dist}px`, '--dy': `${Math.sin(ang) * dist - (special === 'flame' ? 30 : 0)}px`, background: i % 2 ? a.color : a.color2,
            width: special === 'shard' ? 4 : 8 + r() * 6, height: special === 'shard' ? 16 : 8 + r() * 6, borderRadius: special === 'shard' ? 2 : '50%',
            animationDelay: `${target === 'enemy' ? 0.25 + r() * 0.1 : r() * 0.3}s` } as React.CSSProperties;
          return <span key={i} className="spark" style={style} />;
        })}
        <div className="spell-glyph" style={{ animationDelay: target === 'enemy' ? '0.25s' : '0s' }}><AffIcon id={aff} size={64} /></div>
      </div>
    </div>
  );
}
