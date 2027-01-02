/**
 * QA measurement: playing on foot against letting time pass, on identical seeds. Player actions only; no effect is applied, no position is set.
 *   npx vite-node scripts/active-vs-passive.ts            (20 seeds; SEEDS=n, WORKERS=n, ONLY=child|adult)
 * Tap rules and limits: docs/QA_ACTIVE_VS_PASSIVE.md.
 */
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import { get, actionMenu, ageYears, all, find, allItems, calendar, choiceViews, choose, closeEvent, declineEvent, canDecline, doAction, listActionOptions, REG, tracks, xpToNext, totalMinutes, debtNotice, ackDebtNotice, COMING_OF_AGE, type RunState } from '../src/core';
import { ensureSpatial, explainTap, face, interact, mapById, npcsOnMap, spatial, step, type Facing } from '../src/systems/spatial';
import { newOpeningRun } from '../src/systems/awakening';
import { weekOptions } from '../src/systems/morning/week';
import { visiting } from '../src/systems/assessment';
import { teacherId } from '../src/systems/morning';
import { sessionsOf } from '../src/systems/childhood';
import { ensureBoot, metaFor } from '../src/sim/sim';

/** The interface's fewer-taps rules, taken from its own code when the tree has them (UI_CUTS=0 counts the old way). */
const has = (rel: string) => existsSync(fileURLToPath(new URL(rel, import.meta.url)));
const CUTS = process.env.UI_CUTS !== '0' && has('../src/ui/rpg/dialogue/seenReplies.ts');
const seenUi: any = CUTS ? await import('../src/ui/rpg/dialogue/seenReplies') : {};
const replyMemory = seenUi.replyMemory;
/** a scene with one possible answer, answered before in the same words, needs no tap (when the tree has that rule) */
const soleAnswer = seenUi.soleAnswer as ((c: ReturnType<typeof choiceViews>, text: string) => { index: number; key: string } | null) | undefined;
const { onlyTalk } = CUTS ? await import('../src/ui/world/Panels') : { onlyTalk: null };
const memory = () => { const m = new Map<string, string>(); return replyMemory!({ getItem: k => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) }); };

ensureBoot();
const META = metaFor('all');
const SEEDS = Array.from({ length: Number(process.env.SEEDS ?? 20) }, (_, i) => i + 1);
const INTERESTS = ['research', 'magic', 'faith', 'smithing', 'alchemy', 'bond', 'exploration', 'martial'] as const;
/** Tiles visible on a 390x844 portrait phone (tile 32 css px: 12 across, about 22 down). A farther destination takes more than one tap. */
const VIEW = { w: 12, h: 22 };
const DAY = 24 * 60;

// ------------------------------------------------------------------ one life and its counters
interface Life { s: RunState; taps: number; walk: number; opened: number; ids: Set<string>; chosen: Map<string, number>; fights: number; stuck: Record<string, number>; by: Record<string, number>; looking?: boolean; replies?: ReturnType<typeof memory>; known: Set<string> }
const life = (s: RunState): Life => ({ s, known: new Set(), replies: CUTS ? memory() : undefined, taps: 0, walk: 0, opened: 0, ids: new Set(), chosen: new Map(), fights: 0, stuck: {}, by: {} });
const REFUSE = /^(Not |No,|I have to go|See you|Let me think|Leave it for now|Another time)|Still thinking/;
type Answer = 'explore' | 'plain';

/** Answer whatever is open: one tap per choice, one per Continue. `explore` takes the least-taken answer that is not a refusal; `plain` the simulator driver's neutral answer. */
function settle(l: Life, mode: Answer, mine?: string) {
  const s = l.s;
  for (let i = 0; i < 60; i++) {
    if (debtNotice(s)) { ackDebtNotice(s); l.taps++; continue; }
    if (s.sys.fight) { l.fights++; throw new Error('a fight opened: not handled by this script'); }
    if (!s.pending) { l.looking = false; return; }
    if (s.pending.result) { if (!l.replies?.passes(s.pending.id, s.pending.result)) l.taps++; closeEvent(s); continue; }
    const id = s.pending.id, v = choiceViews(s).filter(c => c.enabled);
    if (!v.length) { if (canDecline(s)) { declineEvent(s); l.taps++; continue; } throw new Error(`stuck in ${id}`); }
    let pick;
    if (mode === 'plain') pick = v.find(x => /Thank you|still trying|No, not me|Just say hello/.test(x.text)) ?? v[0];
    else {
      const ok = v.filter(c => !REFUSE.test(c.text) && (!/This is my thing|I want this/.test(c.text) || (mine && id.includes(mine))));
      const pool = ok.length ? ok : v;
      pick = pool.reduce((a, b) => ((l.chosen.get(`${id}|${b.text}`) ?? 0) < (l.chosen.get(`${id}|${a.text}`) ?? 0) ? b : a));
      l.chosen.set(`${id}|${pick.text}`, (l.chosen.get(`${id}|${pick.text}`) ?? 0) + 1);
    }
    l.opened++; l.ids.add(id);
    const only = soleAnswer?.(choiceViews(s), get('event', id).text);
    if (only && !l.looking && l.replies?.has(`scene:${id}`, only.key)) { choose(s, only.index); continue; }
    if (only) l.replies?.passes(`scene:${id}`, { text: only.key, notes: [] });
    l.taps++; choose(s, pick.index);
  }
  throw new Error('scenes did not end');
}

// ------------------------------------------------------------------ walking, by tapping what is on screen
const pos = (s: RunState) => { ensureSpatial(s); return spatial(s)!; };
function walkTo(l: Life, x: number, y: number): boolean {
  const s = l.s, map = pos(s).map;
  for (let hop = 0; hop < 20; hop++) {
    const p = pos(s), m = mapById(p.map)!;
    const left = Math.max(0, Math.min(m.width - VIEW.w, p.x - VIEW.w / 2)), top = Math.max(0, Math.min(m.height - VIEW.h, p.y - VIEW.h / 2));
    const onScreen = x >= left && x < left + VIEW.w && y >= top && y < top + VIEW.h;
    const r = explainTap(s, x, y);
    if ('fail' in r) return false;
    l.taps++; l.walk++;
    // off screen: the tap can only reach the edge of the view, so walk that far along the same path
    let n = 0;
    for (const dir of r.plan.path) {
      const q = pos(s);
      if (!onScreen && n > 0 && (q.x <= left || q.x >= left + VIEW.w - 1 || q.y <= top || q.y >= top + VIEW.h - 1)) break;
      const res = step(s, dir as Facing); n++;
      if (res.kind === 'warped') return pos(s).map !== map;
      if (res.kind !== 'moved') return false;
    }
    if (n === r.plan.path.length) { if (r.plan.then) face(s, r.plan.then); return true; }
  }
  return false;
}
/** Walking to someone or something already used takes two taps with "Go to", however far it is. */
function approach(l: Life, key: string, map: string, x: number, y: number): boolean {
  const taps = l.taps, walk = l.walk;
  if (!goMap(l, map) || !walkTo(l, x, y)) return false;
  if (CUTS && l.known.has(key) && l.taps - taps > 2) { l.walk = walk + 2; l.taps = taps + 2; }
  l.known.add(key);
  return true;
}
/** Through the doors to another Millbrook map (town is the hub). */
function goMap(l: Life, to: string): boolean {
  for (let i = 0; i < 3 && pos(l.s).map !== to; i++) {
    const m = mapById(pos(l.s).map)!;
    const next = m.id === 'millbrook' ? to : 'millbrook';
    const door = m.marks.find(k => k.def.type === 'door' && k.def.to.map === next);
    if (!door || !walkTo(l, door.x, door.y)) return false;
  }
  return pos(l.s).map === to;
}
const MAPS = ['millbrook', 'millbrook_school', 'millbrook_inn', 'millbrook_road'];
/** Who can be spoken to now, without moving anyone. */
function people(s: RunState): { id: string; map: string }[] { ensureSpatial(s); return MAPS.flatMap(map => npcsOnMap(s, map).map(n => ({ id: n.id, map }))); }
/** Walk up to a person (tap on them), then tap Talk. */
function talk(l: Life, npc: string, mode: Answer, mine?: string): boolean {
  const at = people(l.s).find(p => p.id === npc);
  const n = at && npcsOnMap(l.s, at.map).find(q => q.id === npc);
  if (!at) return false; // not about at this hour
  if (!n || !approach(l, npc, at.map, n.x, n.y)) { l.stuck.walk = (l.stuck.walk ?? 0) + 1; return false; }
  const i = CUTS ? interact(l.s) : undefined;
  if (!doAction(l.s, 'spatial_talk', { npc }).ok) return false;
  if (!(i && i.kind === 'talk' && onlyTalk!(i))) l.taps++;
  settle(l, mode, mine); return true;
}
/** Walk up to a facility and take one of the rows its panel offers. */
function use(l: Life, map: string, mark: string, action: string, params: unknown, mode: Answer): boolean {
  if (!goMap(l, map)) return false;
  const k = mapById(map)!.byId.get(mark)!;
  // the panel offers only what its facility lists (checked from content: asking the whole action menu every time is slow)
  const f = find('facility', k.def.type === 'facility' ? k.def.facility : '')!;
  if (![...f.actions, ...(ageYears(l.s) >= COMING_OF_AGE ? f.grownActions : [])].includes(action)) return false;
  const p = pos(l.s);
  if (Math.abs(p.x - k.x) + Math.abs(p.y - k.y) === 1) l.taps++; // already beside it: one press of A
  else if (!approach(l, `${map}:${mark}`, map, k.x, k.y)) return false;
  if (!act(l, action, params)) return false;
  l.taps++; settle(l, mode); return true;
}
/** An action taken by walking or by menu, with how often and how many days it consumed. */
function act(l: Life, action: string, params: unknown): boolean {
  const t = totalMinutes(l.s);
  if (!doAction(l.s, action, params as never).ok) return false;
  l.by[`n:${action}`] = (l.by[`n:${action}`] ?? 0) + 1; l.by[`d:${action}`] = (l.by[`d:${action}`] ?? 0) + (totalMinutes(l.s) - t) / DAY;
  return true;
}
const waitMorning = (l: Life, mode: Answer) => use(l, 'millbrook', 'bench', 'spatial_wait', { until: 6 }, mode);
/** A Start-menu entry: Start, the entry, and one more for a choice in its picker. */
function menu(l: Life, action: string, params: unknown, mode: Answer): boolean {
  if (!act(l, action, params)) return false;
  l.taps += params === undefined ? 2 : 3; settle(l, mode); return true;
}

// ------------------------------------------------------------------ childhood
/** Whatever else the town offers on foot, found generically: things people ask for and every spot with something to see now. */
function townErrands(l: Life, going: () => boolean) {
  const s = l.s;
  for (const p of people(s)) {
    for (let i = 0; i < 4 && going(); i++) {
      const at = people(s).find(q => q.id === p.id), n = at && npcsOnMap(s, at.map).find(q => q.id === p.id);
      if (!at || !n || !hasOutings() || !approach(l, p.id, at.map, n.x, n.y)) break;
      const o = listActionOptions(s, 'outing_ask').find(x => x.ok && (x.params as { npc: string }).npc === p.id);
      if (!o || !doAction(s, 'outing_ask', o.params).ok) break;
      l.taps++; settle(l, 'explore');
    }
  }
  for (const map of [...MAPS, 'millbrook_orchard']) for (const [mark, k] of mapById(map)!.byId) {
    if (!going()) return;
    if (k.def.type !== 'look' || !REG.lookProviders.some(t => t.fn(s, mark)) || !goMap(l, map)) continue;
    if (approach(l, `${map}:${mark}`, map, k.x, k.y) && doAction(s, 'spatial_look', { spot: mark }).ok) { l.looking = true; settle(l, 'explore'); }
  }
}
const hasOutings = () => !!REG.actions.get('outing_ask');
const child = (s: RunState) => ageYears(s) < COMING_OF_AGE && s.status === 'active';
function newChild(seed: number): Life {
  const families = all('family').map(f => f.id);
  const s = newOpeningRun({ seed, family: families[seed % families.length] }, META);
  const l = life(s);
  // the common opening (awakening, home) is the same for every strategy and is not counted
  ensureSpatial(s); walkTo(l, 19, 8); doAction(s, 'opening_wait_awakening'); doAction(s, 'opening_go_home'); settle(l, 'plain');
  l.taps = 0; l.walk = 0; l.opened = 0; l.ids.clear();
  return l;
}
/** In class hours, so that the classmates are in the room (the planner can insist on such a lesson). */
function lesson(l: Life, mode: Answer) { while (calendar(l.s).hour < 8) if (!use(l, 'millbrook', 'bench', 'spatial_wait', { hours: 1 }, mode)) break; return use(l, 'millbrook_school', 'school_seat', 'child_lessons', undefined, mode); }
/** One session of the seed's interest, by the simulator driver's route, so the routine can carry it on. */
const ROUTE: Record<string, { who: string; wants: string[] }> = {
  research: { who: 'teacher', wants: ['Just say hello', 'Talk about something else', 'Can we practise', 'Study'] },
  magic: { who: 'teacher', wants: ['Just say hello', 'Talk about something else', 'Can we practise', 'Quiet attention'] },
  faith: { who: 'guardian', wants: ['May I keep the lamp', 'Sit down with them'] },
  smithing: { who: 'hl_miller_odo', wants: ['Help with the mill ironwork', 'Help him check a sack', 'Tell the farmer'] },
  alchemy: { who: 'hl_herbalist_wren', wants: ['Practise with the herbs', 'Look at two leaves', 'Crush one', 'soft grey-green'] },
  bond: { who: 'hl_tamer_bramble', wants: ['Animals', 'Practise', 'Help', 'Sit', 'Look', 'Wait'] },
  exploration: { who: 'hl_reeve_hollis', wants: ['Walk the bounds', 'Ask why she is frowning', 'hour each'] },
  martial: { who: 'cheery', wants: ['Sticks on the green', 'A game on the green'] },
};
const guardian = (s: RunState) => (s.sys.awakening as { household: string[] }).household[0];
function tryInterest(l: Life, d: string): boolean {
  const r = ROUTE[d], s = l.s;
  for (let attempt = 0; attempt < 6 && !sessionsOf(s, d); attempt++) {
    if (r.who === 'cheery') while (calendar(s).hour < 15) if (!use(l, 'millbrook', 'bench', 'spatial_wait', { hours: 1 }, 'plain')) return false;
    const ids = r.who === 'teacher' ? [teacherId(s)!] : r.who === 'guardian' ? [guardian(s)] : r.who === 'cheery' ? (s.sys.awakening as { peers: string[] }).peers : [r.who];
    for (const id of ids) {
      const at = people(s).find(p => p.id === id); if (!at || !goMap(l, at.map)) continue;
      const n = npcsOnMap(s, at.map).find(q => q.id === id)!;
      if (!walkTo(l, n.x, n.y) || !doAction(s, 'spatial_talk', { npc: id }).ok) continue;
      l.taps++;
      for (let i = 0; i < 30 && s.pending; i++) {
        if (s.pending.result) { if (!l.replies?.passes(s.pending.id, s.pending.result)) l.taps++; closeEvent(s); continue; }
        const v = choiceViews(s).filter(c => c.enabled);
        const pick = r.wants.map(w => v.find(x => x.text.includes(w))).find(Boolean) ?? v.find(x => /Sit down|Thank you|still trying|Not now|I have to go|Not today|See you/.test(x.text)) ?? v[0];
        l.opened++; l.ids.add(s.pending.id); l.taps++; choose(s, pick.index);
      }
      if (sessionsOf(s, d)) return true;
    }
    if (!sessionsOf(s, d)) waitMorning(l, 'plain');
  }
  return sessionsOf(s, d) > 0;
}

/** Stand still: "Plan your time" with whatever the arguments say, then "Carry on as before" until sixteen. */
function routineChild(seed: number, withPlan: boolean, days = 0): Life {
  const l = newChild(seed), s = l.s;
  let interest: string | undefined;
  if (withPlan) {
    talk(l, teacherId(s)!, 'plain'); talk(l, guardian(s), 'plain'); lesson(l, 'plain');
    const want = INTERESTS[seed % INTERESTS.length];
    interest = tryInterest(l, want) ? want : (tryInterest(l, 'research') ? 'research' : undefined);
  }
  let first = true;
  const end = days ? totalMinutes(s) + days * DAY : Infinity;
  for (let i = 0; i < 2000 && child(s) && totalMinutes(s) < end; i++) {
    settle(l, 'plain');
    const o = weekOptions(s); const can = typeof o === 'string' ? undefined : o;
    const plan = { lesson: withPlan && !!can?.lessonOffered, ...(interest && can?.interests.some(x => x.id === interest) ? { interest } : {}), until: 'something' as const };
    // a short window is lived a week at a time, so that the two sides cover the same days
    if (days && doAction(s, 'child_week', plan).ok) { l.taps += plan.interest ? 4 : 3; continue; }
    // the chip is hidden after a held stop: Start, Plan your time, Let the time pass
    const held = !!s.flags['plan:held'];
    const r = doAction(s, 'child_routine', plan);
    // first time: Start, Plan your time, (Afternoons), For twice, Let the time pass
    if (r.ok) { l.taps += first ? (plan.interest ? 6 : 5) : held ? 3 : 1; first = false; continue; }
    if (/schoolroom/.test(r.msg ?? '') && lesson(l, 'plain')) continue;
    if (!waitMorning(l, 'plain')) throw new Error(`routine blocked: ${r.msg}`);
  }
  settle(l, 'plain');
  return l;
}

/**
 * Everything on offer on foot: lesson, two rounds of everyone in town, the places worth a look, the examination when it comes, then sleep.
 * `daily` plays every day so. `weekly` plays one such day, then lets "Plan your time" live the next seven (the weekly limits are what make that the sensible way to be active).
 */
function activeChild(seed: number, mode: 'daily' | 'weekly', days = 2400): Life {
  const l = newChild(seed), s = l.s;
  const mine = INTERESTS[seed % INTERESTS.length];
  const activity = () => JSON.stringify((s.sys.childhood as { ledger?: { done?: object } }).ledger?.done ?? {});
  const round = () => {
    for (const p of people(s)) {
      for (let i = 0; i < 4 && child(s); i++) { const before = activity(); if (!talk(l, p.id, 'explore', mine) || activity() === before) break; }
      if (!child(s)) return;
    }
  };
  const looks = () => {
    const want: [string, string][] = [];
    if (s.flags['after:stone'] === 'asked') want.push(['millbrook', 'marked_stone']);
    if (s.flags['orchard:materials']) for (const [mark, seen] of [['road_end', 'road'], ['old_steps', 'steps'], ['forked_rock', 'rock']]) if (!s.flags[`orchard:seen:${seen}`]) want.push(['millbrook_orchard', mark]);
    for (const [map, mark] of want) {
      if (!goMap(l, map)) continue;
      const k = mapById(map)!.byId.get(mark)!;
      if (approach(l, `${map}:${mark}`, map, k.x, k.y) && doAction(s, 'spatial_look', { spot: mark }).ok) { l.looking = true; settle(l, 'explore'); }
    }
  };
  const errands = () => townErrands(l, () => child(s));
  const end = totalMinutes(s) + days * DAY;
  let weeks = 0;
  for (let day = 0; day < 2400 && child(s) && totalMinutes(s) < end; day++) {
    settle(l, 'explore');
    if (s.flags['morning:met']) lesson(l, 'explore');
    if (visiting(s)) use(l, 'millbrook_school', 'school_seat', 'assessment_sit', undefined, 'explore');
    round(); looks(); errands();
    while (child(s) && calendar(s).hour < 14) if (!use(l, 'millbrook', 'bench', 'spatial_wait', { hours: 1 }, 'explore')) break;
    if (child(s)) { round(); errands(); }
    if (child(s) && !waitMorning(l, 'explore')) throw new Error(`could not sleep (${pos(s).map})`);
    if (mode === 'weekly' && child(s)) {
      settle(l, 'explore');
      const o = weekOptions(s);
      if (typeof o !== 'string') {
        // the afternoons go to each interest in turn. Start, Plan your time, Afternoons (if any), Live the week
        const interest = o.interests[weeks++ % Math.max(1, o.interests.length)]?.id;
        if (doAction(s, 'child_week', { lesson: o.lessonOffered, ...(interest ? { interest } : {}) }).ok) l.taps += interest ? 4 : 3;
      }
    }
  }
  settle(l, 'explore');
  return l;
}

// ------------------------------------------------------------------ measuring
const cumXp = (s: RunState) => Object.values(tracks(s)).reduce((a, t) => { let x = t.xp; for (let r = 0; r < t.rank; r++) x += xpToNext(s, { ...t, rank: r }); return a + x; }, 0);
const practice = (s: RunState) => Object.values((s.sys.childhood as { practice?: Record<string, number> } | undefined)?.practice ?? {}).reduce((a, b) => a + b, 0);
const charXp = (s: RunState) => Object.entries(s.stats).filter(([k]) => k.startsWith('charxp:')).reduce((a, [, v]) => a + Number(v), 0);
const items = (s: RunState) => allItems(s).reduce((a, i) => a + i.qty, 0);
const rels = (s: RunState) => Object.fromEntries(Object.entries(s.relations).map(([k, v]) => [k, v.value]));
function snap(l: Life) { const s = l.s; return { t: totalMinutes(s), disc: s.hero.class || ageYears(s) >= COMING_OF_AGE ? cumXp(s) : 0, prac: practice(s), xp: charXp(s), level: s.hero.char!.level, gold: s.gold - s.debt.amount, items: items(s), rel: rels(s), taps: l.taps, walk: l.walk, opened: l.opened, ids: new Set(l.ids) }; }
type Row = Record<string, number>;
function measure(l: Life, a: ReturnType<typeof snap>, phase: 'child' | 'adult'): Row {
  const b = snap(l);
  const gains = Object.entries(b.rel).map(([k, v]) => v - (a.rel[k] ?? 0));
  return {
    days: (b.t - a.t) / DAY, taps: b.taps - a.taps, walk: b.walk - a.walk,
    disc: phase === 'child' ? b.prac - a.prac : b.disc - a.disc,
    xp: b.xp - a.xp, level: b.level - a.level, gold: b.gold - a.gold, items: b.items - a.items,
    rel: gains.filter(g => g > 0).reduce((x, y) => x + y, 0), net: gains.reduce((x, y) => x + y, 0), people: gains.filter(g => g > 0).length,
    scenes: b.opened - a.opened, distinct: [...b.ids].filter(i => !a.ids.has(i)).length,
  };
}

// ------------------------------------------------------------------ adulthood, 16 to 22, from the same sixteen-year-old
let UNTIL = 22;
/** LATER=1: the same grown hero followed to 22, 35 and 45, counting each stretch by itself */
const LATER = process.env.LATER === '1';
const grown = (s: RunState) => ageYears(s) < UNTIL && s.status === 'active' && s.location === 'millbrook';
const okOption = (s: RunState, action: string, n: number) => { const o = listActionOptions(s, action).filter(x => x.ok); return o.length ? o[n % o.length] : undefined; };
function seasonAdult(l: Life, action: 'end_season' | 'rest') {
  for (let i = 0; i < 600 && grown(l.s); i++) { settle(l, 'plain'); if (!menu(l, action, undefined, 'plain')) throw new Error(`${action} refused`); }
}
function waitAdult(l: Life) { for (let i = 0; i < 3000 && grown(l.s); i++) { settle(l, 'plain'); if (!waitMorning(l, 'plain')) throw new Error('cannot wait'); } }
/** Sit at the schoolroom seat and study one thing a week at a time: the other way of standing still. */
function deskAdult(l: Life) {
  const s = l.s;
  for (let i = 0; i < 1500 && grown(s); i++) {
    settle(l, 'plain');
    const exam = okOption(s, 'take_examination', 0);
    if (exam && use(l, 'millbrook_school', 'school_seat', 'take_examination', exam.params, 'plain')) continue;
    const weeks = listActionOptions(s, 'study').filter(o => o.ok && (o.params as { span: string }).span === 'week');
    const study = weeks.find(o => !tracks(s)[(o.params as { key: string }).key]?.ready) ?? weeks[0];
    if (!study || !use(l, 'millbrook_school', 'school_seat', 'study', study.params, 'plain')) menu(l, 'rest', undefined, 'plain');
  }
}
function activeAdult(l: Life, town = false) {
  const s = l.s;
  for (let day = 0; day < 3000 && grown(s); day++) {
    const start = totalMinutes(s);
    settle(l, 'explore');
    // at six most of the town is still indoors: wait on the bench until the others are out
    while (grown(s) && calendar(s).hour < 10) if (!use(l, 'millbrook', 'bench', 'spatial_wait', { hours: 1 }, 'explore')) break;
    for (const p of people(s)) if (grown(s)) talk(l, p.id, 'explore');
    // things to be asked for and seen, at whatever hour each needs
    if (town) for (const until of [0, 6, 18]) {
      if (!grown(s) || (until && !use(l, 'millbrook', 'bench', 'spatial_wait', { until }, 'explore'))) continue;
      townErrands(l, () => grown(s));
    }
    // the notice board: finish the job in hand, else take one
    const job = actionMenu(s).some(a => a.id === 'contract_work' && a.ok);
    if (job) use(l, 'millbrook', 'sign', 'contract_work', undefined, 'explore');
    else { const take = okOption(s, 'contract_take', day); if (take) use(l, 'millbrook', 'sign', 'contract_take', take.params, 'explore'); }
    // the schoolroom seat: an examination when one is due, else a day's study, the subject changing each day
    const exam = okOption(s, 'take_examination', 0);
    if (exam) use(l, 'millbrook_school', 'school_seat', 'take_examination', exam.params, 'explore');
    const days = listActionOptions(s, 'study').filter(o => o.ok && (o.params as { span: string }).span === 'day');
    if (days.length && grown(s)) use(l, 'millbrook_school', 'school_seat', 'study', days[day % days.length].params, 'explore');
    const write = actionMenu(s).find(a => a.id === 'write_treatise' && a.ok);
    if (write) use(l, 'millbrook_school', 'school_seat', 'write_treatise', undefined, 'explore');
    for (const a of ['career_deliver', 'career_visit', 'career_lead', 'career_conclude']) { const e = actionMenu(s).find(x => x.id === a && x.ok); if (!e) continue; const o = e.options?.find(x => x.ok); if (!e.options?.length || o) menu(l, a, o?.params, 'explore'); }
    // sell whatever the stall will buy
    for (let i = 0; i < 5; i++) { const sale = okOption(s, 'sell_to_merchant', 0); if (!sale || !use(l, 'millbrook', 'stall', 'sell_to_merchant', sale.params, 'explore')) break; }
    if (grown(s) && (s.res.stamina?.cur ?? 100) < 40) menu(l, 'rest', undefined, 'explore');
    if (grown(s) && !waitMorning(l, 'explore') && totalMinutes(s) === start) throw new Error('adult day did not pass');
  }
  settle(l, 'explore');
}

/** One day of town each season (everyone, every spot, the board once), then let the season pass: what a player who looks in would do. */
function visitAdult(l: Life, study: boolean) {
  const s = l.s;
  for (let q = 0; q < 200 && grown(s); q++) {
    const season = Math.floor(totalMinutes(s) / (90 * DAY));
    settle(l, 'explore');
    while (grown(s) && calendar(s).hour < 10) if (!use(l, 'millbrook', 'bench', 'spatial_wait', { hours: 1 }, 'explore')) break;
    for (const p of people(s)) if (grown(s)) talk(l, p.id, 'explore');
    for (const until of [0, 6, 18]) {
      if (!grown(s) || (until && !use(l, 'millbrook', 'bench', 'spatial_wait', { until }, 'explore'))) continue;
      townErrands(l, () => grown(s));
    }
    // then the rest of the season: a week at the desk at a time, or one tap
    for (let i = 0; i < 20 && grown(s) && study && Math.floor(totalMinutes(s) / (90 * DAY)) === season; i++) {
      settle(l, 'plain');
      const weeks = listActionOptions(s, 'study').filter(o => o.ok && (o.params as { span: string }).span === 'week');
      const w = weeks.find(o => !tracks(s)[(o.params as { key: string }).key]?.ready) ?? weeks[0];
      const exam = okOption(s, 'take_examination', 0);
      if (exam && use(l, 'millbrook_school', 'school_seat', 'take_examination', exam.params, 'plain')) continue;
      if (!w || !use(l, 'millbrook_school', 'school_seat', 'study', w.params, 'plain')) break;
    }
    settle(l, 'plain');
    if (grown(s) && Math.floor(totalMinutes(s) / (90 * DAY)) === season) menu(l, 'end_season', undefined, 'plain');
  }
  settle(l, 'plain');
}
const STAGES = [22, 35, 45];
function later(seed: number) {
  const walked = activeChild(seed, 'weekly'), at16 = JSON.stringify(walked.s);
  const plans: [string, (l: Life) => void][] = [
    ['pass the season only', l => seasonAdult(l, 'end_season')],
    ['desk only', deskAdult],
    ['a town day each season, then pass', l => visitAdult(l, false)],
    ['a town day each season, then desk', l => visitAdult(l, true)],
    ['town every day', l => activeAdult(l, true)],
  ];
  for (const [name, f] of plans) {
    if (name === 'town every day' && process.env.DAILY === '0') continue;
    const l = life(JSON.parse(at16) as RunState);
    for (let i = 0; i < STAGES.length; i++) {
      UNTIL = STAGES[i];
      const before = snap(l);
      try { f(l); } catch (e) { notes.push(`seed ${seed} ${name} to ${UNTIL}: ${(e as Error).message}`); }
      const o = (l.s.sys.outings ?? {}) as { sit?: { done?: object }; train?: Record<string, { n: number }>; custom?: Record<string, { n: number }> };
      push(`${name} | ${i ? STAGES[i - 1] : 16}-${STAGES[i]}`, { ...measure(l, before, 'adult'), matters: Object.keys(o.sit?.done ?? {}).length, customs: Object.values(o.custom ?? {}).reduce((a, c) => a + c.n, 0), lessons: Object.values(o.train ?? {}).reduce((a, c) => a + c.n, 0), finds: Object.keys((o as { wild?: { got?: object } }).wild?.got ?? {}).length });
      if (ageYears(l.s) < UNTIL) { notes.push(`seed ${seed} ${name}: stopped at ${ageYears(l.s)} (${l.s.status}, ${l.s.location})`); break; }
    }
  }
}

// ------------------------------------------------------------------ run and print
const results: Record<string, Row[]> = {};
const notes: string[] = [];
const push = (name: string, r: Row) => (results[name] ??= []).push(r);
const only = process.env.ONLY;
const t0 = Date.now();
/** Each seed is independent, so they are shared among a few processes to stay under five minutes. */
const WORKERS = Number(process.env.WORKERS ?? 3);
const share = process.env.SEED_LIST?.split(',').map(Number);
async function farm() {
  const parts = await Promise.all(Array.from({ length: WORKERS }, (_, w) => new Promise<{ results: Record<string, Row[]>; notes: string[] }>((done, fail) => {
    const seeds = SEEDS.filter((_, i) => i % WORKERS === w);
    if (!seeds.length) return done({ results: {}, notes: [] });
    const p = spawn('npx', ['vite-node', fileURLToPath(import.meta.url)], { env: { ...process.env, SEED_LIST: seeds.join(',') }, stdio: ['ignore', 'pipe', 'inherit'] });
    let out = ''; p.stdout.on('data', d => (out += d));
    p.on('close', code => (code ? fail(new Error(`worker ${w} failed`)) : done(JSON.parse(out.slice(out.indexOf('{"results"'))))));
  })));
  for (const part of parts) { for (const [k, rows] of Object.entries(part.results)) (results[k] ??= []).push(...rows); notes.push(...part.notes); }
  notes.sort();
}
function runSeeds(seeds: number[]) { for (const seed of seeds) {
  if (LATER) { later(seed); if (process.env.VERBOSE) console.error(`seed ${seed} ${((Date.now() - t0) / 1000).toFixed(0)}s`); continue; }
  const base = newChild(seed), a = snap(base);
  const routine = routineChild(seed, true);
  push('child: routine', measure(routine, a, 'child'));
  if (only !== 'adult') {
    push('child: idle', measure(routineChild(seed, false), a, 'child'));
    const act = activeChild(seed, 'weekly');
    push('child: active', measure(act, a, 'child'));
    push('child: active daily 30d', measure(activeChild(seed, 'daily', 30), a, 'child'));

    if (act.stuck.walk) notes.push(`seed ${seed}: active child failed to reach a person ${act.stuck.walk} times`);
  }
  if (only !== 'child') {
    const at16 = JSON.stringify(routine.s);
    const adult = (name: string, f: (l: Life) => void) => {
      const l = life(JSON.parse(at16) as RunState); const before = snap(l);
      try { f(l); } catch (e) { notes.push(`seed ${seed} ${name}: ${(e as Error).message}`); }
      if (ageYears(l.s) < UNTIL) notes.push(`seed ${seed} ${name}: stopped at age ${ageYears(l.s)} (${l.s.status}, ${l.s.location})`);
      push(name, { ...measure(l, before, 'adult'), ...(name === 'adult: active' ? l.by : {}) });
    };
    adult('adult: season', l => seasonAdult(l, 'end_season'));
    adult('adult: rest', l => seasonAdult(l, 'rest'));
    adult('adult: wait', waitAdult);
    adult('adult: desk', deskAdult);
    adult('adult: active', l => activeAdult(l));
    adult('adult: town', l => activeAdult(l, true));
    // the same again for a child who walked the town, so the four stories are behind them and the later chapters can open
    const walked = activeChild(seed, 'weekly');
    const l = life(JSON.parse(JSON.stringify(walked.s)) as RunState); const before = snap(l);
    try { activeAdult(l, true); } catch (e) { notes.push(`seed ${seed} adult: town after walked childhood: ${(e as Error).message}`); }
    const found = (l.s.sys.outings ?? {}) as { grown?: { ch?: object; find?: { done?: boolean }; work?: { n?: number } } };
    push('adult: town, walked childhood', { ...measure(l, before, 'adult'), chapters: Object.values(found.grown?.ch ?? {}).filter(v => v === 3).length, finds: found.grown?.find?.done ? 1 : 0, jobs: found.grown?.work?.n ?? 0 });
  }
  if (process.env.VERBOSE) console.error(`seed ${seed} ${((Date.now() - t0) / 1000).toFixed(0)}s`);
} }

const COLS: [string, string][] = [['days', 'days'], ['taps', 'taps'], ['walk', 'walk taps'], ['disc', 'discipline'], ['xp', 'char XP'], ['level', 'levels'], ['gold', 'gold'], ['items', 'items'], ['rel', 'relation gained'], ['net', 'relation net'], ['people', 'people'], ['scenes', 'scenes'], ['distinct', 'distinct']];
const ORDER = ['child: idle', 'child: routine', 'child: active', 'child: active daily 30d', 'adult: season', 'adult: rest', 'adult: wait', 'adult: desk', 'adult: active', 'adult: town', 'adult: town, walked childhood'];
function report() {
if (LATER) {
  const mean = (rows: Row[], k: string) => rows.reduce((a, r) => a + r[k], 0) / rows.length;
  const cols = ['days', 'taps', 'disc', 'xp', 'level', 'gold', 'items', 'rel', 'net', 'distinct', 'matters', 'customs', 'lessons', 'finds'];
  console.log(`\n${SEEDS.length} seeds. Means per stretch; matters, customs and lessons are running totals since birth.\n`);
  console.log(`| strategy | ages | ${cols.join(' | ')} | lives |\n|${'---|'.repeat(cols.length + 3)}`);
  for (const k of Object.keys(results).sort((a, b) => a.split(' | ')[1].localeCompare(b.split(' | ')[1]))) console.log(`| ${k} | ${cols.map(c => Math.round(mean(results[k], c))).join(' | ')} | ${results[k].length} |`);
  console.log(`\nNotes: ${notes.length ? notes.slice(0, 20).join('\n- ') : 'none'}`);
  return;
}
const fmt = (n: number) => (Math.abs(n) >= 100 ? String(Math.round(n)) : String(Math.round(n * 10) / 10));
const table = () => ORDER.filter(n => results[n]).map(n => [n, results[n]] as const);
const mean = (rows: Row[], k: string) => rows.reduce((a, r) => a + r[k], 0) / rows.length;
console.log(`\n${SEEDS.length} seeds (${SEEDS[0]}-${SEEDS[SEEDS.length - 1]}). Children 10 to 16; adults 16 to ${UNTIL}. Child "discipline" = practice tally; adult = track XP.\n`);
console.log('## Totals per life: mean (min to max)\n');
console.log(`| strategy | ${COLS.map(c => c[1]).join(' | ')} |\n|${'---|'.repeat(COLS.length + 1)}`);
for (const [name, rows] of table())
  console.log(`| ${name} | ${COLS.map(([k]) => `${fmt(mean(rows, k))} (${fmt(Math.min(...rows.map(r => r[k])))} to ${fmt(Math.max(...rows.map(r => r[k])))})`).join(' | ')} |`);
const PER: [string, string][] = [['disc', 'discipline'], ['xp', 'char XP'], ['level', 'levels'], ['gold', 'gold'], ['items', 'items'], ['rel', 'relation'], ['scenes', 'scenes'], ['distinct', 'distinct']];
for (const [unit, label] of [['taps', 'per 100 taps'], ['days', 'per 100 game days']] as const) {
  console.log(`\n## Rates ${label}: mean of each life's rate (min to max)\n`);
  console.log(`| strategy | ${PER.map(c => c[1]).join(' | ')} |\n|${'---|'.repeat(PER.length + 1)}`);
  for (const [name, rows] of table()) {
    const rate = (k: string) => rows.map(r => (r[unit] ? (100 * r[k]) / r[unit] : 0));
    console.log(`| ${name} | ${PER.map(([k]) => { const v = rate(k); return `${fmt(v.reduce((a, b) => a + b, 0) / v.length)} (${fmt(Math.min(...v))} to ${fmt(Math.max(...v))})`; }).join(' | ')} |`);
  }
}
const tw = results['adult: town, walked childhood'];
if (tw) console.log(`\nSixteen-and-older content reached after a walked childhood (mean per life): ${['chapters', 'finds', 'jobs'].map(k => `${k} ${fmt(tw.reduce((a, r) => a + r[k], 0) / tw.length)}`).join(', ')}`);
const aa = results['adult: active'];
if (aa) {
  console.log('\n## Adult active: where the days go (mean per life)\n\n| action | times | days taken |\n|---|---|---|');
  const keys = [...new Set(aa.flatMap(r => Object.keys(r).filter(k => k.startsWith('n:')).map(k => k.slice(2))))];
  const avg = (k: string) => aa.reduce((a, r) => a + (r[k] ?? 0), 0) / aa.length;
  for (const k of keys.sort((x, y) => avg(`d:${y}`) - avg(`d:${x}`))) console.log(`| ${k} | ${fmt(avg(`n:${k}`))} | ${fmt(avg(`d:${k}`))} |`);
}
console.log(`\nNotes: ${notes.length ? `\n- ${notes.slice(0, 30).join('\n- ')}${notes.length > 30 ? `\n- and ${notes.length - 30} more` : ''}` : 'none'}`);
console.error(`runtime ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}
if (share) { runSeeds(share); console.log(JSON.stringify({ results, notes })); }
else if (WORKERS > 1) farm().then(report);
else { runSeeds(SEEDS); report(); }
