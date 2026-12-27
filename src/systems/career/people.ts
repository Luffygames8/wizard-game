/**
 * S16 (docs/S16_SPEC.md): the people of a working life. Clients who remember, connections from shared history, patrons and rivals.
 * Nothing here is progression by talk: every connection comes from work, study or teaching, and opens work without doing it.
 */
import { z } from 'zod';
import {
  acquaintances, all, applyEffects, log, newCtx, npcAge, pick, rankOf, registerAction, registerCondition, registerEffect, rint, rollCheck, startEvent,
  weighted, withDerivedRng, type RunState,
} from '../../core';
import type { Craft, OpportunityDef } from '../../data/schemas';
import { mark, peek, st, standing, type Rival } from './state';

const O = 'career';
/** The crafts that have people of their own written for them so far. */
const PEOPLED = ['smithing', 'beasts', 'research'] as const;
const PEOPLE_GAP = 4, CONTACT_REST = 8, RIVAL_PACE = 16, RIVAL_CAP = 4, PATRON_GAP = 12, PATRON_PATIENCE = 4, PATRON_EVERY = 8;
const PATRON_ROLES = ['merchant', 'trader', 'healer', 'guard', 'noble', 'lord', 'scholar', 'client'];
const RIVAL_ROLE: Record<string, string> = { smithing: 'smith', beasts: 'hunter', research: 'scholar' };
const TRACKS: Record<string, string> = { smithing: 'smithing', beasts: 'tamer', research: 'research' };

/** Being at somebody's side proves nothing by itself: a mark needs the skill to have done that part of it, and is never harder than that skill reaches. */
function shown(s: RunState, craft: Craft, kind: string, diff: number) {
  const rank = rankOf(s, TRACKS[craft]);
  if (rank >= 2) mark(s, craft, `peer_${kind}`, Math.min(diff, rank + 1));
}
const note = (s: RunState, id: string, amount: number) => applyEffects(s, [{ op: 'rel', npc: id, amount }], newCtx({ source: O }));
export const nameOf = (s: RunState, id: string) => s.npcs[id]?.name ?? 'your client';
export const gone = (s: RunState, id: string) => { const n = s.npcs[id]; return !n || !n.alive || n.role === 'retired'; };
export const isRival = (s: RunState, id: string) => Object.values(peek(s)?.rivals ?? {}).some(r => r!.npc === id);

/** Clients who were well served, and people from study or work, whom the hero could turn to. */
export function contacts(s: RunState): string[] {
  const C = peek(s);
  const known = Object.entries(C?.people ?? {}).filter(([id, p]) => !p.soured && p.good > 0 && (p.good >= 2 || (s.relations[id]?.value ?? 0) >= 20)).map(([id]) => id);
  const others = acquaintances(s).map(a => a.npc);
  return [...new Set([...known, ...others])].filter(id => !gone(s, id) && !isRival(s, id) && !C?.people[id]?.soured && (s.relations[id]?.value ?? 0) >= 0).sort();
}
/** Those not drawn on lately. */
export const freeContacts = (s: RunState) => contacts(s).filter(id => { const at = peek(s)?.used?.[id]; return at === undefined || s.clock.turn - at >= CONTACT_REST; });
export function drawOn(s: RunState, id: string) { const C = st(s); (C.used ??= {})[id] = s.clock.turn; }

export const rivalOf = (s: RunState, craft: Craft) => { const r = peek(s)?.rivals?.[craft]; return r && !r.closed && !gone(s, r.npc) ? r : undefined; };
/** Their own skill: where they began and the years since, up to what they will ever be. The hero's numbers are not in it. */
export const rivalSkill = (s: RunState, r: Rival) => Math.min(r.cap, r.base + Math.floor((s.clock.turn - r.since) / RIVAL_PACE));

function meetRivals(s: RunState) {
  for (const craft of PEOPLED) {
    if (peek(s)?.rivals?.[craft] || standing(s, craft) < 2) continue;
    withDerivedRng(s, `career:rival:${craft}`, () => {
      const ctx = applyEffects(s, [{ op: 'meetNpc', role: RIVAL_ROLE[craft] }], newCtx({ source: O }));
      if (!ctx.npc) return;
      const base = rint(s, 1, 2);
      (st(s).rivals ??= {})[craft] = { npc: ctx.npc, base, cap: Math.min(RIVAL_CAP, base + rint(s, 1, 2)), since: s.clock.turn, regard: 0 };
      // a relation keeps them in the world; it starts, and for the game's feuds stays, neutral
      applyEffects(s, [{ op: 'rel', npc: ctx.npc, amount: 1 }], newCtx({ source: O }));
      log(s, `You keep hearing one name beside your own: ${nameOf(s, ctx.npc)}.`, 'info');
    });
  }
}

/** The dead and the retired end their part, without blame. */
export function settlePeople(s: RunState) {
  const C = peek(s); if (!C) return;
  if (C.patron && gone(s, C.patron.npc)) { log(s, `${nameOf(s, C.patron.npc)} can support you no longer.`, 'info'); endPatronage(s); }
  for (const r of Object.values(C.rivals ?? {})) if (!r!.closed && gone(s, r!.npc)) { r!.closed = true; log(s, `${nameOf(s, r!.npc)}, who worked your trade, is gone.`, 'info'); }
}
function endPatronage(s: RunState) {
  const C = st(s); if (!C.patron) return;
  const p = C.people[C.patron.npc]; if (p) p.patronDone = true;
  C.patron = undefined; C.patronEnded = s.clock.turn;
}

/** Why nothing is being sent just now, if nothing is. */
function pausedBecause(s: RunState): string | undefined {
  const C = peek(s), p = C?.patron; if (!C || !p) return undefined;
  const held = C.jobs.find(j => j.npc === p.npc);
  if (held && s.clock.turn - held.turn > PATRON_PATIENCE) return 'their work has waited too long';
  if (C.people[p.npc]?.soured) return 'the last thing you did for them went wrong';
  if (p.idle) return 'you turned down the last thing they asked';
  if (s.clock.turn - (p.asked ?? p.since) > PATRON_EVERY + 2 * PATRON_PATIENCE) return 'they have had nothing to ask of you in a long while';
  return undefined;
}

/**
 * A patron pays for work they can have: nothing while something of theirs has waited long, while the last thing done for them went wrong, or when a long while
 * has passed with nothing to ask. Turning them down or letting them down counts against it, and twice ends it.
 */
export function payPatron(s: RunState) {
  const p = peek(s)?.patron; if (!p) return;
  if (p.asking) { p.asking = undefined; p.declines++; p.idle = true; }
  if (p.declines >= 2) { log(s, `${nameOf(s, p.npc)} takes their support elsewhere. There is no quarrel in it.`, 'info'); endPatronage(s); return; }
  if (pausedBecause(s)) return;
  s.gold += p.sum;
  log(s, `${nameOf(s, p.npc)} sends your support. +${p.sum} gold.`, 'info');
}
/** Is it time the patron asked for something? */
export const patronDue = (s: RunState) => { const p = peek(s)?.patron; return !!p && !peek(s)!.jobs.some(j => j.npc === p.npc) && s.clock.turn - (p.asked ?? p.since) >= PATRON_EVERY; };

function patronCandidate(s: RunState): { npc: string; craft: Craft } | undefined {
  const C = peek(s);
  if (!C || C.patron || (C.patronEnded !== undefined && s.clock.turn - C.patronEnded < PATRON_GAP)) return undefined;
  const fit = Object.entries(C.people).filter(([id, p]) => !p.soured && !p.patronDone && p.good >= 2 && p.craft && standing(s, p.craft) >= 2
    && !gone(s, id) && PATRON_ROLES.includes(s.npcs[id].role) && npcAge(s, s.npcs[id]) >= 18).sort(([a], [b]) => a.localeCompare(b))[0];
  return fit && { npc: fit[0], craft: fit[1].craft! };
}

/** Clients of a craft who were well served and are still about. */
const served = (s: RunState, craft: Craft) => Object.entries(peek(s)?.people ?? {}).filter(([id, p]) => !p.soured && p.good > 0 && p.craft === craft && !gone(s, id)).map(([id]) => id).sort();
/** Who a scene with a person would be with, if anybody. */
function whom(s: RunState, d: OpportunityDef): string | undefined {
  if (d.with === 'rival') return rivalOf(s, d.craft)?.npc;
  if (d.with === 'contact') { const free = freeContacts(s); return free.length ? pick(s, free) : undefined; }
  if (d.with === 'client') {
    const good = served(s, d.craft);
    const here = good.filter(id => s.npcs[id].location === s.location);
    return good.length ? pick(s, here.length ? here : good) : undefined;
  }
  return undefined;
}

/**
 * At most one scene with a person, seasons apart, and only in a season that brought no work: they never push out the living. `ready` is the same test work
 * offers pass (cooldown, conditions), handed in by the caller.
 */
export function peopleSeason(s: RunState, ready: (d: OpportunityDef) => boolean) {
  meetRivals(s);
  const last = peek(s)?.lastPeople;
  if (last !== undefined && s.clock.turn - last < PEOPLE_GAP) return;
  if (!peek(s)) return;
  const backer = patronCandidate(s);
  if (backer) {
    const C = st(s); C.lastPeople = s.clock.turn; C.patronEnded = s.clock.turn; // asked once; not again for a long while
    startEvent(s, 'cw_patron', backer.npc);
    return;
  }
  const pool = (all('opportunity') as OpportunityDef[]).filter(d => d.with && ready(d));
  if (!pool.length) return;
  const drawn = withDerivedRng(s, `career:people:${s.clock.turn}`, () => {
    if (!rint(s, 0, 1)) return undefined;
    const able = pool.filter(d => d.with === 'rival' ? !!rivalOf(s, d.craft) : d.with === 'contact' ? freeContacts(s).length > 0 : served(s, d.craft).length > 0);
    if (!able.length) return undefined;
    const d = weighted(s, able, x => x.weight ?? 1)!;
    const npc = whom(s, d);
    return npc ? { d, npc } : undefined;
  });
  if (!drawn) return;
  const C = st(s);
  C.met[drawn.d.id] = s.clock.turn; C.lastPeople = s.clock.turn;
  if (drawn.d.with === 'contact') drawOn(s, drawn.npc);
  startEvent(s, drawn.d.event, drawn.npc);
}

const HOW_THEY_STAND = ['bitter', 'bitter', 'cool', 'measuring you', 'cordial', 'a friend', 'a friend'];
/** What the hero can know about their own people: names and how things stand. Never anybody's numbers. */
export function peopleView(s: RunState) {
  const C = peek(s);
  return {
    patron: C?.patron && !gone(s, C.patron.npc) ? { name: nameOf(s, C.patron.npc), sum: C.patron.sum, paused: pausedBecause(s) } : undefined,
    rivals: PEOPLED.flatMap(craft => { const r = rivalOf(s, craft); return r ? [{ craft, name: nameOf(s, r.npc), stand: HOW_THEY_STAND[r.regard + 3] }] : []; }),
    contacts: contacts(s).filter(id => id !== C?.patron?.npc).slice(0, 6).map(id => ({ name: nameOf(s, id), how: C?.people[id]?.good ? 'you have worked for them' : 'from your year' })),
  };
}

const ACTS = ['compete', 'together', 'share', 'walk', 'concede', 'insist'] as const;
const clamp = (n: number) => Math.max(-3, Math.min(3, n));
/** What the hero does about a rival. Regard stays here: the game's feuds, duels and sabotage are a different thing and are never set off by it. */
function dealWith(s: RunState, craft: Craft, act: typeof ACTS[number], notes: string[]) {
  const r = rivalOf(s, craft); if (!r) return;
  const C = st(s), live = C.rivals![craft]!, name = nameOf(s, r.npc), skill = rivalSkill(s, r);
  if (act === 'walk') { live.closed = true; notes.push(`You and ${name} go your own ways`); return; }
  if (act === 'compete') {
    const tier = withDerivedRng(s, `career:contest:${craft}:${s.clock.turn}`, () => rollCheck(s, {
      dc: 9 + 3 * skill - 2 * rankOf(s, TRACKS[craft]), using: craft === 'smithing' ? [{ smithing: true }] : craft === 'beasts' ? [{ attr: 'charisma' }] : [{ attr: 'intellect' }], label: 'contest',
    }).tier);
    if (tier === 'success' || tier === 'crit') {
      shown(s, craft, 'contest', Math.min(5, skill + 1));
      live.regard = clamp(r.regard - 1);
      applyEffects(s, [{ op: 'gold', amount: 20 * skill }], newCtx({ source: O }));
      notes.push(`Yours is judged the better. +${20 * skill} gold`);
    } else if (tier === 'partial') { live.regard = clamp(r.regard + 1); notes.push(`There is nothing to choose between you, and ${name} knows it`); }
    else notes.push(`${name} has the better of it this time`);
    return;
  }
  if (act === 'together') { shown(s, craft, 'joint', Math.min(5, skill + 1)); live.regard = clamp(r.regard + 1); note(s, r.npc, 6); }
  if (act === 'share') { live.regard = clamp(r.regard + 2); note(s, r.npc, 4); }
  if (act === 'concede') { live.regard = clamp(r.regard + 1); }
  if (act === 'insist') { live.regard = clamp(r.regard - 2); }
  notes.push(live.regard >= 2 ? `${name} counts you a friend` : live.regard <= -2 ? `${name} has not forgiven you` : `${name} takes your measure`);
}

export function installPeople() {
  registerEffect('careerRival', (s, e, ctx) => dealWith(s, e.craft as Craft, e.act, ctx.notes),
    { owner: O, schema: z.object({ op: z.literal('careerRival'), craft: z.enum(PEOPLED), act: z.enum(ACTS) }).strict() });
  registerCondition('careerRival', (s, a: { craft: Craft; min?: number; max?: number }) => { const r = rivalOf(s, a.craft); return !!r && r.regard >= (a.min ?? -3) && r.regard <= (a.max ?? 3); },
    { owner: O, schema: z.object({ craft: z.enum(PEOPLED), min: z.number().int().optional(), max: z.number().int().optional() }).strict() });
  registerEffect('careerPatron', (s, _e, ctx) => {
    const npc = ctx.npc, craft = npc ? peek(s)?.people[npc]?.craft : undefined;
    if (!npc || !craft || gone(s, npc)) return;
    const sum = 6 + 2 * standing(s, craft);
    st(s).patron = { npc, craft, since: s.clock.turn, sum, declines: 0 };
    ctx.notes.push(`${nameOf(s, npc)} will send ${sum} gold a season`);
  }, { owner: O, schema: z.object({ op: z.literal('careerPatron') }).strict() });
  /** A piece of work that someone else's word or a shared project proves. */
  registerEffect('careerMark', (s, e) => shown(s, e.craft, e.kind, e.diff),
    { owner: O, schema: z.object({ op: z.literal('careerMark'), craft: z.enum(PEOPLED), kind: z.string(), diff: z.number().int().min(0).max(6) }).strict() });
  registerAction({
    id: 'career_end_patron', name: 'Part with your patron', category: 'work', slots: 0, minutes: () => 0,
    desc: s => { const p = peek(s)?.patron; const why = pausedBecause(s); return p ? `${nameOf(s, p.npc)} ${why ? `has stopped sending your ${p.sum} gold: ${why}` : `sends ${p.sum} gold a season and has first call on your work`}.` : 'End a patronage.'; },
    available: s => (peek(s)?.patron ? true : 'hidden'),
    run: s => {
      const p = st(s).patron!;
      note(s, p.npc, -6); endPatronage(s);
      return { ok: true, msg: `You thank ${nameOf(s, p.npc)} and go back to answering to nobody.` };
    },
  });
}
