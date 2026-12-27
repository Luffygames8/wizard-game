/**
 * S17.1 CONTROLLED experiment (not a career): the same life, place, craft rank, practice and task for all seven talent tiers, through the game's own roll, practice and
 * breakthrough functions. Talent is set by hand here, which no player can do.   npx vite-node scripts/talent-lab.ts
 */
import { advanceMinutes, SEASON_MINUTES, breakthrough, character, gainXp, newRun, openTrack, rollPro, tracks, xpToNext, type RunState } from '../src/core';
import { boot } from '../src/core/boot';

boot();
const TIERS = ['Ordinary', 'Promising', 'Gifted', 'Exceptional', 'Prodigy', 'Generational', 'Once in an Age'];
const CRAFTS = [
  { name: 'Smithing', discipline: 'smithing', key: 'smithing', system: 'smithing', source: 'commission', using: [{ smithing: true }] },
  { name: 'Beast handling', discipline: 'bond', key: 'tamer', system: 'tamer', source: 'tame', using: [{ tamer: true }, { attr: 'charisma' }] },
  { name: 'Research', discipline: 'research', key: 'research', system: 'research', source: 'discovery', using: [{ attr: 'intellect' }] },
];
const life = (tier: number, c: (typeof CRAFTS)[number]) => {
  const s = newRun({ mode: 'custom', seed: 4242, startAge: 30, class: 'blacksmith', race: 'human' });
  s.flags['opening:life'] = true; s.flags['grown:marked'] = true;
  character(s).talent[c.discipline as 'smithing'] = tier;
  openTrack(s, c.key, c.system, { maxRank: 7 }).maxRank = 7;
  return s;
};
const at = (s: RunState, key: string, rank: number) => Object.assign(tracks(s)[key], { rank, ready: false, xp: 0 });
const pct = (x: number) => `${Math.round(x * 100)}%`;
const N = 20000, TRIES = 3000;

for (const c of CRAFTS) {
  console.log(`\n## ${c.name}\n\n| tier | ${[1, 3, 5].map(r => `rank ${r}: work (difficulty 14) | rank ${r}: trial attempts per pass`).join(' | ')} | seasons to rank 3 / 5 / 7 at 30 practice a season, thresholds granted |`);
  console.log(`|---|${'---|'.repeat(7)}`);
  for (let tier = 0; tier < TIERS.length; tier++) {
    const cells: string[] = [];
    for (const rank of [1, 3, 5]) {
      const s = life(tier, c); at(s, c.key, rank);
      let ok = 0;
      for (let i = 0; i < N; i++) { const t = rollPro(s, { dc: 14, using: c.using as never }, c.discipline, c.key).tier; if (t === 'success' || t === 'crit') ok++; }
      // trials as they are played: a failure costs progress and teaches, until one passes
      let attempts = 0;
      for (let i = 0; i < TRIES; i++) {
        const u = s; delete (u.sys.mastery as { tries?: Record<string, unknown> } | undefined)?.tries?.[c.key];
        for (let n = 1; ; n++) {
          at(u, c.key, rank); tracks(u)[c.key].ready = true;
          const t = rollPro(u, { dc: 10 + 2 * (rank + 1), using: c.using as never }, c.discipline, c.key, true).tier; attempts++;
          if (breakthrough(u, c.key, t === 'success' || t === 'crit') || n > 60) break;
        }
      }
      cells.push(pct(ok / N), (attempts / TRIES).toFixed(1));
    }
    const s = life(tier, c); s.hero.ageSeasons = 16 * 4; const got: Record<number, number> = {};
    for (let season = 1; season <= 220 && !got[7] && s.status === 'active'; season++) {
      advanceMinutes(s, SEASON_MINUTES);
      const t = tracks(s)[c.key];
      gainXp(s, c.key, 30, c.source);
      if (t.ready) { t.ready = false; t.xp = 0; t.rank++; }   // thresholds granted: this measures learning alone
      else if (t.xp >= xpToNext(s, t)) { t.xp = 0; t.rank++; }
      for (let r = 1; r <= t.rank; r++) got[r] ??= season;
    }
    console.log(`| ${TIERS[tier]} | ${cells.join(' | ')} | ${[3, 5, 7].map(r => got[r] ?? 'never').join(' / ')} |`);
  }
}
