/**
 * S15 (docs/S15_SPEC.md): work that comes to a person for what they have shown. Three kinds that play differently: an object made and handed over,
 * a troubled creature looked after across seasons, a question answered from evidence. For opening-test lives only; ordinary lives are not touched.
 */
import { workShown } from '../../core/mastery';
import { z } from 'zod';
import {
  ageYears, all, applyEffects, COMING_OF_AGE, currentMode, evalCond, find, gainXp, isOpeningLife, log, newCtx, npcAge,
  openTrack, pick, rankOf, registerAction, registerActionOptions, registerCondition, registerDeed, registerEffect, registerSeasonHook, rint, rollCheck,
  startEvent, takeItem, allItems, itemByRef, track, weighted, withDerivedRng, type Deed, type ItemView, type RunState, rollPro, insightFrom,
} from '../../core';
import { CRAFTS, WEAPON_GRADES, type Craft, type OpportunityDef } from '../../data/schemas';
import { jobOfKind, kindOf, mark, milestone, oppDef, peek, st, standing, type Job } from './state';
import { contacts, drawOn, freeContacts, installPeople, isRival, nameOf, patronDue, payPatron, peopleSeason, settlePeople } from './people';

export { standing, bestStanding, STANDING, MILESTONES, kindOf, oppDef, peek } from './state';
export { contacts, rivalOf, rivalSkill, gone, peopleView } from './people';

const O = 'career';
/** Seasons between one piece of work finding somebody and the next. */
const GAP = 3, PEOPLE_CAP = 8, SUPERB_BONUS = 0.2, WEAR_LIMIT = 80;
const grade = (g: string) => WEAPON_GRADES.indexOf(g as never);
const materialValue = (id?: string) => find('material', id ?? 'iron')?.value ?? 10;
/** S15.1: what a commission pays is built from its parts. A piece takes this much stock; `pay` in the content is the labour. */
const STOCK_FOR = { weapon: 2, armor: 3 } as const, MEANS: Record<string, number> = { farmer: 0.9, merchant: 1.15 }, KNOWN_PREMIUM = 0.05, OWN_STOCK = 1.25;
export function commissionFee(s: RunState, d: OpportunityDef) {
  const c = d.commission!, stock = { id: c.material ?? 'iron', qty: STOCK_FOR[c.item] };
  const labour = Math.round((d.pay ?? 0) * (MEANS[d.role] ?? 1) * (1 + KNOWN_PREMIUM * standing(s, d.craft)));
  const supplied = !!c.supplies && !(peek(s)?.owed);
  return { labour, supplied, stock, pay: supplied ? labour : labour + Math.round(OWN_STOCK * stock.qty * materialValue(stock.id)) };
}

/** Grown, out of school, nothing else waiting. */
export function atLiberty(s: RunState) {
  return isOpeningLife(s) && s.status === 'active' && !s.pending && !s.queue.length && !s.victoryChoice && ageYears(s) >= COMING_OF_AGE && !!s.flags['grown:marked']
    && !(s.sys.institutions as { academy?: unknown } | undefined)?.academy && currentMode(s).id === 'world';
}

/** Set while looking for work that somebody's word could open: one step of standing is vouched for, never anything else. */
let vouched = 0;
function ready(s: RunState, d: OpportunityDef) {
  const at = peek(s)?.met[d.id];
  if (at !== undefined && (!d.cooldown || s.clock.turn - at < d.cooldown)) return false;
  if (kindOf(d) !== 'offer' && jobOfKind(s, kindOf(d))) return false;
  if (d.returning && !whoFits(s, d).length) return false;
  const ev = find('event', d.event);
  return !!ev && evalCond(s, d.when) && evalCond(s, ev.cond);
}
export function eligible(s: RunState): OpportunityDef[] {
  return (all('opportunity') as OpportunityDef[]).filter(d => !d.with && ready(s, d));
}
/** A word opens no door the hands cannot go through: the rank the piece needs must already be theirs. */
const RANK_FOR: Record<string, number> = { common: 1, fine: 2, masterwork: 3 };
const canMake = (s: RunState, d: OpportunityDef) => !d.commission || (track(s, 'smithing')?.rank ?? 0) >= (RANK_FOR[d.commission.grade] ?? 3);
/** Work a connection could bring a step before the hero's own name would. */
function byWord(s: RunState, open: OpportunityDef[]): OpportunityDef[] {
  vouched = 1;
  // nobody's word gets anybody the very hardest work: that comes to a name alone
  try { return eligible(s).filter(d => !d.returning && d.diff < 5 && !open.includes(d) && canMake(s, d)); } finally { vouched = 0; }
}

/** People of everyday station, any of whom might plausibly be the one asking. Titled and holy people ask only for what is named for them. */
const ORDINARY = ['client', 'merchant', 'trader', 'farmer', 'hunter', 'guard', 'adventurer', 'sailor', 'smith', 'healer'];
/** Everybody here who could be the one asking: never a student, an apprentice or somebody who thinks ill of the hero; a returning client only if asked for. */
function whoFits(s: RunState, d: OpportunityDef): string[] {
  return Object.values(s.npcs).filter(n => n.alive && n.location === s.location && !n.young && npcAge(s, n) >= 18 && n.role !== 'student' && n.role !== 'apprentice'
    && (s.relations[n.id]?.value ?? 0) >= -20 && !s.relations[n.id]?.tags.includes('apprentice') && !peek(s)?.people[n.id]?.soured && !isRival(s, n.id))
    .filter(n => d.returning ? !!peek(s)?.people[n.id]?.good : n.role === d.role || ORDINARY.includes(n.role) && ORDINARY.includes(d.role))
    .map(n => n.id).sort();
}
/** Somebody already here who could be asking; a new person only when there is nobody. */
function client(s: RunState, d: OpportunityDef, not?: string): string {
  const pool = whoFits(s, d).filter(id => id !== not);
  if (pool.length) return pick(s, pool);
  const ctx = applyEffects(s, [{ op: 'meetNpc', role: d.role }], newCtx({ source: O }));
  return ctx.npc!;
}

export function seasonOfWork(s: RunState) {
  if (!atLiberty(s)) return;
  const last = peek(s)?.last;
  if (last !== undefined && s.clock.turn - last < GAP) return;
  // never in the same season as something out of the past
  if ((s.sys.institutions as { after?: { last?: number } } | undefined)?.after?.last === s.clock.turn) return;
  if (patronDue(s) && askOfPatron(s)) return;
  const pool = eligible(s);
  const known = contacts(s).length > 0;
  const early = freeContacts(s).length ? byWord(s, pool) : [];
  if (!pool.length && !early.length) return;
  const drawn = withDerivedRng(s, `career:offer:${s.clock.turn}`, () => {
    // somebody who knows people hears of more
    if (known ? !rint(s, 0, 3) : !rint(s, 0, 1)) return undefined;
    if (early.length && (!pool.length || !rint(s, 0, 2))) {
      const d = weighted(s, early, x => x.weight ?? 1)!;
      // nobody speaks for themselves
      const by = pick(s, freeContacts(s));
      return { d, npc: client(s, d, by), by };
    }
    if (!pool.length) return undefined;
    const d = weighted(s, pool, x => x.weight ?? 1)!;
    return { d, npc: client(s, d) };
  });
  if (!drawn?.npc) return;
  const C = st(s);
  // a connection's offer turned down uses up nothing: work that comes only once is spent when it is taken
  if (!drawn.by || drawn.d.cooldown) C.met[drawn.d.id] = s.clock.turn;
  C.last = s.clock.turn;
  if (drawn.by) { drawOn(s, drawn.by); log(s, `${nameOf(s, drawn.by)} has spoken for you.`, 'info'); }
  startEvent(s, drawn.d.event, drawn.npc);
}
/** A patron's ask is ordinary work of their craft, with them as the asker. */
function askOfPatron(s: RunState): boolean {
  const p = peek(s)!.patron!;
  const pool = eligible(s).filter(d => d.craft === p.craft && kindOf(d) !== 'offer');
  if (!pool.length) return false;
  const d = withDerivedRng(s, `career:patron:${s.clock.turn}`, () => weighted(s, pool, x => x.weight ?? 1)!);
  const C = st(s);
  C.met[d.id] = s.clock.turn; C.last = s.clock.turn;
  C.patron!.asking = d.id; C.patron!.asked = s.clock.turn;
  startEvent(s, d.event, p.npc);
  return true;
}

/** Word about somebody stays in the region where the work was done. */
const repute = (s: RunState, amount: number) => { if (find('meter', 'reputation')) applyEffects(s, [{ op: 'meter', id: 'reputation', amount, key: '$region' }], newCtx({ source: O })); };
function remember(s: RunState, id: string, good: boolean, craft: Craft, superb = false) {
  const C = st(s), p = (C.people[id] ??= { jobs: 0, last: s.clock.turn, good: 0 });
  p.jobs++; p.last = s.clock.turn; p.craft = craft; if (good) p.good++; if (superb) p.superb = (p.superb ?? 0) + 1;
  if (good) delete p.soured; else p.soured = true;
  if (!good && C.patron?.npc === id) C.patron.declines++;
  const open = new Set([...C.jobs.map(j => j.npc), ...(C.patron ? [C.patron.npc] : [])]);
  // somebody who has already been a patron is not forgotten, or they would ask again as a stranger
  const extra = Object.entries(C.people).filter(([k, x]) => !open.has(k) && !x.patronDone).sort((a, b) => a[1].last - b[1].last);
  while (Object.keys(C.people).length > PEOPLE_CAP && extra.length) delete C.people[extra.shift()![0]];
}
const drop = (s: RunState, j: Job) => { const C = st(s); C.jobs = C.jobs.filter(x => x !== j); };
/** A job whose asker has died is over, with no blame attached. */
function live(s: RunState, kind: string): { j: Job; d: OpportunityDef } | undefined {
  const j = jobOfKind(s, kind); if (!j) return undefined;
  if (!s.npcs[j.npc]?.alive) return undefined;
  return { j, d: oppDef(j.opp)! };
}
function settleDead(s: RunState) {
  for (const j of [...(peek(s)?.jobs ?? [])]) if (!s.npcs[j.npc]?.alive) { log(s, `${nameOf(s, j.npc)} has died. The work they asked of you is yours to set down.`, 'info'); drop(s, j); }
}

/** Make sure the hero has somewhere to keep what a job teaches. */
function learn(s: RunState, key: string, system: string, amount: number, source: string) {
  if (!track(s, key)) openTrack(s, key, system);
  gainXp(s, key, amount, source);
}

/** the difficulty from which a brilliantly finished case is remarkable */
const REMARKABLE_FROM = 5;
function complete(s: RunState, j: Job, d: OpportunityDef, pay: number, kind: 'commission' | 'case' | 'inquiry', superb = false, judged = false, remarkable = false) {
  const C = st(s);
  const held = Math.min(C.owed ?? 0, Math.max(0, pay));
  if (held) { C.owed = (C.owed ?? 0) - held || undefined; pay -= held; log(s, `${held} gold is held back against material that was never returned.`, 'info'); }
  if (pay > 0) s.gold += pay;
  C.done[d.craft] = (C.done[d.craft] ?? 0) + 1;
  // a blade and a coat are different things to have been trusted with; a second blade of the same difficulty is less news
  mark(s, d.craft, d.commission ? `${kind}_${d.commission.item}` : d.inquiry?.original ? 'discovery' : kind, d.diff);
  // a piece the judges have already seen proves nothing a second time
  if (kind !== 'inquiry' && !judged) workShown(s, d.craft, d.id, d.diff);
  // S17.1: the hardest kind of case, finished brilliantly, is a thing of its own in a keeper's name. Once in a life; grown opening lives only.
  if (remarkable && d.diff >= REMARKABLE_FROM && isOpeningLife(s) && !Object.keys(st(s).marks[d.craft] ?? {}).some(k => k.startsWith('remedy:'))) {
    mark(s, d.craft, 'remedy', d.diff);
    log(s, `The way you brought ${d.case!.animal} round is something keepers will ask you about for years.`, 'gold');
  }
  insightFrom(s, d.craft, d.diff);
  if (s.npcs[j.npc]) { applyEffects(s, [{ op: 'rel', npc: j.npc, amount: 8 }], newCtx({ source: O })); }
  repute(s, 2);
  remember(s, j.npc, true, d.craft, superb);
  drop(s, j);
  milestone(s, kind === 'commission' ? 'first_commission' : kind === 'case' ? 'first_case' : 'first_discovery',
    kind === 'commission' ? 'The first thing somebody asked you to make is in their hands.' : kind === 'case' ? 'An animal that was given up on is not given up on any more.' : 'A question has your name under its answer.');
}

// ------------------------------------------------------------------ commissions
/** The client's stock goes back; what is no longer there is paid for, and what cannot be paid for is owed against the next fee. */
function returnStock(s: RunState, j: Job): string {
  if (!j.stock) return '';
  const v = allItems(s).find(x => x.category === 'material' && x.id === j.stock!.id);
  const back = Math.min(j.stock.qty, v?.qty ?? 0);
  if (back && v) takeItem(s, v.ref, back, { state: 'transferred', to: j.npc });
  const owe = Math.round((j.stock.qty - back) * materialValue(j.stock.id));
  const paid = Math.min(owe, Math.max(0, s.gold));
  s.gold -= paid;
  if (owe > paid) { const C = st(s); C.owed = (C.owed ?? 0) + owe - paid; }
  return `${back ? 'You hand back their material. ' : ''}${paid ? `You pay ${paid} gold for what was used. ` : ''}${owe > paid ? `${owe - paid} gold is still owed. ` : ''}`;
}
/** Why this piece will not do, or nothing. Only the hero's own unaltered, unworn, unused work answers a commission. */
export function refusal(d: OpportunityDef, v: ItemView): string | undefined {
  const c = d.commission!;
  if (v.holder !== 'smithing' || v.category !== c.item || !v.made) return `They asked for ${c.item === 'armor' ? 'a piece of armour' : 'a weapon'}`;
  if (v.made.by !== 'hero' || v.made.reforgedBy && v.made.reforgedBy !== 'hero') return 'It must be your own forging';
  if (v.equipped) return 'You are using it';
  if (v.quality === 'flawed' || v.quality === 'cursed') return 'It is not sound work';
  if (v.condition < WEAR_LIMIT) return 'It is too worn';
  if (grade(v.rarity ?? 'common') < grade(c.grade)) return `It must be ${c.grade} work or better`;
  if (c.superb && v.quality !== 'superb') return 'It must be exceptional work';
  if (c.kinds) {
    const kind = find('weapon', v.made.tpl)?.type ?? find('armor', v.made.tpl)?.slot;
    if (!kind || !c.kinds.includes(kind)) return 'It is not the sort of thing they asked for';
  }
  if (c.minValue && v.value < c.minValue) return 'It is too slight a piece for what they are paying';
  if (c.material && v.made.material !== c.material) return `It must be ${find('material', c.material)?.name ?? c.material}`;
  return undefined;
}

function deliver(s: RunState, ref: string) {
  const { j, d } = live(s, 'commission')!;
  const v = itemByRef(s, ref)!;
  const superb = v.quality === 'superb';
  takeItem(s, ref, 1, { state: 'transferred', to: j.npc });
  const pay = j.pay + (superb && !d.commission!.superb ? Math.round((j.labour ?? j.pay) * SUPERB_BONUS) : 0);
  learn(s, 'smithing', 'smithing', 25, 'commission');
  if (superb && d.diff >= 3) milestone(s, 'exceptional_work', `${v.name} is the kind of thing people bring others to see.`);
  complete(s, j, d, pay, 'commission', superb, !!v.made!.judged);
  return `${nameOf(s, j.npc)} takes the ${v.name}. +${pay} gold.`;
}

// ------------------------------------------------------------------ animal cases
export const APPROACHES = { patience: 'Sit with it and wait', firmness: 'Be firm and clear', watching: 'Watch and learn its habits' } as const;
type Approach = keyof typeof APPROACHES;
const FITS: Record<string, Approach> = { wary: 'patience', fierce: 'firmness', grieving: 'watching' };

function visit(s: RunState, approach: Approach) {
  const { j, d } = live(s, 'case')!;
  const c = d.case!;
  j.last = s.clock.turn; j.visits = (j.visits ?? 0) + 1;
  const rank = rankOf(s, 'tamer');
  let gain: number, text: string;
  // the roll belongs to the job and the step, so a reload never draws it again
  const hard = c.dc + (approach === FITS[c.temper] ? 0 : 3);
  const roll = withDerivedRng(s, `career:case:${j.turn}:${j.opp}:${j.visits}`, () => rollPro(s, {
    dc: hard - 2 * rank, using: [{ attr: approach === 'firmness' ? 'willpower' : 'charisma' }], label: 'handling',
  }, 'bond', 'tamer'));
  const tier = roll.tier;
  // remarkable is judged against the animal itself: neither rank nor aptitude, which make the work easier, make it extraordinary
  const remarkable = tier === 'crit' && (roll.die === 20 || roll.die + roll.bonus >= hard + 10);
  if (approach === 'watching') { gain = tier === 'fail' ? 0 : FITS[c.temper] === 'watching' && tier !== 'partial' ? 2 : 1; text = `You watch. It is ${c.temper}, and it notices you watching.`; }
  else {
    gain = tier === 'crit' ? 3 : tier === 'success' ? 2 : tier === 'partial' ? 1 : -1;
    text = gain > 1 ? 'It lets you closer than anyone has.' : gain === 1 ? 'A little better than last time.' : 'It goes badly, and it remembers.';
    if (tier === 'fail' && c.temper === 'fierce') { const h = s.res.health; if (h) h.cur = Math.max(Math.min(h.cur, 10), h.cur - 8); }
  }
  j.trust = (j.trust ?? 0) + gain;
  // a visit teaches; only a creature actually brought round proves anything
  learn(s, 'tamer', 'bond', tier === 'fail' ? 4 : 12, '_case');
  if (j.trust >= c.need) {
    const pay = j.pay;
    learn(s, 'tamer', 'bond', 20, 'tame');
    complete(s, j, d, pay, 'case', false, false, remarkable);
    return `${c.good} +${pay} gold.`;
  }
  if (j.trust <= -3 || j.visits >= c.need + 3) { remember(s, j.npc, false, d.craft); drop(s, j); return c.bad; }
  return `${text} (${c.animal}: trust ${Math.max(0, j.trust)} of ${c.need}.)`;
}

// ------------------------------------------------------------------ inquiries
function lead(s: RunState, id: string) {
  const { j, d } = live(s, 'inquiry')!;
  const l = d.inquiry!.leads.find(x => x.id === id)!;
  j.last = s.clock.turn; j.visits = (j.visits ?? 0) + 1;
  const rank = rankOf(s, 'research');
  const using = l.how === 'field' ? [{ attr: 'agility' as const }] : l.how === 'witness' ? [{ attr: 'charisma' as const }] : [{ attr: 'intellect' as const }];
  const tier = withDerivedRng(s, `career:lead:${j.turn}:${j.opp}:${id}:${j.visits}`, () => rollPro(s, { dc: l.dc - 2 * rank, using, label: 'inquiry' }, 'research', 'research').tier);
  learn(s, 'research', 'research', 10, 'self_study');
  if (tier === 'fail') return 'You come away with nothing you can use. It could be tried again.';
  (j.found ??= []).push(id);
  return l.found;
}
function conclude(s: RunState, id: string) {
  const { j, d } = live(s, 'inquiry')!;
  const a = d.inquiry!.answers.find(x => x.id === id)!;
  const proven = (j.found?.length ?? 0) >= 2;
  if (!a.sound) {
    repute(s, -3);
    remember(s, j.npc, false, d.craft); drop(s, j);
    return `${a.text} Someone shows where it fails. It is remembered for a while.`;
  }
  if (!proven) {
    const half = Math.round(j.pay / 2);
    const C = st(s), held = Math.min(C.owed ?? 0, half);
    if (held) C.owed = (C.owed ?? 0) - held || undefined;
    s.gold += half - held; remember(s, j.npc, true, d.craft); drop(s, j);
    return `${a.text} You were right and could not show it. ${nameOf(s, j.npc)} pays half.`;
  }
  const pay = j.pay;
  learn(s, 'research', 'research', 40, 'discovery');
  complete(s, j, d, pay, 'inquiry');
  return `${a.text} It holds. +${pay} gold.`;
}

// ------------------------------------------------------------------ install
export function install() {
  registerDeed(O, (s: RunState, x: Deed) => {
    if (!isOpeningLife(s) || ageYears(s) < COMING_OF_AGE || !(CRAFTS as readonly string[]).includes(x.craft)) return;
    mark(s, x.craft, x.kind, x.diff);
    if (x.craft === 'smithing' && x.diff >= 5) milestone(s, 'exceptional_work', 'You have made something that will outlast the argument about who taught you.');
  });
  registerCondition('renown', (s, a: { craft: Craft; min: number }) => { const have = standing(s, a.craft); return have + (have > 0 ? vouched : 0) >= a.min; },
    { owner: O, schema: z.object({ craft: z.enum(CRAFTS), min: z.number().int().min(1).max(4) }).strict() });

  registerEffect('careerTake', (s, e, ctx) => {
    const d = oppDef(e.id); const npc = ctx.npc; if (!d || !npc || !s.npcs[npc]?.alive) return;
    const C = st(s);
    applyEffects(s, [{ op: 'meetNpc', npc }], newCtx({ source: O, npc }));
    const job: Job = { opp: d.id, npc, turn: s.clock.turn, pay: d.pay };
    C.met[d.id] = s.clock.turn;
    if (C.patron?.npc === npc) delete C.patron.idle;
    if (d.commission) {
      const f = commissionFee(s, d);
      const k = C.people[npc], back = k && k.good > 0 && !k.soured ? Math.round(f.labour * 0.1) : 0;
      if (back) ctx.notes.push('They have had your work before');
      job.pay = f.pay + back; job.labour = f.labour;
      if (f.supplied) {
        job.stock = f.stock;
        applyEffects(s, [{ op: 'material', id: f.stock.id, qty: f.stock.qty }], newCtx({ source: O }));
        ctx.notes.push(`${nameOf(s, npc)} leaves ${f.stock.qty} ${find('material', f.stock.id)?.name ?? f.stock.id} for the work`);
      }
      ctx.notes.push(`Agreed: ${job.pay} gold`);
    }
    C.jobs = [...C.jobs.filter(j => { const x = oppDef(j.opp); return !!x && kindOf(x) !== kindOf(d); }), job];
    // those who have had good work before pay a little more for more of it
    const before = C.people[npc];
    if (before && before.good > 0 && !before.soured && !d.commission) { job.pay = Math.round(job.pay * 1.1); ctx.notes.push('They have had your work before'); }
    if (C.patron?.npc === npc) C.patron.asking = undefined;
    ctx.notes.push(`You take on work for ${nameOf(s, npc)}`);
  }, { owner: O, schema: z.object({ op: z.literal('careerTake'), id: z.string() }).strict() });

  installPeople();
  // one hook, one scene a season at most: the dead first, then what a patron sends, then work, and only in a season without it a scene with a person
  registerSeasonHook('career:work', 972, s => {
    settleDead(s);
    if (!isOpeningLife(s)) return;
    settlePeople(s); payPatron(s);
    seasonOfWork(s);
    if (atLiberty(s) && (s.sys.institutions as { after?: { last?: number } } | undefined)?.after?.last !== s.clock.turn) peopleSeason(s, d => ready(s, d));
  });

  const here = (s: RunState, j: Job) => s.npcs[j.npc]?.location === s.location || `Find ${nameOf(s, j.npc)} at ${find('location', s.npcs[j.npc]?.location)?.name ?? 'home'}`;
  registerAction<{ ref: string }>({
    id: 'career_deliver', name: 'Deliver work you were asked for', category: 'work', slots: 0, minutes: () => 120,
    desc: s => { const x = live(s, 'commission'); return x ? `${nameOf(s, x.j.npc)} is waiting for ${x.d.commission!.grade} ${x.d.commission!.item === 'armor' ? 'armour' : 'work'} (${x.j.pay} gold).` : 'Hand over a commission.'; },
    available: (s, p) => {
      const x = live(s, 'commission'); if (!x) return 'hidden';
      const at = here(s, x.j); if (at !== true) return at;
      if (!p?.ref) return allItems(s).some(v => !refusal(x.d, v)) ? true : 'You have nothing that answers it yet';
      const v = itemByRef(s, p.ref);
      return v ? refusal(x.d, v) ?? true : 'You no longer have it';
    },
    run: (s, p) => ({ ok: true, msg: deliver(s, p.ref) }),
  });
  registerActionOptions<{ ref: string }>('career_deliver', s => { const x = live(s, 'commission'); return x ? allItems(s).filter(v => !refusal(x.d, v)).map(v => ({ label: v.name, params: { ref: v.ref }, hint: `${v.rarity} ${v.quality}` })) : []; });

  const once = (s: RunState, j: Job) => (j.last === s.clock.turn ? 'You have given it what you can this season' : true);
  registerAction<{ approach: Approach }>({
    id: 'career_visit', name: 'Work with the animal in your care', category: 'work', slots: 1,
    desc: s => { const x = live(s, 'case'); return x ? `${x.d.case!.animal}, ${x.d.case!.temper}. Trust ${Math.max(0, x.j.trust ?? 0)} of ${x.d.case!.need}.` : 'Look after a troubled creature.'; },
    available: (s, p) => {
      const x = live(s, 'case'); if (!x) return 'hidden';
      const at = here(s, x.j); if (at !== true) return at;
      const o = once(s, x.j); if (o !== true) return o;
      return p?.approach && APPROACHES[p.approach] ? true : 'Choose how';
    },
    run: (s, p) => ({ ok: true, msg: visit(s, p.approach) }),
  });
  registerActionOptions<{ approach: Approach }>('career_visit', s => (live(s, 'case') ? (Object.keys(APPROACHES) as Approach[]).map(a => ({ label: APPROACHES[a], params: { approach: a } })) : []));

  registerAction<{ id: string }>({
    id: 'career_lead', name: 'Follow a lead', category: 'work', slots: 1,
    desc: s => { const x = live(s, 'inquiry'); return x ? x.d.inquiry!.question : 'Look into a question.'; },
    available: (s, p) => {
      const x = live(s, 'inquiry'); if (!x) return 'hidden';
      if (!p?.id) return 'Choose a lead';
      if (x.j.found?.includes(p.id)) return 'You have what that one holds';
      return x.d.inquiry!.leads.some(l => l.id === p.id) ? true : 'No such lead';
    },
    run: (s, p) => ({ ok: true, msg: lead(s, p.id) }),
  });
  registerActionOptions<{ id: string }>('career_lead', s => { const x = live(s, 'inquiry'); return x ? x.d.inquiry!.leads.filter(l => !x.j.found?.includes(l.id)).map(l => ({ label: l.label, params: { id: l.id } })) : []; });
  registerAction<{ id: string }>({
    id: 'career_conclude', name: 'Give your answer', category: 'work', slots: 0, minutes: () => 24 * 60,
    desc: 'Say what you believe happened. With little to show for it, even a right answer is worth less.',
    available: (s, p) => {
      const x = live(s, 'inquiry'); if (!x || !x.j.found?.length) return 'hidden';
      const at = here(s, x.j); if (at !== true) return at;
      return p?.id && x.d.inquiry!.answers.some(a => a.id === p.id) ? true : 'Choose your answer';
    },
    run: (s, p) => ({ ok: true, msg: conclude(s, p.id) }),
  });
  registerActionOptions<{ id: string }>('career_conclude', s => { const x = live(s, 'inquiry'); return x ? x.d.inquiry!.answers.map(a => ({ label: a.label, params: { id: a.id } })) : []; });

  registerAction<{ kind: string }>({
    id: 'career_drop', name: 'Give up a piece of work', category: 'work', slots: 0, minutes: () => 0,
    available: (s, p) => { if (!peek(s)?.jobs.length) return 'hidden'; return p?.kind && jobOfKind(s, p.kind) ? true : 'Choose which'; },
    run: (s, p) => {
      const j = jobOfKind(s, p.kind)!;
      if (s.npcs[j.npc]?.alive) applyEffects(s, [{ op: 'rel', npc: j.npc, amount: -6 }], newCtx({ source: O }));
      // an advance from before clients brought their own stock
      const back = Math.min(j.advance ?? 0, Math.max(0, s.gold));
      s.gold -= back;
      const said = returnStock(s, j);
      remember(s, j.npc, false, oppDef(j.opp)!.craft); drop(s, j);
      return { ok: true, msg: `${back ? `You hand back ${back} gold. ` : ''}${said}You tell ${nameOf(s, j.npc)} that you will not finish it.` };
    },
  });
  registerActionOptions<{ kind: string }>('career_drop', s => (peek(s)?.jobs ?? []).flatMap(j => { const d = oppDef(j.opp); return d ? [{ label: `For ${nameOf(s, j.npc)}`, params: { kind: kindOf(d) } }] : []; }));
}
