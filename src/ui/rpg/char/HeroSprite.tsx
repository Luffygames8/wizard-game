/** The hero as the map draws them (the town artwork, facing the player), shown on the Character screen: whole, or head and shoulders as their likeness. The plain drawing stands in until the artwork loads, or if it cannot. */
import { useEffect, useRef, useState } from 'react';
import { drawActor, PLAYER_PAL } from '../../world/sprites';
import { HERO_ANIMS, HERO_DOC, loadArt, type Atlas } from '../../world/art/atlas';

const ID = HERO_ANIMS.idle.s[0];
const BUST = 24;

/** First row of the frame with anything drawn in it, so a likeness starts at the hair whatever artwork is in use. */
function topOf(hero: Atlas): number {
  try {
    const { w, d } = hero.pixels(ID);
    const i = d.findIndex((v, n) => n % 4 === 3 && v > 0);
    return i < 0 ? 0 : Math.floor(i / 4 / w);
  } catch { return 0; }
}

export default function HeroSprite({ scale = 4, bust = false }: { scale?: number; bust?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [hero, setHero] = useState<Atlas>();
  useEffect(() => { let on = true; void loadArt().then(p => { if (on && p) setHero(p.hero); }); return () => { on = false; }; }, []);
  const f = hero ? HERO_DOC.frames[ID] : undefined;
  const w = bust ? (f ? BUST : 16) : f?.w ?? 16, h = bust ? (f ? BUST : 12) : f?.h ?? 16;
  useEffect(() => {
    const g = ref.current?.getContext('2d'); if (!g) return;
    g.clearRect(0, 0, w, h); g.imageSmoothingEnabled = false;
    try {
      if (hero && f) {
        if (bust) g.drawImage(hero.img, f.x + f.ax - BUST / 2, f.y + topOf(hero), BUST, BUST, 0, 0, BUST, BUST);
        else g.drawImage(hero.img, f.x, f.y, f.w, f.h, 0, 0, f.w, f.h);
      } else drawActor(g as never, 0, 0, 's', 0, PLAYER_PAL, true);
    } catch { /* a missing sprite is not worth a crash */ }
  }, [hero, f, w, h, bust]);
  // the same height either way, so nothing jumps when the artwork arrives
  const tall = (bust ? BUST : 16) * scale;
  return <canvas ref={ref} className={bust ? 'rpg-hero-bust' : 'rpg-hero-sprite'} width={w} height={h} style={{ height: tall, width: Math.round(tall * w / h) }} aria-label={bust ? 'Portrait' : 'Your character'} role="img" />;
}
