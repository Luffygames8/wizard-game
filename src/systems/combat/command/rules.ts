/**
 * The command combat round (S19). Pure: a JSON fight and two choices in, the same fight moved on by one round. It never touches the life.
 * Every draw comes from its own keyed stream (seed, fight, round, purpose), so what the player chooses cannot move anybody else's roll.
 */
import type { ContentOf } from '../../../data/schemas';
import { seedFromString, rand, type RngHolder } from '../../../core/rng';

export type Move = ContentOf<'ability'>;
export type StatusId = Extract<NonNullable<Move['effects']>[number], { t: 'status' }>['id'];
export type Side = 'hero' | 'beast' | 'foe';
export interface Combatant {
  side: Side; name: string; hp: number; max: number; atk: number; def: number; matk: number; mdef: number; spd: number; crit: number;
  poise: number; maxPoise: number; status: Partial<Record<StatusId, number>>; settling: Partial<Record<StatusId, number>>;
  shield: number; streak: number; stun: number; steady: number; accuracy: number; passives: string[];
  charging?: string;
  /** this round only */
  guard: number; covered: boolean; counter?: { reduce: number; factor: number }; reacted: boolean;
}
export interface Fight {
  key: string; round: number; deadly: boolean;
  hero: Combatant; beast?: Combatant; foe: Combatant; exposed: 'hero' | 'beast';
  weak: string[]; resist: string[]; immune: string[]; absorb: string[];
  field: Partial<Record<'lit' | 'rain', number>>;
  pool: { mana: number; vigor: number }; spent: { mana: number; vigor: number; health: number };
  used: string[]; seen: string[]; revealed: boolean; fails: number;
  log: string[]; over?: 'won' | 'lost' | 'fled' | 'limit';
}
export type Action =
  | { t: 'move'; move: Move; id: string }
  | { t: 'guard' }
  | { t: 'flee'; bonus: number }
  | { t: 'switch' }
  | { t: 'order'; move: Move; id: string }
  | { t: 'wait' };

export const MAX_ROUNDS = 30;
const GUARD_CUT = [0.6, 0.35, 0.15], STEADY_CUT = [0.7, 0.45, 0.2];
const HARMFUL: StatusId[] = ['burning', 'bleeding', 'poisoned', 'chilled', 'soaked', 'blinded', 'weakened', 'exposed', 'bound', 'silenced'];
const CONTROL: StatusId[] = ['blinded', 'bound', 'silenced'];
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export const stream = (f: Pick<Fight, 'key' | 'round'>, purpose: string): RngHolder => ({ rng: seedFromString(`${f.key}:${f.round}:${purpose}`) });
export const combatant = (p: Partial<Combatant> & Pick<Combatant, 'side' | 'name' | 'hp' | 'atk' | 'def' | 'spd'> & { level: number }): Combatant => {
  const { level, ...rest } = p;
  const poise = 3 + Math.floor(level / 4);
  return { max: rest.hp, matk: rest.atk, mdef: rest.def, crit: 0.05, poise, maxPoise: poise, status: {}, settling: {}, shield: 0, streak: 0, stun: 0, steady: 0,
    accuracy: 0, passives: [], guard: 0, covered: false, reacted: false, ...rest };
};

const has = (c: Combatant, id: StatusId) => (c.status[id] ?? 0) > 0;
export const speedOf = (c: Combatant) => c.spd * (has(c, 'chilled') ? 0.7 : 1) * (has(c, 'bound') ? 0.5 : 1) * (has(c, 'quickened') ? 1.3 : 1) * (c.passives.includes('quick_feet') ? 1.1 : 1);
export const priorityOf = (a: Action) => (a.t === 'guard' ? 5 : a.t === 'flee' || a.t === 'switch' ? 4 : a.t === 'move' || a.t === 'order' ? (a.move.protect ? 5 : a.move.priority) : 0);
export const protectChance = (streak: number) => Math.pow(3, -streak);

function inflict(f: Fight, to: Combatant, id: StatusId, turns: number) {
  if (to.side === 'foe' && f.immune.includes(id)) { f.log.push(`${to.name} cannot be ${id}.`); return; }
  if (to.settling[id]) { f.log.push(`${to.name} shakes it off: too soon to be ${id} again.`); return; }
  const n = id !== 'braced' && id !== 'warded' && id !== 'quickened' && CONTROL.includes(id) && to.passives.includes('still_mind') ? turns - 1 : turns;
  if (n <= 0) return;
  // never more than three harmful things at once: the oldest goes
  const bad = HARMFUL.filter(k => has(to, k));
  if (HARMFUL.includes(id) && !has(to, id) && bad.length >= 3) delete to.status[bad.sort((a, b) => (to.status[a]! - to.status[b]!))[0]];
  to.status[id] = Math.max(to.status[id] ?? 0, n);
  f.log.push(`${to.name} is ${id}.`);
}
function hurt(f: Fight, to: Combatant, amount: number): number {
  let a = Math.max(0, Math.round(amount));
  if (to.shield > 0) { const soak = Math.min(to.shield, a); to.shield -= soak; a -= soak; }
  to.hp = Math.max(0, to.hp - a);
  return a;
}
function breakPoise(f: Fight, to: Combatant, amount: number) {
  if (amount <= 0 || has(to, 'braced') || to.steady > 0) return;
  to.poise -= amount;
  if (to.poise > 0) return;
  to.poise = to.maxPoise; to.stun = 1; to.steady = 3;
  if (to.charging) { delete to.charging; f.log.push(`${to.name}'s gathering is broken.`); }
  f.log.push(`${to.name} is staggered and loses their footing.`);
}

/** The raw strength of a move against a target, before chance. Separate attack and defence for blows and for spells. */
export function baseDamage(att: Combatant, def: Combatant, move: Move): number {
  if (move.scaling === 'none') return 0;
  const magical = move.scaling === 'magical';
  const attack = (magical ? att.matk : att.atk) * (has(att, 'weakened') ? 0.75 : 1);
  const guard = (magical ? def.mdef : def.def) * (has(def, 'exposed') ? 0.75 : 1) * (def.passives.includes('thick_skin') ? 1.1 : 1);
  const s = Math.max(1, attack + 0.6 * move.power);
  return (s * s) / (s + Math.max(0, guard));
}
export function elementOf(f: Fight, target: Combatant, element: string | undefined): number {
  if (!element) return 1;
  if (target.side !== 'foe') return 1;
  if (f.absorb.includes(element)) return -0.5;
  if (f.immune.includes(element)) return 0;
  return f.weak.includes(element) ? 1.5 : f.resist.includes(element) ? 0.6 : 1;
}
export const accuracyOf = (att: Combatant, def: Combatant, move: Move) => clamp(move.accuracy + att.accuracy - (has(att, 'blinded') ? 25 : 0) - (has(def, 'quickened') ? 8 : 0), 10, 100);

function strike(f: Fight, att: Combatant, def: Combatant, move: Move, r: RngHolder) {
  let glance = 1;
  const acc = accuracyOf(att, def, move), roll = rand(r) * 100;
  if (roll >= acc) {
    if (move.glance && roll < acc + 15) { glance = 0.5; f.log.push('A glancing blow.'); }
    else { f.log.push(`${att.name}: ${move.name} misses.`); return; }
  }
  if (def.covered && !move.unblockable) { f.log.push(`${def.name} turns ${move.name} aside entirely.`); return; }
  let dealt = 0;
  if (move.scaling !== 'none') {
    let bonus = 1;
    for (const e of move.effects) if (e.t === 'bonus' && has(def, e.status)) { bonus *= e.mult; if (e.consume) delete def.status[e.status]; }
    const element = elementOf(f, def, move.element);
    const soaked = move.element === 'lightning' && has(def, 'soaked') ? 1.25 : 1;
    const crit = rand(r) < att.crit ? 1.5 : 1;
    const mult = Math.min(2.5, Math.max(0, element) * bonus * soaked * crit);
    let amount = baseDamage(att, def, move) * mult * glance * (0.9 + rand(r) * 0.2);
    if (move.scaling === 'magical' && has(def, 'warded')) amount *= 0.6;
    if (element < 0) {
      const back = Math.min(def.max - def.hp, Math.round(baseDamage(att, def, move) * -element)); def.hp += back;
      f.log.push(`${def.name} drinks in ${move.name} and recovers ${back}.`); return;
    }
    if (element === 0) { f.log.push(`${move.name} does nothing to ${def.name}.`); return; }
    if (def.guard > 0) amount *= 1 - def.guard;
    if (def.counter && !def.reacted && move.delivery === 'contact') amount *= 1 - def.counter.reduce;
    dealt = hurt(f, def, Math.max(1, amount));
    f.log.push(`${att.name}: ${move.name} hits ${def.name} for ${dealt}${crit > 1 ? ', a critical blow' : ''}${element > 1 ? ' (weakness)' : element < 1 ? ' (resisted)' : ''}.`);
  }
  // one answering blow a round, and an answer is never answered
  if (def.counter && !def.reacted && move.delivery === 'contact' && def.hp > 0) {
    def.reacted = true;
    const s = Math.max(1, def.atk); const back = hurt(f, att, (s * s) / (s + att.def) * def.counter.factor);
    f.log.push(`${def.name} answers and strikes back for ${back}.`);
  }
  if (dealt > 0) {
    if (def.charging && move.delivery === 'contact' && chargeBreaksOnContact(def)) { delete def.charging; f.log.push(`${def.name}'s gathering is broken.`); }
    breakPoise(f, def, move.poise);
  }
  for (const e of move.effects) {
    if (e.t === 'status' && e.on === 'target' && def.hp > 0 && (e.chance >= 1 || rand(r) < e.chance)) inflict(f, def, e.id, e.turns);
    if (e.t === 'drain' && dealt > 0) { const back = Math.min(att.max - att.hp, Math.round(dealt * e.factor)); att.hp += back; if (back) f.log.push(`${att.name} takes back ${back}.`); }
  }
}
/** Set by the engine's caller: whether the move a combatant is gathering can be broken by a blow that lands. */
let contactBreaks: (moveId: string) => boolean = () => false;
export const setChargeRule = (fn: (moveId: string) => boolean) => { contactBreaks = fn; };
const chargeBreaksOnContact = (c: Combatant) => !!c.charging && contactBreaks(c.charging);

function selfEffects(f: Fight, me: Combatant, other: Combatant, move: Move) {
  for (const e of move.effects) {
    if (e.t === 'status' && (e.on === 'self' || move.delivery === 'self')) inflict(f, e.on === 'self' ? me : other, e.id, e.turns);
    if (e.t === 'heal' && e.factor > 0) { const n = Math.min(me.max - me.hp, Math.round((move.power || 4) * e.factor + me.max * 0.05)); me.hp += n; f.log.push(`${me.name} recovers ${n}.`); }
    if (e.t === 'shield') { const n = Math.round(e.factor > 0 ? move.power * e.factor + me.matk * 0.3 : me.max * 0.12); me.shield += n; f.log.push(`${me.name} is shielded for ${n}.`); }
    if (e.t === 'counter') me.counter = { reduce: e.reduce, factor: e.factor };
    if (e.t === 'restore' && me.side === 'hero') f.pool[e.pool] += e.amount;
    if (e.t === 'field') f.field[e.id] = e.turns;
    if (e.t === 'cleanse') for (const k of HARMFUL) delete me.status[k];
    if (e.t === 'reveal') { f.revealed = true; f.log.push(`You read ${other.name}: you know now what they favour, and what hurts them.`); }
  }
}

function perform(f: Fight, me: Combatant, other: Combatant, a: Action, r: RngHolder) {
  if (me.hp <= 0 || f.over) return;
  if (me.stun > 0) { me.stun--; me.streak = 0; f.log.push(`${me.name}: staggered, no action.`); return; }
  const defensive = a.t === 'guard' || ((a.t === 'move' || a.t === 'order') && a.move.protect);
  const k = me.streak; me.streak = defensive ? k + 1 : 0;
  if (a.t === 'wait') return;
  if (a.t === 'guard') {
    const cuts = me.passives.includes('steady_guard') ? STEADY_CUT : GUARD_CUT;
    me.guard = cuts[Math.min(k, 2)];
    f.log.push(`${me.name} guards.`);
    if (me.side === 'hero') {
      // guarding wins breath back, never more than half of what this fight has cost
      const n = me.passives.includes('deep_breath') ? 4 : 2;
      for (const p of ['mana', 'vigor'] as const) { const back = Math.min(n, Math.floor(f.spent[p] / 2)); if (back > 0) { f.pool[p] += back; f.spent[p] -= back; } }
    }
    return;
  }
  if (a.t === 'switch') { f.exposed = f.exposed === 'hero' ? 'beast' : 'hero'; f.log.push(f.exposed === 'beast' ? `${f.beast!.name} steps forward.` : 'You step forward.'); return; }
  if (a.t === 'flee') {
    if (has(me, 'bound') || has(me, 'braced')) { f.log.push('You cannot get away.'); return; }
    const p = clamp(0.5 + (speedOf(me) - speedOf(f.foe)) / 40 + a.bonus + 0.15 * f.fails, 0.1, 0.95) * (f.deadly ? 0.6 : 1);
    if (rand(r) < p) { f.over = 'fled'; f.log.push('You break away and escape.'); } else { f.fails++; f.log.push(`${f.foe.name} cuts you off.`); }
    return;
  }
  const move = a.move;
  if (has(me, 'silenced') && move.scaling === 'magical' && me.side !== 'foe') { f.log.push(`${me.name} cannot find the words: ${move.name} fails.`); return; }
  if (move.charge && me.charging !== a.id) { me.charging = a.id; f.log.push(`${me.name} ${move.charge.cue}`); return; }
  delete me.charging;
  // whoever acts for the hero's side, the hero pays and the hero's pools are what run out
  if (move.protect) {
    me.covered = rand(r) < protectChance(k);
    f.log.push(me.covered ? `${me.name}: ${move.name} holds.` : `${me.name}: ${move.name} comes too late.`);
    if (me.covered) selfEffects(f, me, other, move);
    return;
  }
  if (move.delivery === 'self') { f.log.push(`${me.name}: ${move.name}.`); selfEffects(f, me, other, move); return; }
  strike(f, me, other, move, r);
  selfEffects(f, me, other, { ...move, effects: move.effects.filter(e => e.t === 'field' || e.t === 'restore' || (e.t === 'status' && e.on === 'self')) });
}

export const exposedOf = (f: Fight) => (f.exposed === 'beast' && f.beast && f.beast.hp > 0 ? f.beast : f.hero);
/** Whose turn comes first: the priority band, then speed as it stood when the choices were made, then a draw. */
export function order(f: Fight, hero: Action, foe: Action): ('hero' | 'foe')[] {
  const me = hero.t === 'order' && f.beast ? f.beast : exposedOf(f);
  const d = priorityOf(hero) - priorityOf(foe) || speedOf(me) - speedOf(f.foe) || rand(stream(f, 'tie')) - 0.5;
  return d >= 0 ? ['hero', 'foe'] : ['foe', 'hero'];
}

export function step(f: Fight, hero: Action, foe: Action) {
  f.round++;
  const actor = hero.t === 'order' && f.beast ? f.beast : exposedOf(f);
  for (const c of [f.hero, f.beast, f.foe]) if (c) { c.guard = 0; c.covered = false; c.reacted = false; delete c.counter; }
  for (const who of order(f, hero, foe)) {
    if (f.over || f.foe.hp <= 0 || f.hero.hp <= 0) break;
    if (who === 'hero') perform(f, actor, f.foe, hero, stream(f, 'hero'));
    else {
      let target = exposedOf(f);
      const r = stream(f, 'foe');
      // a guarding animal may throw itself in the way, once a round, and that is its whole part in it
      if (target === f.hero && f.beast && f.beast.hp > 0 && f.beast.passives.includes('intercept') && foe.t === 'move' && foe.move.delivery === 'contact' && rand(stream(f, 'guard')) < 0.25) { target = f.beast; f.log.push(`${f.beast.name} throws itself in the way.`); }
      perform(f, f.foe, target, foe, r);
    }
    if (f.beast && f.beast.hp <= 0 && f.exposed === 'beast') { f.exposed = 'hero'; f.log.push(`${f.beast.name} goes down.`); }
  }
  endRound(f);
}
function endRound(f: Fight) {
  for (const c of [f.hero, f.beast, f.foe]) {
    if (!c || c.hp <= 0 || f.over) continue;
    for (const [id, share, word] of [['burning', 0.06, 'burns'], ['bleeding', 0.05, 'bleeds'], ['poisoned', 0.05, 'sickens']] as const) {
      if (!has(c, id)) continue;
      const n = Math.max(1, Math.round(c.max * share)); c.hp = Math.max(0, c.hp - n); f.log.push(`${c.name} ${word} for ${n}.`);
    }
    if (c.passives.includes('second_wind') && c.hp > 0 && c.hp < c.max * 0.25) { c.passives = c.passives.filter(p => p !== 'second_wind'); c.hp = Math.min(c.max, c.hp + Math.round(c.max * 0.15)); f.log.push(`${c.name} finds a second breath.`); }
    for (const k of Object.keys(c.settling) as StatusId[]) if (--c.settling[k]! <= 0) delete c.settling[k];
    for (const k of Object.keys(c.status) as StatusId[]) if (--c.status[k]! <= 0) { delete c.status[k]; if (CONTROL.includes(k)) c.settling[k] = 2; }
    if (c.steady > 0) c.steady--;
  }
  if (f.field.rain) { for (const c of [exposedOf(f), f.foe]) c.status.soaked = Math.max(c.status.soaked ?? 0, 1); }
  if (f.field.lit) { delete f.hero.status.blinded; if (f.beast) delete f.beast.status.blinded; }
  for (const k of Object.keys(f.field) as ('lit' | 'rain')[]) if (--f.field[k]! <= 0) delete f.field[k];
  if (!f.over) {
    if (f.hero.hp <= 0) { f.over = 'lost'; f.log.push('You fall.'); }
    else if (f.foe.hp <= 0) { f.over = 'won'; f.log.push(`${f.foe.name} is defeated.`); }
    else if (f.round >= MAX_ROUNDS) { f.over = 'limit'; f.log.push('Neither side can finish it.'); }
  }
}
