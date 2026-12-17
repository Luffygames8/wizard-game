/** Read-only summary for the Standing screen (Phase 5 UI). */
import { all, find, getMeter, ladderLabel, type RunState } from '../../core';
import { st, rankOrder, rankByOrder, socialClass, m } from './state';
import { featCount, titleReqMet } from './feats';
import { influenceIncome, taxIncome, influenceCap, activeDecrees, decreeCost, levyCost, legitimate } from './noble';
import { lifestyleUpkeep, prestigeUpkeep, riseThreshold } from './meters';
import { arrestChance } from './law';

export function standingView(s: RunState) {
  const S = st(s);
  const rank = rankOrder(s);
  const cls = socialClass(s);
  return {
    feats: Object.entries(S.feats).map(([id, turn]) => ({ id, name: find('feat', id)?.name ?? id, tier: find('feat', id)?.tier, turn })),
    featCounts: { minor: featCount(s, 'minor'), notable: featCount(s, 'notable'), great: featCount(s, 'great'), legendary: featCount(s, 'legendary') },
    titles: Object.entries(S.held).map(([track, id]) => ({ track, id, name: find('title', id)?.name ?? id })),
    nextTitles: all('title').filter(t => S.titles[t.id] === undefined && (find('title', S.held[t.track])?.order ?? -1) < t.order)
      .map(t => ({ id: t.id, name: t.name, track: t.track, fame: t.req.fame ?? 0, feats: t.req.feats, ready: titleReqMet(s, t.id) })),
    noble: {
      rank, name: rankByOrder(rank)?.name ?? (find('meter', 'noble_rank') ? ladderLabel('noble_rank', rank) : 'Commoner'),
      influencePerSeason: influenceIncome(s), taxPerSeason: taxIncome(s), influenceCap: influenceCap(s),
      obligation: S.obligation, missedObligations: S.missed, levyCost: levyCost(s), obligations: rankByOrder(rank)?.obligations ?? [],
      next: rankByOrder(rank + 1) ? { id: rankByOrder(rank + 1)!.id, name: rankByOrder(rank + 1)!.name, cost: rankByOrder(rank + 1)!.cost } : undefined,
      legitimate: legitimate(s), throneWon: !!s.flags.throne_won, tyrant: !!s.flags.tyrant,
    },
    decrees: { active: activeDecrees(s).map(d => d.id), cost: decreeCost(s) },
    upkeep: { lifestyle: lifestyleUpkeep(s), prestige: prestigeUpkeep(s), nextClassAt: cls < 6 ? riseThreshold(s, cls + 1) : undefined, lifestyleCap: S.lifestyleCap },
    law: { arrestChance: arrestChance(s), fugitive: !!s.flags.fugitive },
    fame: m(s, 'fame'), lastSeason: S.ledger,
    piety: find('meter', 'piety') ? all('deity').map(d => ({ id: d.id, piety: getMeter(s, 'piety', d.id), blessings: d.blessings.filter(b => getMeter(s, 'piety', d.id) >= b.piety).map(b => b.name) })) : [],
  };
}
