import { it } from 'vitest';
import { priceBout, resolveBout, trueEv } from './odds';
import { rand } from '../../core/rng';
it('probe', () => {
  const h = { rng: 7 };
  const st = () => ({ hp: 40 + rand(h) * 60, atk: 8 + rand(h) * 14, def: 6 + rand(h) * 10, spd: 6 + rand(h) * 10 });
  let blind = 0, fav = 0, dog = 0, inf = 0, infN = 0, infReal = 0, meth = 0, ups = 0; const N = 20000;
  for (let i = 0; i < N; i++) {
    const b = priceBout(h, 0, 'duel', 'bronze', { kind: 'gen', ids: [], name: 'x', stats: st() }, { kind: 'gen', ids: [], name: 'y', stats: st() }, 'n');
    blind += trueEv(b, 'winner', rand(h) < 0.5 ? 'a' : 'b');
    const f = b.pHat >= 0.5 ? 'a' : 'b'; fav += trueEv(b, 'winner', f); dog += trueEv(b, 'winner', f === 'a' ? 'b' : 'a');
    meth += trueEv(b, 'method', 'ko'); ups += trueEv(b, 'upset', '');
    const ea = trueEv(b, 'winner', 'a'), eb = trueEv(b, 'winner', 'b');
    if (Math.max(ea, eb) > 0) { infN++; inf += Math.max(ea, eb); const r = resolveBout(b); infReal += (r.winner === (ea > eb ? 'a' : 'b') ? b.odds[ea > eb ? 'a' : 'b'] : 0) - 1; }
  }
  console.log({ blind: blind / N, fav: fav / N, dog: dog / N, meth: meth / N, ups: ups / N, inf: inf / infN, infN, infReal: infReal / infN });
});
