/**
 * S17: analytic comparison of season-limit curves and dedication (no game code; gates, costs and trials ignored).
 * One source; `raw` is what the season's practice would be worth to an Ordinary learner before any limit. Run: node scripts/xp-curves.mjs
 */
const M = [1, 1.15, 1.3, 1.5, 1.75, 2.05, 2.4], TIERS = ['Ordinary', 'Promising', 'Gifted', 'Exceptional', 'Prodigy', 'Genius', 'Once in an Age'];
const CURVE = [0.6, 1.4, 1.9, 2.6, 3.6, 5, 7], BASE = 140; // smithing
const cum = CURVE.map((_, i) => CURVE.slice(0, i + 1).reduce((a, c) => a + Math.round(BASE * c), 0));
const curves = {
  'hard cap (today)': (x, c) => Math.min(x, c),
  'exponential from zero, C = cap*sqrt(M)': (x, c, m) => c * Math.sqrt(m) * (1 - Math.exp(-x / (c * Math.sqrt(m)))),
  'knee: full to the cap, then toward 1.6 x cap': (x, c) => (x <= c ? x : c + 0.6 * c * (1 - Math.exp(-(x - c) / (0.6 * c)))),
  'knee, headroom 0.3 x M x cap': (x, c, m) => (x <= c ? x : c + 0.3 * m * c * (1 - Math.exp(-(x - c) / (0.3 * m * c)))),
};
const CAP = 40, DED = 0.25, DED_SEASONS = 80;
export function seasonsTo(rank, curve, m, raw, dedication = false) {
  let xp = 0;
  for (let n = 0; n < 2000; n++) {
    if (xp >= cum[rank - 1]) return n;
    const eff = m + (dedication ? DED * Math.min(1, n / DED_SEASONS) : 0);
    xp += curve(raw * eff, CAP, eff);
  }
  return Infinity;
}
for (const [name, raw] of [['light (15 a season)', 15], ['steady (30)', 30], ['intensive (60)', 60]]) {
  console.log(`\n### ${name}: years to smithing rank 3 / rank 5`);
  console.log(`| curve | ${TIERS.join(' | ')} |\n|---|${TIERS.map(() => '---|').join('')}`);
  for (const [label, f] of Object.entries(curves)) for (const d of [false, true])
    console.log(`| ${label}${d ? ' + dedication' : ''} | ${M.map(m => [3, 5].map(r => (seasonsTo(r, f, m, raw, d) / 4).toFixed(1)).join(' / ')).join(' | ')} |`);
}
