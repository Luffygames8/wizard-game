/** The hero's world sprite (the same procedural drawing the map uses), shown large on the Character screen. Placeholder until real sprites exist; the box is sized for them (32x48 source). */
import { useEffect, useRef } from 'react';
import { drawActor, PLAYER_PAL } from '../../world/sprites';

export default function HeroSprite({ scale = 4 }: { scale?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current; const g = c?.getContext('2d'); if (!c || !g) return;
    g.clearRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = false;
    try { drawActor(g as never, 0, 0, 's', 0, PLAYER_PAL, true); } catch { /* a missing sprite is not worth a crash */ }
  }, []);
  return <canvas ref={ref} className="rpg-hero-sprite" width={16} height={16} style={{ width: 16 * scale, height: 16 * scale }} aria-label="Your character" role="img" />;
}
