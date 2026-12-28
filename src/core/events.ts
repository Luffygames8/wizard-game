/**
 * Generic Event engine (§20). Exploration, roads, courts, dungeons, chains… all draw from event decks.
 * Lifecycle: drawEvent → startEvent (binds NPC, sets s.pending) → choiceViews (UI) → choose → closeEvent.
 */
import { withActivity, type FrameSource } from './activity';
import type { Choice, EventDef, Outcome } from '../data/schemas';
import { all, find, get } from './db';
import { REG, type Ctx } from './registry';
import { weighted, pick, type RngHolder } from './rng';
import type { RunState, CheckTier } from './state';
import { evalCond } from './conditions';
import { applyEffects, canAfford, newCtx } from './effects';
import { oddsView, rollCheck } from './checks';
import { noteActivity, afterChange } from './actions';
import { relation } from './relations';

export const RARITY_WEIGHT: Record<string, number> = { common: 60, uncommon: 25, rare: 10, epic: 4, legendary: 1 };
export const DEFAULT_COOLDOWN = 8;

/** Deck keys active right now: location, region, location kind, realm, "any", plus system providers. */
export function activeDecks(s: RunState, extra: string[] = []): Set<string> {
  const loc = find('location', s.location);
  const region = loc ? find('region', loc.region) : undefined;
  const keys = new Set<string>(['any', 'chain', ...extra]);
  if (loc) { keys.add(loc.id); keys.add(`kind:${loc.kind}`); loc.decks.forEach(d => keys.add(d)); if (loc.kind === 'city' || loc.kind === 'town') keys.add('kind:settlement'); }
  if (region) { keys.add(region.id); keys.add(`realm:${region.realm}`); }
  for (const p of REG.deckProviders) p(s).forEach(d => keys.add(d));
  return keys;
}

export function eligible(s: RunState, ev: EventDef, decks: Set<string>, ctx?: Ctx): boolean {
  if (!ev.decks.some(d => decks.has(d))) return false;
  const last = s.seen[ev.id];
  if (last !== undefined) {
    if (ev.once) return false;
    if (s.clock.turn - last < (ev.cooldown ?? DEFAULT_COOLDOWN)) return false;
  }
  if (!evalCond(s, ev.cond, ctx ?? newCtx())) return false;
  if (ev.npc && !ev.npc.create && !resolveNpc(s, ev.npc)) return false;
  return true;
}

/** Weighted draw. Chain events get ×3 so active storylines advance; repeating the last kind is halved. */
export function drawEvent(s: RunState & RngHolder, opts: { decks?: string[]; only?: string[]; kind?: string } = {}): string | undefined {
  const decks = opts.only ? new Set(opts.only) : activeDecks(s, opts.decks);
  const pool = all('event').filter(ev => (!opts.kind || ev.kind === opts.kind) && eligible(s, ev, decks));
  const lastKind = s.flags._lastEventKind;
  const ev = weighted(s, pool, ev => (RARITY_WEIGHT[ev.rarity] ?? 10) * (ev.kind === 'chain' || ev.decks.includes('chain') ? 3 : 1) * (ev.kind === lastKind ? 0.5 : 1));
  return ev?.id;
}

/** Core NPC selection; Agent H may install a richer resolver (generation, personalities) via setNpcResolver. */
export function resolveNpc(s: RunState, sel: NonNullable<EventDef['npc']>): string | undefined {
  if (REG.npcResolver) { const r = REG.npcResolver(s, sel); if (r) return r; }
  if (sel.id) return s.npcs[sel.id]?.alive ? sel.id : undefined;
  const cands = Object.values(s.npcs).filter(n => n.alive
    && (!sel.role || n.role === sel.role) && (!sel.faction || n.faction === sel.faction) && (!sel.race || n.race === sel.race)
    && (!sel.here || n.location === s.location)
    && (sel.minRel === undefined || relation(s, n.id).value >= sel.minRel) && (sel.maxRel === undefined || relation(s, n.id).value <= sel.maxRel));
  return cands.length ? pick(s, cands).id : undefined;
}

export function startEvent(s: RunState, id: string, npc?: string) {
  const ev = get('event', id);
  let bound = npc;
  if (!bound && ev.npc) bound = resolveNpc(s, ev.npc);
  s.pending = { id, npc: bound };
  s.flags._lastEventKind = ev.kind;
}

export interface ChoiceView {
  index: number; text: string; badge?: string; hint?: string; enabled: boolean; why?: string;
  odds?: ReturnType<typeof oddsView>; cost?: Choice['cost'];
}
export function choiceViews(s: RunState): ChoiceView[] {
  if (!s.pending || s.pending.result) return [];
  const ev = get('event', s.pending.id);
  const ctx = newCtx({ npc: s.pending.npc });
  const out: ChoiceView[] = [];
  ev.choices.forEach((c, index) => {
    if (c.show && !evalCond(s, c.show, ctx)) return;
    let why: string | undefined;
    if (c.enable && !evalCond(s, c.enable, ctx)) why = c.hint ?? 'Requirements not met';
    else if (c.cost && !canAfford(s, c.cost, ctx)) why = 'Cannot afford';
    out.push({ index, text: c.text, badge: c.badge, hint: c.hint, enabled: !why, why, odds: c.check ? oddsView(s, c.check) : undefined, cost: c.cost });
  });
  return out;
}

function pickOutcome(s: RunState, list: Outcome[] | undefined, ctx: Ctx): Outcome | undefined {
  const ok = (list ?? []).filter(o => evalCond(s, o.cond, ctx));
  return weighted(s, ok, o => o.weight ?? 1);
}

/** An authored scene's one outcome. A check or a second eligible outcome would be silently ignored, so both are refused loudly. */
function soleOutcome(s: RunState, id: string, c: Choice, ctx: Ctx): Outcome | undefined {
  if (!Array.isArray(c.outcomes) || c.check) throw new Error(`event ${id}: an authored opening scene cannot use a check`);
  const ok = c.outcomes.filter(o => evalCond(s, o.cond, ctx));
  if (ok.length !== 1) throw new Error(`event ${id}: an authored opening scene needs exactly one eligible outcome per choice`);
  return ok[0];
}

/** Resolve a choice. Leaves s.pending.result for the UI; call closeEvent to continue. */
export function choose(s: RunState, index: number) {
  if (s.sys.fight) throw new Error('a fight is under way');
  if (!s.pending || s.pending.result) throw new Error('no event awaiting a choice');
  const ev = get('event', s.pending.id);
  const c = ev.choices[index];
  if (!c) throw new Error(`event ${ev.id} has no choice ${index}`);
  const view = choiceViews(s).find(v => v.index === index);
  if (!view || !view.enabled) throw new Error(`choice ${index} is not available: ${view?.why ?? 'hidden'}`);
  const ctx = newCtx({ npc: s.pending.npc, source: `event:${ev.id}` });
  const src: FrameSource = { kind: 'event', id: ev.id, eventKind: ev.kind, once: ev.once, title: ev.title };
  const authored = ev.decks.some(d => d === 'opening:story' || d === 'outing:scene') ? soleOutcome(s, ev.id, c, ctx) : undefined;
  withActivity(s, src, () => {
    if (c.fatigue) ctx.scale = noteActivity(s, c.fatigue);
    applyEffects(s, c.cost, ctx);
    let tier: CheckTier | undefined; let roll: { die: number; bonus: number; dc: number } | undefined;
    let outcome: Outcome | undefined;
    // authored opening scenes are resolved without a draw, so talking never moves the run's random stream
    if (authored) outcome = authored;
    else if (Array.isArray(c.outcomes)) outcome = pickOutcome(s, c.outcomes, ctx);
    else {
      if (!c.check) throw new Error(`event ${ev.id} choice ${index}: tiered outcomes need a check`);
      const r = rollCheck(s, c.check);
      tier = r.tier; roll = { die: r.die, bonus: r.bonus, dc: r.dc };
      const o = c.outcomes;
      const list = tier === 'crit' ? (o.crit ?? o.success) : tier === 'success' ? o.success : tier === 'partial' ? (o.partial ?? o.fail) : o.fail;
      outcome = pickOutcome(s, list, ctx) ?? pickOutcome(s, tier === 'crit' || tier === 'success' ? o.success : o.fail, ctx);
    }
    if (outcome) applyEffects(s, outcome.effects, ctx);
    s.seen[ev.id] = s.clock.turn;
    s.stats.events = (s.stats.events ?? 0) + 1;
    const good = tier ? tier === 'crit' || tier === 'success' : true;
    if (s.pending) s.pending.result = { text: outcome?.text ?? '…', notes: ctx.notes, tone: tier ? (good ? 'good' : tier === 'partial' ? 'info' : 'bad') : 'info', tier, roll };
    afterChange(s);
    src.text = outcome?.text;
  });
}

/**
 * True while an event awaits a choice and the player has no way to make one: every visible choice is disabled (or none is visible).
 * The player must never be stuck, so this is always a legitimate way out (see declineEvent).
 */
export function canDecline(s: RunState): boolean {
  if (!s.pending || s.pending.result) return false;
  return !choiceViews(s).some(v => v.enabled);
}
/**
 * Walk away from an event that offers nothing the hero can do right now. No effects, no checks, no RNG. The event counts as seen
 * (so it does not come straight back); the queue moves on. Refused while any choice is available: declining is not a free skip.
 */
export function declineEvent(s: RunState) {
  if (s.sys.fight) return;
  if (!canDecline(s)) throw new Error('an event with an available choice cannot be declined');
  s.seen[s.pending!.id] = s.clock.turn;
  closeEvent(s);
}

/** Dismiss the result screen and start the next queued event, if any. */
export function closeEvent(s: RunState) {
  if (s.sys.fight) return;
  const speaker = s.pending?.npc;
  s.pending = undefined;
  while (s.queue.length && s.status === 'active') {
    const next = s.queue.shift()!;
    const ev = find('event', next);
    // an authored opening follow-up is the same conversation, so it keeps the person spoken to
    if (ev) { startEvent(s, next, ev.decks.includes('opening:story') ? speaker : undefined); break; }
  }
}

// ---------------------------------------------------------------- chains & scheduling
export function setChain(s: RunState, id: string, to: string, ctx: Ctx = newCtx()) {
  const def = get('eventChain', id);
  const step = to === 'start' ? def.steps[0].id : to;
  if (step !== 'done' && step !== 'failed' && !def.steps.some(st => st.id === step)) throw new Error(`chain ${id} has no step ${step}`);
  s.chains[id] = step;
  if (step === 'done') { applyEffects(s, def.reward, ctx); s.stats.chainsDone = (s.stats.chainsDone ?? 0) + 1; }
  const evId = def.steps.find(st => st.id === step)?.event;
  if (evId) s.queue.push(evId);
}
/** Season hook: due scheduled events join the queue (location-bound ones wait until you're there). */
export function releaseScheduled(s: RunState) {
  const keep = [];
  for (const sc of s.scheduled) {
    if (sc.due <= s.clock.turn && (!sc.location || sc.location === s.location)) s.queue.push(sc.event);
    else keep.push(sc);
  }
  s.scheduled = keep;
}
/** Start queued event if nothing is pending (called after time passes). */
export function pumpQueue(s: RunState) {
  if (!s.pending && s.queue.length && s.status === 'active') closeEvent(s);
}
export type { Ctx };
