/**
 * Matters that come back. At most one of the threads in src/data/outings/sit.table.ts is in front of the hero; a new one is chosen as seasons turn,
 * from a stream of its own, so a reload never changes it. Each of a thread's three times comes seasons after the last and reads what was done before.
 * Nothing is timed out or lost: a matter left alone for a few seasons steps back so another can come forward, and returns later as it was.
 * A matter settled before this hero took over (its flag without their own record) is not told again.
 */
import { ageYears, isOpeningLife, log, rint, seasonName, withDerivedRng, type RunState } from '../../core';
import { THREADS, type Beat, type Gate, type Thread } from '../../data/outings/sit.table';
import { current } from './after';
import { CUSTOMS } from '../../data/outings/custom.table';
import { customScene } from './custom';
import { settleFolk } from './folk';
import { read, update, type OutingState } from './state';
import { canTake } from './wheel';

const CHILD_UNTIL = (s: RunState) => s.hero.ageSeasons < 16 * 4;
/** no more than this many threads under way at once, so returns are not crowded out */
const UNDER_WAY = 4;
/** seasons a matter stays in front unanswered, or waits behind an after-time scene, before others move */
const PATIENCE = 3;
/** old enough for the town to bring things to, errand or no errand */
const KNOWN_FROM = 11;

export function gate(s: RunState, o: OutingState, g: Gate | undefined): boolean {
  if (!g) return true;
  if (g.here && !(s.npcs[g.here]?.alive && s.npcs[g.here].location === 'millbrook')) return false;
  if (g.child && !CHILD_UNTIL(s)) return false;
  if (g.age && s.hero.ageSeasons < g.age * 4) return false;
  if (g.settled) { const [k, n] = g.settled, id = s.flags[`folk:${k}`]; if (typeof id !== 'string' || !s.npcs[id]?.alive || s.clock.turn < Number(s.flags[`folk:${k}:since`]) + n) return false; }
  if (g.lesson && o.train?.[g.lesson[0]]?.way !== g.lesson[1]) return false;
  if (g.given && !Object.values(o.custom ?? {}).some(x => x.end === 'given')) return false;
  if (g.apprentice && !Object.values(s.npcs).some(n => n.alive && n.mentor === 'hero')) return false;
  if (g.grown && CHILD_UNTIL(s)) return false;
  if (g.path && !canTake(s, g.path)) return false;
  if (g.season && !g.season.includes(seasonName(s))) return false;
  if (g.did && !Object.entries(g.did).every(([beat, picks]) => picks.includes(o.sit?.done[beat]?.pick ?? ''))) return false;
  if (g.past === 'henna_halts' && o.carter?.pick !== 'stop') return false;
  if (g.past === 'otters_kept' && !(o.otter?.pick === 'holt' || o.otter?.pick === 'move')) return false;
  if (g.past === 'otters_cleared' && o.otter?.pick !== 'flush') return false;
  if (g.past === 'wheel_freed' && o.wheel.end !== 'freed') return false;
  if (g.past === 'wheel_bound' && o.wheel.end !== 'bound') return false;
  return !g.rel || (s.relations[g.rel[0]]?.value ?? 0) >= g.rel[1];
}

export const beatById = (id: string): { thread: Thread; beat: Beat; n: number } | undefined => {
  for (const thread of THREADS) { const n = thread.beats.findIndex(b => b.id === id); if (n >= 0) return { thread, beat: thread.beats[n], n }; }
  return undefined;
};
/** A townsperson, or the settled person a `folk:` teller names; `town` needs no one in particular. */
export const tellerNpc = (s: RunState, key: string) => (key.startsWith('folk:') ? String(s.flags[key]) : key);
const tellerHere = (s: RunState, t: Thread) => t.teller === 'town' || (!!s.npcs[tellerNpc(s, t.teller)]?.alive && s.npcs[tellerNpc(s, t.teller)].location === 'millbrook');
/** three to five seasons between one time and the next, the same every run for a given beat */
export const gapFor = (id: string) => 3 + ([...id].reduce((n, ch) => n + ch.charCodeAt(0), 0) % 3);

/** The next beat of each thread that could come up now, with its weight. */
export function pool(s: RunState, o: OutingState): { beat: Beat; weight: number }[] {
  const done = o.sit?.done ?? {}, open = THREADS.filter(t => done[t.beats[0].id] && !done[t.beats[2].id]).length;
  const lastThread = Object.entries(done).sort((a, b) => b[1].at - a[1].at)[0]?.[0];
  return THREADS.flatMap(t => {
    const n = t.beats.findIndex(b => !done[b.id]); if (n < 0 || !tellerHere(s, t)) return [];
    if (n === 0 && s.flags[`outing:sit:${t.key}`]) return [];
    const beat = t.beats[n];
    if (!gate(s, o, beat.when)) return [];
    if (n > 0 && s.clock.turn < done[t.beats[n - 1].id].at + (t.gap ?? gapFor(beat.id))) return [];
    if (n === 0 && open >= UNDER_WAY) return [];
    const same = lastThread && beatById(lastThread)?.thread.key === t.key;
    return [{ beat, weight: (n === 2 ? 300 : n === 1 ? 200 : 100) / (same ? 100 : 1) }];
  });
}

/** Put the next matter in front, if it is time and nothing else is waiting. Never creates the outings block: a hero the town does not know has none. */
export function pickSit(s: RunState) {
  if (s.status !== 'active') return;
  // a New Life hero living in Millbrook, child or grown, is known to the town whether or not they have run an errand yet
  const known = s.location === 'millbrook' && isOpeningLife(s) && ageYears(s) >= KNOWN_FROM;
  if (!s.sys.outings && !known) return showSit(s);
  const o = read(s), st = o.sit ?? { done: {} };
  const held = st.cur && !st.done[st.cur] ? beatById(st.cur) : undefined;
  const stillHeld = held && tellerHere(s, held.thread) && gate(s, o, held.beat.when) ? held : undefined;
  if (stillHeld && s.clock.turn < (st.since ?? s.clock.turn) + PATIENCE) return showSit(s);
  const resolved = Object.keys(st.done).length, rest = resolved && resolved % 3 === 0 ? 2 : 1;
  const due = st.last === undefined || s.clock.turn >= st.last + rest;
  const behindAfter = current(s, o) && st.last !== undefined && s.clock.turn < st.last + PATIENCE;
  const ready = due && !behindAfter ? pool(s, o).filter(r => r.beat.id !== stillHeld?.beat.id) : [];
  const total = ready.reduce((n, r) => n + r.weight, 0);
  let cur: string | undefined;
  if (total > 0) {
    let at = withDerivedRng(s, `outings:sit:${s.clock.turn}`, () => rint(s, 1, total));
    cur = ready.find(r => (at -= r.weight) <= 0)!.beat.id;
  }
  // nothing else to offer: what was in front stays there
  cur ??= stillHeld?.beat.id;
  // said once, when it comes up, so a season passed at a distance from the map does not hide it
  if (cur && cur !== st.cur && known) log(s, `Word in Millbrook: ${beatById(cur)!.beat.lead}.`, 'info');
  if (cur !== st.cur) update(s, u => { u.sit = { ...u.sit, done: u.sit?.done ?? {}, ...(cur ? { cur, since: s.clock.turn } : {}) }; if (!cur) { delete u.sit.cur; delete u.sit.since; } });
  showSit(s);
}

/** Name the waiting spot and story for the map to show (`scenery:matter_<mark>`, `scenery:story_<thread>`, drawn by the artwork layer). */
export function showSit(s: RunState) {
  const o = s.sys.outings ? read(s) : undefined;
  const found = o && sitScene(s, o) ? beatById(o.sit!.cur!) : undefined;
  const keys = found ? [`scenery:matter_${found.beat.mark}`, `scenery:story_${found.thread.key}`] : [];
  // what an ending leaves to be seen, for the artwork to draw, and who it leaves to be spoken to
  for (const t of THREADS) { const e = s.flags[`outing:sit:${t.key}`]; if (typeof e === 'string') keys.push(`scenery:end_${t.key}_${e}`); }
  settleFolk(s);
  const all = read(s); for (const u of CUSTOMS) if (customScene(s, all, u)) keys.push(`scenery:matter_${u.mark}`);
  for (const k of Object.keys(s.flags)) if (/^scenery:(matter|story|end)_/.test(k) && !keys.includes(k)) delete s.flags[k];
  for (const k of keys) s.flags[k] = true;
}

/** The scene for the matter in front, told as it now stands. */
export function sitScene(s: RunState, o: OutingState): string | undefined {
  const found = o.sit?.cur ? beatById(o.sit.cur) : undefined;
  if (!found || o.sit!.done[found.beat.id] || !gate(s, o, found.beat.when)) return undefined;
  const i = (found.beat.alt ?? []).findIndex(([g]) => gate(s, o, g));
  return `ou_sit_${found.beat.id}_${i < 0 ? 'x' : i}`;
}
export const sitLook = (s: RunState, o: OutingState, spot: string) => (o.sit?.cur && beatById(o.sit.cur)?.beat.mark === spot ? sitScene(s, o) : undefined);
