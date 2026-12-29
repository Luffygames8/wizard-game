/** Forging (§8.2): the forge property, basic work, Unique projects, orders, selling, masterpieces, Legendary reforging. */
import { rollPro, } from '../../core';
import { hasWork, useWork } from '../../core/mastery';
import { find } from '../../core/db';
import { registerAction, registerSeasonHook, REG } from '../../core/registry';
import { log, bump, type RunState } from '../../core/state';
import { evalCond } from '../../core/conditions';
import { applyEffects } from '../../core/effects';
import { modded } from '../../core/mods';
import { addMeter } from '../../core/meters';
import { gainXp, breakthrough, track, withoutProof } from '../../core/progress';
import { isOpeningLife } from '../../core/opening';
import { deed } from '../../core/deeds';
import { rollCheck } from '../../core/checks';
import {
  st, SYS as SYS_KEY, TRACK, gradeIdx, smithRank, ensureTrack, forgeLevel, setForgeLevel, syncForge, atForge, isBlacksmith, hasHeat, spendHeat,
  matQty, addMat, gearById, addGear, makeGear, rollAbilities, catalystTags, forgeCheck, uniqueFromTier, removeGear, RANK_NAMES, knowsBlueprint, learnBlueprint, benchHere,
  type GearInst, type GearKind,
} from './state';

/** Forge levels (flag "forge"). Materials need material.forgeLevel ≤ this. */
export const FORGE_LEVELS = [
  { name: 'No forge', cost: 0, rank: 0 },
  { name: 'Forge', cost: 250, rank: 0 },
  { name: 'Bellows & Hearth', cost: 200, rank: 1 },
  { name: 'Blast Furnace', cost: 400, rank: 2 },
  { name: 'Runic Anvil', cost: 700, rank: 3 },
  { name: 'Beast-fire Hearth', cost: 1000, rank: 4 },
  { name: 'Star Crucible', cost: 1600, rank: 5 },
  { name: 'Void Furnace', cost: 2500, rank: 6 },
];
export const forgeUpkeep = (s: RunState) => Math.round(modded(s, 'upkeep:forge', modded(s, 'upkeep', 4 * forgeLevel(s))));
const MAT_QTY: Record<string, number> = { weapon: 2, armor: 3, tool: 1 };
export const SELL_RATE = 0.4;
export const GLUT_STEP = 0.7;
export const GLUT_DECAY = 0.5;
export const BUY_STOCK = 6;

const xp = (s: RunState, amount: number, source: string, scale = 1) => { ensureTrack(s); return gainXp(s, TRACK, amount, source, scale); };
const service = (s: RunState, id: string) => evalCond(s, { service: id });

/** Why the forge can't be used right now (or true). */
export function forgeReady(s: RunState): true | string {
  syncForge(s);
  if (forgeLevel(s) <= 0) return 'You have no forge';
  if (!atForge(s)) return `Your forge is in ${find('location', st(s).forge.location)?.name ?? 'another town'}`;
  if (st(s).forge.cold) return 'Your forge is cold: upkeep unpaid';
  return true;
}
/**
 * Where common and fine work and orders can be done: the hero's own lit forge here, or (S15.1) a hired bench, which works like a plain forge.
 * Unique, masterful reworking and upgrades still need a forge of one's own.
 */
export function workplace(s: RunState): { level: number; hired: boolean } | string {
  const own = forgeReady(s);
  if (own === true) return { level: forgeLevel(s), hired: false };
  return benchHere(s) ? { level: 1, hired: true } : own;
}
/** Shared material gate (rank and forge level). */
function materialOk(s: RunState, id: string | undefined, qty: number, level = forgeLevel(s)): true | string {
  const mat = find('material', id);
  if (!mat) return 'Choose a material';
  if (matQty(s, mat.id) < qty) return `Needs ${qty} ${mat.name}`;
  if (mat.minRank > smithRank(s)) return `${mat.name} needs ${RANK_NAMES[mat.minRank] ?? `rank ${mat.minRank}`} rank`;
  if (mat.forgeLevel > level) return `${mat.name} needs a better forge (${FORGE_LEVELS[mat.forgeLevel]?.name ?? mat.forgeLevel})`;
  return true;
}
function baseTemplate(id: string | undefined, kind: string) {
  const t = kind === 'weapon' ? find('weapon', id) : kind === 'armor' ? find('armor', id) : undefined;
  if (!t) return undefined;
  if (gradeIdx(t.grade) > gradeIdx('masterwork') || ('ancient' in t && t.ancient)) return undefined;
  return t;
}
/** Make a weapon Legendary (shared with NPC reforging). */
export function makeLegendary(s: RunState, g: GearInst, by: string) {
  g.grade = 'legendary';
  g.power = Math.round(g.power * 1.5);
  g.value = Math.round(g.value * 3);
  g.abilities.push(...rollAbilities(s, 1, [], { legendary: true, exclude: g.abilities }));
  g.reforgedBy = by; g.dormant = false;
  if (g.quality === 'flawed') g.quality = 'normal';
  bump(s, 'legendary_weapons');
}

export function installForge() {
  // ------------------------------------------------------------------ forge property
  registerAction({
    id: 'smith_upgrade_forge', name: 'Build / upgrade forge', category: 'smithing', slots: 4,
    desc: 'A season of building. Better forges handle higher materials but cost more upkeep.',
    available: s => {
      const lvl = forgeLevel(s), next = FORGE_LEVELS[lvl + 1];
      if (!next) return 'hidden';
      if (lvl === 0 && !['city', 'town'].includes(find('location', s.location)?.kind ?? '')) return 'Build a forge in a town or city';
      if (lvl > 0 && !atForge(s)) return 'Upgrade at your forge';
      if (smithRank(s) < next.rank) return `Needs ${RANK_NAMES[next.rank]} rank`;
      if (lvl + 1 === 5 && !s.flags.beast_fire && !(REG.conditions.has('beast') && evalCond(s, { beast: { element: 'fire' } }))) return 'Needs a fire beast (or beast-fire) to light';
      if (s.gold < next.cost) return `Costs ${next.cost} gold`;
      return true;
    },
    run: (s) => {
      const lvl = forgeLevel(s) + 1, next = FORGE_LEVELS[lvl];
      applyEffects(s, [{ op: 'gold', amount: -next.cost }]);
      if (lvl === 1) st(s).forge.location = s.location;
      setForgeLevel(s, lvl);
      st(s).forge.cold = false; st(s).forge.unpaid = 0;
      log(s, `Your forge is now a ${next.name}.`, 'good');
      return { ok: true, msg: `${next.name} built.` };
    },
  });
  registerAction({
    id: 'smith_relocate_forge', name: 'Move your forge here', category: 'smithing', slots: 4,
    desc: 'Haul anvil and tools to this town.',
    available: s => {
      if (forgeLevel(s) <= 0) return 'hidden';
      if (atForge(s)) return 'Your forge is already here';
      if (!['city', 'town'].includes(find('location', s.location)?.kind ?? '')) return 'Only in a town or city';
      return s.gold >= 100 * forgeLevel(s) ? true : `Costs ${100 * forgeLevel(s)} gold`;
    },
    run: s => { applyEffects(s, [{ op: 'gold', amount: -100 * forgeLevel(s) }]); st(s).forge.location = s.location; return { ok: true, msg: 'The forge is relit in a new town.' }; },
  });

  // ------------------------------------------------------------------ S15.1: ways in without a forge of one's own (opening-test lives)
  const grown = (s: RunState) => isOpeningLife(s) && !!s.flags['grown:marked'];
  const smithly = (s: RunState) => !!track(s, TRACK) || find('class', s.hero.class)?.powerSystem === 'smithing';
  /** A public forge here, or why not. People who have never touched a hammer are only told where one is when they stand beside it. */
  const publicForge = (s: RunState): true | string => (service(s, 'forge') ? true : smithly(s) ? `No public forge here; the nearest is ${nearestForge(s)}` : 'hidden');
  registerAction({
    id: 'smith_hire_bench', name: 'Hire a bench at the public forge', category: 'smithing', slots: 0,
    desc: s => `A plain forge for the rest of this season (${benchFee(s)} gold): common and fine work and the order book, at slightly lower order pay. No upkeep.`,
    available: s => {
      if (!grown(s) || !smithly(s) || forgeReady(s) === true) return 'hidden';
      const here = publicForge(s); if (here !== true) return here;
      if (benchHere(s)) return 'The bench is yours until the season ends';
      return s.gold >= benchFee(s) ? true : `Costs ${benchFee(s)} gold`;
    },
    run: s => { s.gold -= benchFee(s); ensureTrack(s); st(s).bench = { location: s.location, turn: s.clock.turn }; return { ok: true, msg: 'A bench, an anvil and a share of the fire are yours this season.' }; },
  });
  registerAction({
    id: 'smith_workshop_shift', name: 'Work a shift at a workshop', category: 'smithing', slots: 2,
    desc: s => `Another smith's work for a wage (${shiftWage(s)} gold), once a season. No stock to buy, and the bench is free to you afterwards. It is their name on it, not yours.`,
    available: s => {
      if (!grown(s)) return 'hidden';
      const here = publicForge(s); if (here !== true) return here;
      return (s.sys[SYS_KEY] as { shift?: number } | undefined)?.shift === s.clock.turn ? 'They have no more for you this season' : true;
    },
    run: (s, _p, ctx) => {
      const wage = Math.round(shiftWage(s) * ctx.scale);
      s.gold += wage;
      xp(s, 12, 'order', ctx.scale);
      st(s).shift = s.clock.turn; st(s).bench = { location: s.location, turn: s.clock.turn };
      const shown = showsPattern(s);
      return { ok: true, msg: `A shift at the workshop. +${wage} gold, and the bench is yours when the others go home.${shown ? ` When they trust your hands, they show you how they make ${shown}.` : ''}` };
    },
  });

  // ------------------------------------------------------------------ materials market
  registerAction<{ id: string; qty?: number }>({
    id: 'smith_buy_material', name: 'Buy materials', category: 'smithing', slots: 0,
    available: (s, p) => {
      if (!service(s, 'market') && !service(s, 'forge')) return 'hidden';
      if (!p?.id) return 'Choose a material';
      const mat = find('material', p.id);
      if (!mat) return 'Unknown material';
      const tierCap = Math.min(3, (find('location', s.location)?.tier ?? 1) + 1);
      if (mat.tier > tierCap) return 'Not sold here';
      const qty = Math.max(1, p.qty ?? 1);
      if ((s.caps[`smith:buy:${mat.id}`] ?? 0) + qty > BUY_STOCK) return 'Sold out this season';
      const price = Math.round(modded(s, 'price:buy', mat.value)) * qty;
      return s.gold >= price ? true : `Costs ${price} gold`;
    },
    run: (s, p) => {
      const mat = find('material', p.id)!;
      const qty = Math.max(1, p.qty ?? 1);
      applyEffects(s, [{ op: 'gold', amount: -Math.round(modded(s, 'price:buy', mat.value)) * qty }]);
      s.caps[`smith:buy:${mat.id}`] = (s.caps[`smith:buy:${mat.id}`] ?? 0) + qty;
      addMat(s, mat.id, qty);
      return { ok: true, msg: `Bought ${qty} ${mat.name}.` };
    },
  });

  // ------------------------------------------------------------------ basic forging (common / fine / masterwork, armor, tools)
  registerAction<{ kind: 'weapon' | 'armor' | 'tool'; template: string; material: string }>({
    id: 'smith_forge', name: 'Forge', category: 'smithing', slots: 2, fatigueKey: 'smith:forge',
    desc: 'Forge a weapon, armor piece, barding or tool from a pattern and materials.',
    available: (s, p) => {
      if (smithRank(s) < 1) return 'hidden';
      const w = workplace(s); if (typeof w === 'string') return w;
      if (!p?.template) return 'Choose a pattern';
      if (p.kind === 'tool') {
        const it = find('item', p.template);
        if (!it || it.kind !== 'tool') return 'Not a tool';
      } else {
        const t = baseTemplate(p.template, p.kind);
        if (!t) return 'Not a forgeable pattern';
        const need = Math.max(1, gradeIdx(t.grade) + 1);
        if (smithRank(s) < need) return `${t.grade} work needs ${RANK_NAMES[need]} rank`;
        if (!knowsBlueprint(s, t.id)) return 'You do not know this pattern: find or study a blueprint';
      }
      const m = materialOk(s, p.material, MAT_QTY[p.kind] ?? 2, w.level); if (m !== true) return m;
      return hasHeat(s, 10) ? true : 'Not enough heat';
    },
    run: (s, p, ctx) => {
      const mat = find('material', p.material)!;
      addMat(s, mat.id, -(MAT_QTY[p.kind] ?? 2)); spendHeat(s, 10);
      const grade = p.kind === 'tool' ? 0 : gradeIdx(baseTemplate(p.template, p.kind)!.grade);
      const roll = rollPro(s, forgeCheck(8 + 2 * mat.tier + 2 * grade), 'smithing', TRACK);
      xp(s, roll.tier === 'fail' ? 6 : 12, 'forge', ctx.scale);
      st(s).forged++;
      if (roll.tier === 'fail') return { ok: true, msg: 'The work fails; the materials are spent.' };
      if (p.kind === 'tool') {
        applyEffects(s, [{ op: 'item', id: p.template, qty: 1 }], ctx);
        if (roll.tier !== 'partial' && !st(s).tools.includes(p.template)) st(s).tools.push(p.template);
        return { ok: true, msg: `You forge ${find('item', p.template)!.name}.` };
      }
      const g = addGear(s, makeGear(s, p.template, { material: mat.id, quality: roll.tier === 'crit' ? 'superb' : roll.tier === 'partial' ? 'flawed' : 'normal', forgedBy: 'hero' })!);
      if (g.quality !== 'flawed' && gradeIdx(g.grade) >= 1) deed(s, { craft: 'smithing', kind: 'forge', diff: gradeIdx(g.grade) + mat.tier - 1 + (g.quality === 'superb' ? 1 : 0) });
      return { ok: true, msg: `You forge ${g.name}${g.quality === 'superb' ? ' (superb)' : g.quality === 'flawed' ? ' (flawed)' : ''}.` };
    },
  });

  // ------------------------------------------------------------------ Unique projects (Blacksmith only)
  registerAction<{ kind?: GearKind; base: string; material: string; catalysts?: string[]; name?: string }>({
    id: 'smith_start_unique', name: 'Begin a Unique work', category: 'smithing', slots: 1, fatigueKey: 'smith:unique',
    desc: 'Base pattern + material + up to 2 catalysts. Takes seasons of work at the forge; the result can fail.',
    available: (s, p) => {
      if (!isBlacksmith(s)) return 'hidden';
      const r = forgeReady(s); if (r !== true) return r;
      if (st(s).project) return 'Finish your current work first';
      if (smithRank(s) < 2) return 'Needs Journeyman rank';
      if (!p?.base) return 'Choose a base pattern';
      if (!baseTemplate(p.base, p.kind ?? 'weapon')) return 'Not a forgeable pattern';
      const m = materialOk(s, p.material, 3); if (m !== true) return m;
      const cats = p.catalysts ?? [];
      if (cats.length > 2 || new Set(cats).size !== cats.length) return 'Up to 2 different catalysts';
      for (const c of cats) { const t = catalystTags(s, c); if (typeof t === 'string') return t; }
      return hasHeat(s, 20) ? true : 'Not enough heat';
    },
    run: (s, p, ctx) => {
      const mat = find('material', p.material)!;
      const tags: string[] = [];
      for (const c of p.catalysts ?? []) {
        const t = catalystTags(s, c) as string[];
        tags.push(...t);
        if (find('item', c)) applyEffects(s, [{ op: 'item', id: c, qty: -1 }], ctx);
        else if (find('potion', c) && REG.effects.has('potion')) applyEffects(s, [{ op: 'potion', id: c, qty: -1 }], ctx);
      }
      addMat(s, mat.id, -3); spendHeat(s, 20);
      st(s).project = {
        id: `p${s.clock.turn}_${st(s).forged}`, kind: p.kind ?? 'weapon', base: p.base, material: mat.id, catalysts: [...(p.catalysts ?? [])], tags: [...new Set(tags)],
        work: 0, need: 4 + 2 * mat.tier, minSeasons: 1 + Math.floor(mat.tier / 2), started: s.clock.turn, name: p.name,
      };
      return { ok: true, msg: 'The billet is drawn. Now comes the long work.' };
    },
  });
  registerAction<{ slots?: number }>({
    id: 'smith_work', name: 'Work at the forge', category: 'smithing', fatigueKey: 'smith:work',
    desc: 'Advance your Unique work. A whole season of work is the usual pace.',
    slots: (_s, p) => Math.max(1, Math.min(4, p?.slots ?? 4)),
    available: (s, p) => {
      const pr = st(s).project;
      if (!pr) return 'hidden';
      const r = forgeReady(s); if (r !== true) return r;
      if (pr.work >= pr.need) return 'The work rests; it will be finished at season end';
      return hasHeat(s, 4 * Math.max(1, Math.min(4, p?.slots ?? 4))) ? true : 'Not enough heat';
    },
    run: (s, p, ctx) => {
      const pr = st(s).project!;
      const slots = Math.max(1, Math.min(4, p?.slots ?? 4));
      const mat = find('material', pr.material);
      spendHeat(s, 4 * slots);
      pr.work = Math.min(pr.need, pr.work + slots * (1 + 0.25 * Math.max(0, forgeLevel(s) - (mat?.forgeLevel ?? 0))));
      xp(s, 8 * slots, 'forge', ctx.scale);
      if (tryCompleteProject(s)) return { ok: true, msg: 'The work is finished.' };
      return { ok: true, msg: `Work ${Math.round(pr.work)}/${pr.need}.` };
    },
  });
  registerAction({
    id: 'smith_abandon_unique', name: 'Abandon the Unique work', category: 'smithing', slots: 0,
    available: s => (st(s).project ? true : 'hidden'),
    run: s => { st(s).project = undefined; return { ok: true, msg: 'You quench the unfinished work. Materials and catalysts are lost.' }; },
  });

  // ------------------------------------------------------------------ income
  registerAction<{ uid: string }>({
    id: 'smith_sell', name: 'Sell gear', category: 'smithing', slots: 1, fatigueKey: 'smith:sell',
    desc: 'Sell a weapon or armor piece. Each sale gluts the local market for a while.',
    available: (s, p) => {
      if (!service(s, 'market') && !service(s, 'forge')) return 'hidden';
      if (!p?.uid) return 'Choose something to sell';
      const g = gearById(s, p.uid);
      if (g?.tpl.startsWith('keepsake_')) return 'A keepsake is not for sale';
      return g ? true : 'You do not have that';
    },
    run: (s, p, ctx) => {
      const price = sellPrice(s, p.uid, ctx.scale);
      const g = removeGear(s, p.uid)!;
      st(s).glut[s.location] = (st(s).glut[s.location] ?? 0) + 1;
      applyEffects(s, [{ op: 'gold', amount: price }], ctx);
      return { ok: true, msg: `Sold ${g.name} for ${price} gold.` };
    },
  });
  registerAction({
    id: 'smith_take_order', name: 'Work the order book', category: 'smithing', slots: 4, fatigueKey: 'smith:order',
    desc: 'A season of commissioned work for locals, guilds and nobles. Pays by rank; repeated seasons pay less.',
    available: s => {
      if (smithRank(s) < 1) return 'hidden';
      const w = workplace(s); if (typeof w === 'string') return w;
      if (!hasHeat(s, 15)) return 'Not enough heat';
      return s.gold >= orderTerms(s).cost ? true : `Needs ${orderTerms(s).cost} gold for stock`;
    },
    run: (s, _p, ctx) => {
      const { pay, cost } = orderTerms(s);
      spendHeat(s, 15);
      applyEffects(s, [{ op: 'gold', amount: -cost }, { op: 'gold', amount: Math.round(pay * ctx.scale) }], ctx);
      xp(s, 20, 'order', ctx.scale);
      return { ok: true, msg: 'A season of orders filled.' };
    },
  });

  // ------------------------------------------------------------------ breakthroughs: a masterpiece judged by a guild
  registerAction<{ uid: string }>({
    id: 'smith_masterpiece', name: 'Submit a masterpiece', category: 'smithing', slots: 2,
    desc: 'Rank breakthroughs need a masterpiece judged by a guild. Two different demanding commissions, already delivered, can be offered instead.',
    available: (s, p) => {
      if (!track(s, TRACK)?.ready) return 'hidden';
      if (!service(s, 'guild') && !service(s, 'forge')) return 'Find a guild hall or a smiths\' forge';
      if (!p?.uid) return 'Choose your masterpiece';
      const g = gearById(s, p.uid);
      if (!g || (g.forgedBy !== 'hero' && g.reforgedBy !== 'hero')) return 'It must be your own work';
      if (g.judged) return 'Already judged';
      if (g.quality === 'flawed' || g.quality === 'cursed') return 'The judges will not look at flawed work';
      const target = smithRank(s) + 1;
      const min = target >= 5 ? 'unique' : 'masterwork';
      if (gradeIdx(g.grade) >= gradeIdx(min)) return true;
      // masterwork needs the rank this trial grants: for that step alone, outstanding fine work is judged (opening-test lives)
      if (isOpeningLife(s) && target === 3 && g.grade === 'fine' && g.quality === 'superb') return true;
      return target === 3 && isOpeningLife(s) ? 'Needs masterwork, or a superb piece of fine work' : `Needs ${min} work or better`;
    },
    run: (s, p) => {
      const g = gearById(s, p.uid)!;
      g.judged = true;
      const target = smithRank(s) + 1;
      const extra = (g.quality === 'superb' ? 3 : 0) + Math.max(0, gradeIdx(g.grade) - gradeIdx('masterwork')) * 2;
      // Phase 4: DC 12+2t → 10+2t, in line with the alchemy breakthrough (about even odds with plain masterwork)
      const roll = rollPro(s, { dc: 10 + 2 * target - extra, using: [{ smithing: true }], label: 'masterpiece' }, 'smithing', TRACK, true);
      const ok = roll.tier === 'success' || roll.tier === 'crit';
      breakthrough(s, TRACK, ok);
      if (ok) deed(s, { craft: 'smithing', kind: 'masterpiece', diff: target });
      if (ok && find('meter', 'prestige')) addMeter(s, 'prestige', 5);
      return { ok: true, msg: ok ? `The guild names you ${RANK_NAMES[smithRank(s)]}.` : 'The judges find it wanting.' };
    },
  });

  // S17.1: the same judges, the same standard, on the strength of commissions already delivered
  registerAction({
    id: 'smith_stand_on_record', name: 'Be judged on your commissions', category: 'smithing', slots: 2,
    desc: 'Two different demanding commissions you have delivered stand in place of a masterpiece. Each is offered only once.',
    available: s => {
      if (!track(s, TRACK)?.ready || !hasWork(s, 'smithing', smithRank(s) + 1)) return 'hidden';
      return !service(s, 'guild') && !service(s, 'forge') ? 'Find a guild hall or a smiths\' forge' : true;
    },
    run: s => {
      const target = smithRank(s) + 1;
      useWork(s, 'smithing', target);
      const roll = rollPro(s, { dc: 10 + 2 * target, using: [{ smithing: true }], label: 'masterpiece' }, 'smithing', TRACK, true);
      const ok = roll.tier === 'success' || roll.tier === 'crit';
      breakthrough(s, TRACK, ok);
      if (ok && find('meter', 'prestige')) addMeter(s, 'prestige', 5);
      return { ok: true, msg: ok ? `The guild names you ${RANK_NAMES[smithRank(s)]}.` : 'The judges want to see more.' };
    },
  });

  // ------------------------------------------------------------------ Legendary reforging by the hero
  registerAction<{ uid: string }>({
    id: 'smith_reforge_legendary', name: 'Reforge into a Legendary', category: 'smithing', slots: 4,
    desc: 'A great deed has been done with this weapon. A master smith can raise it to its final form.',
    available: (s, p) => {
      if (smithRank(s) < 5) return 'hidden';
      const r = forgeReady(s); if (r !== true) return r;
      if (forgeLevel(s) < 4) return 'Needs a Runic Anvil or better';
      if (!s.flags.great_deed) return 'No great deed has been done';
      if (!p?.uid) return 'Choose a Unique or Ancient weapon';
      const g = gearById(s, p.uid);
      if (!g || !['unique', 'ancient'].includes(g.grade) || g.kind !== 'weapon') return 'Only Unique or Ancient weapons';
      if (g.dormant) return 'Awaken it first';
      if (g.quality === 'cursed') return 'The curse resists the hammer';
      return hasHeat(s, 40) ? true : 'Not enough heat';
    },
    run: (s, p) => {
      const g = gearById(s, p.uid)!;
      spendHeat(s, 40);
      const roll = rollPro(s, forgeCheck(22, 'legendary'), 'smithing', TRACK);
      if (roll.tier === 'success' || roll.tier === 'crit') {
        makeLegendary(s, g, 'hero');
        deed(s, { craft: 'smithing', kind: 'legendary', diff: 6 });
        delete s.flags.great_deed;
        log(s, `${g.name} takes its final form. A Legendary weapon is born.`, 'gold');
        if (find('meter', 'fame')) addMeter(s, 'fame', 25);
        return { ok: true, msg: `${g.name} is Legendary.` };
      }
      if (roll.tier === 'fail') { g.quality = 'flawed'; g.power = Math.max(1, Math.round(g.power * 0.9)); return { ok: true, msg: 'The reforging cracks the blade. The deed still lingers in it.' }; }
      return { ok: true, msg: 'The steel will not take the shape yet.' };
    },
  });

  // ------------------------------------------------------------------ season hooks
  registerSeasonHook('smithing:upkeep', 520, s => {
    const S = st(s);
    for (const k of Object.keys(S.glut)) { S.glut[k] = Math.max(0, S.glut[k] - GLUT_DECAY); if (!S.glut[k]) delete S.glut[k]; }
    syncForge(s);
    const lvl = forgeLevel(s);
    if (lvl <= 0) return;
    const cost = forgeUpkeep(s);
    if (s.gold >= cost) { s.gold -= cost; S.forge.cold = false; S.forge.unpaid = 0; return; }
    S.forge.cold = true; S.forge.unpaid++;
    log(s, `You cannot pay the forge's upkeep (${cost} gold). The fire goes out.`, 'bad');
    if (S.forge.unpaid >= 3) { setForgeLevel(s, lvl - 1); S.forge.unpaid = 0; log(s, 'Neglect ruins part of your forge. It loses a level.', 'bad'); }
  });
  registerSeasonHook('smithing:projects', 560, s => { tryCompleteProject(s); });
}

export function orderTerms(s: RunState) {
  const tier = find('location', s.location)?.tier ?? 1;
  const full = Math.round(25 * (smithRank(s) + 1) * (1 + 0.1 * tier));
  // the public forge takes its share when the work is not done at one's own
  return { pay: benchHere(s) && forgeReady(s) !== true ? Math.round(full * 0.85) : full, cost: Math.round(full * 0.35) };
}
/** Fine patterns are not bought off a shelf: a journeyman who keeps turning up is shown them, one every few shifts, in a fixed order. */
const WORKSHOP_PATTERNS = ['steel_sword', 'studded_leather', 'winged_spear', 'scale_hauberk', 'bearded_axe'], SHIFTS_PER_PATTERN = 4;
function showsPattern(s: RunState): string | undefined {
  if (smithRank(s) < 2) return undefined;
  const S = st(s);
  S.shifts = (S.shifts ?? 0) + 1;
  if (S.shifts % SHIFTS_PER_PATTERN) return undefined;
  const next = WORKSHOP_PATTERNS.find(id => !knowsBlueprint(s, id));
  if (!next) return undefined;
  learnBlueprint(s, next);
  return (find('weapon', next) ?? find('armor', next))?.name;
}
export const benchFee = (s: RunState) => 6 + 2 * (find('location', s.location)?.tier ?? 1);
export const shiftWage = (s: RunState) => 8 + 6 * Math.min(3, smithRank(s));
/** The closest place with a public forge, by roads. */
export function nearestForge(s: RunState): string {
  const seen = new Set([s.location]), q = [s.location];
  while (q.length) {
    const at = find('location', q.shift()!);
    for (const next of Object.keys(at?.connections ?? {}).sort()) {
      if (seen.has(next)) continue;
      seen.add(next); q.push(next);
      const d = find('location', next);
      if (d?.services.includes('forge')) return d.name;
    }
  }
  return 'far away';
}
export function sellPrice(s: RunState, uid: string, scale = 1) {
  const g = gearById(s, uid);
  if (!g) return 0;
  const glut = st(s).glut[s.location] ?? 0;
  return Math.max(1, Math.round(modded(s, 'price:sell', g.value * SELL_RATE * Math.pow(GLUT_STEP, glut) * scale)));
}

/** Finish the Unique project once the work is done and the minimum seasons have passed. */
export function tryCompleteProject(s: RunState): boolean {
  const S = st(s), pr = S.project;
  if (!pr || pr.work < pr.need || s.clock.turn - pr.started < pr.minSeasons) return false;
  const mat = find('material', pr.material);
  const roll = rollPro(s, forgeCheck(12 + 2 * (mat?.tier ?? 1) + pr.catalysts.length, 'forge_unique'), 'smithing', TRACK);
  const res = uniqueFromTier(s, pr, roll.tier, 'hero', smithRank(s));
  S.project = undefined;
  S.forged++;
  ensureTrack(s);
  const teach = () => { gainXp(s, TRACK, 40, 'unique'); };
  if (isOpeningLife(s) && (!res || res.gear.quality === 'flawed' || res.gear.quality === 'cursed')) withoutProof(teach); else teach();
  if (!res) return true;
  addGear(s, res.gear);
  if (res.gear.grade === 'unique') bump(s, 'unique_weapons');
  if (res.gear.grade === 'unique' && res.gear.quality !== 'flawed' && res.gear.quality !== 'cursed') deed(s, { craft: 'smithing', kind: 'unique', diff: res.gear.quality === 'superb' ? 6 : 5 });
  log(s, `${res.text} (${res.gear.name})`, res.gear.quality === 'cursed' ? 'bad' : 'gold');
  return true;
}
