/**
 * Ancient history, folklore and exploration (roadmap §6.13, §6.14).
 *  - Folktales are heard in towns. Investigating one moves from place to place; each step is a check and gives a clue.
 *    True and exaggerated tales end at a hidden site, reveal it and recover an ancient system; false ones end in the truth.
 *  - Recovered ancient knowledge combines with something the character already knows into a new technique with a
 *    combat mechanic neither parent has (see combat/engine `mech:*`).
 *  - Hidden dungeons are off the map. A folktale reveals them; exploring the right place can, rarely, find one unaided.
 */
import { z } from 'zod';
import {
  all, applyEffects, chance, evalCond, find, gainCharXp, log, pick, registerAction, registerActionOptions, registerCombatProvider,
  registerPostAction, rollCheck, sys, rankOf, withDerivedRng, fork, bump, type RunState,
} from '../../core';
import { DAY } from '../../core/clock';

const O = 'lore';
/** Chance that an evening of stories gives a new tale; the last step of a tale (the site itself) is this much harder. */
export const TALE_CHANCE = 0.25, SITE_DC = 4, TOLD_CHANCE = 0.2;
export interface LoreState {
  heard: string[]; step: Record<string, number>; done: string[]; tries: Record<string, number>;
  knowledge: string[]; combos: string[]; hiddenFound: string[]; explores: number;
  /** location -> the year a tale was last heard there (one new tale per town per year) */
  lastTale?: Record<string, number>;
}
export const lore = (s: RunState) => sys<LoreState>(s, O, () => ({ heard: [], step: {}, done: [], tries: {}, knowledge: [], combos: [], hiddenFound: [], explores: s.stats.explores ?? 0 }));

const regionOf = (s: RunState, loc = s.location) => find('location', loc)?.region;
/** Tales you could still hear here: this region's first, then any. */
export function talesHere(s: RunState) {
  const L = lore(s); const r = regionOf(s);
  return all('folktale').filter(t => !L.heard.includes(t.id) && (t.region === r || t.region === 'any') && toldThisLife(s, t.id));
}
/** Not every true tale is still told in every life: which ones survive is seeded per life. False tales are everywhere. */
export function toldThisLife(s: RunState, id: string) {
  const t = find('folktale', id);
  return !!t && (t.truth === 'false' || chance(fork({ rng: s.seed }, `tale:${id}`), TOLD_CHANCE));
}
const year = (s: RunState) => Math.floor(s.clock.turn / 4);
/** The step of a tale you are on, or undefined if finished. */
export function currentStep(s: RunState, id: string) {
  const t = find('folktale', id); const i = lore(s).step[id] ?? 0;
  return t && !lore(s).done.includes(id) ? t.steps[i] : undefined;
}
/** Reveal a hidden dungeon or a hidden location. */
export function revealSite(s: RunState, site: string) {
  const L = lore(s);
  if (find('dungeon', site)) { s.flags[`dungeon:${site}`] = true; if (!L.hiddenFound.includes(site)) { L.hiddenFound.push(site); bump(s, 'hiddenFound'); } }
  else if (find('location', site) && !s.discovered.includes(site)) s.discovered.push(site);
}
export function learnKnowledge(s: RunState, id: string) {
  const L = lore(s); if (L.knowledge.includes(id)) return false;
  L.knowledge.push(id); bump(s, 'ancientKnowledge'); return true;
}
/** Combinations you could work out now: ancient half recovered, modern half known. */
export const combinable = (s: RunState) => all('ancientCombination').filter(c => lore(s).knowledge.includes(c.ancient) && !lore(s).combos.includes(c.id) && evalCond(s, c.modern));
const knownCombos = (s: RunState) => lore(s).combos.map(id => find('ancientCombination', id)).filter(c => !!c);

/** Phase 12: how much more likely a hidden dungeon found in an earlier life is to be found again. */
export const RUIN_MEMORY = 4;
/** The chance that one exploration finds a hidden dungeon here unaided (rare; better with exploration training). */
export function hiddenChance(s: RunState, id: string) {
  const d = find('dungeon', id);
  if (!d?.hidden || d.location !== s.location || s.flags[`dungeon:${id}`]) return 0;
  if (d.hidden.needs && !evalCond(s, d.hidden.needs)) return 0;
  // Phase 12: a ruin found in a past life is remembered (a journal, a song, a map in an Echo's hand): far easier to find again
  const remembered = s.flags[`meta:ruin:${id}`] ? RUIN_MEMORY : 1;
  return Math.min(0.9, d.hidden.chance * (1 + 0.25 * rankOf(s, 'exploration')) * remembered);
}

export function install() {
  registerAction({
    id: 'hear_folktales', name: 'Listen to local tales', category: 'world', slots: 1, fatigueKey: s => `tales:${s.location}`,
    desc: 'Spend an evening where stories are told. Some are true, some are exaggerated, some are lies.',
    available: s => {
      const k = find('location', s.location)?.kind;
      if (k !== 'city' && k !== 'town') return 'hidden';
      if (!talesHere(s).length) return 'You have heard every tale told here';
      return lore(s).lastTale?.[s.location] === year(s) ? 'You have heard what this place has to tell this year' : true;
    },
    run: (s, _p, ctx) => {
      // most evenings turn up nothing worth following; a tale that is new to you is a rare find (roadmap §6.14)
      if (!chance(s, TALE_CHANCE * ctx.scale)) return { ok: true, msg: 'The same old stories tonight.' };
      const t = pick(s, talesHere(s));
      lore(s).heard.push(t.id);
      (lore(s).lastTale ??= {})[s.location] = year(s);
      log(s, `A tale: ${t.name}. ${t.tale}`, 'info');
      return { ok: true, msg: `You hear the tale of ${t.name}.` };
    },
  });

  registerAction<{ tale: string }>({
    id: 'investigate_folktale', name: 'Investigate a tale', category: 'world', slots: 1, minutes: 2 * DAY,
    fatigueKey: (_s, p) => `tale:${p?.tale}`,
    desc: 'Follow a story to where it says it happened, and see what is really there.',
    available: (s, p) => {
      const open = lore(s).heard.filter(id => currentStep(s, id));
      if (!open.length) return 'hidden';
      if (!p?.tale) return open.some(id => currentStep(s, id)!.location === s.location) ? 'Choose a tale' : 'No tale you know leads here';
      const st = currentStep(s, p.tale);
      if (!st) return 'Nothing left to find';
      return st.location === s.location ? true : `The trail leads to ${find('location', st.location)?.name ?? st.location}`;
    },
    run: (s, p, ctx) => {
      const L = lore(s); const t = find('folktale', p!.tale)!; const i = L.step[t.id] ?? 0; const st = t.steps[i];
      const tries = L.tries[t.id] ?? 0;
      const bonus = rankOf(s, 'exploration') + rankOf(s, 'research');
      const last = i === t.steps.length - 1 && t.truth !== 'false';
      const r = rollCheck(s, { dc: Math.max(6, st.dc + (last ? SITE_DC : 0) - tries - bonus), label: 'investigate', using: st.using.map(a => ({ attr: a })) } as never);
      if (r.tier === 'fail') { L.tries[t.id] = tries + 1; return { ok: true, msg: `${st.desc} You find nothing yet, but you know where not to look.` }; }
      L.tries[t.id] = 0; L.step[t.id] = i + 1;
      log(s, `Clue (${t.name}): ${st.clue}`, 'info');
      gainCharXp(s, 10, 'study');
      if (i + 1 < t.steps.length) return { ok: true, msg: st.clue };
      L.done.push(t.id);
      if (t.truth === 'false') { gainCharXp(s, 15, 'study'); return { ok: true, msg: t.falseText ?? 'The tale was false.' }; }
      if (t.site) revealSite(s, t.site);
      const sys = t.knowledge ? find('ancientSystem', t.knowledge) : undefined;
      if (sys && learnKnowledge(s, sys.id)) log(s, `Lost knowledge recovered: ${sys.name}. "${sys.philosophy}"`, 'gold');
      applyEffects(s, t.reward, ctx);
      gainCharXp(s, 40, 'discovery');
      const site = t.site ? find('dungeon', t.site)?.name ?? find('location', t.site)?.name : undefined;
      return { ok: true, msg: `${st.clue}${site ? ` You have found ${site}.` : ''}` };
    },
  });
  registerActionOptions<{ tale: string }>('investigate_folktale', s => lore(s).heard.filter(id => currentStep(s, id)?.location === s.location)
    .map(id => ({ params: { tale: id }, label: find('folktale', id)!.name })));

  registerAction<{ combo: string }>({
    id: 'combine_ancient', name: 'Combine ancient and modern', category: 'study', slots: 0,
    minutes: (_s, p) => (find('ancientCombination', p?.combo)?.days ?? 10) * DAY, fatigueKey: (_s, p) => `combo:${p?.combo}`,
    desc: 'Work recovered knowledge into what you already know, until something new comes out.',
    available: (s, p) => {
      if (!lore(s).knowledge.length) return 'hidden';
      if (!p?.combo) return combinable(s).length ? 'Choose what to combine' : 'Nothing you know fits the old knowledge yet';
      return combinable(s).some(c => c.id === p.combo) ? true : 'You cannot combine that';
    },
    run: (s, p) => {
      const c = find('ancientCombination', p!.combo)!; const L = lore(s); const tries = L.tries[c.id] ?? 0;
      const r = rollCheck(s, { dc: Math.max(6, c.dc - 2 * tries), label: 'combine', using: [{ attr: 'intellect' }, { attr: 'willpower' }] } as never);
      if (r.tier === 'fail') { L.tries[c.id] = tries + 1; return { ok: true, msg: 'The two halves will not fit yet. You are closer.' }; }
      L.combos.push(c.id);
      gainCharXp(s, 50, 'study');
      log(s, `New technique: ${c.name}. ${c.desc}`, 'gold');
      return { ok: true, msg: `You create ${c.name}, something no one living knows.` };
    },
  });
  registerActionOptions<{ combo: string }>('combine_ancient', s => combinable(s).map(c => ({ params: { combo: c.id }, label: `${c.name} (${find('ancientSystem', c.ancient)?.name} + ${c.modernText})` })));

  registerCombatProvider({
    id: O,
    options: s => knownCombos(s).map(c => ({
      id: `combo:${c.id}`, name: c.name, system: O, desc: c.desc, kind: c.kind, power: c.power, cost: c.cost, tags: [`mech:${c.mechanic}`, 'ancient'],
    })),
  });

  // exploring the right place can, rarely, find a hidden dungeon without a clue (roadmap §6.14)
  registerPostAction('lore:hidden', s => {
    const L = lore(s);
    const now = s.stats.explores ?? 0;
    if (now <= L.explores) { L.explores = now; return; }
    L.explores = now;
    for (const d of all('dungeon')) {
      const p = hiddenChance(s, d.id);
      if (p > 0 && withDerivedRng(s, `hidden:${d.id}:${now}`, () => chance(s, p))) {
        revealSite(s, d.id);
        log(s, `${d.hidden!.clue} You have found ${d.name}, a place on no map.`, 'gold');
      }
    }
  });
  void z;
}
