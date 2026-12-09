/** Social system (§13 relationships, §14 apprentices & lineage). Agent H. */
import { z } from 'zod';
import {
  registerEffect, registerCondition, registerRunStart, registerSeasonHook, registerMeterHook, registerDeckProvider, registerPostAction,
  registerOddsRevealer, registerModProvider, registerCapability, registerCombatProvider, setNpcResolver, find, relation, chance,
  type Ctx, type RunState, type CombatAlly,
} from '../../core';
import { RELATION_TIERS, type Modifier } from '../../data/schemas';
import { soc } from './state';
import { populate, resolveSelector, generateNpc, meet, pruneTransient, instantiateDef } from './npcs';
import { atTier, tierOf, tierSteps, meetsTier } from './tiers';
import { onMeter, decay, betrayalRoll, betray, debtsAndCompanions, hostileDecks, hostiles } from './bonds';
import { takeApprentice, directApprentices, upkeep, lineageSeason, checkLineageWin, HERO, killMember } from './lineage';
import { installActions, withYou, bestSkill } from './actions';
import { installOptions } from './options';

const O = 'social';
const npcOf = (id: string | undefined, ctx: Ctx) => (id === '$npc' ? ctx.npc : id);
/** Meters NPCs can value (NPC.values / "-<meter>"). */
export const VALUED_METERS = ['fame', 'honor', 'prestige', 'infamy', 'morality', 'piety', 'social_class', 'noble_rank', 'reputation', 'guild_rank'];
const tierZ = z.enum(RELATION_TIERS);

/** Stats for a companion from their skills (§13 Close Friend+). Sworn Allies fight to the death (+25%). */
export function companionStats(s: RunState, id: string) {
  const n = s.npcs[id];
  const martial = n.skills.martial ?? 0;
  const best = Math.max(0, ...Object.entries(n.skills).filter(([k]) => k === 'martial' || k.startsWith('school:') || k.startsWith('style:')).map(([, v]) => v));
  const sworn = meetsTier(tierOf(s, id), 'sworn_ally') ? 1.25 : 1;
  return {
    hp: Math.round((25 + 6 * martial + 3 * best) * sworn), atk: Math.round((3 + 2 * best + martial) * sworn),
    def: Math.round((2 + martial + Math.floor(best / 2)) * sworn), spd: 3 + Math.floor(best / 2),
  };
}

export function install() {
  // ------------------------------------------------------------ effects
  registerEffect('meetNpc', (s, e, c) => {
    let id = npcOf(e.npc, c);
    if (id && !s.npcs[id]) { const d = find('npc', id); if (d) instantiateDef(s, d); }
    if (!id || !s.npcs[id]) id = generateNpc(s, { role: e.role, location: s.location }).id;
    if (!s.npcs[id].alive) return;
    meet(s, id);
    if (!c.npc) c.npc = id;
    c.notes.push(`Met ${s.npcs[id].name}`);
  }, { owner: O, schema: z.object({ op: z.literal('meetNpc'), npc: z.string().optional(), role: z.string().optional() }).strict() });
  registerEffect('apprentice', (s, e, c) => {
    const id = npcOf(e.npc, c);
    const n = takeApprentice(s, id);
    c.notes.push(n ? `${n.name} becomes your apprentice` : 'No room for an apprentice');
  }, { owner: O, schema: z.object({ op: z.literal('apprentice'), npc: z.string().optional() }).strict() });
  registerEffect('betray', (s, e, c) => { const id = npcOf(e.npc, c); if (id) betray(s, id, c.notes); },
    { owner: O, schema: z.object({ op: z.literal('betray'), npc: z.string() }).strict() });

  // ------------------------------------------------------------ conditions
  registerCondition('relTier', (s, a, c) => {
    if (a.npc) { const id = npcOf(a.npc, c); return !!id && atTier(s, id, a.min); }
    return Object.values(s.npcs).some(n => n.alive && (!a.role || n.role === a.role) && atTier(s, n.id, a.min));
  }, { owner: O, schema: z.object({ npc: z.string().optional(), role: z.string().optional(), min: tierZ }).strict() });
  registerCondition('apprentices', (s, a) => directApprentices(s).length >= (a.min ?? 1),
    { owner: O, schema: z.object({ min: z.number().optional() }).strict() });

  // ------------------------------------------------------------ world hooks
  registerRunStart('social:populate', 500, populate);
  setNpcResolver(resolveSelector);
  // '*' hooks don't receive the meter id, so hook each meter an NPC may value
  for (const m of VALUED_METERS) registerMeterHook(m, (s, prev, next, key) => onMeter(s, m, prev, next, key));
  registerSeasonHook('social:upkeep', 520, s => { upkeep(s); debtsAndCompanions(s); });
  registerSeasonHook('social:lineage', 540, lineageSeason);
  registerSeasonHook('social:decay', 600, decay);
  registerSeasonHook('social:betrayal', 620, betrayalRoll);
  registerSeasonHook('social:hostiles', 640, hostiles);
  registerSeasonHook('social:prune', 660, pruneTransient);
  registerDeckProvider(hostileDecks);
  registerPostAction('social:follow', s => {
    const st = soc(s);
    for (const id of st.companions) if (s.npcs[id]) s.npcs[id].location = s.location;
    for (const n of directApprentices(s)) if (!st.appr[n.id].placement) n.location = s.location;
    checkLineageWin(s);
  });

  // ------------------------------------------------------------ capabilities, combat, odds, prices
  registerCapability('ally', (s, cap: { ally: { role?: string; minTier?: string } }) => {
    const min = cap.ally.minTier ?? 'friend';
    return Object.values(s.npcs)
      .filter(n => n.alive && (!cap.ally.role || n.role === cap.ally.role) && atTier(s, n.id, min) && tierSteps(s, n.id) >= 0)
      .map(n => ({ id: `ally:${n.id}`, label: `${n.name} (${n.role})`, system: O, bonus: Math.floor((bestSkill(s, n.id)?.[1] ?? 0) / 2) + tierSteps(s, n.id) }));
  });
  registerCombatProvider({
    id: O,
    allies: s => soc(s).companions.filter(id => s.npcs[id]?.alive).map((id): CombatAlly => ({
      id: `npc:${id}`, name: s.npcs[id].name, kind: 'companion', system: O, stats: companionStats(s, id),
      abilities: meetsTier(tierOf(s, id), 'sworn_ally') ? ['fights_to_death'] : [],
    })),
    after: (s, r) => {
      for (const a of r.alliesDown) {
        if (!a.startsWith('npc:')) continue;
        const id = a.slice(4); const n = s.npcs[id]; if (!n?.alive) continue;
        const sworn = meetsTier(tierOf(s, id), 'sworn_ally');
        if (r.deadly && chance(s, sworn ? 0.5 : 0.25)) killMember(s, n, `${n.name} fell fighting beside you.`);
        else { const rel = relation(s, id); rel.loyalty = Math.max(0, rel.loyalty - (r.won ? 0 : 5)); }
      }
      for (const id of soc(s).companions) if (r.won && s.npcs[id]?.alive) { const rel = relation(s, id); rel.value = Math.min(100, rel.value + 2); rel.lastTurn = s.clock.turn; }
    },
  });
  // "a friend in the fighter's camp" / a learned companion shows exact odds
  registerOddsRevealer((s, check) => {
    const st = soc(s);
    if (st.companions.some(id => ['scholar', 'seer'].includes(s.npcs[id]?.role) && atTier(s, id, 'close_friend'))) return 'exact';
    if (check.label?.startsWith('arena') && Object.values(s.npcs).some(n => n.alive && n.role === 'gladiator' && atTier(s, n.id, 'friend'))) return 'exact';
    return null;
  });
  registerModProvider(O, s => {
    const merchants = Object.values(s.npcs).filter(n => n.alive && n.location === s.location && ['merchant', 'smith', 'alchemist'].includes(n.role) && atTier(s, n.id, 'acquaintance'));
    if (!merchants.length) return [];
    const best = Math.max(...merchants.map(n => tierSteps(s, n.id)));
    const mods: Modifier[] = [{ target: 'price:buy', mul: 1 - 0.03 * (best + 1) }, { target: 'price:sell', mul: 1 + 0.03 * (best + 1) }];
    return mods;
  });

  installActions();
  installOptions();
  void withYou; void HERO;
}
