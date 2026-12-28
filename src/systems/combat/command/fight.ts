/** Plays one command fight from start to end. Commands come from the recorded tape; with none, the same rules choose for the player. */
import type { CombatAlly, CombatContext } from '../../../core/combat';
import { askCommand, CommandError, type Command } from '../../../core/commands';
import { all } from '../../../core/db';
import { rankOf } from '../../../core/progress';
import { canAfford } from '../../../core/effects';
import { moddedExact } from '../../../core/mods';
import { rand } from '../../../core/rng';
import { sys, type RunState } from '../../../core/state';
import type { EnemyDef, HeroStats, OptionView } from '../resolve';
import { combatant, exposedOf, fleeChance, step, stream, keysOf, type Action, type Fight, type Move } from './rules';
import { beastMoves, enemyPlan, heroMagic, knownAbilities, moveById, strikeMove, type Prepared } from './compile';

export const LOADOUT_SIZE = 6;
const ELEMENTS = ['fire', 'ice', 'lightning', 'water', 'earth', 'air', 'nature', 'light', 'shadow', 'death', 'void', 'mind', 'blood', 'metal', 'spirit', 'arcane', 'sound'];
export interface CommandSys { passives?: string[]; loadout?: string[]; known?: Record<string, string[]> }
export const commandSys = (s: RunState) => sys<CommandSys>(s, 'fight:book', () => ({}));

export interface Offer { key: string; cmd: Command; name: string; desc: string; cost?: string; why?: string; group: 'attack' | 'ability' | 'guard' | 'more' }
export interface PrepareView { kind: 'prepare'; enemy: { id: string; name: string; desc: string; level: number; observed: string[] }; known: { id: string; name: string; desc: string; cost: string; why?: string }[]; chosen: string[]; max: number; deadly: boolean; training: boolean; risks: string[]; passives: { id: string; name: string; desc: string; slot: string; on: boolean }[]; slots: { learned: number; advanced: number } }
export interface FightView {
  kind: 'fight'; round: number; deadly: boolean; training: boolean;
  hero: { name: string; hp: number; max: number; shield: number; mana: number; vigor: number; status: string[]; exposed: boolean };
  beast?: { name: string; hp: number; max: number; status: string[]; exposed: boolean };
  foe: { name: string; hp: number; max: number; status: string[]; cue?: string; weak?: string[]; resist?: string[]; habits?: string[] };
  field: string[]; offers: Offer[]; log: string[];
}
export interface FightInput {
  s: RunState; enemy: EnemyDef; context: CombatContext; hero: HeroStats; foe: { hp: number; atk: number; def: number; spd: number };
  allies: CombatAlly[]; options: OptionView[]; training: boolean; ambush: boolean; intro: string[];
}
export interface FightOutcome {
  won: boolean; fled: boolean; rounds: number; used: string[]; alliesDown: string[]; heroHp: number; enemyHp: number; koed: boolean; log: string[];
  /** what to pay and credit at settlement, one entry per use in order */
  uses: { p: Prepared; nth: number }[]; pool: { mana: number; vigor: number };
}

const statusNames = (c: { status: object }) => Object.keys(c.status);
const costText = (m: Move) => [m.cost.mana && `${m.cost.mana} mana`, m.cost.vigor && `${m.cost.vigor} vigor`, m.cost.health && `${m.cost.health} health`].filter(Boolean).join(', ');

export function runFight(input: FightInput): FightOutcome {
  const { s, enemy, hero, foe, allies, training, context } = input;
  const plan = enemyPlan(enemy);
  const magic = heroMagic(s, hero.def);
  const book = commandSys(s);
  const known = knownAbilities(s, context, input.options, allies);
  const ally = allies.find(a => a.kind === 'beast') ?? allies[0];
  let passives = equippedPassives(s);
  const opening = { mana: s.res.mana?.cur ?? 0, vigor: s.res.vigor?.cur ?? 0 };
  const beastAtk = () => ally!.stats.atk * (passives.includes('pack_bond') ? 1.1 : 1);
  const f: Fight = {
    key: `${s.seed}:fight:${s.stats.fights ?? 0}:${enemy.id}:${context.context ?? ''}`, round: 0, deadly: !!context.deadly,
    hero: combatant({ side: 'hero', name: s.hero.name, level: Math.max(1, Math.round(hero.atk / 3)), hp: hero.hp, max: hero.maxHp, atk: hero.atk, def: hero.def, matk: magic.matk, mdef: magic.mdef, spd: hero.spd, crit: hero.crit, passives }),
    beast: ally ? combatant({ side: 'beast', name: ally.name, level: enemy.level, hp: ally.stats.hp, atk: beastAtk(), def: ally.stats.def, spd: ally.stats.spd, passives: ['intercept'] }) : undefined,
    foe: combatant({ side: 'foe', name: enemy.name, level: enemy.level, hp: Math.round(foe.hp * plan.endurance), atk: foe.atk, def: foe.def, mdef: foe.def * 0.9, spd: foe.spd }),
    exposed: 'hero', began: hero.hp, risky: !!context.deadly || !!context.context?.startsWith('dungeon'), weak: enemy.weak, resist: enemy.resist, immune: plan.immune, absorb: plan.absorb, field: {},
    pool: { ...opening }, spent: { mana: 0, vigor: 0, health: 0 },
    used: [], seen: [], revealed: false, fails: 0, log: [...input.intro],
    cap: { ...opening }, recovered: { mana: 0, vigor: 0 }, felt: {},
    taken: Object.fromEntries(ELEMENTS.map(el => [el, Math.max(0, moddedExact(s, `combat:taken:${el}`, 1))])),
  };
  const observed = () => (book.known?.[enemy.id] ?? []).map(id => moveById(id).name);
  let auto = false;

  // ---- preparation: chosen before the fight, except when nothing warned you
  const valid = (ids: string[]) => ids.filter(id => known.some(p => p.id === id && !p.item && !p.why)).slice(0, LOADOUT_SIZE);
  let chosen = valid(book.loadout ?? autoLoadout(known, f));
  if (!chosen.length) chosen = autoLoadout(known, f);
  // an animal at your side or a keen eye gives warning: then there is time to prepare
  const ambush = input.ambush && !passives.includes('keen_eye') && ally?.kind !== 'beast';
  const risks: string[] = [];
  if (ally) risks.push(`${ally.name} fights beside you and may be hurt${f.risky ? ' or killed' : ''} if struck down.`);
  if (!training && context.context !== 'spar') risks.push(f.deadly ? 'You can die here.' : 'A defeat can leave a lasting wound.');
  if (!ambush) {
    const cmd = askCommand(s, (): PrepareView => ({
      kind: 'prepare', enemy: { id: enemy.id, name: enemy.name, desc: enemy.desc, level: enemy.level, observed: observed() },
      known: known.filter(p => !p.item).map(p => ({ id: p.id, name: p.move.name, desc: p.move.desc, cost: costText(p.move), why: p.why })),
      chosen, max: LOADOUT_SIZE, deadly: f.deadly, training, risks,
      passives: earnedPassives(s).map(p => ({ id: p.id, name: p.name, desc: p.desc, slot: p.slot, on: passives.includes(p.effect) })), slots: passiveSlots(s),
    }));
    if (cmd?.t === 'auto') auto = true;
    else if (cmd) {
      if (cmd.t !== 'prepare') throw new CommandError('Choose what to take into the fight first.');
      const ids = [...new Set(cmd.ids ?? [])];
      if (ids.length > LOADOUT_SIZE) throw new CommandError(`You can prepare at most ${LOADOUT_SIZE}.`);
      if (valid(ids).length !== ids.length) throw new CommandError('One of those cannot be prepared.');
      chosen = ids; book.loadout = ids;
      if (cmd.passives) {
        const earned = earnedPassives(s), picked = [...new Set(cmd.passives)].map(id => earned.find(p => p.id === id));
        const max = passiveSlots(s);
        if (picked.some(p => !p) || picked.filter(p => p!.slot === 'learned').length > max.learned || picked.filter(p => p!.slot !== 'learned').length > max.advanced) throw new CommandError('Those passives cannot be used together.');
        book.passives = cmd.passives;
        passives = equippedPassives(s);
        f.hero.passives = [...passives];
        if (f.beast && ally) f.beast.atk = beastAtk();
      }
    }
  } else f.log.push('There is no time to prepare: you fight with what you last carried.');

  if (passives.includes('keen_eye')) f.hero.accuracy += 8;
  const uses: FightOutcome['uses'] = [];
  const count = (id: string) => uses.filter(u => u.p.id === id).length;
  const ready = chosen.map(id => known.find(p => p.id === id)!);
  const items = known.filter(p => p.item && !p.why);

  const whyNot = (p: Prepared): string | undefined => {
    if (p.why) return p.why;
    if (f.hero.charging === p.id) return undefined;   // already paid for: loosing it costs nothing more
    if (count(p.id) >= p.uses) return 'Already used';
    const c = p.move.cost;
    if ((c.mana ?? 0) > f.pool.mana) return 'Not enough mana';
    if ((c.vigor ?? 0) > f.pool.vigor) return 'Not enough vigor';
    if ((c.health ?? 0) >= f.hero.hp) return 'You would not survive paying for it';
    if (p.extra.length && !canAfford(s, p.extra)) return 'You cannot afford it';
    if (f.hero.status.silenced && p.move.scaling === 'magical') return 'Silenced';
    return undefined;
  };
  const beastOut = () => !!f.beast && exposedOf(f) === f.beast;
  const canSwitch = () => !!f.beast && f.beast.hp > 0;
  const odds = () => {
    const p = fleeChance(f, exposedOf(f), 0);
    return p >= 0.6 ? 'A good chance of getting away.' : p >= 0.35 ? 'About an even chance of getting away.' : 'A poor chance of getting away.';
  };
  const offers = (): Offer[] => {
    const out: Offer[] = [];
    const add = (o: Offer) => out.push(o);
    if (exposedOf(f).stun > 0) {
      add({ key: 'recover', cmd: { t: 'wait' }, name: 'Recover', desc: 'Staggered: nothing else can be done this round.', group: 'attack' });
      add({ key: 'auto', cmd: { t: 'auto' }, name: 'Finish automatically', desc: 'The same rules and costs, chosen for you.', group: 'more' });
      return out;
    }
    if (beastOut()) {
      for (const m of beastMoves(ally!)) add({ key: `order:${m.id}`, cmd: { t: 'order', id: m.id }, name: m.id === 'strike' ? 'Attack' : m.name, desc: m.desc, group: m.id === 'strike' ? 'attack' : 'ability' });
    } else {
      const strike = strikeMove();
      add({ key: 'strike', cmd: { t: 'strike' }, name: strike.name, desc: strike.desc, group: 'attack' });
      for (const p of ready) add({ key: `ability:${p.id}`, cmd: { t: 'ability', id: p.id }, name: p.move.name, desc: p.move.desc, cost: costText(p.move), why: whyNot(p), group: 'ability' });
      for (const p of items) add({ key: `item:${p.id}`, cmd: { t: 'item', id: p.id }, name: p.move.name, desc: p.move.desc, why: whyNot(p), group: 'more' });
      if (canSwitch()) for (const m of beastMoves(ally!).slice(1)) add({ key: `order:${m.id}`, cmd: { t: 'order', id: m.id }, name: `${f.beast!.name}: ${m.name}`, desc: m.desc, group: 'more' });
      if (canSwitch()) add({ key: 'order:strike', cmd: { t: 'order', id: 'strike' }, name: `${f.beast!.name}: attack`, desc: 'Your companion strikes; you hold back.', group: 'more' });
    }
    add({ key: 'guard', cmd: { t: 'guard' }, name: 'Guard', desc: 'Take less from what comes, and catch your breath. Weaker each time in a row.', group: 'guard' });
    if (canSwitch()) add({ key: 'switch', cmd: { t: 'switch' }, name: beastOut() ? 'Step forward yourself' : `Send ${f.beast!.name} forward`, desc: beastOut() || !f.risky ? 'Takes your turn.' : `Takes your turn. ${f.beast!.name} can be killed if struck down.`, group: 'more' });
    add({ key: 'flee', cmd: { t: 'flee' }, name: 'Escape', desc: `${odds()}${f.deadly ? ' It is harder when it is to the death.' : ''}`, group: 'more' });
    add({ key: 'auto', cmd: { t: 'auto' }, name: 'Finish automatically', desc: 'The same rules and costs, chosen for you.', group: 'more' });
    return out;
  };
  const view = (): FightView => ({
    kind: 'fight', round: f.round + 1, deadly: f.deadly, training,
    hero: { name: f.hero.name, hp: f.hero.hp, max: f.hero.max, shield: f.hero.shield, mana: f.pool.mana, vigor: f.pool.vigor, status: statusNames(f.hero), exposed: !beastOut() },
    beast: f.beast ? { name: f.beast.name, hp: f.beast.hp, max: f.beast.max, status: statusNames(f.beast), exposed: beastOut() } : undefined,
    foe: {
      name: f.foe.name, hp: f.foe.hp, max: f.foe.max, status: statusNames(f.foe),
      cue: f.foe.charging ? `${f.foe.name} ${moveById(f.foe.charging).charge!.cue}` : undefined,
      weak: f.revealed ? f.weak : undefined, resist: f.revealed ? f.resist : undefined,
      habits: f.revealed ? plan.moves.map(m => moveById(m.move).name) : observed(),
    },
    field: Object.keys(f.field), offers: offers(), log: f.log.slice(-8),
  });

  // ---- the player's command as an action, paid for
  const toAction = (cmd: Command): Action => {
    const offer = offers().find(o => o.cmd.t === cmd.t && o.cmd.id === cmd.id);
    if (!offer) throw new CommandError('That cannot be done now.');
    if (offer.why) throw new CommandError(offer.why);
    switch (cmd.t) {
      case 'strike': return { t: 'move', move: strikeMove(), id: 'strike' };
      case 'guard': return { t: 'guard' };
      case 'wait': return { t: 'wait' };
      case 'switch': return { t: 'switch' };
      case 'flee': return { t: 'flee', bonus: 0 };
      case 'order': return { t: 'order', move: beastMoves(ally!).find(m => m.id === cmd.id)!, id: cmd.id! };
      default: {
        const p = known.find(x => x.id === cmd.id)!;
        const flee = p.move.effects.find(e => e.t === 'flee');
        const releasing = f.hero.charging === p.id;
        // a stagger this round would still have cost the effort: paid when chosen, and once for a gathered blow
        if (!releasing) pay(p);
        if (flee && flee.t === 'flee') return { t: 'flee', bonus: flee.bonus };
        return { t: 'move', move: p.move, id: p.id };
      }
    }
  };
  const pay = (p: Prepared) => {
    const c = p.move.cost;
    f.pool.mana -= c.mana ?? 0; f.pool.vigor -= c.vigor ?? 0; f.hero.hp -= c.health ?? 0;
    f.spent.mana += c.mana ?? 0; f.spent.vigor += c.vigor ?? 0; f.spent.health += c.health ?? 0;
    uses.push({ p, nth: count(p.id) + 1 });
  };

  // ---- the enemy chooses from its own stream, before and regardless of what the player picks
  const enemyAction = (): Action => {
    if (f.foe.charging) return { t: 'move', move: moveById(f.foe.charging), id: f.foe.charging };
    const barred = f.foe.barred && f.round + 1 <= f.foe.barred.until ? f.foe.barred.id : undefined;
    const r = stream({ key: f.key, round: f.round + 1 }, 'enemy');
    const share = f.foe.hp / f.foe.max;
    const phase = [...plan.phases].reverse().find(p => share < p.below) ?? plan.phases.find(p => share < p.below);
    const open = (phase?.moves ?? plan.moves).filter(m => m.move !== barred && !(f.foe.status.silenced && moveById(m.move).scaling === 'magical'));
    const moves = (open.length ? open : [{ move: 'e_blow', weight: 1 }]).map(m => {
      const mv = moveById(m.move);
      let w = m.weight;
      if (plan.temperament === 'careful' && share < 0.4 && mv.delivery === 'self') w *= 2;
      if (plan.temperament === 'cunning' && exposedOf(f).status.blinded && m.move === 'e_dust') w = 0.1;
      if (mv.effects.some(e => e.t === 'heal') && share > 0.7) w = 0.1;
      return { mv, w };
    });
    let roll = rand(r) * moves.reduce((n, m) => n + m.w, 0);
    const pick = moves.find(m => (roll -= m.w) < 0) ?? moves[moves.length - 1];
    return { t: 'move', move: pick.mv, id: pick.mv.id };
  };

  let phaseSaid = 0;
  while (!f.over && f.foe.hp > 0 && f.hero.hp > 0) {
    const share = f.foe.hp / f.foe.max;
    while (phaseSaid < plan.phases.length && share < plan.phases[phaseSaid].below) f.log.push(plan.phases[phaseSaid++].say);
    const foeAction = enemyAction();
    let cmd: Command | undefined;
    if (!auto) {
      cmd = askCommand(s, view);
      if (cmd?.t === 'auto') { auto = true; cmd = undefined; }
    }
    const action = toAction(cmd ?? autoCommand(f, offers(), known));
    step(f, action, foeAction);
  }
  if (!f.over) f.over = f.foe.hp <= 0 ? 'won' : 'lost';
  // what was seen is remembered
  if (f.seen.length) (book.known ??= {})[enemy.id] = [...new Set([...(book.known?.[enemy.id] ?? []), ...f.seen])];
  return {
    won: f.over === 'won', fled: f.over === 'fled' || f.over === 'limit', rounds: f.round, used: uses.map(u => u.p.id),
    alliesDown: f.beast && f.beast.hp <= 0 && ally ? [ally.id] : [], heroHp: f.hero.hp, enemyHp: f.foe.hp, koed: f.hero.hp <= 0,
    log: f.log, uses, pool: { mana: f.pool.mana - opening.mana, vigor: f.pool.vigor - opening.vigor },
  };
}

/** A sensible six when the player has not chosen: something to heal with, something to block with, then the strongest blows. */
export function autoLoadout(known: Prepared[], f: Fight): string[] {
  const usable = known.filter(p => !p.item && !p.why && (p.move.cost.mana ?? 0) <= f.pool.mana && (p.move.cost.vigor ?? 0) <= f.pool.vigor);
  // chosen before anything is known of the enemy, so it may not weigh what hurts them
  const worth = (p: Prepared) => (p.move.scaling === 'none' ? 0 : p.move.power);
  const first = (pred: (p: Prepared) => boolean) => usable.filter(pred).sort((a, b) => worth(b) - worth(a) || a.id.localeCompare(b.id));
  const picked: string[] = [];
  const take = (list: Prepared[], n: number) => { for (const p of list) { if (n <= 0 || picked.length >= LOADOUT_SIZE) break; if (!picked.includes(p.id)) { picked.push(p.id); n--; } } };
  take(first(p => p.move.effects.some(e => e.t === 'heal')), 1);
  take(first(p => p.move.protect), 1);
  take(first(p => p.move.scaling !== 'none' && !p.move.effects.some(e => e.t === 'heal') && !p.move.protect), 3);
  take(first(() => true), LOADOUT_SIZE);
  return picked;
}

/** The choice made for a player who asks for none: it reads only what the player could see. */
export function autoCommand(f: Fight, offers: Offer[], known: Prepared[]): Command {
  const open = offers.filter(o => !o.why && o.cmd.t !== 'auto');
  const moveOf = (o: Offer): Move | undefined => (o.cmd.t === 'strike' ? strikeMove() : o.cmd.t === 'ability' || o.cmd.t === 'item' ? known.find(p => p.id === o.cmd.id)?.move : o.cmd.t === 'order' ? moveById(o.cmd.id!) : undefined);
  const where = (pred: (m: Move) => boolean) => open.find(o => { const m = moveOf(o); return !!m && pred(m); });
  const me = exposedOf(f), share = me.hp / me.max;
  const wait = open.find(o => o.cmd.t === 'wait'); if (wait) return wait.cmd;
  if (f.hero.charging && me === f.hero) { const loose = open.find(o => o.cmd.t === 'ability' && o.cmd.id === f.hero.charging); if (loose) return loose.cmd; }
  if (f.foe.steady <= 0 && !f.foe.stun) { const hold = where(m => m.scaling === 'none' && m.poise >= 5); if (hold && f.foe.hp > f.foe.max * 0.3) return hold.cmd; }
  if (share < 0.5) { const heal = where(m => m.effects.some(e => e.t === 'heal')); if (heal) return heal.cmd; }
  // hurt, with a sound companion behind you: send it forward and let it take the blows
  if (!f.risky && me === f.hero && f.beast && share < 0.55 && f.beast.hp > f.beast.max * 0.5 && !f.foe.charging) { const sw = open.find(o => o.cmd.t === 'switch'); if (sw) return sw.cmd; }
  // losing: get out. To the death this matters more, not less, so it is tried sooner
  const behind = share < f.foe.hp / f.foe.max;
  // to the death, judge the race as it is going: what has been taken and dealt each round is in plain sight
  const taken = f.round ? ((f.began ?? f.hero.max) - f.hero.hp) / f.round : 0, dealt = f.round ? (f.foe.max - f.foe.hp) / f.round : 0;
  if (f.deadly && me === f.hero && taken > 0 && f.hero.hp / taken < 0.9 * f.foe.hp / Math.max(1, dealt) && open.some(o => o.cmd.t === 'flee')) return { t: 'flee' };
  // one try: a second is usually a round given away
  if (behind && !f.fails && share < (f.deadly ? 0.35 : 0.2) && open.some(o => o.cmd.t === 'flee')) return { t: 'flee' };
  if (f.foe.charging) {
    const breaker = where(m => m.poise >= 2 && m.scaling !== 'none');
    if (breaker) return breaker.cmd;
    const protect = where(m => m.protect);
    if (protect && me.streak === 0) return protect.cmd;
    if (me.streak === 0) return { t: 'guard' };
  }
  const worth = (m: Move, who?: typeof me) => {
    if (m.scaling === 'none' || m.effects.some(e => e.t === 'heal') || m.protect) return -1;
    const by = who ?? me;
    const atk = m.scaling === 'magical' ? by.matk : by.atk;
    // only what has been learned or felt counts
    const known = f.revealed ? (m.element && (f.absorb.includes(m.element) || f.immune.includes(m.element)) ? 0 : keysOf(m).some(k => f.weak.includes(k)) ? 1.5 : keysOf(m).some(k => f.resist.includes(k)) ? 0.6 : 1) : undefined;
    const el = known ?? (m.element ? Math.max(0, f.felt[m.element] ?? 1) : 1);
    return (atk + 0.6 * m.power) * el * (m.accuracy / 100) * (m.charge ? 0.55 : 1);
  };
  // an order spends the side's action all the same, so it is weighed against what the hero could do with it
  const best = open.filter(o => o.cmd.t === 'ability' || o.cmd.t === 'strike' || o.cmd.t === 'order').map(o => ({ o, v: worth(moveOf(o)!, o.cmd.t === 'order' ? f.beast : undefined) })).sort((a, b) => b.v - a.v)[0];
  return best && best.v >= 0 ? best.o.cmd : { t: 'guard' };
}

export function equippedPassives(s: RunState): string[] {
  const chosen = (s.sys['fight:book'] as CommandSys | undefined)?.passives;
  const earned = earnedPassives(s);
  const out: string[] = [];
  let learned = 0, advanced = 0;
  const max = passiveSlots(s);
  for (const p of chosen ? earned.filter(e => chosen.includes(e.id)) : earned) {
    if (p.slot === 'learned' ? learned++ < max.learned : advanced++ < max.advanced) out.push(p.effect);
  }
  return out;
}
export const passiveSlots = (s: RunState) => ({ learned: stars(s) >= 4 ? 2 : stars(s) >= 2 ? 1 : 0, advanced: stars(s) >= 6 ? 1 : 0 });
/** Learned slots open at the equal of two and four stars, the advanced slot at six (martial ranks run to a higher number, so seven in ten). */
export function stars(s: RunState): number {
  const school = Math.max(0, ...all('school').map(x => rankOf(s, `school:${x.id}`)));
  return Math.max(school, rankOf(s, 'tamer'), Math.floor((rankOf(s, 'martial') * 7) / 10));
}
export function earnedPassives(s: RunState) {
  const school = Math.max(0, ...all('school').map(x => rankOf(s, `school:${x.id}`)));
  const have = { martial: rankOf(s, 'martial'), school, tamer: rankOf(s, 'tamer') };
  const open = stars(s);
  return all('passive')
    .filter(p => (p.slot === 'learned' ? open >= 2 : open >= 6) && Object.entries(p.requires).some(([k, n]) => have[k as keyof typeof have] >= (n as number)))
    .sort((a, b) => a.id.localeCompare(b.id));
}
