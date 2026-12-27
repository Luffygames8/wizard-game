/** Player actions for beasts (§9). All repeatable ones declare a fatigueKey and scale gains with ctx.scale. */
import { hasWork, useWork } from '../../core/mastery';
import { deed } from '../../core/deeds';
import { registerAction, REG, find, all, calendar, gainCharXp, DAY, travelMinutes, chance, applyEffects, bump, evalCond, track, breakthrough, rollCheck, addMeter, type RunState, rollPro, } from '../../core';
import {
  st, findBeast, addBondXp, addLoyalty, tamerXp, tamerRank, removeBeast, checkCap, hasRoom, hasAbility, slotCap,
  BREED_MIN_RANK, TAMER_TRACK, rarityIdx, beastDef, type BeastInst,
} from './model';
import { attemptTame, tamePlan } from './taming';
import { tendEggs, breedCheck, breed, BREED_GOLD } from './eggs';
import { shareExperience } from './model';
import { bondPath, ritualOpen, REGION_ELEMENTS } from './bonding';

const C = 'beasts';
const hidden = 'hidden';
const anyBeasts = (s: RunState) => st(s).party.length > 0;
/** encounter flags "encounter:<beastId>" are set by events; they expire at season end */
export const encounters = (s: RunState) => Object.keys(s.flags).filter(k => k.startsWith('encounter:') && s.flags[k]).map(k => k.slice(10));
const scoutBeast = (s: RunState) => st(s).party.find(b => b.injured <= 0 && hasAbility(b, 'scout'));
const flyBeast = (s: RunState) => st(s).party.find(b => b.injured <= 0 && b.bond >= 2 && hasAbility(b, 'fly'));

export function installActions() {
  registerAction<{ beast?: string }>({
    id: 'train_beast', name: 'Spend time with a beast', category: C, slots: 0, minutes: 2 * DAY, fatigueKey: 'beast_train',
    desc: 'Quiet days together: play, grooming, drills. Builds trust; deeper bonds need the experiences your beast cares about.',
    available: (s, p) => {
      if (!anyBeasts(s)) return hidden;
      const b = findBeast(s, p?.beast);
      if (!b) return 'No such beast';
      if (b.injured > 0) return `${b.name} is recovering`;
      return (s.res.stamina?.cur ?? 0) >= 5 ? true : 'Too tired';
    },
    run: (s, p, ctx) => {
      const b = findBeast(s, p?.beast)!;
      applyEffects(s, [{ op: 'res', id: 'stamina', amount: -5 }], ctx);
      const g = addBondXp(s, b, 12, 'train', ctx.scale, ctx.notes) + shareExperience(s, b, 'trust', ctx.notes);
      addLoyalty(b, 3 * ctx.scale);
      tamerXp(s, 10, 'train', ctx.scale);
      return { ok: true, msg: `You spend time with ${b.name} (+${g} bond).` };
    },
  });

  registerAction({
    id: 'beast_season', name: 'A season with your beasts', category: C, slots: 4, fatigueKey: 'beast_season',
    desc: 'Spend the whole season roaming with your beasts: trust and the road together.',
    available: (s) => {
      if (!anyBeasts(s)) return hidden;
      return s.clock.slot !== 0 ? 'Needs a whole season' : true;
    },
    run: (s, _p, ctx) => {
      for (const b of st(s).party) {
        addBondXp(s, b, 10, 'season', ctx.scale, ctx.notes); addLoyalty(b, 8 * ctx.scale);
        shareExperience(s, b, 'trust', ctx.notes); shareExperience(s, b, 'travel', ctx.notes);
        if (beastDef(b.def)?.habitats.includes(find('location', s.location)?.region ?? '')) shareExperience(s, b, 'habitat', ctx.notes);
      }
      tamerXp(s, 25, 'train', ctx.scale);
      return { ok: true, msg: 'A long season in the wilds with your companions.' };
    },
  });

  registerAction<{ beast?: string }>({
    id: 'beast_attune', name: 'Share an elemental experience', category: C, slots: 0, minutes: DAY, fatigueKey: 'beast_attune',
    desc: 'Stand in the storm, the forge-heat or the grave-cold with your beast: where its element runs strong, or through your own magic of that element.',
    available: (s, p) => {
      if (!anyBeasts(s)) return hidden;
      const b = findBeast(s, p?.beast); if (!b) return 'No such beast';
      return elementHere(s, b) ? true : `Nothing of ${beastDef(b.def)?.element} here, and you know no such magic`;
    },
    run: (s, p, ctx) => {
      const b = findBeast(s, p?.beast)!; const el = elementHere(s, b)!;
      const g = shareExperience(s, b, 'element', ctx.notes, el);
      tamerXp(s, 6, 'care', ctx.scale);
      return { ok: true, msg: g ? `${b.name} drinks in the ${el} with you (+${g} bond).` : `${b.name} has had its fill of ${el} this season.` };
    },
  });
  registerAction<{ beast?: string }>({
    id: 'beast_ritual', name: 'Keep a beast\'s rite', category: C, slots: 0, minutes: 3 * DAY, fatigueKey: 'beast_ritual',
    desc: 'Some beasts bond through a rite of their kind, held at the right season and place.',
    available: (s, p) => {
      if (!anyBeasts(s)) return hidden;
      const b = findBeast(s, p?.beast); if (!b) return 'No such beast';
      return ritualOpen(s, b, calendar(s).season);
    },
    run: (s, p, ctx) => {
      const b = findBeast(s, p?.beast)!;
      const g = shareExperience(s, b, 'ritual', ctx.notes);
      addLoyalty(b, 5);
      const text = bondPath(beastDef(b.def)).ritual?.text;
      return { ok: true, msg: `${text ? `${text} ` : ''}${b.name} will remember this (+${g} bond).` };
    },
  });
  registerAction<{ beast?: string }>({
    id: 'beast_commune', name: 'Listen to a beast', category: C, slots: 0, minutes: 4 * 60, fatigueKey: 'beast_commune',
    desc: 'At bond 4 a beast can tell you what it has seen and smelled: hidden paths, danger, things that are not what they seem.',
    available: (s, p) => {
      if (!anyBeasts(s)) return hidden;
      const b = findBeast(s, p?.beast); if (!b) return 'No such beast';
      if (b.bond < 4) return 'Needs bond 4';
      return s.flags[`communed:${b.uid}`] === s.clock.turn ? 'It has told you all it knows this season' : true;
    },
    run: (s, p, ctx) => {
      const b = findBeast(s, p?.beast)!;
      s.flags[`communed:${b.uid}`] = s.clock.turn;
      const loc = find('location', s.location);
      const hiddenWay = Object.keys(loc?.connections ?? {}).find(n => !s.discovered.includes(n));
      if (hiddenWay) { applyEffects(s, [{ op: 'discover', location: hiddenWay }], ctx); return { ok: true, msg: `${b.name} leads you to a way you had not seen.` }; }
      gainCharXp(s, 20, 'discovery');
      return { ok: true, msg: `${b.name} tells you, in its way, about the land around you.` };
    },
  });

  registerAction<{ beast?: string }>({
    id: 'tame_beast', name: 'Attempt to tame', category: C, slots: 1, fatigueKey: 'tame',
    desc: 'Try to win over a wild beast you have encountered.',
    available: (s, p) => {
      const enc = encounters(s);
      if (!enc.length) return hidden;
      const id = p?.beast ?? enc[0];
      if (!enc.includes(id)) return 'No such beast nearby';
      const plan = tamePlan(s, id);
      return plan.ok ? ((s.res.stamina?.cur ?? 0) >= 5 ? true : 'Too tired') : plan.why!;
    },
    run: (s, p, ctx) => {
      const id = p?.beast ?? encounters(s)[0];
      applyEffects(s, [{ op: 'res', id: 'stamina', amount: -5 }], ctx);
      const tier = attemptTame(s, id, 0, ctx);
      if (tier !== 'partial') delete s.flags[`encounter:${id}`];
      return { ok: true, msg: `Taming: ${tier}` };
    },
  });

  registerAction({
    id: 'incubate_eggs', name: 'Tend your eggs', category: C, slots: 1, fatigueKey: 'incubate',
    desc: 'Give your eggs warmth, mana, moonlight, song… whatever you can provide here and now.',
    available: (s) => (st(s).eggs.length ? true : hidden),
    run: (s, _p, ctx) => {
      const n = tendEggs(s, ctx);
      if (n) tamerXp(s, 3 * n, 'care', ctx.scale);
      return { ok: true, msg: n ? 'The eggs stir.' : 'You do what you can.' };
    },
  });

  // Phase 4: the bond power system lists breakthrough ranks (4, 7) but nothing could pass them, so every Tamer stalled
  // at Keeper. The Tamer's breakthrough is a proving with a deeply bonded companion.
  registerAction({
    id: 'tamer_trial', name: 'Tamer\'s proving', category: C, slots: 2,
    desc: 'Prove your mastery with your closest companion. Needs a healthy beast bonded deeply enough for the rank you seek, or two different difficult cases you have brought round for others.',
    available: (s) => {
      if (!track(s, TAMER_TRACK)?.ready) return hidden;
      if (s.flags['tamer_trial:turn'] === s.clock.turn) return 'Already tried this season';
      const n = tamerTrialNeeds(s);
      // S17.1: difficult cases brought round for other people stand as proof for somebody without the companion for it
      return tamerTrialBeast(s) || hasWork(s, 'bond', n.rank) ? true : `Needs a healthy beast at Bond ${n.bond}${n.rarity ? ' of rare stock or better' : ''}`;
    },
    run: (s, _p, ctx) => {
      s.flags['tamer_trial:turn'] = s.clock.turn;
      const n = tamerTrialNeeds(s), b = tamerTrialBeast(s);
      if (!b) useWork(s, 'bond', n.rank);
      const roll = rollPro(s, { dc: n.dc, using: [{ tamer: true }, { attr: 'charisma' }, { attr: 'willpower' }], label: 'tamer_trial' }, 'bond', TAMER_TRACK, true);
      const ok = roll.tier === 'success' || roll.tier === 'crit';
      breakthrough(s, TAMER_TRACK, ok);
      // cases brought round already stand on the record; only a proving with a companion is a new accomplishment
      if (ok && b) deed(s, { craft: 'beasts', kind: 'trial', diff: n.dc >= 18 ? 4 : 2 });
      if (ok && b) addLoyalty(b, 10);
      if (ok && find('meter', 'prestige')) addMeter(s, 'prestige', 5);
      if (!ok && b) { addLoyalty(b, -5); ctx.notes.push(`${b.name} senses your doubt.`); }
      return { ok: true, msg: ok ? (b ? `With ${b.name} at your side, you cross a threshold in the Tamer's art.` : 'The animals you brought round speak for you, and you cross a threshold in the Tamer\'s art.') : 'The proving goes badly. You will have to earn your way back.' };
    },
  });

  registerAction<{ a?: string; b?: string }>({
    id: 'breed_beasts', name: 'Breed two beasts', category: C, slots: 2, fatigueKey: 'breed',
    desc: `Pair two bonded beasts (Bond 3+) to produce an egg with inherited traits. Tamer rank ${BREED_MIN_RANK}+.`,
    available: (s, p) => {
      if (st(s).party.length < 2) return hidden;
      if (tamerRank(s) < BREED_MIN_RANK) return `Requires Tamer rank ${BREED_MIN_RANK}`;
      if (s.gold < BREED_GOLD) return `Needs ${BREED_GOLD} gold`;
      const [a, b] = pair(s, p);
      return breedCheck(s, a, b);
    },
    run: (s, p, ctx) => {
      const [a, b] = pair(s, p);
      applyEffects(s, [{ op: 'gold', amount: -BREED_GOLD }], ctx);
      const egg = breed(s, a!, b!, ctx);
      return { ok: true, msg: egg ? 'An egg!' : 'No egg this time.' };
    },
  });

  registerAction<{ beast?: string }>({
    id: 'release_beast', name: 'Release a beast', category: C, slots: 0,
    desc: 'Set a beast free. This is permanent — though it may remember you one day.',
    available: (s, p) => (!anyBeasts(s) ? hidden : findBeast(s, p?.beast) ? true : 'No such beast'),
    run: (s, p, ctx) => { const b = removeBeast(s, findBeast(s, p?.beast)!.uid, 'released', ctx.notes)!; return { ok: true, msg: `You release ${b.name}.` }; },
  });

  registerAction<{ index?: number }>({
    id: 'beast_accept', name: 'Take in the waiting beast', category: C, slots: 0,
    available: (s, p) => {
      const w = st(s).waiting;
      if (!w.length) return hidden;
      if (!w[p?.index ?? 0]) return 'No such beast';
      return hasRoom(s) ? true : `Party full (${slotCap(s)}): release a beast first`;
    },
    run: (s, p, ctx) => {
      const [inst] = st(s).waiting.splice(p?.index ?? 0, 1);
      st(s).party.push(inst);
      s.flags[`tamed:${inst.def}`] = true;
      ctx.notes.push(`${inst.name} joins you`);
      checkCap(s);
      return { ok: true, msg: `${inst.name} joins your party.` };
    },
  });
  registerAction<{ index?: number }>({
    id: 'beast_refuse', name: 'Let the waiting beast go', category: C, slots: 0,
    available: (s, p) => (!st(s).waiting.length ? hidden : st(s).waiting[p?.index ?? 0] ? true : 'No such beast'),
    run: (s, p) => { const [inst] = st(s).waiting.splice(p?.index ?? 0, 1); return { ok: true, msg: `${inst.name} returns to the wild.` }; },
  });

  registerAction({
    id: 'scout_with_beast', name: 'Scout with a beast', category: C, slots: 1, fatigueKey: 'beast_scout',
    desc: 'Send a scouting beast ahead: +2 to checks here this season, and it may find hidden places.',
    available: (s) => (!anyBeasts(s) ? hidden : scoutBeast(s) ? (s.flags[`scouted:${s.location}`] === s.clock.turn ? 'Already scouted here this season' : true) : 'No beast that can scout'),
    run: (s, _p, ctx) => {
      const b = scoutBeast(s)!;
      s.flags[`scouted:${s.location}`] = s.clock.turn;
      const loc = find('location', s.location);
      let found = 0;
      for (const n of Object.keys(loc?.connections ?? {})) {
        if (!s.discovered.includes(n) && find('location', n)?.hidden && chance(s, 0.35 * ctx.scale + b.bond * 0.05)) {
          applyEffects(s, [{ op: 'discover', location: n }], ctx); found++;
        }
      }
      addBondXp(s, b, 6, 'scout', ctx.scale, ctx.notes);
      shareExperience(s, b, beastDef(b.def)?.habitats.includes(loc?.region ?? '') ? 'habitat' : 'travel', ctx.notes);
      tamerXp(s, 6, 'scout', ctx.scale);
      bump(s, 'beastScouts');
      return { ok: true, msg: found ? `${b.name} finds a hidden way.` : `${b.name} scouts the area.` };
    },
  });

  registerAction<{ to?: string }>({
    id: 'fly_travel', name: 'Fly on your beast', category: C, slots: 1, fatigueKey: 'travel',
    desc: 'A flying beast (Bond 2+) carries you along any route four times faster than walking.',
    minutes: (s, p) => travelMinutes(find('location', s.location)?.connections[p?.to ?? ''] ?? 1, 4),
    available: (s, p) => {
      if (!flyBeast(s)) return hidden;
      if (!p?.to) return 'Choose a destination';
      const travel = REG.actions.get('travel');
      return travel?.available ? travel.available(s, { to: p.to }) : 'Cannot travel';
    },
    run: (s, p, ctx) => {
      const r = REG.actions.get('travel')!.run(s, { to: p!.to }, ctx);
      const b = flyBeast(s);
      if (b) addLoyalty(b, -1); // long flights tire them
      return { ok: r.ok, msg: r.msg };
    },
  });
}

function pair(s: RunState, p?: { a?: string; b?: string }): [BeastInst | undefined, BeastInst | undefined] {
  const party = st(s).party;
  if (p?.a && p?.b) return [findBeast(s, p.a), findBeast(s, p.b)];
  const elig = party.filter(x => x.bond >= 3);
  return [elig[0], elig[1]];
}

/** Tamer breakthrough into rank r: a healthy, loyal beast at Bond r−1 (max 5); rank 7 also needs rare stock or better. */
export function tamerTrialNeeds(s: RunState) {
  const r = (track(s, TAMER_TRACK)?.rank ?? 0) + 1;
  return { rank: r, bond: Math.min(5, r - 1), rarity: r >= 7 ? 2 : 0, dc: 10 + 2 * r };
}
function tamerTrialBeast(s: RunState): BeastInst | undefined {
  const n = tamerTrialNeeds(s);
  return st(s).party.filter(b => b.injured <= 0 && b.loyalty >= 20 && b.bond >= n.bond && rarityIdx(beastDef(b.def)?.rarity) >= n.rarity)
    .sort((a, b) => b.bond - a.bond)[0];
}

/** The element a beast can share here: its element runs strong in this region, or the hero knows magic of it. */
function elementHere(s: RunState, b: BeastInst): string | undefined {
  const el = beastDef(b.def)?.element; if (!el || el === 'none') return undefined;
  const region = find('location', s.location)?.region ?? '';
  if ((REGION_ELEMENTS[region] ?? []).includes(el)) return el;
  return all('school').some(sc => sc.element === el && (track(s, `school:${sc.id}`)?.rank ?? 0) >= 1) ? el : undefined;
}
