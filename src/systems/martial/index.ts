/**
 * Agent C — Martial arts & Martial Level (§6). See NOTES.md for the public API.
 */
import { z } from 'zod';
import { installOptions } from './options';
import {
  REG, registerAction, registerCheckProvider, registerCondition, registerDeckProvider, registerEffect, registerModProvider,
  registerPostAction, registerRunStart, registerSeasonHook,
} from '../../core/registry';
import { find } from '../../core/db';
import { applyEffects } from '../../core/effects';
import { evalCond, inRange } from '../../core/conditions';
import { chance } from '../../core/rng';
import { log, type RunState } from '../../core/state';
import { resMax } from '../../core/mods';
import { addRel } from '../../core/relations';
import { registerCapability } from '../../core/capabilities';
import { registerCombatProvider, type CombatOption } from '../../core/combat';
import type { Modifier, Cond } from '../../data/schemas';
import {
  DISHONOR_COST, FOCUS_MAX, PER_LEVEL, TRACK, bestStyle, bestStyleRank, honorRefusal, isMartialCharacter, isReady, knownTechniques,
  knowsStyle, level, martialBonus, ms, styleRank, techniquePower, techniqueTags, dishonored, hasTrack, styleKey,
  type TechniqueDef,
} from './state';
import {
  TRIALS, ensureTrack, ensureVigor, gainMartial, gainStyle, learnStyle, resolveTrial, rollTrial, sync, trialTarget,
  trialCostText, trialOdds, clearVigorSickness, type TrialKind,
} from './logic';

declare module '../../data/schemas' {
  interface EffectOps {
    /** C: apply a breakthrough-trial result from an event (result = the check tier) */
    martialBreakthrough: { result: 'crit' | 'success' | 'partial' | 'fail'; kind?: 'duel' | 'dungeon' | 'vision' };
    /** C: heal crippling and/or end Vigor sickness (healers, shrines, rare elixirs) */
    martialMend: { crippling?: boolean; vigor?: boolean };
  }
  interface CondLeaves {
    technique: string;            // C: technique known (style learned at the technique's rank)
    techniqueTag: string;         // C: any known technique has this out-of-combat utility tag
    martialTrialReady: boolean;   // C: a Martial breakthrough trial awaits (true) / does not (false)
  }
}

export * from './state';
export { gainMartial, gainStyle, learnStyle, resolveTrial, trialOdds, trialTarget, TRIALS } from './logic';

const O = 'martial';
const range = z.object({ min: z.number().optional(), max: z.number().optional() }).strict();
const TIER = z.enum(['crit', 'success', 'partial', 'fail']);
const KIND = z.enum(['duel', 'dungeon', 'vision']);

/** Friend+ etc. through Agent H's relTier when installed; otherwise a raw relationship value. */
function relAtLeast(s: RunState, npc: string, tier: string, fallbackMin: number): boolean {
  if (REG.conditions.has('relTier')) return evalCond(s, { relTier: { npc, min: tier } } as Cond);
  return (s.relations[npc]?.value ?? 0) >= fallbackMin;
}
const npcHere = (s: RunState, id: string | undefined) => {
  const n = id ? s.npcs[id] : undefined;
  return n && n.alive && n.location === s.location ? n : undefined;
};
const res = (s: RunState, id: string) => s.res[id]?.cur ?? 0;
function spend(s: RunState, id: string, n: number) { const r = s.res[id]; if (r) r.cur = Math.max(0, r.cur - n); }
function styleParam(s: RunState, p?: { style?: string }) { return p?.style && knowsStyle(s, p.style) ? p.style : bestStyle(s); }

const KIND_MAP: Record<string, CombatOption['kind']> = {
  damage: 'attack', drain: 'attack', dot: 'attack', heal: 'heal', shield: 'defend', control: 'control',
  summon: 'summon', buff: 'buff', debuff: 'debuff', utility: 'utility',
};
export function techniqueCost(t: TechniqueDef) {
  const cost: CombatOption['cost'] = [{ op: 'res', id: 'vigor', amount: -t.vigor }];
  if (t.dishonorable && find('meter', 'honor')) cost.push({ op: 'meter', id: 'honor', amount: -DISHONOR_COST });
  return cost;
}
/** Mark the hero as having used a dishonorable technique: honorable teachers and styles close (flag martial_dishonored). */
export function markDishonor(s: RunState) {
  const st = ms(s);
  st.dishonorUses++;
  if (!s.flags.martial_dishonored) log(s, 'Word spreads of how you fight. Honorable masters will no longer teach you.', 'bad');
  s.flags.martial_dishonored = true;
}

export function install() {
  installOptions();
  // ------------------------------------------------------------------ effects
  registerEffect('martialXp', (s, e, c) => { gainMartial(s, e.amount, e.source ?? 'event', c.scale, c); },
    { owner: O, schema: z.object({ op: z.literal('martialXp'), amount: z.number(), source: z.string().optional() }).strict() });
  registerEffect('learnStyle', (s, e, c) => { learnStyle(s, e.style, c); },
    { owner: O, schema: z.object({ op: z.literal('learnStyle'), style: z.string() }).strict() });
  registerEffect('styleXp', (s, e, c) => {
    const id = e.style === '*' ? bestStyle(s) : e.style;
    if (id) gainStyle(s, id, e.amount, e.source ?? 'event', c.scale, c);
  }, { owner: O, schema: z.object({ op: z.literal('styleXp'), style: z.string(), amount: z.number(), source: z.string().optional() }).strict() });
  registerEffect('martialBreakthrough', (s, e, c) => { resolveTrial(s, e.result, e.kind, c); },
    { owner: O, schema: z.object({ op: z.literal('martialBreakthrough'), result: TIER, kind: KIND.optional() }).strict() });
  registerEffect('martialMend', (s, e, c) => {
    const st = ms(s);
    if (e.crippling !== false && st.crippled) { st.crippled = 0; const i = s.injuries.indexOf('crippled'); if (i >= 0) s.injuries.splice(i, 1); c.notes.push('Crippling healed'); }
    if (e.vigor !== false && st.vigorSick) { clearVigorSickness(s); c.notes.push('Vigor restored'); }
  }, { owner: O, schema: z.object({ op: z.literal('martialMend'), crippling: z.boolean().optional(), vigor: z.boolean().optional() }).strict() });

  // ------------------------------------------------------------------ conditions
  registerCondition('martialLevel', (s, a) => inRange(level(s), a), { owner: O, schema: range });
  registerCondition('style', (s, a) => {
    const need = a.rank ?? 1;
    return a.id === '*' ? ms(s).styles.some(id => styleRank(s, id) >= need) : knowsStyle(s, a.id) && styleRank(s, a.id) >= need;
  }, { owner: O, schema: z.object({ id: z.string(), rank: z.number().optional() }).strict() });
  registerCondition('technique', (s, a: string) => knownTechniques(s).some(t => t.id === a), { owner: O, schema: z.string() });
  registerCondition('techniqueTag', (s, a: string) => techniqueTags(s).includes(a), { owner: O, schema: z.string() });
  registerCondition('martialTrialReady', (s, a: boolean) => isReady(s) === a, { owner: O, schema: z.boolean() });

  // ------------------------------------------------------------------ checks
  registerCheckProvider('martial', s => (hasTrack(s) ? martialBonus(s) : null));
  registerCheckProvider('style', (s, src: { style: string }) => {
    const id = src.style === '*' ? bestStyle(s) : src.style;
    return id && knowsStyle(s, id) ? styleRank(s, id) * 2 : null;
  });

  // ------------------------------------------------------------------ capabilities (§17)
  registerCapability('martialLevel', (s, cap: { martialLevel: number }) =>
    level(s) >= cap.martialLevel && level(s) > 0 ? [{ id: 'martial', label: `Martial Level ${level(s)}`, system: O, bonus: level(s) - cap.martialLevel }] : []);
  registerCapability('style', (s, cap: { style: string; rank: number }) => ms(s).styles
    .filter(id => (cap.style === '*' || cap.style === id) && styleRank(s, id) >= cap.rank)
    .map(id => ({ id: `style:${id}`, label: `${find('martialStyle', id)?.name ?? id} (rank ${styleRank(s, id)})`, system: O, bonus: styleRank(s, id) - cap.rank })));
  registerCapability('weaponType', (s, cap: { weaponType: string; martialLevel?: number }) => {
    if (cap.martialLevel !== undefined && level(s) < cap.martialLevel) return [];
    return ms(s).styles.filter(id => find('martialStyle', id)?.weapon === cap.weaponType)
      .map(id => ({ id: `style:${id}`, label: `${find('martialStyle', id)!.name} (${cap.weaponType})`, system: O, bonus: styleRank(s, id) + Math.max(0, level(s) - (cap.martialLevel ?? 0)) }));
  });
  // not in the Capability union yet (schema request in NOTES): out-of-combat technique utilities
  registerCapability('techniqueTag', (s, cap: { techniqueTag: string }) => knownTechniques(s)
    .filter(t => t.utility?.tag === cap.techniqueTag)
    .map(t => ({ id: `tech:${t.id}`, label: t.name, system: O, bonus: styleRank(s, t.style) })));

  // ------------------------------------------------------------------ modifiers: per-level gains, sickness, crippling, affinity
  registerModProvider('martial', s => {
    const lv = level(s);
    const st = s.sys.martial ? ms(s) : undefined;
    const out: Modifier[] = [];
    if (lv > 0) {
      out.push({ target: 'res:health:max', add: PER_LEVEL.health * lv }, { target: 'res:stamina:max', add: PER_LEVEL.stamina * lv },
        { target: 'res:vigor:max', add: PER_LEVEL.vigor * lv }, { target: 'lifespan:bonus', add: PER_LEVEL.lifespanYears * lv });
    }
    if (st?.vigorSick && s.clock.turn < st.vigorSick.until) out.push({ target: 'res:vigor:max', add: -st.vigorSick.amount });
    if (st?.crippled && !find('injury', 'crippled')) out.push({ target: 'attr:agility', add: -2 * st.crippled }, { target: 'attr:might', add: -1 * st.crippled });
    if (isMartialCharacter(s)) out.push({ target: 'weapon:affinity', add: 1 });
    return out;
  });

  // ------------------------------------------------------------------ combat
  registerCombatProvider({
    id: O,
    stats: s => {
      const lv = level(s); if (lv <= 0 && !ms(s).styles.length) return {};
      const best = find('martialStyle', bestStyle(s)); const r = bestStyleRank(s);
      const k = ms(s).crippled ? 0.8 : 1;
      return {
        hp: Math.round(4 * lv * k), atk: Math.round((2 * lv + r + (best?.focus === 'aggression' || best?.focus === 'power' ? r : 0)) * k),
        def: Math.round((lv + (best?.focus === 'defense' || best?.focus === 'counter' ? r : 0)) * k),
        spd: Math.round((Math.floor(lv / 2) + (best?.focus === 'speed' ? r : 0)) * k),
      };
    },
    options: (s, c) => knownTechniques(s).filter(t => c.all || res(s, 'vigor') >= t.vigor).map(t => {
      const style = find('martialStyle', t.style);
      const tags = ['martial', `style:${t.style}`];
      if (style) tags.push(style.weapon, style.focus);
      if (t.dishonorable) tags.push('dishonorable');
      if (t.utility) tags.push(t.utility.tag);
      return {
        id: `tech:${t.id}`, name: t.name, system: O, desc: t.desc, power: techniquePower(s, t), tags, cost: techniqueCost(t),
        kind: t.utility?.tag === 'outrun' && t.kind === 'utility' ? 'flee' : KIND_MAP[t.kind] ?? 'attack',
      };
    }),
    onUse: (s, optionId, ctx, nth) => {
      const t = find('technique', optionId.replace(/^tech:/, ''));
      if (!t) return;
      if (t.dishonorable) markDishonor(s);
      if ((nth ?? 1) === 1) gainStyle(s, t.style, 4, 'technique', 1, ctx);
    },
    practise: (s, craft, ctx) => {
      const style = bestStyle(s);
      if (craft.discipline === 'martial' && style) gainStyle(s, style, 4, 'technique', 1, ctx);
    },
    after: (s, r, ctx) => {
      const arena = r.context === 'arena';
      const amt = r.won ? (arena ? 35 : 30) : r.fled ? 5 : 12;
      gainMartial(s, amt, arena ? 'arena' : 'combat', 1, ctx);
      const used = [...new Set(r.usedOptions.filter(o => o.startsWith('tech:')).map(o => find('technique', o.slice(5))?.style).filter(Boolean))] as string[];
      const styles = used.length ? used : bestStyle(s) ? [bestStyle(s)!] : [];
      for (const id of styles) gainStyle(s, id, r.won ? 15 : 6, arena ? 'arena' : 'combat', 1, ctx);
    },
  });

  // ------------------------------------------------------------------ deck keys
  registerDeckProvider(s => {
    const lv = level(s); const out: string[] = [];
    if (lv >= 1) out.push('martial');
    if (isReady(s)) out.push('martial_trial');
    if (lv >= 10) out.push('martial_saint');
    return out;
  });

  // ------------------------------------------------------------------ lifecycle
  registerRunStart('martial:start', 500, s => {
    const cls = find('class', s.hero.class);
    if (cls?.powerSystem === 'martial' || cls?.secondary.includes('martial')) {
      const t = ensureTrack(s);
      if (t.rank < 1) t.rank = 1;
      ensureVigor(s);
      ms(s).seenLevel = t.rank;
      for (const id of ['health', 'stamina', 'vigor']) { const r = s.res[id]; if (r) r.cur = resMax(s, id); }
    }
    sync(s);
  });
  registerPostAction('martial:sync', s => { if (s.sys.martial || hasTrack(s)) sync(s); });
  registerSeasonHook('martial:season', 520, s => {
    if (!s.sys.martial && !hasTrack(s)) return;
    const st = ms(s);
    st.focus = Math.max(0, st.focus - 1);
    if (st.vigorSick && s.clock.turn >= st.vigorSick.until) { delete st.vigorSick; log(s, 'Your Vigor returns in full.', 'good'); }
    const v = s.res.vigor; if (v) v.cur = Math.min(v.cur, resMax(s, 'vigor'));
    sync(s);
  });

  // ------------------------------------------------------------------ actions
  registerAction<{ style?: string }>({
    id: 'martial_drill', name: 'Drill forms', category: 'martial', slots: 1, fatigueKey: 'martial:drill',
    desc: 'Practice alone. Small, steady martial XP; costs stamina.',
    available: s => (res(s, 'stamina') < 8 ? 'Too tired to drill' : true),
    run: (s, p, ctx) => {
      spend(s, 'stamina', 8);
      gainMartial(s, 15, 'drill', ctx.scale, ctx);
      const st = styleParam(s, p); if (st) gainStyle(s, st, 10, 'drill', ctx.scale, ctx);
      return { ok: true, msg: 'You drill your forms until your arms ache.' };
    },
  });

  registerAction<{ npc?: string; style?: string }>({
    id: 'martial_spar', name: 'Spar', category: 'martial', slots: 1, fatigueKey: 'martial:spar',
    desc: 'Spar with a Friend (or at a training hall). Medium XP; bruises happen.',
    available: (s, p) => {
      if (res(s, 'stamina') < 12) return 'Too tired to spar';
      if (p?.npc) {
        if (!npcHere(s, p.npc)) return 'They are not here';
        if (!relAtLeast(s, p.npc, 'friend', 20)) return 'Only a Friend will spar with you';
        return true;
      }
      if (evalCond(s, { service: 'training_hall' }) || s.flags.martial_hall_access) return true;
      return 'Need a Friend to spar with, or a training hall';
    },
    run: (s, p, ctx) => {
      spend(s, 'stamina', 12);
      const partner = p?.npc ? s.npcs[p.npc] : undefined;
      const skill = partner ? partner.skills.martial ?? 0 : 3;
      const amt = 20 + 4 * Math.max(0, Math.min(5, skill - level(s)));
      gainMartial(s, amt, 'spar', ctx.scale, ctx);
      const st = styleParam(s, p); if (st) gainStyle(s, st, 14, 'spar', ctx.scale, ctx);
      if (partner) applyEffects(s, [{ op: 'rel', npc: partner.id, amount: 1 }], ctx);
      if (chance(s, 0.15)) { spend(s, 'health', 4); ctx.notes.push('-4 health (bruised)'); }
      return { ok: true, msg: partner ? `You spar with ${partner.name}.` : 'You spar in the training hall.' };
    },
  });

  const masterFee = (s: RunState) => 25 + 10 * level(s);
  registerAction<{ npc: string; style?: string }>({
    id: 'martial_master', name: 'Train with a master', category: 'martial', slots: 2, fatigueKey: 'martial:master',
    desc: 'High XP. Costs gold and goodwill; honorable masters demand Honor.',
    available: (s, p) => {
      const n = npcHere(s, p?.npc);
      if (!n) return 'Choose a master who is here';
      if ((n.skills.martial ?? 0) <= level(s)) return 'They have nothing left to teach you';
      if (!relAtLeast(s, n.id, 'acquaintance', 6)) return 'They do not know you well enough';
      if (n.honor >= 30) { const why = honorRefusal(s, Math.min(60, n.honor - 20)); if (why) return why; }
      if (s.gold < masterFee(s)) return `Fee: ${masterFee(s)} gold`;
      return true;
    },
    run: (s, p, ctx) => {
      const n = s.npcs[p.npc];
      const fee = masterFee(s);
      s.gold -= fee; ctx.notes.push(`-${fee} gold`);
      addRel(s, n.id, -2); ctx.notes.push(`${n.name}: -2`);
      gainMartial(s, 50, 'master', ctx.scale, ctx);
      // styles this master knows: skills["style:<id>"] = rank
      const taught = Object.entries(n.skills).filter(([k]) => k.startsWith('style:')).map(([k, r]) => [k.slice(6), r] as const);
      const want = p.style ? taught.find(([id]) => id === p.style) : taught.find(([id, r]) => knowsStyle(s, id) && r > styleRank(s, id)) ?? taught[0];
      if (want) {
        const [id, r] = want;
        if (!knowsStyle(s, id)) {
          if (relAtLeast(s, n.id, 'confidant', 61)) learnStyle(s, id, ctx);
          else ctx.notes.push(`${n.name} will teach ${find('martialStyle', id)?.name ?? id} only to a Confidant.`);
        } else if (r > styleRank(s, id)) gainStyle(s, id, 35, 'master', ctx.scale, ctx);
      } else { const st = styleParam(s, p); if (st) gainStyle(s, st, 15, 'master', ctx.scale, ctx); }
      return { ok: true, msg: `${n.name} drives you hard.` };
    },
  });

  registerAction<{ style?: string }>({
    id: 'martial_season', name: 'Season of training', category: 'martial', slots: 4, fatigueKey: 'martial:season',
    desc: 'Spend the whole season training. Solid XP, costs board and stamina.',
    available: s => (s.clock.slot !== 0 ? 'Begin at the start of a season' : s.gold < 10 ? 'Need 10 gold for board' : res(s, 'stamina') < 20 ? 'Too tired' : true),
    run: (s, p, ctx) => {
      s.gold -= 10; spend(s, 'stamina', 20); ctx.notes.push('-10 gold');
      gainMartial(s, 60, 'training', ctx.scale, ctx);
      const st = styleParam(s, p); if (st) gainStyle(s, st, 40, 'training', ctx.scale, ctx);
      const m = ms(s); m.focus = Math.min(FOCUS_MAX, m.focus + 1);
      return { ok: true, msg: 'A season of sweat and repetition.' };
    },
  });

  registerAction({
    id: 'martial_meditate', name: 'Meditate', category: 'martial', slots: 1, fatigueKey: 'martial:meditate',
    desc: 'Restore Vigor and gather focus for a breakthrough.',
    available: s => (level(s) < 1 ? 'hidden' : true),
    run: (s, _p, ctx) => {
      ensureVigor(s);
      const v = s.res.vigor!;
      const gain = Math.round(resMax(s, 'vigor') * 0.3 * ctx.scale);
      v.cur = Math.min(resMax(s, 'vigor'), v.cur + gain);
      if (gain) ctx.notes.push(`+${gain} vigor`);
      const m = ms(s); const f = Math.min(FOCUS_MAX, m.focus + (ctx.scale >= 0.5 ? 2 : 1)); if (f > m.focus) ctx.notes.push(`Focus ${f}`); m.focus = f;
      gainMartial(s, 6, 'meditate', ctx.scale, ctx);
      return { ok: true, msg: 'You sit with your breath until the noise falls away.' };
    },
  });

  registerAction<{ kind: TrialKind }>({
    id: 'martial_trial', name: 'Breakthrough trial', category: 'martial', fatigueKey: 'martial:trial',
    slots: (s, p) => TRIALS[p?.kind ?? 'duel']?.slots ?? 1,
    desc: 'Attempt the trial that opens the next Martial Level.',
    available: (s, p) => {
      if (!isReady(s)) return 'hidden';
      const kind = p?.kind;
      if (!kind || !TRIALS[kind]) return 'Choose a trial: duel, dungeon or vision';
      if (ms(s).lastTrial === s.clock.turn) return 'You need a season to recover before another trial';
      const t = trialTarget(s);
      if (kind === 'duel' && s.gold < 10 * t) return `A master's purse: ${10 * t} gold`;
      if (kind === 'dungeon' && evalCond(s, { res: { id: 'health', pct: true, min: 50 } }) === false) return 'Too wounded to go alone';
      if (kind === 'vision' && res(s, 'sanity') <= t) return 'Your mind could not survive the vision';
      return true;
    },
    run: (s, p, ctx) => {
      const t = trialTarget(s);
      if (p.kind === 'duel') { s.gold -= 10 * t; ctx.notes.push(`-${10 * t} gold`); }
      if (p.kind === 'dungeon') spend(s, 'health', 2 * t);
      if (p.kind === 'vision') spend(s, 'sanity', t);
      const tier = rollTrial(s, p.kind, ctx);
      return { ok: true, msg: tier === 'success' || tier === 'crit' ? `You break through to Martial Level ${t}!` : 'The breakthrough eludes you.' };
    },
  });

  registerAction<{ item: string }>({
    id: 'martial_manual', name: 'Study a martial manual', category: 'martial', slots: 1,
    fatigueKey: (_s, p) => `martial:manual:${p?.item}`,
    desc: 'Read a manual once: martial XP, and it may teach or deepen a style.',
    available: (s, p) => {
      const manuals = s.inventory.filter(i => i.qty > 0 && find('item', i.id)?.tags.includes('martial_manual'));
      if (!manuals.length) return 'hidden';
      if (!p?.item) return 'Choose a manual';
      if (!manuals.some(i => i.id === p.item)) return 'You do not have that manual';
      if (ms(s).manuals.includes(p.item)) return 'You have already absorbed it';
      return true;
    },
    run: (s, p, ctx) => {
      const it = find('item', p.item)!;
      ms(s).manuals.push(p.item);
      gainMartial(s, 40, 'manual', 1, ctx);
      for (const tag of it.tags.filter(t => t.startsWith('style:'))) {
        const id = tag.slice(6);
        if (!knowsStyle(s, id)) learnStyle(s, id, ctx);
        else gainStyle(s, id, 40, 'manual', 1, ctx);
      }
      return { ok: true, msg: `You study ${it.name}.` };
    },
  });

  registerAction({
    id: 'martial_saint', name: 'Walk the Saint\'s Road', category: 'martial', slots: 1,
    desc: 'At Martial Level 10, with a style mastered, lay down your blade as a Saint. Ends the run in victory.',
    available: s => (level(s) < 10 ? 'hidden' : bestStyleRank(s) < 5 ? 'Master a style first' : true),
    run: (s, _p, ctx) => {
      const w = find('martialStyle', bestStyle(s))?.weapon;
      const title = !w || w === 'sword' || w === 'greatsword' ? 'Sword Saint' : 'Weapon Saint';
      applyEffects(s, [{ op: 'win', path: 'sword_saint', text: `${s.hero.name} is acclaimed ${title}. No blade under heaven stands higher.` }], ctx);
      return { ok: true, msg: title };
    },
  });
}

