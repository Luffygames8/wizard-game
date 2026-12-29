/**
 * Old ties: what was done in Millbrook before sixteen is remembered afterwards. Each opens once, for a grown hero, only if the deed was a child's,
 * so it adds something for a childhood spent about town and takes nothing from one that was planned. Words in src/data/outings/ties.content.ts.
 */
import type { OutingState } from './state';
import type { Opportunity } from './types';

export interface Tie { key: string; npc?: string; title: string; ask: string }
export const TIES: readonly Tie[] = [
  { key: 'odo', npc: 'hl_miller_odo', title: 'The child who heard the wheel', ask: 'Ask what he wants with you' },
  { key: 'wren', npc: 'hl_herbalist_wren', title: 'The night flower, again', ask: 'Ask if the flower is out' },
  { key: 'hollis', npc: 'hl_reeve_hollis', title: 'A witness who was there', ask: 'Ask why your name came up' },
  { key: 'kid', npc: 'hl_tamer_bramble', title: 'She remembers you', ask: 'Ask after the white-eared nanny' },
  { key: 'box', npc: 'hl_reeve_hollis', title: 'The millers’ claim', ask: 'Ask about the old tallies' },
  { key: 'den', title: 'A grown-up idea, in a small place', ask: '' },
];
export const VENTURE_AGE = 18;
/** what each share of the venture pays, once a season */
export const SHARE_PAY = 8;

/** The childhood deeds that are true of this state now; recorded only while the hero is a child. */
export function deeds(o: OutingState): string[] {
  return [...(['odo', 'wren', 'hollis'] as const).filter(k => o.story[k] === 3), ...(o.wander.stage === 3 ? ['kid'] : []), ...(o.box ? ['box'] : []), ...(o.den.step >= 1 ? ['den'] : [])];
}
export const tieOpen = (o: OutingState, key: string, child: boolean) => !child && !!o.young?.includes(key) && !o.tie?.done.includes(key) && (key !== 'den' || o.den.step === 6);   // the den's own chapters come first

export const tieAsks = (o: OutingState, npc: string, child: boolean) =>
  TIES.filter(t => t.npc === npc && tieOpen(o, t.key, child)).map(t => ({ id: `tie_${t.key}`, label: t.ask, scene: `ou_tie_${t.key}` }));

/** The den's: the friend has to be about to have the idea; the share is collected where it began. */
export function tieLook(o: OutingState, spot: string, child: boolean, friendHere: boolean, season: number): string | undefined {
  if (spot !== 'den' || child) return undefined;
  if (tieOpen(o, 'den', child) && friendHere) return 'ou_tie_den';
  return o.tie?.share !== undefined && o.tie.share !== season && friendHere ? 'ou_tie_share' : undefined;
}

export function tieRows(o: OutingState, child: boolean, friendHere: boolean, season: number, where: (npc: string) => string): { row: Omit<Opportunity, 'place'>; npc?: string }[] {
  const out: { row: Omit<Opportunity, 'place'>; npc?: string }[] = [];
  for (const t of TIES) {
    if (!tieOpen(o, t.key, child) || (t.key === 'den' && !friendHere)) continue;
    out.push({ npc: t.npc, row: { id: `tie_${t.key}`, kind: 'errand', title: t.title, reward: 'Something owed to the child you were',
      where: t.npc ? where(t.npc) : 'Under the willow, over the bridge', state: 'open', hint: t.npc ? t.ask : 'Your classmate is waiting at the den' } });
  }
  if (!child && o.tie?.share !== undefined && friendHere) {
    const due = o.tie.share !== season;
    out.push({ row: { id: 'tie_share', kind: 'job', title: 'Your half of the willow crates', reward: `${SHARE_PAY} gold a season`, where: 'Under the willow, over the bridge',
      state: due ? 'open' : 'waiting', hint: due ? 'Your share is under the root' : 'Nothing more this season' } });
  }
  return out;
}
