/**
 * Guild work as a profession (roadmap Phase 5, spec §41):
 *  - registration with evaluation: organisations that evaluate (the Adventurers' Guild) may place a capable applicant
 *    above the first rank (F to D), by character level and the best discipline rank
 *  - contract categories (hunting, gathering, dungeon, escort, investigation, regional); for an evaluating guild every
 *    lawful board contract counts toward rank, not only guild-posted work, so a scout or investigator rises like a fighter
 *  - reputation with officials: earned by service, needed for the upper ranks and for special assignments
 *  - special assignments (missions): once a year from rank 2, chosen from the organisation's list, many of them non-combat
 *  - survey reports: exploring as a member of an evaluating guild earns standing
 *  - rival adventurers who progress on the guild's scale each season, overtake you, retire or die; hall-mates who can
 *    join your party (each adds to contract checks and takes a share of the pay)
 *  - obligations: organisations that require service take standing away from members who neglect it
 */
import { z } from 'zod';
import {
  find, get, rollCheck, withDerivedRng, log, rint, seedFromString, registerAction, registerActionOptions, registerSeasonHook,
  registerPostAction, registerModProvider, registerEffect, character, gainCharXp, tracks, addRel, relation, DAY,
  type RunState,
} from '../../core';
import type { Attr } from '../../data/schemas';
import { generateNpc } from '../social/npcs';
import { st, meter, type Peer } from './state';
import { mainGuild, guildRank, joinHooks, setGuildRank, promoProgress, topRank } from './guilds';

const O = 'institutions';
export const ASSIGNMENT_COOLDOWN = 4;
export const MAX_PARTY = 3;
export const PARTY_SHARE = 0.15;

/** Contract categories of the Adventurers' Guild board. */
export const CONTRACT_CATEGORY: Record<string, string> = {
  hunt: 'hunting', capture: 'hunting', supply: 'gathering', labor: 'gathering', delve: 'dungeon', escort: 'escort', bodyguard: 'escort',
  investigate: 'investigation', research: 'investigation', diplomacy: 'regional', heal: 'regional', ward: 'regional', tutor: 'regional',
  enchant: 'regional', forge: 'regional', court: 'regional', smuggle: 'regional', assassinate: 'regional', arena_fix: 'regional',
};
export const contractCategory = (type: string) => CONTRACT_CATEGORY[type] ?? 'regional';
const COMBAT_TYPES = new Set(['hunt', 'capture', 'delve', 'escort', 'bodyguard', 'assassinate']);

export const peers = (s: RunState) => (st(s).peers ??= []);
const evaluating = (s: RunState) => { const m = mainGuild(s); return m && find('guild', m.id)?.evaluation ? m : undefined; };
const bestDiscipline = (s: RunState) => Math.max(0, ...Object.values(tracks(s)).map(t => t.rank));

/** Registration evaluation: rank 1..3 by character level and best discipline rank. */
export function evaluationRank(s: RunState) {
  const lvl = character(s).level, best = bestDiscipline(s);
  return Math.max(1, Math.min(3, 1 + (lvl >= 8 ? 1 : 0) + (best >= 3 ? 1 : 0)));
}

function makePeers(s: RunState, guildId: string) {
  const g = get('guild', guildId);
  const h = { rng: seedFromString(`${s.seed}:peers:${guildId}:${s.clock.turn}`) };
  const myRank = guildRank(s, guildId);
  const loc = s.location;
  for (let i = 0; i < 5; i++) {
    const rival = i < 3;
    const age = Math.max(16, Math.floor(s.hero.ageSeasons / 4) + rint(h, -2, 6));
    const n = withDerivedRng(s, `peer:${guildId}:${s.clock.turn}:${i}`, () => generateNpc(s, { role: 'adventurer', location: loc, age }));
    const rank = Math.max(1, Math.min(topRank(g) - 1, myRank + rint(h, -1, 1)));
    peers(s).push({ npc: n.id, guild: guildId, rank, progress: rint(h, 0, 20), skill: rint(h, 2, 9), rival });
    const r = relation(s, n.id);
    if (!r.tags.includes('met')) r.tags.push('met');
    if (rival) { if (!r.tags.includes('rival')) r.tags.push('rival'); addRel(s, n.id, -15); }
    else addRel(s, n.id, 5);
  }
}
const peerName = (s: RunState, p: Peer) => s.npcs[p.npc]?.name ?? p.npc;
const rankName = (guildId: string, r: number) => find('guild', guildId)?.ranks[r - 1]?.name ?? `rank ${r}`;

/** Called by contracts after any contract resolves: evaluating guilds count all lawful board work. */
export function adventurerContractDone(s: RunState, c: { guild?: string; type: string; risk: number; illegal: boolean }, tierMult: number) {
  const m = evaluating(s); if (!m || c.guild === m.id || c.illegal || tierMult <= 0) return;
  m.contracts++;
  m.progress += Math.round((8 + 4 * c.risk) * tierMult);
  m.officials = Math.min(100, (m.officials ?? 0) + 1);
  m.lastServiceTurn = s.clock.turn;
}
/** Pay share and check bonus of the party. */
export const partyMembers = (s: RunState) => (mainGuild(s)?.party ?? []).filter(id => s.npcs[id]?.alive);
const partyMult = (n: number) => 1 - PARTY_SHARE * n;
export const partyPayMult = (s: RunState) => partyMult(partyMembers(s).length);

export function assignmentsOf(s: RunState) {
  const m = mainGuild(s); if (!m) return [];
  const g = get('guild', m.id);
  return g.assignments.length ? g.assignments : [{ id: 'guild_business', name: `Guild business for ${g.name}`, using: ['intellect', 'charisma'], combat: false }];
}

export function installAdventurers() {
  joinHooks.push((s, id) => {
    const g = find('guild', id); if (!g) return;
    if (g.evaluation) {
      const r = evaluationRank(s);
      if (r > 1) { setGuildRank(s, id, r); log(s, `The examiners of ${g.name} evaluate you and register you at ${g.ranks[r - 1].name}.`, 'good'); }
      else log(s, `${g.name} registers you at ${g.ranks[0].name}.`, 'info');
    }
    if (!peers(s).some(p => p.guild === id)) makePeers(s, id);
  });

  registerAction<{ id: string }>({
    id: 'guild_assignment', name: 'Special assignment', category: 'guild', slots: 0, minutes: 14 * DAY, fatigueKey: 'guild_assignment',
    desc: 'The officials hand trusted members a mission once a year. Success earns standing, trust and a deed toward the upper ranks.',
    available: (s, p) => {
      const m = mainGuild(s); if (!m) return 'hidden';
      if (guildRank(s, m.id) < 2) return 'From the second rank';
      if ((m.officials ?? 0) < 0) return 'The officials do not trust you';
      if (m.lastAssignmentTurn !== undefined && s.clock.turn - m.lastAssignmentTurn < ASSIGNMENT_COOLDOWN) return 'No assignment for you this year';
      if (!p?.id) return 'Choose an assignment';
      return assignmentsOf(s).some(a => a.id === p.id) ? true : 'Unknown assignment';
    },
    run: (s, p, ctx) => {
      const m = mainGuild(s)!; const rank = guildRank(s, m.id);
      const a = assignmentsOf(s).find(x => x.id === p!.id)!;
      m.lastAssignmentTurn = s.clock.turn;
      const using = a.using.map(x => ({ attr: x as Attr }));
      const r = rollCheck(s, { dc: 8 + 2 * rank, using: a.combat ? [...using, { martial: true as const }, { school: '*' }] : using, label: 'guild_assignment' });
      const party = partyMembers(s).length;
      if (r.tier === 'crit' || r.tier === 'success' || (r.tier === 'partial' && party > 0)) {
        m.assignments = (m.assignments ?? 0) + 1;
        m.progress += 25 + 5 * rank; m.officials = Math.min(100, (m.officials ?? 0) + 8); m.lastServiceTurn = s.clock.turn;
        const pay = Math.round(40 * rank * partyMult(party));
        s.gold += pay; meter(s, 'fame', 1 + Math.floor(rank / 2));
        gainCharXp(s, 40 + 15 * rank, a.combat ? 'combat' : 'discovery');
        for (const id of partyMembers(s)) addRel(s, id, 4);
        ctx.notes.push(`+${pay} gold`);
        return { ok: true, msg: `${a.name}: accomplished.${party ? ' Your party shares the credit.' : ''}` };
      }
      m.officials = (m.officials ?? 0) - 5; m.progress -= 5;
      return { ok: true, msg: `${a.name}: it goes badly. The officials are disappointed.` };
    },
  });
  registerActionOptions<{ id: string }>('guild_assignment', s => assignmentsOf(s).map(a => ({ label: a.name, params: { id: a.id }, hint: `${a.using.join(' / ')}${a.combat ? ', dangerous' : ''}` })));

  registerAction<{ npc: string }>({
    id: 'guild_party_invite', name: 'Invite an adventurer to your party', category: 'guild', slots: 0, minutes: 3 * 60,
    desc: `Up to ${MAX_PARTY} companions: each adds to contract checks and takes a share of the pay.`,
    available: (s, p) => {
      const m = mainGuild(s); if (!m) return 'hidden';
      if (partyMembers(s).length >= MAX_PARTY) return 'Your party is full';
      if (!p?.npc) return 'Choose an adventurer';
      const peer = peers(s).find(x => x.npc === p.npc && x.guild === m.id); if (!peer || !s.npcs[peer.npc]?.alive) return 'Not a guild adventurer';
      if (peer.party) return 'Already in your party';
      if (Math.abs(peer.rank - guildRank(s, m.id)) > 1) return 'Your ranks are too far apart';
      if ((s.relations[peer.npc]?.value ?? 0) < (peer.rival ? 30 : 0)) return peer.rival ? 'Your rival will not work with you' : 'They do not know you well enough';
      return true;
    },
    run: (s, p) => {
      const m = mainGuild(s)!; const peer = peers(s).find(x => x.npc === p!.npc)!;
      peer.party = true; (m.party ??= []).push(peer.npc); addRel(s, peer.npc, 5);
      return { ok: true, msg: `${peerName(s, peer)} joins your party.` };
    },
  });
  registerActionOptions<{ npc: string }>('guild_party_invite', s => {
    const m = mainGuild(s); if (!m) return [];
    return peers(s).filter(p => p.guild === m.id && !p.party && s.npcs[p.npc]?.alive).map(p => ({ label: peerName(s, p), params: { npc: p.npc }, hint: `${rankName(p.guild, p.rank)}${p.rival ? ', your rival' : ''}` }));
  });
  registerAction({
    id: 'guild_party_disband', name: 'Disband your party', category: 'guild', slots: 0, minutes: 30,
    available: s => (partyMembers(s).length ? true : 'hidden'),
    run: s => { const m = mainGuild(s)!; for (const p of peers(s)) p.party = false; m.party = []; return { ok: true, msg: 'Your party goes separate ways.' }; },
  });
  registerModProvider('institutions:party', s => {
    const n = partyMembers(s).length;
    return n ? [{ target: 'check:contract', add: n }] : [];
  });

  registerEffect('guildOfficials', (s, e, ctx) => {
    const m = mainGuild(s); if (!m) return;
    m.officials = Math.max(-100, Math.min(100, (m.officials ?? 0) + e.amount)); ctx.notes.push(`Guild officials ${e.amount >= 0 ? '+' : ''}${e.amount}`);
  }, { owner: O, schema: z.object({ op: z.literal('guildOfficials'), amount: z.number() }).strict() });

  // survey reports: exploration counts for an evaluating guild
  registerPostAction('institutions:survey', s => {
    const n = s.stats.explores ?? 0; const S = st(s) as ReturnType<typeof st> & { seenExplores?: number };
    const prev = S.seenExplores ?? n;
    if (n > prev) { const m = evaluating(s); if (m) { m.progress += 3 * (n - prev); m.lastServiceTurn = s.clock.turn; } }
    S.seenExplores = n;
  });

  registerSeasonHook('institutions:peers', 525, s => {
    const m = mainGuild(s);
    const myRank = m ? guildRank(s, m.id) : 0;
    const h = { rng: seedFromString(`${s.seed}:peers:season:${s.clock.turn}`) };
    for (const p of peers(s)) {
      const n = s.npcs[p.npc]; if (!n?.alive) continue;
      const g = find('guild', p.guild); if (!g) continue;
      // risky work: deaths and retirements
      if (rint(h, 0, 999) < 4 + 2 * p.rank) {
        n.alive = false; n.diedTurn = s.clock.turn; p.party = false;
        if (m?.party) m.party = m.party.filter(id => id !== p.npc);
        if (m?.id === p.guild) log(s, `${n.name}, ${g.ranks[p.rank - 1]?.name} of ${g.name}, dies on a contract.`, 'bad');
        continue;
      }
      p.progress += p.skill * rint(h, 1, 4) + (p.party ? 4 : 0);
      if (p.rank < topRank(g) - 1 && p.progress >= promoProgress(p.rank)) {
        const before = p.rank; p.rank++; p.progress = 0;
        if (m?.id === p.guild) {
          if (p.rival && before <= myRank && p.rank > myRank) log(s, `Your rival ${n.name} is promoted to ${g.ranks[p.rank - 1].name}, above you.`, 'bad');
          else if (p.rival || p.party) log(s, `${n.name} is promoted to ${g.ranks[p.rank - 1].name}.`, 'info');
        }
      }
    }
    // obligations
    if (m) {
      const g = find('guild', m.id);
      if (g?.obligation && s.clock.turn - (m.lastServiceTurn ?? m.joinedTurn) >= g.obligation.every) {
        m.progress -= g.obligation.penalty; m.officials = (m.officials ?? 0) - 10; m.lastServiceTurn = s.clock.turn;
        log(s, `${g.name} reminds you of your obligations: you have not served in a long while.`, 'bad');
      }
    }
  });
}
