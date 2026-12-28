/**
 * Magic system (§5). Owner: Agent B. See NOTES.md for the public API.
 */
import { z } from 'zod';
import type { CombatOption } from '../../core/combat';
import { registerCombatProvider } from '../../core/combat';
import { registerCapability, type CapabilityOption } from '../../core/capabilities';
import {
  registerAction, registerCheckProvider, registerCondition, registerEffect, registerModProvider, registerOddsRevealer,
  registerPostAction, registerSeasonHook, type Ctx,
} from '../../core/registry';
import { all, find } from '../../core/db';
import { chance } from '../../core/rng';
import { relation, addRel } from '../../core/relations';
import { resMax } from '../../core/mods';
import { log, type RunState } from '../../core/state';
import type { Modifier, SpellDef } from '../../data/schemas';
import {
  ADEPT, addSchoolXp, affinity, bestSchool, bestUsable, canGain, canStartSchool, capOf, ensureTrack, EXCLUSIVE, isGranted,
  keyOf, knownSchools, mildBacklash, ms, onRankUp, rankBonus, rankLabel, schoolDef, schoolName, schoolRank, schoolTrack,
  sourceXp, spellPower, spellsWithTag, spellUsable, syncAll, tierOf, usableSpells, RESOURCE, SYSTEM,
} from './lib';
import { breakthroughStep } from './trial';
import { canRewind, carryRewind, rewind, rewindSnapshot } from './rewind';
import { installOptions } from './options';

export * from './lib';
export { breakthroughPlan, trialOdds } from './trial';
export { canRewind } from './rewind';

const O = SYSTEM;
const mana = (s: RunState) => s.res[RESOURCE]?.cur ?? 0;
const spend = (s: RunState, id: string, n: number) => { const r = s.res[id]; if (r) r.cur = Math.max(0, r.cur - n); };
const gainRes = (s: RunState, id: string, n: number) => { const r = s.res[id]; if (r) r.cur = Math.min(resMax(s, id), r.cur + n); };
export const practiceCost = (id: string) => 5 + 3 * tierOf(id);
export const STUDY_STAMINA = 5;

/** Why a school can't be trained right now (or true). */
function trainable(s: RunState, school: string | undefined): true | string {
  if (!knownSchools(s).length) return 'hidden';
  if (!school) return 'Choose a school';
  const t = schoolTrack(s, school);
  if (!t) return 'You have not begun that school';
  if (t.ready) return 'A breakthrough trial awaits';
  if (t.rank >= capOf(s, school)) return 'You have reached your limit in this school';
  return true;
}
const kindMap: Record<SpellDef['kind'], CombatOption['kind']> = {
  damage: 'attack', heal: 'heal', shield: 'defend', control: 'control', drain: 'attack', dot: 'attack',
  summon: 'summon', buff: 'buff', debuff: 'debuff', utility: 'utility',
};
const capOpt = (s: RunState, id: string): CapabilityOption => {
  const r = schoolRank(s, id);
  return { id: `school:${id}`, label: `${schoolName(id)} (${rankLabel(r)})`, system: SYSTEM, bonus: rankBonus(r) };
};
/** Set a flag that expires at the end of the season (unless it was already set by someone else). */
function seasonFlag(s: RunState, id: string) {
  if (s.flags[id]) return;
  s.flags[id] = true;
  ms(s).seasonFlags.push(id);
}

/** Spells of these schools are dark magic: casting them in combat costs Corruption (combat reads the 'dark' tag). */
const DARK_SCHOOLS = new Set(['blood', 'necromancy', 'curse', 'void']);

export function install() {
  installOptions();
  // ------------------------------------------------------------ effects
  registerEffect('learnSchool', (s, e, c) => {
    const def = schoolDef(e.school);
    if (!def) { c.notes.push(`Unknown school ${e.school}`); return; }
    if (EXCLUSIVE.has(def.id) && !isGranted(s, def.id)) { c.notes.push(`${def.name} magic will not answer you.`); return; }
    const existed = !!schoolTrack(s, def.id);
    const t = ensureTrack(s, def.id);
    const want = Math.min(e.rank ?? 1, capOf(s, def.id));
    if (want > t.rank) { const from = t.rank; t.rank = want; t.xp = 0; t.ready = false; onRankUp(s, def.id, from, want); }
    if (!existed) { c.notes.push(`New school: ${def.name}`); log(s, `You begin the study of ${def.name} magic.`, 'good'); }
  }, { owner: O, schema: z.object({ op: z.literal('learnSchool'), school: z.string(), rank: z.number().int().min(0).max(7).optional() }).strict() });

  registerEffect('schoolXp', (s, e, c) => {
    const id = e.school === '*' ? bestUsable(s) : e.school;
    if (!id || !schoolTrack(s, id)) return;
    const r = addSchoolXp(s, id, e.amount, e.source ?? 'study', c.scale);
    if (r.gained) c.notes.push(`+${r.gained} ${schoolName(id)} XP`);
  }, { owner: O, schema: z.object({ op: z.literal('schoolXp'), school: z.string(), amount: z.number(), source: z.string().optional() }).strict() });

  registerEffect('learnSpell', (s, e, c) => {
    const sp = find('spell', e.spell);
    if (!sp) { c.notes.push(`Unknown spell ${e.spell}`); return; }
    const st = ms(s);
    if (!st.granted.includes(sp.id)) st.granted.push(sp.id);
    c.notes.push(spellUsable(s, sp) ? `Learned ${sp.name}` : `Learned ${sp.name} (usable at ${schoolName(sp.school)} ${rankLabel(Math.max(1, sp.rank - 1))})`);
  }, { owner: O, schema: z.object({ op: z.literal('learnSpell'), spell: z.string() }).strict() });

  // ------------------------------------------------------------ conditions
  registerCondition('school', (s, a) => {
    const min = a.rank ?? 1;
    if (a.id === '*') return knownSchools(s).some(k => k.rank >= min);
    const t = schoolTrack(s, a.id);
    return !!t && t.rank >= min;
  }, { owner: O, schema: z.object({ id: z.string(), rank: z.number().int().min(0).max(7).optional() }).strict() });
  /** tier = MINIMUM tier (e.g. { tier: 4, rank: 7 } = Archmage of any Tier 4+ school). */
  registerCondition('anySchool', (s, a) => knownSchools(s).some(k => k.tier >= (a.tier ?? 1) && k.rank >= (a.rank ?? 1)),
    { owner: O, schema: z.object({ tier: z.number().int().min(1).max(5).optional(), rank: z.number().int().min(0).max(7).optional() }).strict() });
  /** spell id, or "tag:<utility tag>" for any usable spell with that tag. */
  registerCondition('spell', (s, a: string) => (a.startsWith('tag:') ? spellsWithTag(s, a.slice(4)).length > 0 : spellUsable(s, find('spell', a))),
    { owner: O, schema: z.string() });

  // ------------------------------------------------------------ checks & odds
  registerCheckProvider('school', (s, src: { school: string; minRank?: number }) => {
    const k = src.school === '*' ? bestSchool(s) : knownSchools(s).find(x => x.id === src.school);
    if (!k || k.rank < Math.max(1, src.minRank ?? 1)) return null;
    return rankBonus(k.rank);
  });
  registerOddsRevealer(s => (schoolRank(s, 'divination') >= ADEPT ? 'exact' : null));

  // ------------------------------------------------------------ capabilities (every qualifying school, never just one)
  registerCapability('school', (s, cap: { school: string; rank: number }) =>
    knownSchools(s).filter(k => (cap.school === '*' || k.id === cap.school) && k.rank >= cap.rank).map(k => capOpt(s, k.id)));
  registerCapability('schoolTier', (s, cap: { schoolTier: number; rank: number }) =>
    knownSchools(s).filter(k => k.tier >= cap.schoolTier && k.rank >= cap.rank).map(k => capOpt(s, k.id)));
  registerCapability('spellTag', (s, cap: { spellTag: string }) =>
    spellsWithTag(s, cap.spellTag).map(sp => ({ id: `spell:${sp.id}`, label: `${sp.name} (${schoolName(sp.school)})`, system: SYSTEM, bonus: rankBonus(schoolRank(s, sp.school)) })));

  // ------------------------------------------------------------ modifiers: race/lineage affinities speed XP
  registerModProvider('magic:affinity', s => {
    const out: Modifier[] = [];
    for (const k of knownSchools(s)) {
      const a = affinity(s, k.id);
      if (a) out.push({ target: `xp:${SYSTEM}:${keyOf(k.id)}`, mul: Math.max(0.5, 1 + 0.1 * a) });
    }
    return out;
  });

  // ------------------------------------------------------------ combat
  registerCombatProvider({
    id: SYSTEM,
    stats: s => { const b = bestSchool(s); return b ? { atk: b.rank, def: Math.max(0, schoolRank(s, 'warding')) } : {}; },
    options: (s, c) => usableSpells(s).filter(sp => c.all || mana(s) >= sp.cost).flatMap(sp => {
      const def = schoolDef(sp.school);
      const tag = sp.utility?.tag;
      return {
        id: `spell:${sp.id}`, name: sp.name, system: SYSTEM, desc: sp.desc,
        kind: tag === 'blink' ? 'flee' : kindMap[sp.kind], power: spellPower(s, sp), element: def?.element,
        tags: ['spell', sp.school, ...(tag ? [tag] : []), ...(DARK_SCHOOLS.has(sp.school) ? ['dark'] : [])], cost: [{ op: 'res', id: RESOURCE, amount: -sp.cost }],
      };
    }).flatMap(o => [o as CombatOption, ...implementOptions(s, o as CombatOption)]),
    onUse: (s, optionId, ctx, nth) => {
      if ((nth ?? 1) > 1) return;
      const m = /^(spell|wand|tome):(.+)$/.exec(optionId);
      if (!m) return;
      const sp = find('spell', m[2]);
      if (!sp) return;
      addSchoolXp(s, sp.school, sourceXp('combat', 20), 'combat', ctx.scale);
      const st = ms(s);
      if (!st.fightUsed.includes(sp.school)) st.fightUsed.push(sp.school);
    },
    practise: (s, craft, ctx) => {
      if (craft.discipline !== 'magic' || !craft.school || !schoolRank(s, craft.school)) return;
      addSchoolXp(s, craft.school, sourceXp('combat', 20), 'combat', ctx.scale);
      const st = ms(s);
      if (!st.fightUsed.includes(craft.school)) st.fightUsed.push(craft.school);
    },
    after: (s, r, ctx) => {
      const st = ms(s);
      if (r.won) for (const id of st.fightUsed) addSchoolXp(s, id, Math.round(sourceXp('combat', 20) / 2), 'combat', ctx.scale);
      st.fightUsed = [];
    },
  });

  // ------------------------------------------------------------ hooks
  registerSeasonHook('magic:season', 520, s => {
    const st = ms(s);
    for (const f of st.seasonFlags) delete s.flags[f];
    st.seasonFlags = [];
    st.fightUsed = [];
    syncAll(s);
  });
  registerPostAction('magic:rewind', rewindSnapshot);
  carryRewind();

  // ------------------------------------------------------------ actions
  registerAction<{ school: string }>({
    id: 'magic_study', name: 'Study magic', category: 'magic', desc: 'Pore over texts for a school. Low XP, costs stamina.', slots: 1,
    fatigueKey: (s, p) => `magic_study:${p?.school}`,
    available: (s, p) => { const t = trainable(s, p?.school); if (t !== true) return t; return (s.res.stamina?.cur ?? 0) >= STUDY_STAMINA ? true : 'Too tired to study'; },
    run: (s, p, ctx) => {
      spend(s, 'stamina', STUDY_STAMINA);
      const r = addSchoolXp(s, p.school, sourceXp('study', 10), 'study', ctx.scale);
      return { ok: true, msg: r.gained ? `You study ${schoolName(p.school)} (+${r.gained} XP).` : `You study, but nothing new sinks in this season.` };
    },
  });
  registerAction<{ school: string }>({
    id: 'magic_practice', name: 'Practice spells', category: 'magic', desc: 'Cast drills. Medium XP, costs mana, can backfire.', slots: 1,
    fatigueKey: (s, p) => `magic_practice:${p?.school}`,
    available: (s, p) => { const t = trainable(s, p?.school); if (t !== true) return t; return mana(s) >= practiceCost(p.school) ? true : 'Not enough mana'; },
    run: (s, p, ctx) => {
      const id = p.school;
      spend(s, RESOURCE, practiceCost(id));
      const low = mana(s) < resMax(s, RESOURCE) * 0.25;
      const pBack = Math.max(0.01, 0.02 + 0.03 * tierOf(id) + 0.04 * s.fatigue.repeats + (low ? 0.1 : 0) - 0.01 * schoolRank(s, id));
      if (chance(s, pBack)) {
        const text = mildBacklash(s, id, ctx);
        const r = addSchoolXp(s, id, sourceXp('practice', 15) * 0.3, 'practice', ctx.scale);
        return { ok: true, msg: `Backfire! ${text}${r.gained ? ` (+${r.gained} XP)` : ''}` };
      }
      const r = addSchoolXp(s, id, sourceXp('practice', 15), 'practice', ctx.scale);
      return { ok: true, msg: r.gained ? `You practice ${schoolName(id)} (+${r.gained} XP).` : 'Your practice brings no new insight this season.' };
    },
  });
  registerAction<{ school: string }>({
    id: 'magic_meditate', name: 'A season of study', category: 'magic', desc: 'Spend the whole season with one school: study and safe drills, and you recover mana and sanity.', slots: 4,
    fatigueKey: (s, p) => `magic_meditate:${p?.school}`,
    available: (s, p) => trainable(s, p?.school),
    run: (s, p, ctx) => {
      const a = addSchoolXp(s, p.school, sourceXp('study', 10) * 2, 'study', ctx.scale);
      const b = addSchoolXp(s, p.school, sourceXp('practice', 15) * 1.5, 'practice', ctx.scale);
      gainRes(s, RESOURCE, 10); gainRes(s, 'sanity', 5);
      return { ok: true, msg: `A quiet season of ${schoolName(p.school)} (+${a.gained + b.gained} XP).` };
    },
  });
  registerAction<{ school: string }>({
    id: 'magic_begin', name: 'Begin a new school', category: 'magic', desc: 'Start a school linked to one you hold at Adept, or one your nature grants.', slots: 2,
    fatigueKey: 'magic_begin',
    available: (s, p) => {
      if (!p?.school) return all('school').some(d => canStartSchool(s, d.id) === true) ? 'Choose a school' : 'hidden';
      const ok = canStartSchool(s, p.school);
      if (ok !== true) return ok;
      return s.gold >= 10 * tierOf(p.school) ? true : `Primers cost ${10 * tierOf(p.school)} gold`;
    },
    run: (s, p, ctx) => {
      s.gold -= 10 * tierOf(p.school);
      ensureTrack(s, p.school);
      log(s, `You begin the study of ${schoolName(p.school)} magic.`, 'good');
      ctx.notes.push(`New school: ${schoolName(p.school)}`);
      return { ok: true, msg: `You begin ${schoolName(p.school)} (Untrained).` };
    },
  });
  registerAction<{ school: string; npc?: string }>({
    id: 'magic_mentor', name: 'Train with a mentor', category: 'magic', desc: 'High XP. Costs gold and a little goodwill.', slots: 1,
    fatigueKey: (s, p) => `magic_mentor:${p?.school}`,
    available: (s, p) => {
      const t = trainable(s, p?.school); if (t !== true) return t;
      const m = mentorFor(s, p.school, p.npc);
      if (!m) return 'No mentor for this school here';
      return s.gold >= m.cost ? true : `Lessons cost ${m.cost} gold`;
    },
    run: (s, p, ctx) => {
      const m = mentorFor(s, p.school, p.npc)!;
      s.gold -= m.cost;
      if (m.npc) addRel(s, m.npc, -2);
      const r = addSchoolXp(s, p.school, sourceXp('mentor', 30), 'mentor', ctx.scale);
      return { ok: true, msg: `${m.npc ? s.npcs[m.npc]?.name ?? 'Your mentor' : 'A tutor'} drills you in ${schoolName(p.school)} (+${r.gained} XP, −${m.cost} gold).` };
    },
  });
  registerAction<{ item: string }>({
    id: 'magic_read_tome', name: 'Read a tome', category: 'magic', desc: 'One-time XP (and sometimes a spell) from a book of magic.', slots: 2,
    fatigueKey: 'magic_tome',
    available: (s, p) => {
      const tomes = s.inventory.filter(i => tomeSchool(i.id));
      if (!tomes.length) return 'hidden';
      if (!p?.item) return 'Choose a tome';
      const school = tomeSchool(p.item);
      if (!school || !s.inventory.some(i => i.id === p.item && i.qty > 0)) return 'You have no such tome';
      if (ms(s).readTomes.includes(p.item)) return 'You have already read it';
      return schoolTrack(s, school) ? true : `You need some grounding in ${schoolName(school)} first`;
    },
    run: (s, p, ctx) => {
      const item = find('item', p.item)!;
      const school = tomeSchool(p.item)!;
      ms(s).readTomes.push(p.item);
      const amt = ({ common: 60, uncommon: 100, rare: 160, epic: 250, legendary: 400 } as Record<string, number>)[item.rarity] ?? 60;
      const r = addSchoolXp(s, school, amt, 'tome', 1);
      for (const t of item.tags) if (t.startsWith('spell:')) { const sp = find('spell', t.slice(6)); if (sp && !ms(s).granted.includes(sp.id)) { ms(s).granted.push(sp.id); ctx.notes.push(`Learned ${sp.name}`); } }
      return { ok: true, msg: `You read ${item.name} (+${r.gained} ${schoolName(school)} XP).` };
    },
  });
  registerAction<{ school: string; via?: string }>({
    id: 'magic_breakthrough', name: 'Breakthrough trial', category: 'magic', desc: 'Find guidance, gather reagents, then survive the trial.', slots: 1,
    fatigueKey: (s, p) => `magic_breakthrough:${p?.school}`,
    available: (s, p) => {
      const ready = knownSchools(s).filter(k => k.track.ready);
      if (!ready.length) return 'hidden';
      if (!p?.school) return 'Choose a school';
      if (!schoolTrack(s, p.school)?.ready) return 'No breakthrough awaits in that school';
      if (ms(s).trials[p.school]?.step === 'trial' && s.caps[`magic:trial:${p.school}`]) return 'Recover before trying again (next season)';
      return true;
    },
    run: (s, p, ctx) => { const r = breakthroughStep(s, p.school, p.via, ctx); return { ok: r.ok, msg: r.msg }; },
  });
  registerAction<{ spell: string }>({
    id: 'magic_cast', name: 'Cast a spell', category: 'magic', desc: 'Use a spell outside combat: heal, veil yourself, light the dark, rewind time…', slots: 0,
    fatigueKey: (s, p) => `magic_cast:${p?.spell}`,
    available: (s, p) => {
      const castable = usableSpells(s).filter(isCastable);
      if (!castable.length) return 'hidden';
      if (!p?.spell) return 'Choose a spell';
      const sp = find('spell', p.spell);
      if (!sp || !spellUsable(s, sp) || !isCastable(sp)) return 'You cannot cast that';
      if (mana(s) < sp.cost) return 'Not enough mana';
      if (sp.utility?.tag === 'rewind') return canRewind(s);
      return true;
    },
    run: (s, p, ctx) => {
      const sp = find('spell', p.spell)!;
      const tag = sp.utility?.tag;
      if (tag === 'rewind') {
        if (!rewind(s)) return { ok: false, msg: 'Time will not bend.' };
        spend(s, RESOURCE, sp.cost);
        log(s, 'You pull the moment back and live it again.', 'info');
        return { ok: true, msg: 'Time rewinds.' };
      }
      spend(s, RESOURCE, sp.cost);
      if (sp.kind === 'heal') { const before = s.res.health?.cur ?? 0; gainRes(s, 'health', Math.round(spellPower(s, sp) * ctx.scale)); ctx.notes.push(`+${(s.res.health?.cur ?? 0) - before} health`); }
      if (tag) { seasonFlag(s, `spell:${tag}`); if (tag === 'veil' || tag === 'light') seasonFlag(s, tag); }
      return { ok: true, msg: `You cast ${sp.name}.${tag ? ` (${sp.utility!.desc})` : ''}` };
    },
  });
}

/** Out-of-combat castable: heal spells and any spell with a utility tag. */
export const isCastable = (sp: SpellDef) => sp.kind === 'heal' || !!sp.utility;
/** A tome teaches the school in its `tome:<school>` tag. */
export function tomeSchool(item: string): string | undefined {
  const tag = find('item', item)?.tags.find(t => t.startsWith('tome:'));
  return tag?.slice(5);
}
/**
 * A mentor: an NPC (param or best known) with skills["school:<id>"] above your rank and relation ≥ 20 → 8×tier×(rank+1) gold;
 * otherwise a paid tutor where the location offers service "magic_tutor" (or "academy") → double price.
 */
export function mentorFor(s: RunState, school: string, npc?: string): { npc?: string; cost: number } | undefined {
  const r = Math.max(0, schoolRank(s, school));
  // alumni rates (roadmap §6.9): a graduation rank lowers what mentors and tutors ask
  const grad = s.flags.graduation_rank === 'honours' ? 0.75 : s.flags.graduation_rank === 'merit' ? 0.9 : 1;
  const base = Math.round(8 * tierOf(school) * (r + 1) * grad);
  const ok = (id: string) => { const n = s.npcs[id]; return !!n && n.alive && (n.skills[keyOf(school)] ?? 0) > r && relation(s, id).value >= 20; };
  const pickNpc = npc ? (ok(npc) ? npc : undefined) : Object.keys(s.npcs).filter(ok).sort((a, b) => relation(s, b).value - relation(s, a).value)[0];
  if (pickNpc) return { npc: pickNpc, cost: base };
  if (npc) return undefined;
  const loc = find('location', s.location);
  if (loc?.services.some(x => x === 'magic_tutor' || x === `magic_tutor:${school}` || x === 'academy' || x.startsWith('academy:'))) return { cost: base * 2 };
  return undefined;
}
export { canGain };

/**
 * What you carry changes how you fight (§6.22): the same attack spells become different options with a wand (a quick,
 * cheap snap cast that hits lighter) or a tome (a slow reading from the page that costs more and hits harder).
 */
export const WAND_POWER = 0.6, TOME_POWER = 1.4;
export function implementOptions(s: RunState, o: CombatOption): CombatOption[] {
  const kind = s.flags.weapon_type;
  if ((kind !== 'wand' && kind !== 'tome') || o.kind !== 'attack' || !o.id.startsWith('spell:')) return [];
  const id = o.id.slice(6);
  const cost = Math.abs((o.cost?.[0] as { amount?: number } | undefined)?.amount ?? 0);
  if (kind === 'wand') return [{ ...o, id: `wand:${id}`, name: `Snap cast: ${o.name}`, power: Math.max(1, Math.round(o.power * WAND_POWER)), cost: [{ op: 'res' as const, id: RESOURCE, amount: -Math.ceil(cost / 2) }], tags: [...(o.tags ?? []), 'quick'] }];
  if (mana(s) < Math.ceil(cost * 1.5)) return [];
  return [{ ...o, id: `tome:${id}`, name: `Read from the tome: ${o.name}`, power: Math.round(o.power * TOME_POWER), cost: [{ op: 'res' as const, id: RESOURCE, amount: -Math.ceil(cost * 1.5) }], tags: [...(o.tags ?? []), 'inscribed'] }];
}
