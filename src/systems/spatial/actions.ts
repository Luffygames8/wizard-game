/** The engine actions this system adds. Both are hidden unless a UI asks for them (no params / no spatial state), so the menu and the bots never see them. */
import { REG, drawEvent, minutesUntilHour, registerAction, registerActionOptions, startEvent, HOUR, type RunState } from '../../core';
import { hasMap, mapById } from './maps';

export function installActions() {
  registerAction<{ npc: string }>({
    id: 'spatial_talk', name: 'Talk', category: 'social', slots: 0,
    minutes: 0, // a conversation is part of walking about: it never moves the clock (the engine's quick-action default would charge 15 min)
    desc: 'Speak with someone here. They may have something to say; nothing is gained by repeating it.',
    fatigueKey: (_s, p) => `talk:${p?.npc}`,
    available: (s, p) => {
      if (!p?.npc) return 'hidden';
      const n = s.npcs[p.npc];
      return n && n.alive && n.location === s.location ? true : 'They are not here';
    },
    run: (s, p) => {
      const n = s.npcs[p!.npc];
      // a story scene chosen from saved state comes first (no random draw)
      for (const t of REG.talkProviders) { const scene = t.fn(s, n.id); if (scene) { startEvent(s, scene, n.id); return { ok: true }; } }
      // the event pool is the NPC's own deck and their role's deck, drawn with the run's seeded RNG inside doAction
      const ev = drawEvent(s, { only: [`talk:${n.defId ?? n.id}`, `talk:role:${n.role}`] });
      if (!ev) return { ok: true, msg: `${n.name} has nothing new to say.` };
      startEvent(s, ev, n.id);
      return { ok: true };
    },
  });

  // looking at something on the map: only from a tile beside it, enforced here so no interface can skip the walk
  const lookScene = (s: RunState, spot: string) => { for (const p of REG.lookProviders) { const id = p.fn(s, spot); if (id) return id; } return undefined; };
  registerAction<{ spot: string }>({
    id: 'spatial_look', name: 'Look', category: 'self', slots: 0, minutes: 0, unlisted: true, modes: ['childhood'],   // any child may look at what is in front of them
    desc: 'Look closely at something in front of you.',
    available: (s, p) => {
      const st = s.sys.spatial as { map?: string; x?: number; y?: number } | undefined;
      if (!p?.spot || !st?.map || !lookScene(s, p.spot)) return 'hidden';
      const m = mapById(st.map); const k = m?.byId.get(p.spot);
      return m?.location === s.location && k?.def.type === 'look' && Math.abs((st.x ?? -9) - k.x) + Math.abs((st.y ?? -9) - k.y) === 1 ? true : 'You are not close enough.';
    },
    run: (s, p) => { startEvent(s, lookScene(s, p!.spot)!); return { ok: true }; },
  });

  registerAction<{ hours?: number; until?: number }>({
    id: 'spatial_wait', name: 'Wait', category: 'self', slots: 0,
    desc: 'Let time pass without doing anything in particular: to catch someone at their post, or to wait for the evening.',
    minutes: (s, p) => (p?.until !== undefined ? minutesUntilHour(s, p.until) : Math.min(24 * HOUR, Math.max(1, Math.round((p?.hours ?? 1) * HOUR)))),
    // only in a place that has a map, once a spatial view exists (it creates s.sys.spatial): the simulator and menu-only play never see it
    available: (s, p) => {
      if (!s.sys.spatial || !hasMap(s.location)) return 'hidden';
      if (!p) return 'Choose how long';
      if (p.until !== undefined) return Number.isFinite(p.until) && p.until >= 0 && p.until < 24 ? true : 'Choose an hour of the day';
      return p.hours !== undefined && !(p.hours >= 1 && p.hours <= 24) ? 'Wait between 1 and 24 hours' : true;
    },
    run: (_s, p) => ({ ok: true, msg: p?.until !== undefined ? 'You wait.' : 'An hour passes.' }),
  });
  registerActionOptions<{ hours?: number; until?: number }>('spatial_wait', () => [
    { label: 'Wait an hour', params: { hours: 1 } },
    { label: 'Wait until morning (06:00)', params: { until: 6 } },
    { label: 'Wait until evening (18:00)', params: { until: 18 } },
  ]);
}
