/**
 * Apprentices & lineage tree (§14). The hero is the root ("hero", generation 0). Each lineage member is an NPC with
 * `mentor` and `generation` set and an ApprenticeRec in s.sys.social.appr.
 */
import { setNpcAge,
  tracks, rankOf, modded, rint, rand, chance, pick, relation, addRel, addMeter, getMeter, log, endRun, find, type RunState, type NpcRuntime,
} from '../../core';
import {
  EXPERT_RULES, SKILL_XP, EXPERT_SKILL, FAMOUS_SKILL, LINEAGE_WIN_DEPTH, LINEAGE_WIN_REQUIRES_FOUNDING, STIPEND, INSTITUTION_UPKEEP,
  SUB_APPRENTICE_P, SUB_APPRENTICE_P_FOUNDED, LINEAGE_WIN_SKILL, LINEAGE_WIN_MIN_SEASONS,
} from './config';
import { generateNpc, baseLoyalty, meet } from './npcs';
import { soc, type ApprenticeRec, type Placement } from './state';
import { atTier } from './tiers';

export const HERO = 'hero';
export interface ExpertTrack { key: string; rank: number; min: number; skill: string }

/** Progress tracks where the hero is at least Expert (§14 thresholds). */
export function expertTracks(s: RunState): ExpertTrack[] {
  const out: ExpertTrack[] = [];
  for (const [key, t] of Object.entries(tracks(s))) {
    const rule = EXPERT_RULES.find(r => r.match(key));
    if (rule && t.rank >= rule.min) out.push({ key, rank: t.rank, min: rule.min, skill: rule.skill(key) });
  }
  return out.sort((a, b) => (b.rank - b.min) - (a.rank - a.min) || a.key.localeCompare(b.key));
}
/** Hero rank for an NPC skill key ("smith" also matches a "smithing" track). */
export function heroRank(s: RunState, skill: string): number {
  if (skill === 'smith') return Math.max(rankOf(s, 'smith'), rankOf(s, 'smithing'));
  return rankOf(s, skill);
}
export const founded = (s: RunState) => typeof s.flags.founded === 'string' && !!soc(s).institution;

/** The town has asked a hero who has served it to teach one of its young (flag set by systems/outings): one apprentice, with no Expert rank needed. */
export const townAsked = (s: RunState) => !!s.flags['town:takes_pupil'];
/** the age at which the town's child begins */
const CHILD_PUPIL = 11;
/** what such a hero passes on: whatever they are best at */
function teachable(s: RunState): ExpertTrack[] {
  const ex = expertTracks(s);
  if (ex.length || !townAsked(s)) return ex;
  const best = Object.entries(tracks(s)).filter(([key]) => EXPERT_RULES.some(r => r.match(key))).sort((a, b) => b[1].rank - a[1].rank || b[1].xp - a[1].xp || a[0].localeCompare(b[0]))[0];
  const skill = best ? EXPERT_RULES.find(r => r.match(best[0]))!.skill(best[0]) : 'alchemy';
  return [{ key: best?.[0] ?? 'alchemy', rank: Math.max(1, best?.[1].rank ?? 1), min: 1, skill }];
}

/** Apprentice capacity: 1 at Expert, +1 per rank beyond (max 4), +1 per extra Expert track; ×2+1 with an institution. */
export function capacity(s: RunState): number {
  const ex = expertTracks(s);
  if (!ex.length) return townAsked(s) ? 1 : 0;
  let cap = Math.min(4, 1 + (ex[0].rank - ex[0].min)) + (ex.length - 1);
  if (founded(s)) cap = cap * 2 + 1;
  return Math.max(0, Math.floor(modded(s, 'apprentices:cap', cap)));
}

export const rec = (s: RunState, id: string): ApprenticeRec | undefined => soc(s).appr[id];
/** Whether this member is still part of the hero's lineage (no defected link up the chain; dead ancestors still count). */
export function connected(s: RunState, id: string): boolean {
  let node: string | undefined = id; let guard = 0;
  while (node && node !== HERO && guard++ < 50) {
    const r = soc(s).appr[node];
    if (!r || r.defected) return false;
    node = s.npcs[node]?.mentor;
  }
  return node === HERO;
}
/** Living, connected lineage members (any generation). */
export function members(s: RunState): NpcRuntime[] {
  return Object.keys(soc(s).appr).map(id => s.npcs[id]).filter(n => n && n.alive && connected(s, n.id));
}
export function directApprentices(s: RunState): NpcRuntime[] { return members(s).filter(n => n.mentor === HERO); }
export function lineageDepth(s: RunState): number { return members(s).reduce((a, n) => Math.max(a, n.generation ?? 0), 0); }
export function studentsOf(s: RunState, id: string): NpcRuntime[] { return members(s).filter(n => n.mentor === id); }

export interface TreeNode { id: string; name: string; generation: number; skill: number; track: string; alive: boolean; status: string[]; students: TreeNode[] }
/** Full lineage tree for the UI (includes the dead, excludes defectors' branches). */
export function lineageTree(s: RunState, root = HERO): TreeNode[] {
  return Object.keys(soc(s).appr).map(id => s.npcs[id]).filter(n => n && n.mentor === root && !soc(s).appr[n.id].defected).map(n => {
    const r = soc(s).appr[n.id];
    const status = [r.placement, r.famous && 'famous', r.disgraced && 'disgraced', r.corrupted && 'corrupted', r.challenge !== undefined && 'challenging'].filter(Boolean) as string[];
    return { id: n.id, name: n.name, generation: n.generation ?? 1, skill: n.skills[r.track] ?? 0, track: r.track, alive: n.alive, status, students: lineageTree(s, n.id) };
  });
}

function rollTalent(s: RunState) { return Math.max(1, Math.min(5, rint(s, 1, 3) + rint(s, 0, 2))); }
const SIDE_SKILLS = ['martial', 'alchemy', 'smith', 'tamer', 'faith', 'trade', 'intrigue'];

/** Can the hero take this NPC (or a fresh recruit when id is omitted)? Returns why not. */
export function canTake(s: RunState, id?: string): true | string {
  // without Expert rank it is only ever a child of Millbrook, taken on there
  if (!expertTracks(s).length && townAsked(s) && (id || s.location !== 'millbrook')) return 'The town asked you to teach one of its own children, in Millbrook';
  if (!teachable(s).length) return 'You must reach Expert in some discipline first';
  if (directApprentices(s).length >= capacity(s)) return 'No room for another apprentice';
  if (id) {
    const n = s.npcs[id];
    if (!n || !n.alive) return 'They are not available';
    if (soc(s).appr[id]) return 'Already part of a lineage';
    if (n.echo) return 'An echo cannot be taught';
    if ((s.relations[id]?.value ?? 0) < 6) return 'They do not know you well enough';
    const best = Math.max(0, ...Object.values(n.skills));
    if (best >= teachable(s)[0].rank) return 'They have nothing to learn from you';
  }
  return true;
}

/** Take an apprentice. Without an id a promising youngster is found at the current location. */
export function takeApprentice(s: RunState, id?: string, opts: { track?: string } = {}): NpcRuntime | undefined {
  if (canTake(s, id) !== true) return undefined;
  const ex = teachable(s);
  const n = id ? s.npcs[id] : generateNpc(s, { role: 'apprentice', young: true, location: s.location });
  let track = opts.track && ex.some(e => e.skill === opts.track) ? opts.track : undefined;
  track ??= ex.find(e => (n.skills[e.skill] ?? 0) > 0)?.skill ?? ex[0].skill;
  n.mentor = HERO; n.generation = 1;
  n.skills[track] = Math.max(1, n.skills[track] ?? 0);
  const other = pick(s, SIDE_SKILLS.filter(k => k !== track));
  soc(s).appr[n.id] = { track, xp: 0, talent: rollTalent(s), affinities: [track, other], since: s.clock.turn, unpaid: 0 };
  meet(s, n.id);
  const r = relation(s, n.id);
  r.loyalty = Math.max(r.loyalty, baseLoyalty(n) + 15);
  addRel(s, n.id, 10);
  if (!r.tags.includes('apprentice')) r.tags.push('apprentice');
  delete soc(s).transient[n.id];
  s.stats.apprentices = (s.stats.apprentices ?? 0) + 1;
  // a child of the town taken on this way sleeps and eats at home: no stipend is owed
  if (!expertTracks(s).length) { s.flags[`town:pupil:${n.id}`] = true; setNpcAge(s, n, CHILD_PUPIL); n.young = true; }
  log(s, `${n.name} becomes your apprentice (${track}).`, 'good');
  return n;
}

/** Add XP to a lineage member's skill; returns skill points gained. */
export function trainMember(s: RunState, id: string, xp: number): number {
  const n = s.npcs[id]; const r = soc(s).appr[id];
  if (!n || !r) return 0;
  const teacher = n.mentor === HERO ? heroRank(s, r.track) : (s.npcs[n.mentor ?? '']?.skills[r.track] ?? 0);
  const cap = Math.min(10, teacher + 1);
  r.xp += xp;
  let ups = 0;
  while ((n.skills[r.track] ?? 0) < cap && r.xp >= SKILL_XP(n.skills[r.track] ?? 0)) {
    r.xp -= SKILL_XP(n.skills[r.track] ?? 0);
    n.skills[r.track] = (n.skills[r.track] ?? 0) + 1; ups++;
  }
  if ((n.skills[r.track] ?? 0) >= cap) r.xp = Math.min(r.xp, SKILL_XP(n.skills[r.track] ?? 0) - 1);
  if (!r.famous && (n.skills[r.track] ?? 0) >= FAMOUS_SKILL) {
    r.famous = true;
    const fame = Math.round(15 / Math.max(1, n.generation ?? 1));
    addMeter(s, 'fame', fame);
    log(s, `${n.name} of your lineage is renowned as a master. (+${fame} Fame)`, 'gold');
  }
  return ups;
}

/** Teaching action (your time raises their skill). */
export function teach(s: RunState, id: string, scale: number, slots = 1): number {
  const r = soc(s).appr[id];
  const xp = Math.round((8 + 4 * r.talent) * slots * scale);
  const ups = trainMember(s, id, xp);
  const rel = relation(s, id);
  rel.loyalty = Math.min(100, rel.loyalty + Math.round(4 * scale * Math.min(2, slots)));
  addRel(s, id, Math.max(1, Math.round(3 * scale)));
  return ups;
}

function sever(s: RunState, n: NpcRuntime, why: string, rel = -30) {
  const r = soc(s).appr[n.id];
  if (!r) return;
  r.defected = true; r.placement = undefined;
  addRel(s, n.id, rel);
  const st = soc(s); st.companions = st.companions.filter(c => c !== n.id);
  log(s, why, 'bad');
}
export function defect(s: RunState, n: NpcRuntime) {
  const rivals = Object.values(s.npcs).filter(x => x.alive && x.id !== n.id && !soc(s).appr[x.id] && atTier(s, x.id, 'rival'));
  if (rivals.length) {
    const to = pick(s, rivals);
    sever(s, n, `${n.name} has left your tutelage to serve your rival ${to.name}.`);
    n.mentor = to.id;
  } else sever(s, n, `${n.name} has left your tutelage to make their own way.`);
  s.stats.defections = (s.stats.defections ?? 0) + 1;
}

/** Season hook: stipends, institution upkeep. */
export function upkeep(s: RunState) {
  const st = soc(s);
  for (const n of directApprentices(s)) {
    const r = st.appr[n.id];
    if (s.flags[`town:pupil:${n.id}`]) continue;
    if (s.gold >= STIPEND) { s.gold -= STIPEND; r.unpaid = 0; }
    else { r.unpaid++; const rel = relation(s, n.id); rel.loyalty = Math.max(0, rel.loyalty - 10); rel.value = Math.max(-100, rel.value - 5); log(s, `You could not pay ${n.name}'s stipend.`, 'bad'); }
  }
  const inst = st.institution;
  if (inst) {
    const fee = INSTITUTION_UPKEEP * (find('location', inst.location)?.tier ?? 1);
    if (s.gold >= fee) { s.gold -= fee; inst.unpaid = 0; }
    else {
      inst.unpaid++; addMeter(s, 'prestige', -3);
      log(s, `${inst.name} cannot meet its costs this season.`, 'bad');
      if (inst.unpaid >= 4) { log(s, `${inst.name} closes its doors.`, 'bad'); st.institution = undefined; delete s.flags.founded; addMeter(s, 'prestige', -10); }
    }
  }
}

function resolvePlacement(s: RunState, n: NpcRuntime, r: ApprenticeRec) {
  const skill = n.skills[r.track] ?? 0;
  switch (r.placement) {
    case 'contract': {
      if (chance(s, Math.min(0.9, 0.4 + 0.1 * skill))) {
        const gold = 8 * Math.max(1, skill) + rint(s, 0, 10);
        s.gold += gold; addMeter(s, 'fame', 1 + Math.floor(skill / 2));
        trainMember(s, n.id, 10);
        log(s, `${n.name} completes a contract in your name (+${gold} gold).`, 'good');
      } else if (chance(s, 0.15)) killMember(s, n, `${n.name} was killed on a contract.`);
      else { relation(s, n.id).loyalty -= 5; log(s, `${n.name} fails a contract and returns bruised.`, 'bad'); }
      r.placement = undefined; break;
    }
    case 'arena': {
      if (r.arenaHandled) break;
      if (chance(s, Math.min(0.85, 0.3 + 0.08 * skill))) {
        s.gold += 6 + skill * 2; addMeter(s, 'fame', 3);
        trainMember(s, n.id, 8);
        log(s, `${n.name} wins a bout in the colosseum.`, 'good');
      } else if (chance(s, 0.1)) killMember(s, n, `${n.name} fell in the arena.`);
      else log(s, `${n.name} loses a bout in the colosseum.`, 'info');
      r.placement = undefined; break;
    }
    case 'guild': addMeter(s, 'influence', 1 + Math.floor(skill / 3)); trainMember(s, n.id, 4); break;
    case 'court': {
      addMeter(s, 'influence', 2 + Math.floor(skill / 2));
      if (chance(s, 0.03)) disgrace(s, n, r, `${n.name} is caught up in a court scandal.`);
      break;
    }
  }
}
export function killMember(s: RunState, n: NpcRuntime, text: string) {
  n.alive = false;
  const r = soc(s).appr[n.id]; if (r) r.placement = undefined;
  soc(s).companions = soc(s).companions.filter(c => c !== n.id);
  log(s, text, 'bad');
}
function disgrace(s: RunState, n: NpcRuntime, r: ApprenticeRec, text: string) {
  if (r.disgraced) return;
  r.disgraced = true;
  addMeter(s, 'prestige', -Math.round(10 / Math.max(1, n.generation ?? 1)));
  log(s, `${text} Your Prestige suffers.`, 'bad');
}

/** Season hook: placements, growth, sub-apprentices, risks, income, lineage win. */
export function lineageSeason(s: RunState) {
  const st = soc(s);
  const isFounded = founded(s);
  for (const n of members(s)) {
    const r = st.appr[n.id];
    if (r.placement) resolvePlacement(s, n, r);
    if (!n.alive) continue;
    // growth
    const mentorSkill = n.mentor === HERO ? 0 : (s.npcs[n.mentor ?? '']?.skills[r.track] ?? 0);
    trainMember(s, n.id, r.talent * 2 + mentorSkill + (isFounded ? 3 : 0));
    // their own apprentices
    const skill = n.skills[r.track] ?? 0;
    if (skill >= EXPERT_SKILL && !r.corrupted) {
      const room = 1 + Math.floor((skill - EXPERT_SKILL) / 2);
      if (studentsOf(s, n.id).length < room && chance(s, isFounded ? SUB_APPRENTICE_P_FOUNDED : SUB_APPRENTICE_P)) {
        const c = generateNpc(s, { role: 'apprentice', young: true, location: n.location, mentor: n.id, generation: (n.generation ?? 1) + 1 });
        c.skills[r.track] = Math.max(1, c.skills[r.track] ?? 0);
        st.appr[c.id] = { track: r.track, xp: 0, talent: rollTalent(s), affinities: [r.track], since: s.clock.turn, unpaid: 0 };
        log(s, `${n.name} has taken an apprentice of their own: ${c.name}. Your lineage grows.`, 'good');
      }
    }
    risks(s, n, r);
  }
  // income scales with tree size and members' skill (§14)
  const ms = members(s);
  if (ms.length) {
    const experts = ms.filter(n => (n.skills[st.appr[n.id].track] ?? 0) >= EXPERT_SKILL).length;
    const inf = Math.floor(ms.length / 2) + (isFounded ? 1 : 0);
    if (inf) addMeter(s, 'influence', inf);
    const pres = Math.floor(experts / 2) + (isFounded && experts ? 1 : 0);
    if (pres) addMeter(s, 'prestige', pres);
  }
  checkLineageWin(s);
}

function risks(s: RunState, n: NpcRuntime, r: ApprenticeRec) {
  if (chance(s, 0.003)) { killMember(s, n, `${n.name} of your lineage has died.`); return; }
  if (n.honor < 0 && !r.disgraced && chance(s, 0.004)) disgrace(s, n, r, `${n.name} disgraces your name.`);
  if (n.mentor !== HERO) {
    if (n.personality.includes('scheming') && chance(s, 0.005)) sever(s, n, `${n.name} breaks from your lineage.`, -10);
    return;
  }
  const rel = relation(s, n.id);
  if (rel.loyalty < 20 && chance(s, ((20 - rel.loyalty) / 100) * 0.5)) { defect(s, n); return; }
  // challenge: a student who equals the master may demand a duel for their independence
  const skill = n.skills[r.track] ?? 0;
  // a town child does not call out a teacher who never claimed to be a master
  if (s.flags[`town:pupil:${n.id}`] && !expertTracks(s).length && skill < EXPERT_SKILL) return;
  if (r.challenge === undefined && skill >= heroRank(s, r.track) && (n.personality.includes('proud') || n.personality.includes('ambitious')) && chance(s, 0.15)) {
    r.challenge = s.clock.turn;
    log(s, `${n.name} challenges you to a duel for their independence.`, 'bad');
  } else if (r.challenge !== undefined && s.clock.turn - r.challenge >= 4) {
    sever(s, n, `${n.name} leaves, claiming you were afraid to answer their challenge.`, -20);
    addMeter(s, 'honor', -3);
  }
}

export function checkLineageWin(s: RunState) {
  if (s.status !== 'active') return;
  const depth = lineageDepth(s);
  soc(s).lineageDepth = Math.max(soc(s).lineageDepth, depth);
  // Phase 4: a generation-3+ member must have reached real skill, and the institution must have stood a while.
  const masters = members(s).filter(n => (n.generation ?? 0) >= LINEAGE_WIN_DEPTH && (n.skills[soc(s).appr[n.id].track] ?? 0) >= LINEAGE_WIN_SKILL);
  const inst = soc(s).institution;
  const aged = !!inst && s.clock.turn - inst.founded >= LINEAGE_WIN_MIN_SEASONS;
  if (masters.length && (!LINEAGE_WIN_REQUIRES_FOUNDING || (founded(s) && aged))) {
    endRun(s, 'win', 'founder_lineage', `${soc(s).institution?.name ?? 'Your lineage'} has passed your teaching down ${depth} generations. It will outlive you.`);
  }
}

export function placeApprentice(s: RunState, id: string, where: Placement) {
  const r = soc(s).appr[id];
  r.placement = where; r.placedTurn = s.clock.turn; r.arenaHandled = undefined;
  soc(s).companions = soc(s).companions.filter(c => c !== id);
}
export const _rand = rand; export const _getMeter = getMeter;
