/**
 * The player-facing Activity Log: a short, categorised record of what actually happened to the hero (a battle won, five potions bought,
 * a rank gained, a place discovered). It is NOT the engine log (`s.log`, diagnostics and flavour, still used by the simulator).
 *
 * How entries arise, without touching the ~200 `log()` call sites:
 *  - Every committed player decision runs inside a FRAME (`withActivity`: doAction, event choices, dungeon rooms, season ticks).
 *  - Opening a frame takes a read-only SNAPSHOT from registered probes (gold, items, attributes, ranks, known spells, relation tiers...);
 *    committing diffs it. Milestones (a new rank, a learned spell, a discovered place) become their own entries; quantities (gold, items)
 *    become one consolidated entry, composed by what the frame was (a purchase, a sale, a battle's reward).
 *  - Systems that know the narrative call `notable()` for the facts a diff cannot see (a battle won).
 *  - Nothing is recorded for a failed action, walking, waiting, resting, equipping, or previews on a copy; and the frame stack is keyed by the
 *    state object, so a preview's structuredClone writes only to its own copy.
 * Stored privately and lazily at `s.sys.activity` (no save-version bump): newest first, merged by key, at most MAX_ENTRIES.
 * Probes read `s.sys.<name>` only when it already exists: a snapshot must never create state.
 */
import { find } from './db';
import { totalMinutes, SEASON_MINUTES, DAY, START_SEASON } from './clock';
import type { RunState } from './state';
import { relTierOf, tierIndex } from './relations';
import { RELATION_TIERS, SEASONS } from '../data/schemas';

export const ACTIVITY_KINDS = ['battle', 'trade', 'item', 'training', 'skill', 'ability', 'education', 'craft', 'discovery', 'quest', 'relation', 'condition', 'world', 'story'] as const;
export type ActivityKind = (typeof ACTIVITY_KINDS)[number];
export const MAX_ENTRIES = 300;
/** only this many newest entries keep their merge data; older ones are compacted to bare text */
const KEEP_MERGE = 8;

export interface ActivityEntry {
  /** sequence number (monotonic, survives eviction) */
  s: number;
  /** when (total minutes since the run began); t2 when merged entries span time */
  t: number; t2?: number;
  k: ActivityKind; x: string;
  /** merged count, importance (2 = milestone), tone */
  n?: number; i: 0 | 1 | 2; tone?: 'good' | 'bad' | 'info' | 'gold';
  /** merge key and merge data (only on the newest few entries) */
  m?: string; d?: Record<string, number>; r?: string; p?: Record<string, string | number>;
}
export interface ActivityState { v: 1; seq: number; e: ActivityEntry[] }

// ------------------------------------------------------------------ state, repair
const KIND_SET = new Set<string>(ACTIVITY_KINDS);
const fresh = (): ActivityState => ({ v: 1, seq: 0, e: [] });
/** Validates and repairs a possibly damaged or foreign block, deterministically and without randomness. */
function sane(raw: unknown): ActivityState {
  const b = raw as Partial<ActivityState> | null;
  if (!b || typeof b !== 'object' || b.v !== 1 || !Array.isArray(b.e) || typeof b.seq !== 'number' || !Number.isFinite(b.seq)) return fresh();
  const e = b.e.filter((x): x is ActivityEntry => !!x && typeof x === 'object' && Number.isFinite((x as ActivityEntry).t) && typeof (x as ActivityEntry).x === 'string')
    .map(x => ({ ...x, k: (KIND_SET.has(x.k) ? x.k : 'story') as ActivityKind, i: (x.i === 2 ? 2 : x.i === 0 ? 0 : 1) as 0 | 1 | 2, s: Number.isFinite(x.s) ? x.s : 0 }))
    .slice(0, MAX_ENTRIES);
  return { v: 1, seq: Math.max(b.seq, ...e.map(x => x.s), 0), e };
}
/** The block, created on first use. Only writers call this; readers use `activityView`. */
export function ensureActivity(s: RunState): ActivityState {
  const cur = s.sys.activity as unknown;
  const ok = cur && typeof cur === 'object' && (cur as ActivityState).v === 1 && Array.isArray((cur as ActivityState).e) && Number.isFinite((cur as ActivityState).seq)
    && (cur as ActivityState).e.every(x => !!x && typeof x === 'object' && Number.isFinite(x.t) && typeof x.x === 'string' && KIND_SET.has(x.k));
  if (!ok) s.sys.activity = sane(cur);
  return s.sys.activity as ActivityState;
}

// ------------------------------------------------------------------ probes and snapshots
export interface Snap { counts: Record<string, number>; nums: Record<string, number>; sets: Record<string, string[]>; names: Record<string, string> }
type Probe = (s: RunState) => Partial<Snap>;
const PROBES = new Map<string, Probe>();
/** Register a read-only probe. It must be pure and must not create state (read `s.sys.x` only if present). */
export function registerActivityProbe(id: string, fn: Probe) { PROBES.set(id, fn); }
export function _resetActivity() { PROBES.clear(); DESCRIBERS.clear(); NAMERS.clear(); registerCoreProbes(); registerCoreNamers(); }

const nice = (x: string) => x.replace(/[_:]/g, ' ');
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
function snapshot(s: RunState): Snap {
  const out: Snap = { counts: {}, nums: {}, sets: {}, names: {} };
  for (const fn of PROBES.values()) {
    let p: Partial<Snap>; try { p = fn(s); } catch { continue; }          // a broken probe is silent, never a crash
    Object.assign(out.counts, p.counts); Object.assign(out.nums, p.nums);
    Object.assign(out.names, p.names);                                                    // (only for things that can disappear before commit: gear, beasts)
    for (const [k, v] of Object.entries(p.sets ?? {})) out.sets[k] = Array.isArray(v) ? v.slice() : [];       // a COPY: the game mutates these arrays in place, and the 'before' must not follow
  }
  return out;
}
function registerCoreProbes() {
  PROBES.set('core', s => {
    const counts: Record<string, number> = { gold: s.gold }; const nums: Record<string, number> = { debt: s.debt.amount };
    const sets: Record<string, string[]> = {};
    for (const st of s.inventory) if (st.qty > 0) counts[`item:${st.id}`] = st.qty;
    for (const [a, v] of Object.entries(s.hero.attrs)) nums[`attr:${a}`] = v;           // base attributes: equipment and previews never move these
    for (const [id, r] of Object.entries(s.res)) nums[`max:${id}`] = r.max;               // base maxima, likewise
    sets.injuries = [...s.injuries];
    sets.discovered = s.discovered;                                                       // (read-only below: diff never mutates)
    for (const [id, r] of Object.entries(s.relations)) if (s.npcs[id]) nums[`tier:${id}`] = tierIndex(relTierOf(r.value));
    const c = s.hero.char;
    sets.talents = c.talentKnown; sets.traits = c.traits.filter(t => !t.hidden).map(t => t.id);
    sets.education = c.education.map((e, i) => `${i}:${e.kind}:${e.place}`);
    const prog = s.sys.progress as Record<string, { rank: number; xp: number }> | undefined;
    if (prog) for (const [key, t] of Object.entries(prog)) { nums[`rank:${key}`] = t.rank; nums[`xp:${key}`] = t.xp; }
    return { counts, nums, sets };
  });
}
/** Names are resolved only for what changed (at commit), never while snapshotting: a snapshot runs on every action. */
type Namer = (s: RunState, id: string) => string | undefined;
const NAMERS = new Map<string, Namer>();
export function registerActivityNamer(prefix: string, fn: Namer) { NAMERS.set(prefix, fn); }
function registerCoreNamers() {
  NAMERS.set('item', (_s, id) => find('item', id)?.name ?? nice(id));
  NAMERS.set('injuries', (_s, id) => find('injury', id)?.name ?? nice(id));
  NAMERS.set('discovered', (_s, id) => find('location', id)?.name ?? nice(id));
  NAMERS.set('traits', (_s, id) => find('innateTrait', id)?.name ?? nice(id));
  NAMERS.set('education', (s, id) => { const e = s.hero.char.education[Number(id.split(':')[0])]; return e ? `${cap(nice(e.kind))} at ${find('location', e.place)?.name ?? nice(e.place)}` : nice(id); });
  NAMERS.set('tier', (s, id) => s.npcs[id]?.name);
  NAMERS.set('track', (s, key) => { const t = (s.sys.progress as Record<string, { system: string }> | undefined)?.[key]; return trackName(key, find('powerSystem', t?.system ?? '')?.name ?? nice(t?.system ?? key)); });
  NAMERS.set('rankname', (s, key) => { const t = (s.sys.progress as Record<string, { system: string; rank: number }> | undefined)?.[key]; return t ? find('powerSystem', t.system)?.ranks[t.rank] ?? `rank ${t.rank}` : undefined; });
}
const trackName = (key: string, sysName: string) => key.startsWith('school:') ? `${cap(nice(key.slice(7)))} magic` : key.startsWith('style:') ? `${cap(nice(key.slice(6)))} style` : key.startsWith('faith:') ? `Faith: ${cap(nice(key.slice(6)))}` : sysName;

interface Delta { counts: Record<string, number>; nums: Record<string, number>; added: Record<string, string[]>; removed: Record<string, string[]>; names: Record<string, string> }
function diff(a: Snap, b: Snap): Delta {
  const d: Delta = { counts: {}, nums: {}, added: {}, removed: {}, names: { ...a.names, ...b.names } };
  for (const k of new Set([...Object.keys(a.counts), ...Object.keys(b.counts)])) { const x = (b.counts[k] ?? 0) - (a.counts[k] ?? 0); if (x) d.counts[k] = x; }
  for (const k of new Set([...Object.keys(a.nums), ...Object.keys(b.nums)])) { if (!(k in a.nums) || !(k in b.nums)) continue; const x = b.nums[k] - a.nums[k]; if (x) d.nums[k] = x; }
  for (const k of new Set([...Object.keys(a.sets), ...Object.keys(b.sets)])) {
    const A = new Set(a.sets[k] ?? []), B = new Set(b.sets[k] ?? []);
    const add = [...B].filter(x => !A.has(x)), rem = [...A].filter(x => !B.has(x));
    if (add.length) d.added[k] = add; if (rem.length) d.removed[k] = rem;
  }
  return d;
}
const emptyDelta = (): Delta => ({ counts: {}, nums: {}, added: {}, removed: {}, names: {} });
function addInto(a: Delta, b: Delta) {
  for (const [k, v] of Object.entries(b.counts)) a.counts[k] = (a.counts[k] ?? 0) + v;
  for (const [k, v] of Object.entries(b.nums)) a.nums[k] = (a.nums[k] ?? 0) + v;
  for (const [k, v] of Object.entries(b.added)) a.added[k] = [...(a.added[k] ?? []), ...v];
  for (const [k, v] of Object.entries(b.removed)) a.removed[k] = [...(a.removed[k] ?? []), ...v];
  Object.assign(a.names, b.names);
}

// ------------------------------------------------------------------ frames
export interface FrameSource { kind: 'action' | 'event' | 'room' | 'season'; id: string; category?: string; eventKind?: string; once?: boolean; title?: string; text?: string; params?: unknown }
interface Draft { k: ActivityKind; x: string; i: 0 | 1 | 2; tone?: ActivityEntry['tone']; m?: string; d?: Record<string, number>; r?: string; p?: Record<string, string | number>; attach?: boolean }
interface Frame { src: FrameSource; snap: Snap; acc: Delta; drafts: Draft[]; live: boolean }
const FRAMES = new WeakMap<RunState, Frame[]>();
/** Decisions that cannot produce an outcome: no frame, no snapshots (walking-style spatial steps and sleeping). */
const SILENT_ACTIONS = /^(spatial_|sleep$)/;
let capture = true;
/** For the parity test only: switch recording off to prove it never changes gameplay. */
export function setActivityCapture(on: boolean) { capture = on; }

/** Run `fn` as one committed decision. The entries are written when it returns, unless `commitIf` says it failed or it throws. */
export function withActivity<T>(s: RunState, src: FrameSource, fn: () => T, opts: { commitIf?: (r: T) => boolean } = {}): T {
  if (!capture || (src.kind === 'action' && SILENT_ACTIONS.test(src.id))) return fn();
  const stack = FRAMES.get(s) ?? []; FRAMES.set(s, stack);
  const marker = s.sys.activity;                                                        // a state swap (magic Rewind) replaces this: its reversed diff is not news
  const parent = stack[stack.length - 1];
  if (parent && src.kind === 'season') { addInto(parent.acc, diff(parent.snap, snapshot(s))); }   // the action's own changes so far, before ageing and upkeep
  const frame: Frame = { src, snap: snapshot(s), acc: emptyDelta(), drafts: [], live: true };
  stack.push(frame);
  let r: T; let ok = false;
  try { r = fn(); ok = opts.commitIf ? opts.commitIf(r) : true; } finally { stack.pop(); frame.live = false; }
  if (ok && s.sys.activity === marker) {
    try { commit(s, frame); } catch { /* the log must never break the game */ }
  }
  if (parent && src.kind === 'season') parent.snap = snapshot(s);                                   // the parent resumes after the season's changes
  return r!;
}

/** Record a fact the diff cannot see. Inside a frame it joins that frame (and may attach its gains); outside it is written at once. */
export function notable(s: RunState, kind: ActivityKind, text: string, o: { tone?: ActivityEntry['tone']; imp?: 0 | 1 | 2; key?: string; attach?: boolean } = {}) {
  if (!capture) return;
  const d: Draft = { k: kind, x: text, i: o.imp ?? 2, tone: o.tone, m: o.key, attach: o.attach };
  const stack = FRAMES.get(s); const f = stack?.[stack.length - 1];
  if (f) f.drafts.push(d); else write(s, [d]);
}

// ------------------------------------------------------------------ composing
const TRADE_CATS = new Set(['trade']);
const TRAIN_CATS = new Set(['study', 'magic', 'martial', 'alchemy', 'gear', 'training', 'practice', 'research', 'smithing', 'beasts', 'faith', 'exploration', 'social']);
const EVENT_KIND_MAP: Record<string, ActivityKind> = { combat: 'battle', arena: 'battle', merchant: 'trade', loot: 'item', artifact: 'item', material: 'item', ingredient: 'item', relationship: 'relation', social: 'relation', npc: 'relation',
  chain: 'quest', prologue: 'quest', class: 'quest', guild: 'quest', mystery: 'discovery', rumor: 'discovery', calamity: 'world', intrigue: 'world', crime: 'world', curse: 'condition', trap: 'condition', blessing: 'story', beast: 'discovery', egg: 'discovery', recruitment: 'relation' };
const ALWAYS_EVENT_KINDS = new Set(['chain', 'prologue', 'class', 'mystery', 'calamity']);   // intrigue and the rest are recorded when they gain or lose something, or are one-time
const CRAFT_RE = /^(alchemy_brew|alchemy_experiment|alchemy_transmute|smith_forge|smith_work|smith_masterpiece|smith_reforge_legendary|smith_start_unique|smith_awaken|smith_study_pattern)/;
const ITEM_PREFIXES = ['item:', 'potion:', 'ingredient:', 'material:', 'gear:'];
const itemName = (d: Delta, key: string) => d.names[key] ?? nice(key.slice(key.indexOf(':') + 1));
function items(d: Delta, sign: 1 | -1): { name: string; qty: number }[] {
  return Object.entries(d.counts).filter(([k, v]) => ITEM_PREFIXES.some(p => k.startsWith(p)) && v * sign > 0).map(([k, v]) => ({ name: itemName(d, k), qty: Math.abs(v) }));
}
const list = (xs: { name: string; qty: number }[]) => xs.map(x => (x.qty > 1 ? `${x.name} ×${x.qty}` : x.name)).join(', ');

/** Milestone entries from a delta: each stands alone (importance 2), so filters and notifications can find them. */
function milestones(d: Delta, src: FrameSource): Draft[] {
  const out: Draft[] = []; const push = (k: ActivityKind, x: string, tone?: ActivityEntry['tone']) => out.push({ k, x, i: 2, tone: tone ?? 'good' });
  for (const [key, v] of Object.entries(d.nums)) {
    if (key.startsWith('rank:') && v > 0) { const t = key.slice(5); push('skill', `${d.names[`track:${t}`] ?? nice(t)} reached ${d.names[`rankname:${t}`] ?? 'a new rank'}.`); }
    else if (key.startsWith('attr:')) push('skill', `${cap(key.slice(5))} ${v > 0 ? 'rose' : 'fell'} by ${Math.abs(v)}.`, v > 0 ? 'good' : 'bad');
    else if (key.startsWith('max:') && !['corruption', 'toxicity'].includes(key.slice(4))) push('skill', `Maximum ${key.slice(4)} ${v > 0 ? 'rose' : 'fell'} by ${Math.abs(v)}.`, v > 0 ? 'good' : 'bad');
    else if (key.startsWith('tier:') && v !== 0) { const id = key.slice(5); const now = RELATION_TIERS[Math.max(0, Math.min(RELATION_TIERS.length - 1, tierIndexNow(d, id, v)))]; push('relation', `${d.names[key] ?? 'Someone'} is now ${nice(String(now))} to you.`, v > 0 ? 'good' : 'bad'); }
  }
  const nm = (set: string, id: string) => d.names[`${set}:${id}`] ?? nice(id.replace(/^\d+:/, ''));
  for (const id of d.added.discovered ?? []) push('discovery', `Discovered ${nm('discovered', id)}.`);
  for (const id of d.added.injuries ?? []) push('condition', `Injured: ${nm('injuries', id)}.`, 'bad');
  for (const id of d.removed.injuries ?? []) push('condition', `Recovered from ${nm('injuries', id)}.`);
  for (const id of d.added.talents ?? []) push('skill', `You discovered your talent for ${nice(id)}.`);
  for (const id of d.added.traits ?? []) push('discovery', `You learned of a mark you carry: ${nm('traits', id)}.`);
  for (const id of d.added.education ?? []) push('education', `${nm('education', id)}.`);
  for (const [set, label, kind] of [['spells', 'Learned the spell', 'ability'], ['techniques', 'Learned the technique', 'ability'], ['recipes', 'Learned the recipe', 'ability'], ['styles', 'Took up the style', 'ability'],
    ['titles', 'Earned the title', 'world'], ['feats', 'Feat earned:', 'world'], ['academy', '', 'education'], ['graduated', 'Graduated from', 'education'], ['guild', '', 'quest'], ['beasts', 'A new companion:', 'discovery']] as [string, string, ActivityKind][]) {
    for (const id of d.added[set] ?? []) push(kind, `${[label, nm(set, id)].filter(Boolean).join(' ')}.`);
  }
  void src; return out;
}
/** The tier index after the change is the new one; the probe only knows the difference, so the names map carries the current index. */
function tierIndexNow(d: Delta, id: string, v: number) { const cur = Number(d.names[`tieridx:${id}`]); return Number.isFinite(cur) ? cur : v > 0 ? 6 : 3; }

/** Quantities (gold, items, practice) composed into one consolidated entry, in words fitted to what the frame was. */
/** "gained 14 gold, Holy Symbol; lost 2 Rations": what changed hands, in words, for attaching to a battle or an event. */
function gainPhrase(d: Delta): string {
  const gold = d.counts.gold ?? 0; const got = items(d, 1), lost = items(d, -1);
  const gained = [gold > 0 ? `${gold} gold` : '', got.length ? list(got) : ''].filter(Boolean).join(', ');
  const spent = [gold < 0 ? `${-gold} gold` : '', lost.length ? list(lost) : ''].filter(Boolean).join(', ');
  return [gained && `gained ${gained}`, spent && `lost ${spent}`].filter(Boolean).join('; ');
}
/** Quantities (gold, items, practice) composed into one consolidated entry, in words fitted to what the frame was. */
function quantities(d: Delta, src: FrameSource): Draft | undefined {
  const gold = d.counts.gold ?? 0; const got = items(d, 1), lost = items(d, -1);
  const xp = Object.entries(d.nums).filter(([k, v]) => k.startsWith('xp:') && v > 0);
  if (src.kind === 'action') {
    // goods and gold moving opposite ways is a deal, whichever system it belongs to (a smith's sale, an alchemist's purchase)
    const exchange = (gold < 0 && got.length > 0) || (gold > 0 && lost.length > 0);
    const isTrade = exchange || TRADE_CATS.has(src.category ?? '') || /^(merchant_|sell_|buy_|bookshop)/.test(src.id);
    if (isTrade && (got.length || lost.length)) {
      const bought = gold <= 0 && got.length > 0; const verb = bought ? 'Bought' : lost.length && gold >= 0 ? 'Sold' : 'Traded';
      const what = bought ? got : lost.length ? lost : got;
      return { k: 'trade', i: 1, tone: 'gold', x: `${verb} ${list(what)} for ${Math.abs(gold)} gold.`, m: `trade:${verb}:${what.map(w => w.name).sort().join('+')}`, d: { gold: Math.abs(gold), ...Object.fromEntries(what.map(w => [w.name, w.qty])) }, r: 'trade', p: { verb: verb.toLowerCase() } };
    }
    if (CRAFT_RE.test(src.id) && got.length) {
      return { k: 'craft', i: 1, tone: 'good', x: `Crafted ${list(got)}.`, m: `craft:${src.id}:${got.map(g => g.name).sort().join('+')}`, d: Object.fromEntries(got.map(w => [w.name, w.qty])), r: 'craft' };
    }
    if (xp.length && TRAIN_CATS.has(src.category ?? '')) {
      const [k, v] = xp[0]; const t = k.slice(3); const name = d.names[`track:${t}`] ?? nice(t);
      return { k: 'training', i: 1, tone: 'good', x: `Trained ${name}: +${Math.round(v)} progress.`, m: `train:${src.id}:${t}`, d: { xp: v }, r: 'train', p: { what: name } };
    }
    if (lost.length && !got.length && /^(use_item|alchemy_drink)/.test(src.id)) return { k: 'item', i: 1, tone: 'info', x: `Used ${list(lost)}.`, m: `use:${lost.map(l => l.name).join('+')}`, d: Object.fromEntries(lost.map(w => [w.name, w.qty])), r: 'use' };
    if (got.length || lost.length) {
      const verb = got.length && !lost.length ? 'Acquired' : lost.length && !got.length ? 'Lost' : 'Exchanged';
      return { k: 'item', i: 1, tone: lost.length && !got.length ? 'bad' : 'good', x: `${verb} ${list(got.length ? got : lost)}.`, m: `item:${verb}:${(got.length ? got : lost).map(w => w.name).join('+')}`, d: Object.fromEntries((got.length ? got : lost).map(w => [w.name, w.qty])), r: verb === 'Acquired' ? 'acquire' : undefined };
    }
    if (gold > 0) return { k: 'trade', i: 1, tone: 'gold', x: `Earned ${gold} gold.`, m: `earn:${src.id}`, d: { gold }, r: 'earn' };   // wages, bounties, a payment
    return undefined;                                  // gold paid out alone (a fee, a fare) is not worth a line
  }
  if (src.kind === 'event' || src.kind === 'room') {
    if (!got.length && !lost.length && !gold) return undefined;
    const g = gainPhrase(d);
    return { k: 'item', i: 1, tone: gold < 0 && !got.length ? 'bad' : 'good', x: `${cap(g)}.` };
  }
  return undefined;
}

function resolveName(s: RunState, d: Delta, key: string) {
  const i = key.indexOf(':'); if (i < 0 || d.names[key]) return;
  const prefix = key.slice(0, i), id = key.slice(i + 1);
  let n: string | undefined; try { n = NAMERS.get(prefix)?.(s, id); } catch { n = undefined; }
  if (n) d.names[key] = n;
}
function commit(s: RunState, f: Frame) {
  const after = snapshot(s); const d = emptyDelta(); addInto(d, f.acc); addInto(d, diff(f.snap, after));
  if (f.src.kind === 'season') { d.counts = {}; for (const k of Object.keys(d.nums)) if (k.startsWith('tier:')) delete d.nums[k]; }   // upkeep, income and background relationship drift are never entries; real milestones and explicit notes still are
  for (const k of Object.keys(d.nums)) if (f.src.kind === 'season' && k.startsWith('xp:')) delete d.nums[k];
  // names, resolved now and only for what changed; the current tier index tells milestone text where a relationship now stands
  for (const k of Object.keys(d.counts)) resolveName(s, d, k);
  for (const k of Object.keys(d.nums)) { resolveName(s, d, k); if (k.startsWith('rank:')) { resolveName(s, d, `track:${k.slice(5)}`); resolveName(s, d, `rankname:${k.slice(5)}`); } if (k.startsWith('tier:')) d.names[`tieridx:${k.slice(5)}`] = String(after.nums[k]); }
  for (const [set, ids] of [...Object.entries(d.added), ...Object.entries(d.removed)]) for (const id of ids) resolveName(s, d, `${set}:${id}`);
  const drafts: Draft[] = [];
  const m = milestones(d, f.src);
  const q = f.src.kind === 'season' ? undefined : quantities(d, f.src);
  const explicit = f.drafts;
  if (explicit.length) {
    const first = explicit.find(x => x.attach);
    for (const x of explicit) {
      if (x === first && gainPhrase(d)) { drafts.push({ ...x, x: `${x.x.replace(/\.$/, '')}: ${gainPhrase(d)}.`, d: undefined }); }
      else drafts.push(x);
    }
    if (q && !first && !gainPhrase(d)) drafts.push(q);
  } else if (f.src.kind === 'event' || f.src.kind === 'room') {
    const kind = f.src.kind === 'room' ? 'battle' : EVENT_KIND_MAP[f.src.eventKind ?? ''] ?? 'story';
    const always = ALWAYS_EVENT_KINDS.has(f.src.eventKind ?? '');
    const worth = q || always || f.src.once;
    const head = f.src.title ?? 'Something happened';
    const gains = q ? gainPhrase(d) : '';
    // an unremarkable outcome is not worth a line; a narrative one reads as "Title: what came of it", with its gains
    if (worth) drafts.push({ k: kind, i: always ? 2 : 1, tone: q?.tone, x: always && f.src.text ? `${head}: ${trim(f.src.text)}${gains ? ` (${gains})` : ''}` : gains ? `${head}: ${gains}.` : `${head}.` });
  } else if (q) drafts.push(q);
  if (drafts.length || m.length) write(s, [...m, ...drafts]);   // milestones first: the consolidated line stays newest and can merge with the next identical one
}
const trim = (x: string) => (x.length > 140 ? `${x.slice(0, 137).replace(/\s+\S*$/, '')}…` : x);

// ------------------------------------------------------------------ writing, merging, retention
const RENDER: Record<string, (d: Record<string, number>, n: number, p?: Record<string, string | number>) => string> = {
  trade: (d, n, p) => { const { gold, ...it } = d; const w = Object.entries(it).map(([k, v]) => (v > 1 ? `${k} ×${v}` : k)).join(', '); return `${cap(String(p?.verb ?? 'traded'))} ${w} for ${gold} gold.`; },
  train: (d, n, p) => `Trained ${p?.what}${n > 1 ? ` ×${n}` : ''}: +${Math.round(d.xp)} progress.`,
  earn: d => `Earned ${d.gold} gold.`,
  acquire: d => `Acquired ${Object.entries(d).map(([k, v]) => (v > 1 ? `${k} ×${v}` : k)).join(', ')}.`,
  craft: (d) => `Crafted ${Object.entries(d).map(([k, v]) => (v > 1 ? `${k} ×${v}` : k)).join(', ')}.`,
  use: (d) => `Used ${Object.entries(d).map(([k, v]) => (v > 1 ? `${k} ×${v}` : k)).join(', ')}.`,
};
function mergeWindowOk(a: ActivityEntry, now: number, kind: ActivityKind) {
  const last = a.t2 ?? a.t;
  return kind === 'training' ? Math.floor(now / SEASON_MINUTES) === Math.floor(last / SEASON_MINUTES) : Math.floor(now / DAY) === Math.floor(last / DAY);   // same season / same day
}
function write(s: RunState, drafts: Draft[]) {
  const st = ensureActivity(s); const now = totalMinutes(s);
  for (const dr of drafts) {
    // merge only into the NEWEST entry: anything recorded in between (a battle, a lesson, another deal) is a boundary, so a later purchase is its own entry
    const top = st.e[0];
    const hit = top && (dr.m ? top.m === dr.m : top.k === dr.k && top.x === dr.x) && mergeWindowOk(top, now, top.k) ? top : undefined;
    if (hit) {
      hit.n = (hit.n ?? 1) + 1; hit.t2 = now;
      if (hit.d && typeof hit.d === 'object' && dr.d) { for (const [k, v] of Object.entries(dr.d)) hit.d[k] = (hit.d[k] ?? 0) + v; if (typeof hit.r === 'string' && Object.prototype.hasOwnProperty.call(RENDER, hit.r)) hit.x = RENDER[hit.r](hit.d, hit.n, hit.p); }
      else if (!hit.d) { /* identical text: just counted */ }
      continue;
    }
    st.e.unshift({ s: ++st.seq, t: now, k: dr.k, x: dr.x, i: dr.i, tone: dr.tone, ...(dr.m ? { m: dr.m } : {}), ...(dr.d ? { d: dr.d } : {}), ...(dr.r ? { r: dr.r } : {}), ...(dr.p ? { p: dr.p } : {}) });
  }
  for (let i = KEEP_MERGE; i < st.e.length; i++) { const e = st.e[i]; if (e.m || e.d || e.r || e.p) { delete e.m; delete e.d; delete e.r; delete e.p; } }
  if (st.e.length > MAX_ENTRIES) st.e.length = MAX_ENTRIES;
}

// ------------------------------------------------------------------ describers: reserved for systems that want custom wording
type Describer = (src: FrameSource, d: Delta) => Draft | null;
const DESCRIBERS = new Map<string, Describer>();
export function registerActivityDescriber(match: string, fn: Describer) { DESCRIBERS.set(match, fn); }

// ------------------------------------------------------------------ reading (the UI)
export interface ActivityRow extends ActivityEntry { date: string }
/** "Spring 1203, day 14" for a moment `t` minutes into the run. */
export function activityDate(s: RunState, t: number): string {
  const turn = Math.floor(t / SEASON_MINUTES); const inSeason = t - turn * SEASON_MINUTES;
  const season = SEASONS[(START_SEASON + turn) % 4]; const yr = s.clock.startYear + Math.floor((START_SEASON + turn) / 4);
  return `${cap(season)} ${yr}, day ${Math.floor(inSeason / DAY) + 1}`;
}
/** Newest first. Read-only: never creates the block. */
export function activityView(s: RunState, q: { kinds?: ActivityKind[]; limit?: number } = {}): ActivityRow[] {
  const raw = s.sys.activity as unknown; if (!raw) return [];
  const st = sane(raw);
  return st.e.filter(e => !q.kinds || q.kinds.includes(e.k)).slice(0, q.limit ?? MAX_ENTRIES).map(e => ({ ...e, date: activityDate(s, e.t) }));
}
export const activitySeq = (s: RunState) => { const raw = s.sys.activity as ActivityState | undefined; return raw && Number.isFinite(raw.seq) ? raw.seq : 0; };
/** Entries written after sequence number `seq` (for one consolidated notification). Merges into older entries are not "new". */
export function activitySince(s: RunState, seq: number): ActivityEntry[] { const raw = s.sys.activity as ActivityState | undefined; return raw && Array.isArray(raw.e) ? raw.e.filter(e => !!e && typeof e === 'object' && e.s > seq) : []; }

registerCoreProbes(); registerCoreNamers();
