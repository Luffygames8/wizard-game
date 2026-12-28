/**
 * Innate traits, awakening, divine and profane paths, heredity and advanced classes (roadmap §6.8, §6.21).
 *  - Birth rolls traits from content by weight: rare tiers are rare. A trait starts hidden and asleep.
 *  - Awakening is rolled at most once a year per trait, from a stream keyed to that trait and year, and only when one
 *    of its triggers holds (training, stress, a mentor, an event, or age alone). Repeating actions cannot farm it.
 *  - Divine and profane are labels, not morals, and may be wrong: `believed` can differ from the trait's truth until
 *    a witness, a temple or a path reveals it.
 *  - Paths have a mentor, an order, trials and a transformation; advanced classes need in-life qualifications, and a
 *    meta unlock (for hidden ones) only makes them possible.
 */
import { z } from 'zod';
import {
  all, applyEffects, chance, character, evalCond, find, gainCharXp, log, registerAction, registerActionOptions, registerCombatProvider,
  registerCondition, registerModProvider, registerPostAction, registerSeasonHook, rollCheck, sys, weighted, withDerivedRng, ageYears,
  canClaimUnique, type RunState, type Trait,
} from '../../core';
import { DAY } from '../../core/clock';
import type { ContentOf } from '../../data/schemas';

const O = 'paths';
/** The one awakened gift that supplies combat effects: the chosen one, else the strongest. */
function combatGift(s: RunState): string | undefined {
  const withCombat = traitsOf(s).filter(t => t.awakened && (find('innateTrait', t.id)?.mods ?? []).some(m => String(m.target).startsWith('combat:')));
  return (withCombat.find(t => t.id === s.flags['combat:gift']) ?? [...withCombat].sort((a, b) => b.tier - a.tier || a.id.localeCompare(b.id))[0])?.id;
}
type TraitDef = ContentOf<'innateTrait'>;
export interface PathsState { paths: Record<string, { stage: number; done: boolean; tries: number }>; classes: string[]; lastLevel: number; stressYear?: number; eventYear?: number }
export const ps = (s: RunState) => sys<PathsState>(s, O, () => ({ paths: {}, classes: [], lastLevel: character(s).level }));
const def = (t: Trait) => find('innateTrait', t.id);
export const traitsOf = (s: RunState) => character(s).traits;
export const believedOf = (t: Trait) => t.believed ?? def(t)?.apparent ?? def(t)?.truth ?? 'none';

/** Birth: at most two traits, each drawn by weight (ordinary marks are common; divine and profane ones very rare). */
export function rollBirthTraits(s: RunState) {
  const c = character(s);
  const pool = all('innateTrait');
  if (!pool.length) return;
  for (const p of [0.45, 0.15]) {
    if (!chance(s, p)) continue;
    const d = weighted(s, pool.filter(x => !c.traits.some(t => t.id === x.id)), x => x.weight);
    if (d) c.traits.push({ id: d.id, tier: d.tier, awakened: false, hidden: d.nature !== 'cosmetic' && d.nature !== 'harmful', believed: d.apparent ?? d.truth });
  }
}
/** Which awakening triggers hold this year. */
function triggers(s: RunState): Set<string> {
  const st = ps(s); const y = Math.floor(s.clock.turn / 4); const out = new Set<string>(['age']);
  const lvl = character(s).level;
  if (lvl > st.lastLevel) out.add('training');
  const low = (id: string) => { const r = s.res[id]; return !!r && r.cur < r.max * 0.35; };
  if (low('health') || low('sanity') || st.stressYear === y) out.add('stress');
  if (Object.values(s.npcs).some(n => n.alive && n.role === 'mentor' && (s.relations[n.id]?.value ?? 0) >= 20) || s.flags.enrolled || Object.keys(s.sys.institutions ?? {}).length && (s.sys.institutions as { enrolled?: unknown }).enrolled) out.add('mentor');
  if (st.eventYear === y) out.add('event');
  return out;
}
/** Season hook: once a year, each sleeping trait may wake if one of its triggers held. */
export function awakenTraits(s: RunState) {
  const st = ps(s);
  const stress = (id: string) => { const r = s.res[id]; return !!r && r.cur < r.max * 0.35; };
  if (stress('health') || stress('sanity')) st.stressYear = Math.floor(s.clock.turn / 4);
  if (s.clock.turn % 4 !== 3) return; // the end of each year
  const age = ageYears(s); const tr = triggers(s); const y = Math.floor(s.clock.turn / 4);
  for (const t of traitsOf(s)) {
    const d = def(t); if (!d || t.awakened) continue;
    if (age < d.awaken.minAge || age > d.awaken.maxAge) continue;
    if (!d.awaken.triggers.some(x => tr.has(x))) continue;
    const woke = withDerivedRng(s, `awaken:${t.id}:${y}`, () => chance(s, d.awaken.chance));
    if (!woke) continue;
    t.awakened = true; t.hidden = false;
    log(s, `Something wakes in you: ${d.name}. ${d.awakenText}`, d.nature === 'harmful' ? 'bad' : 'gold');
    if (d.tier >= 2) gainCharXp(s, 30 * d.tier, 'discovery');
  }
  st.lastLevel = character(s).level;
}
/** Show what a mark really is. */
export function reveal(s: RunState, t: Trait) {
  const d = def(t); if (!d) return false;
  const was = believedOf(t);
  t.believed = d.truth; t.revealed = true; t.hidden = false;
  if (was !== d.truth) log(s, `${d.name} is not what you were told. It was never ${was}: it is ${d.truth === 'none' ? 'neither divine nor profane' : d.truth}.`, 'gold');
  return was !== d.truth;
}
const pathOf = (s: RunState, id: string) => ps(s).paths[id];
const qualifies = (s: RunState, c: ContentOf<'advancedClass'>) => evalCond(s, c.requires) && (!c.metaUnlock || !!s.flags[`unlock:${c.metaUnlock}`]);
export const advancedClasses = (s: RunState) => ps(s).classes.map(id => find('advancedClass', id)).filter(c => !!c);

export function install() {
  registerCondition('traitClass', (s, a: { believed?: string; truth?: string; awakened?: boolean }) => traitsOf(s).some(t => (!a.awakened || t.awakened)
    && (!a.believed || believedOf(t) === a.believed) && (!a.truth || def(t)?.truth === a.truth)),
  { owner: O, schema: z.object({ believed: z.enum(['none', 'divine', 'profane']).optional(), truth: z.enum(['none', 'divine', 'profane']).optional(), awakened: z.boolean().optional() }).strict() });
  registerCondition('traitTier', (s, a: { min: number; awakened?: boolean }) => traitsOf(s).some(t => (def(t)?.tier ?? t.tier) >= a.min && (!a.awakened || t.awakened)),
    { owner: O, schema: z.object({ min: z.number().int(), awakened: z.boolean().optional() }).strict() });
  registerCondition('pathDone', (s, a: string) => !!s.sys[O] && !!pathOf(s, a)?.done, { owner: O, schema: z.string() });
  registerCondition('advancedClass', (s, a: string) => !!s.sys[O] && ps(s).classes.includes(a), { owner: O, schema: z.string() });

  registerModProvider('paths:traits', s => [
    ...traitsOf(s).filter(t => t.awakened).flatMap(t => (def(t)?.mods ?? [])
      // in command fights one gift at a time shapes the fight; the others keep everything else they do
      .filter(m => !s.flags['combat:command'] || !String(m.target).startsWith('combat:') || t.id === combatGift(s))
      .map(m => ({ ...m, source: def(t)!.name }))),
    ...(s.sys[O] ? Object.entries(ps(s).paths).filter(([, p]) => p.done).flatMap(([id]) => (find('path', id)?.transformation.mods ?? []).map(m => ({ ...m, source: find('path', id)!.transformation.name }))) : []),
    ...(s.sys[O] ? advancedClasses(s).flatMap(c => c.mods.map(m => ({ ...m, source: c.name }))) : []),
  ]);
  registerSeasonHook('paths:awakening', 906, awakenTraits);

  registerAction({
    id: 'seek_truth_of_mark', name: 'Have your mark read at a temple', category: 'world', slots: 1, fatigueKey: 'mark_truth',
    desc: 'The priests read marks. Sometimes they read them right.',
    available: s => {
      if (!traitsOf(s).some(t => t.awakened && def(t)?.tier && def(t)!.tier >= 3 && !t.revealed)) return 'hidden';
      return find('location', s.location)?.services.some(x => x.startsWith('temple')) ? true : 'Needs a temple';
    },
    run: (s, _p, ctx) => {
      if (ctx.scale < 1 && !chance(s, ctx.scale)) return { ok: true, msg: 'They tell you what they told you last time.' };
      const r = rollCheck(s, { dc: 16, label: 'mark_reading', using: [{ attr: 'willpower' }, { attr: 'intellect' }] } as never);
      const t = traitsOf(s).find(x => x.awakened && (def(x)?.tier ?? 0) >= 3 && !x.revealed)!;
      if (r.tier === 'fail') return { ok: true, msg: `The priests read your ${def(t)?.name} as they always have.` };
      return { ok: true, msg: reveal(s, t) ? 'You walk out knowing something no one told you.' : `They confirm what your ${def(t)?.name} is.` };
    },
  });

  registerAction<{ path: string }>({
    id: 'path_seek_mentor', name: 'Seek a path’s mentor', category: 'world', slots: 1,
    desc: 'Every path starts with someone who has walked it.',
    available: (s, p) => {
      const open = all('path').filter(x => !pathOf(s, x.id) && (!x.requires || evalCond(s, x.requires)));
      if (!open.length) return 'hidden';
      if (!p?.path) return 'Choose a path';
      const x = find('path', p.path);
      if (!x || pathOf(s, x.id)) return 'Already on that path';
      if (x.requires && !evalCond(s, x.requires)) return x.requiresText;
      return s.location === x.mentor.where ? true : `${x.mentor.name} is in ${find('location', x.mentor.where)?.name}`;
    },
    run: (s, p) => {
      const x = find('path', p!.path)!;
      ps(s).paths[x.id] = { stage: 0, done: false, tries: 0 };
      log(s, `${x.mentor.name}, ${x.mentor.role}, accepts you into ${x.order}.`, 'gold');
      return { ok: true, msg: `You begin ${x.name}.` };
    },
  });
  registerActionOptions<{ path: string }>('path_seek_mentor', s => all('path').filter(x => !pathOf(s, x.id) && (!x.requires || evalCond(s, x.requires)) && x.mentor.where === s.location).map(x => ({ params: { path: x.id }, label: x.name })));

  registerAction<{ path: string }>({
    id: 'path_trial', name: 'Undertake a trial', category: 'world', slots: 1, minutes: 5 * DAY, fatigueKey: (_s, p) => `trial:${p?.path}`,
    desc: 'A path is walked one trial at a time.',
    available: (s, p) => {
      const mine = Object.entries(s.sys[O] ? ps(s).paths : {}).filter(([, v]) => !v.done);
      if (!mine.length) return 'hidden';
      if (!p?.path) return 'Choose a path';
      const st = pathOf(s, p.path); const x = find('path', p.path);
      if (!st || !x || st.done) return 'Not on that path';
      const tr = x.trials[st.stage];
      const where = tr.where ?? x.mentor.where;
      return s.location === where ? true : `The trial is in ${find('location', where)?.name}`;
    },
    run: (s, p, ctx) => {
      const x = find('path', p!.path)!; const st = pathOf(s, x.id); const tr = x.trials[st.stage];
      const r = rollCheck(s, { dc: Math.max(8, tr.dc - st.tries), label: 'path_trial', using: tr.using.map(a => ({ attr: a })) } as never);
      if (r.tier === 'fail') { st.tries++; return { ok: true, msg: `${tr.name}: you fall short, this time.` }; }
      st.tries = 0; st.stage++;
      gainCharXp(s, 40, 'study');
      if (x.reveals && st.stage === 1) for (const t of traitsOf(s).filter(t => t.awakened)) reveal(s, t);
      if (st.stage < x.trials.length) return { ok: true, msg: `${tr.name}: passed.` };
      st.done = true;
      if (x.relic && find('artifact', x.relic) && canClaimUnique(s, x.relic)) applyEffects(s, [{ op: 'artifact', id: x.relic }], ctx);
      log(s, `${x.transformation.name}: ${x.transformation.desc}`, 'gold');
      return { ok: true, msg: `You complete ${x.name}.` };
    },
  });
  registerActionOptions<{ path: string }>('path_trial', s => Object.entries(s.sys[O] ? ps(s).paths : {}).filter(([, v]) => !v.done).map(([id]) => ({ params: { path: id }, label: find('path', id)?.name ?? id })));

  registerAction<{ cls: string }>({
    id: 'take_advanced_class', name: 'Take up an advanced class', category: 'study', slots: 1,
    desc: 'When two disciplines meet in you, or a mark shows you the way, something new becomes possible.',
    available: (s, p) => {
      const open = all('advancedClass').filter(c => !ps(s).classes.includes(c.id) && qualifies(s, c));
      if (!open.length) return 'hidden';
      if (!p?.cls) return 'Choose a class';
      const c = find('advancedClass', p.cls);
      if (!c || ps(s).classes.includes(c.id)) return 'Already yours';
      if (c.metaUnlock && !s.flags[`unlock:${c.metaUnlock}`]) return 'No one living knows this way';
      return evalCond(s, c.requires) ? true : c.requiresText;
    },
    run: (s, p) => {
      const c = find('advancedClass', p!.cls)!; ps(s).classes.push(c.id);
      log(s, `You become a ${c.name}. ${c.desc}`, 'gold'); gainCharXp(s, 60, 'study');
      return { ok: true, msg: `You learn ${c.technique.name}.` };
    },
  });
  registerActionOptions<{ cls: string }>('take_advanced_class', s => all('advancedClass').filter(c => !ps(s).classes.includes(c.id) && qualifies(s, c)).map(c => ({ params: { cls: c.id }, label: c.name })));

  registerCombatProvider({
    id: O,
    options: s => (s.sys[O] ? advancedClasses(s) : []).map(c => ({
      id: `adv:${c.id}`, name: c.technique.name, system: O, desc: c.technique.desc, kind: c.technique.kind, power: c.technique.power, cost: c.technique.cost, tags: [`mech:${c.technique.mechanic}`],
    })),
  });

  // heredity: an apprentice may carry one of their mentor's marks (never needed for Legacy)
  registerPostAction('paths:heredity', s => {
    const mine = traitsOf(s); if (!mine.length) return;
    for (const n of Object.values(s.npcs)) {
      if (n.traitsRolled || n.mentor !== 'hero' || !n.alive) continue;
      n.traitsRolled = true;
      withDerivedRng(s, `heredity:${n.id}`, () => {
        for (const t of mine) { const d = def(t); if (d && chance(s, d.heredity)) (n.traits ??= []).push(d.id); }
      });
      if (n.traits?.length) log(s, `${n.name} carries your ${n.traits.map(id => find('innateTrait', id)?.name).join(' and ')}.`, 'info');
    }
  });
  // story events can flag a life event that wakes marks (`flag: mark_event`)
  registerPostAction('paths:events', s => { if (s.flags.mark_event) { delete s.flags.mark_event; ps(s).eventYear = Math.floor(s.clock.turn / 4); } });
}
