/**
 * Things to do on foot around Millbrook (docs/WORLD_ACTIVITIES_SPEC.md). Private state is `s.sys.outings`; scenes are content (src/data/outings).
 * Asking a person is one engine action, offered only while standing beside them on the map; looking at a thing goes through `spatial_look`.
 * Outcomes are fixed (no chance in any scene), and neither the menu nor the simulator ever sees these without a map position.
 */
import { z } from 'zod';
import { registerAction, registerActionOptions, registerCondition, registerEffect, registerLookProvider, registerModProvider, registerPostAction, registerPresenceProvider, registerSeasonHook, registerTalkProvider, seasonName, startEvent, type RunState } from '../../core';
import { npcsOnMap, spatial } from '../spatial';
import { otterWatcher } from './otter';
import { hennaStanding } from './henna';
import { littleStanding } from './little';
import { apply, asks, lookScene } from './rules';
import { canTake } from './wheel';
import { able } from './twist';
import { succeedTown } from './heirs';
import { askToTeach } from './pupil';
import { pickLate } from './late';
import { innStanding, innTalk, lodge } from './inn';
import { knows, schoolStanding, schoolTalk, stayBehind } from './school';
import type { Lesson } from '../../data/outings/school.table';
import { keepClerk, threadStanding, threadTalk } from './thread';
import { tellTrust } from './trust';
import type { WheelPath } from './state';
import { holds, odoWary } from './regard';
import { read } from './state';
import { WILD } from '../../data/outings/wild.table';
import { customSaid } from './custom';
import { folkStanding, folkTalk } from './folk';
import { gate, pickSit, showSit } from './sit';
import type { Gate } from '../../data/outings/sit.table';

export type { Opportunity, OpportunityState } from './types';
export { opportunities } from './list';

/** The person asked must be on the hero's map, on a tile beside them. */
function beside(s: RunState, npc: string): boolean {
  const st = s.sys.spatial as { map?: string; x?: number; y?: number } | undefined;
  if (!st?.map || typeof st.x !== 'number' || typeof st.y !== 'number') return false;
  return npcsOnMap(s, st.map).some(n => n.id === npc && Math.abs(n.x - st.x!) + Math.abs(n.y - st.y!) === 1);
}

export function install() {
  registerEffect('outing', (s, e, c) => apply(s, (e as { step: string }).step, c), { owner: 'outings', schema: z.object({ op: z.literal('outing'), step: z.string() }).strict() });
  // after ageing, standing and departures have settled for the season
  registerSeasonHook('outings:heirs', 970, succeedTown);   // before anything asks who is here
  registerSeasonHook('outings:thread', 975, keepClerk);
  registerSeasonHook('outings:inn', 976, lodge);
  registerSeasonHook('outings:school', 977, stayBehind);
  registerSeasonHook('outings:sit', 980, pickSit);
  registerSeasonHook('outings:late', 987, s => pickLate(s, read(s)));
  registerSeasonHook('outings:pupil', 986, s => askToTeach(s, read(s)));
  registerSeasonHook('outings:trust', 985, s => tellTrust(s, read(s)));
  // so an older save shows what its finished matters left behind at the first thing done, not a season later
  registerPostAction('outings:left', s => { if (s.status === 'active' && Object.keys(s.flags).some(k => k.startsWith('outing:sit:'))) showSit(s); });
  // a glint on the map where a seasonal find is lying just now (drawn by the artwork layer); it follows the season and the hour
  registerPostAction('outings:glint', s => {
    const now = s.status === 'active' && s.location === 'millbrook' ? WILD.filter(w => lookScene(s, w.mark) === `ou_wild_${w.id}`).map(w => `scenery:glint_${w.mark}`) : [];
    for (const k of Object.keys(s.flags)) if (k.startsWith('scenery:glint_') && !now.includes(k)) delete s.flags[k];
    for (const k of now) s.flags[k] = true;
  });
  registerCondition('outingSit', (s, g: unknown) => gate(s, read(s), g as Gate), { owner: 'outings', schema: z.object({}).passthrough() });
  registerCondition('outingKnows', (s, l: string) => knows(s, l as Lesson), { owner: 'outings', schema: z.string() });
  registerCondition('outingAble', (s, n: unknown) => able(s, n as never), { owner: 'outings', schema: z.object({}).passthrough() });
  registerCondition('outingPath', (s, path: string) => canTake(s, path as WheelPath), { owner: 'outings', schema: z.string() });
  // what the town has agreed to: Millbrook prices only
  registerModProvider('outings:regard', s => (s.location !== 'millbrook' ? [] : [
    ...(holds(s, 'odo') && !odoWary(read(s)) ? [{ target: 'price:buy', mul: 0.9 }] : []),
    ...(holds(s, 'henna') ? [{ target: 'price:sell', mul: 1.1 }] : []),
  ]));
  registerLookProvider('outings', (s, spot) => (s.location === 'millbrook' ? lookScene(s, spot) : undefined));
  // the people the outings put on the map have something of their own to say
  registerTalkProvider('outings', (s, npc) => {
    const o = read(s);
    const season = seasonName(s), odd = season === 'spring' || season === 'autumn';
    // every other season the talk turns on what the hero did; the rest of the year it is the weather and their own business
    if (npc === o.carter?.id) return `ou_talk_henna_${odd && o.carter.done ? (o.carter.back ? 'back' : 'stayed') : season}`;
    const child = schoolTalk(s, npc); if (child) return child;
    const guest = innTalk(s, npc); if (guest) return guest;
    const clerk = threadTalk(s, npc); if (clerk) return clerk;
    if (npc !== o.den.littleId) return folkTalk(s, o, npc) ?? customSaid(s, o, npc);
    return `ou_talk_little_${o.den.little && season !== 'winter' ? o.den.little : odd && o.den.kind ? o.den.kind : season}`;
  });
  // the outings' visible results: someone where there was nobody before
  registerPresenceProvider('outings', (s, mapId) => {
    if (s.location !== 'millbrook' || !['millbrook', 'millbrook_road', 'millbrook_inn', 'millbrook_school'].includes(mapId)) return [];
    const o = read(s), sp = spatial(s);
    const standing = mapId === 'millbrook' ? [otterWatcher(s, o), littleStanding(s, o), ...folkStanding(s)] : mapId === 'millbrook_school' ? [schoolStanding(s)] : mapId === 'millbrook_inn' ? [innStanding(s)] : [hennaStanding(s, o), threadStanding(s)];
    return standing.flatMap(w => {
      if (!w) return [];
      const [a, b] = w.at, [x, y] = sp?.map === mapId && sp.x === a[0] && sp.y === a[1] ? b : a, n = s.npcs[w.id];
      return [{ id: n.id, name: n.name, role: n.role, young: n.young, x, y, facing: 'e' as const }];
    });
  });
  registerAction<{ npc: string; what: string }>({
    id: 'outing_ask', name: 'Lend a hand', category: 'social', slots: 0, minutes: 0, modes: ['childhood'],
    desc: 'Something this person could use a hand with, or would like to hear.',
    available: (s, p) => {
      if (!p?.npc || !beside(s, p.npc) || !asks(s, p.npc).some(a => a.id === p.what)) return 'hidden';
      return s.pending ? 'Finish what is in front of you first.' : true;
    },
    run: (s, p) => { startEvent(s, asks(s, p!.npc).find(a => a.id === p!.what)!.scene, p!.npc); return { ok: true }; },
  });
  registerActionOptions<{ npc: string; what: string }>('outing_ask', s => {
    const st = s.sys.spatial as { map?: string } | undefined;
    return st?.map ? npcsOnMap(s, st.map).filter(n => beside(s, n.id)).flatMap(n => asks(s, n.id).map(a => ({ label: a.label, params: { npc: n.id, what: a.id } }))) : [];
  });
}
