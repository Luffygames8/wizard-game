/** What the outings system remembers: `s.sys.outings`. Additive and lazy (no save bump): a save without it simply has not found anything yet. */
import type { RunState } from '../../core';

export interface OutingState {
  v: 1;
  /** Odo's rounds: paid rounds, the parcel in hand, whether it has arrived, and the season of the last payment */
  round: { n: number; to?: string; given?: boolean; paid?: number };
  /** Wren's basket: the same shape, for gathered herbs */
  basket: { n: number; want?: string; got?: boolean; paid?: number };
  /** the lost kid: 0 not asked, 1 searching, 2 home to be reported, 3 done */
  wander: { stage: 0 | 1 | 2 | 3; green?: boolean; bank?: boolean; how?: 'waited' | 'coaxed'; visited?: number };
  stones: string[];
  box?: 'odo' | 'hollis' | 'kept';
  seen: string[];
  hints: string[];
  told?: boolean;
  /** the kept silver was later given back */
  owned?: boolean;
  /** the townspeople's own stories: 0 (absent) not started, 1 to go and see, 2 to tell, 3 done */
  story: Partial<Record<StoryKey, 1 | 2 | 3>>;
  /** sixteen and older: later chapters (1 go, 2 tell, 3 done), the calling's find, and town work (stage 1 to do, 2 to report) */
  /** once-a-life lessons that could not be taken in yet (a rank was waiting on proof): paid on a later occasion */
  owed?: Record<string, number>;
  /** the east road: milestones read, the cache taken, the cart (0 untouched, 1 wants a wedge, 2 has one, 3 mended), the season last gifted, the view */
  road: { miles: string[]; cache?: boolean; cart: 0 | 1 | 2 | 3; gift?: number; view?: boolean };
  /** the den under the willow: chapters done (0 to 6), what it is for, who was let in, what was saved from the flood, sacking in hand, season last left something */
  den: { step: number; friend?: string; kind?: DenKind; let?: boolean; took?: DenKind; sack?: boolean; gift?: number; done?: number; little?: 'help' | 'sink'; littleId?: string };
  /** the season each of the town's repeat favours was last taken */
  regard: { draught?: number; goats?: number };
  /** the wheel mystery: 0 not heard, 1 watch, 2-3 the trail, 4 the choice, 5 to tell, 6 done; how it was come at, how it ended, last season visited */
  wheel: { step: number; path?: WheelPath; end?: 'bound' | 'freed'; gift?: number };
  /** the season's job: the one in hand, the season the last was finished, and which have ever been done */
  town: { cur?: string; done?: number; seen: string[]; mended?: string[] };
  /** what was done before sixteen (ties.ts), which of the old ties have been taken up, and the season the venture's share was last collected */
  young?: string[];
  tie?: { done: string[]; share?: number };
  /** the mill race (otter.ts): 1 to look, 2 decided, 3 seen again; what was chosen and in which season */
  otter?: { step: 1 | 2 | 3; pick?: OtterPick; at?: number };
  /** after the cart (henna.ts): what was chosen, in which season, whether it has paid off, and Henna once she stops here */
  carter?: { pick: CarterPick; at: number; done?: boolean; id?: string; back?: boolean };
  /** what came of things (after.ts): the choice made in each, and the season of the last one */
  after?: { done: Record<string, string>; last?: number };
  /** matters that come back (sit.ts): the one in front, the season the last was settled, and what was chosen in each */
  sit?: { cur?: string; since?: number; last?: number; done: Record<string, { pick: string; at: number }> };
  /** yearly customs (custom.ts): times attended, the season of the last, and what was chosen then */
  /** the settled years (roles.ts): cases heard, the season of the last, and the work in hand */
  roles?: { cases: Record<string, string>; at?: number; work?: { id: string; plan: string; how?: string; at: number }; built?: number };
  /** seasonal finds (wild.ts): who each was given to or 'keep', and whose shelf has been seen */
  wild?: { got: Record<string, string>; shown?: string[] };
  custom?: Record<string, { n: number; at: number; pick: string; end?: 'given' | 'kept' }>;
  /** lessons from the people who stayed (folk.ts): how many, which way was taken, and when the last was */
  train?: Record<string, { n: number; way: string; at: number }>;
  grown: { ch: Partial<Record<StoryKey, 1 | 2 | 3>>; find?: { key: string; done?: boolean }; work: { n: number; stage?: 1 | 2; paid?: number } };
}

export type DenKind = 'watch' | 'keep' | 'make';
export const DEN_KINDS: readonly DenKind[] = ['watch', 'keep', 'make'];
export type WheelPath = 'arcane' | 'arms' | 'beast' | 'town';
export const WHEEL_PATHS: readonly WheelPath[] = ['arcane', 'arms', 'beast', 'town'];
export type OtterPick = 'holt' | 'move' | 'flush';
export type CarterPick = 'stop' | 'town' | 'fee';
export type StoryKey = 'odo' | 'wren' | 'bramble' | 'hollis';
export const SYS = 'outings';
const PARCEL_TO = ['hl_herbalist_wren', 'hl_reeve_hollis', 'hl_tamer_bramble'];
const HERB_NAMES = ['sage', 'yarrow', 'willow'];
const empty = (): OutingState => ({ v: 1, round: { n: 0 }, basket: { n: 0 }, wander: { stage: 0 }, stones: [], seen: [], hints: [], story: {}, grown: { ch: {}, work: { n: 0 } }, road: { miles: [], cart: 0 }, den: { step: 0 }, regard: {}, wheel: { step: 0 }, town: { seen: [] } });
const obj = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' ? (x as Record<string, unknown>) : {});
const list = (x: unknown) => (Array.isArray(x) ? x.filter((v): v is string => typeof v === 'string') : []);
const count = (x: unknown) => (Number.isInteger(x) && (x as number) >= 0 ? (x as number) : 0);

/** A read-only copy with safe defaults: a damaged or missing block reads as "nothing found yet", and reading never writes. */
export function read(s: RunState): OutingState {
  const b = obj(s.sys[SYS]), r = obj(b.round), k = obj(b.basket), w = obj(b.wander), d = empty();
  d.round = { ...(r as object), n: count(r.n) }; d.basket = { ...(k as object), n: count(k.n) };
  d.wander = { ...(w as object), stage: ([0, 1, 2, 3].includes(w.stage as number) ? w.stage : 0) as 0 };
  d.stones = list(b.stones); d.seen = list(b.seen); d.hints = list(b.hints);
  if (b.box === 'odo' || b.box === 'hollis' || b.box === 'kept') d.box = b.box;
  if (b.told === true) d.told = true;
  if (b.owned === true) d.owned = true;
  const owed = Object.entries(obj(b.owed)).filter((e): e is [string, number] => typeof e[1] === 'number' && e[1] > 0);
  if (owed.length) d.owed = Object.fromEntries(owed);
  const rd = obj(b.road);
  d.road = { miles: list(rd.miles), cart: ([0, 1, 2, 3].includes(rd.cart as number) ? rd.cart : 0) as 0, ...(rd.cache === true ? { cache: true } : {}), ...(typeof rd.gift === 'number' ? { gift: rd.gift } : {}), ...(rd.view === true ? { view: true } : {}) };
  const dn = obj(b.den), kind = (v: unknown) => (DEN_KINDS.includes(v as DenKind) ? v as DenKind : undefined);
  d.den = { step: Math.min(count(dn.step), 6), ...(typeof dn.friend === 'string' ? { friend: dn.friend } : {}), ...(kind(dn.kind) ? { kind: kind(dn.kind) } : {}), ...(typeof dn.let === 'boolean' ? { let: dn.let } : {}), ...(kind(dn.took) ? { took: kind(dn.took) } : {}), ...(dn.sack === true ? { sack: true } : {}), ...(typeof dn.gift === 'number' ? { gift: dn.gift } : {}), ...(typeof dn.done === 'number' ? { done: dn.done } : {}), ...(dn.little === 'help' || dn.little === 'sink' ? { little: dn.little } : {}), ...(typeof dn.littleId === 'string' ? { littleId: dn.littleId } : {}) };
  const rg = obj(b.regard);
  d.regard = { ...(typeof rg.draught === 'number' ? { draught: rg.draught } : {}), ...(typeof rg.goats === 'number' ? { goats: rg.goats } : {}) };
  const wh = obj(b.wheel), wp = WHEEL_PATHS.includes(wh.path as WheelPath) ? wh.path as WheelPath : undefined, we = wh.end === 'bound' || wh.end === 'freed' ? wh.end : undefined;
  // a damaged block must not strand the mystery part way: without a path it starts again from the watching
  let ws = Math.min(count(wh.step), 6); if (ws >= 2 && !wp) ws = 1; if (ws >= 5 && !we) ws = 4;
  d.wheel = { step: ws, ...(wp ? { path: wp } : {}), ...(we ? { end: we } : {}), ...(typeof wh.gift === 'number' ? { gift: wh.gift } : {}) };
  const tw = obj(b.town);
  d.town = { seen: list(tw.seen), ...(list(tw.mended).length ? { mended: list(tw.mended) } : {}), ...(typeof tw.cur === 'string' ? { cur: tw.cur } : {}), ...(typeof tw.done === 'number' ? { done: tw.done } : {}) };
  if (list(b.young).length) d.young = list(b.young);
  const ti = obj(b.tie);
  if (b.tie) d.tie = { done: list(ti.done), ...(typeof ti.share === 'number' ? { share: ti.share } : {}) };
  const ot = obj(b.otter), op = ['holt', 'move', 'flush'].includes(ot.pick as string) ? ot.pick as OtterPick : undefined;
  // a damaged block that lost the choice goes back to the looking, so it cannot stick part way
  if (ot.step === 1 || ot.step === 2 || ot.step === 3) d.otter = ot.step > 1 && !op ? { step: 1 } : { step: ot.step, ...(op ? { pick: op } : {}), ...(typeof ot.at === 'number' ? { at: ot.at } : {}) };
  const cr = obj(b.carter);
  if (['stop', 'town', 'fee'].includes(cr.pick as string) && typeof cr.at === 'number') d.carter = { pick: cr.pick as CarterPick, at: cr.at, ...(cr.done === true ? { done: true } : {}), ...(cr.back === true ? { back: true } : {}), ...(typeof cr.id === 'string' ? { id: cr.id } : {}) };
  if (b.after) { const af = obj(b.after); d.after = { done: Object.fromEntries(Object.entries(obj(af.done)).filter((e): e is [string, string] => typeof e[1] === 'string')), ...(typeof af.last === 'number' ? { last: af.last } : {}) }; }
  if (b.sit) {
    const st = obj(b.sit), done = Object.entries(obj(st.done)).filter(([, v]) => typeof obj(v).pick === 'string' && typeof obj(v).at === 'number') as [string, { pick: string; at: number }][];
    d.sit = { done: Object.fromEntries(done.map(([k, v]) => [k, { pick: v.pick, at: v.at }])), ...(typeof st.cur === 'string' ? { cur: st.cur } : {}), ...(typeof st.since === 'number' ? { since: st.since } : {}), ...(typeof st.last === 'number' ? { last: st.last } : {}) };
  }
  if (b.roles) {
    const r = obj(b.roles), w = obj(r.work);
    d.roles = { cases: Object.fromEntries(Object.entries(obj(r.cases)).filter((e): e is [string, string] => typeof e[1] === 'string')),
      ...(typeof r.at === 'number' ? { at: r.at } : {}), ...(typeof r.built === 'number' ? { built: r.built } : {}),
      ...(typeof w.id === 'string' && typeof w.plan === 'string' && typeof w.at === 'number' ? { work: { id: w.id, plan: w.plan, at: w.at, ...(typeof w.how === 'string' ? { how: w.how } : {}) } } : {}) };
  }
  if (b.wild) { const w = obj(b.wild); d.wild = { got: Object.fromEntries(Object.entries(obj(w.got)).filter((e): e is [string, string] => typeof e[1] === 'string')), ...(Array.isArray(w.shown) ? { shown: w.shown.filter((x): x is string => typeof x === 'string') } : {}) }; }
  if (b.custom) d.custom = Object.fromEntries(Object.entries(obj(b.custom)).map(([k, v]) => [k, obj(v)] as const)
    .filter(([, v]) => typeof v.n === 'number' && typeof v.at === 'number' && typeof v.pick === 'string').map(([k, v]) => [k, { n: v.n as number, at: v.at as number, pick: v.pick as string, ...(v.end === 'given' || v.end === 'kept' ? { end: v.end } : {}) }]));
  if (b.train) d.train = Object.fromEntries(Object.entries(obj(b.train)).map(([k, v]) => [k, obj(v)] as const)
    .filter(([, v]) => typeof v.n === 'number' && typeof v.way === 'string' && typeof v.at === 'number').map(([k, v]) => [k, { n: v.n as number, way: v.way as string, at: v.at as number }]));
  const g = obj(b.grown), f = obj(g.find), j = obj(g.work);
  for (const k of ['odo', 'wren', 'bramble', 'hollis'] as const) {
    const v = obj(b.story)[k]; if (v === 1 || v === 2 || v === 3) d.story[k] = v;
    const c = obj(g.ch)[k]; if (c === 1 || c === 2 || c === 3) d.grown.ch[k] = c;
  }
  if (typeof f.key === 'string') d.grown.find = { key: f.key, ...(f.done === true ? { done: true } : {}) };
  d.grown.work = { n: count(j.n), ...(j.stage === 1 || j.stage === 2 ? { stage: j.stage } : {}), ...(typeof j.paid === 'number' ? { paid: j.paid } : {}) };
  // an unknown name in a damaged block must not leave a job stuck open
  if (d.round.to !== undefined && !PARCEL_TO.includes(d.round.to)) delete d.round.to;
  if (d.basket.want !== undefined && !HERB_NAMES.includes(d.basket.want)) delete d.basket.want;
  return d;
}
/** Change the block, creating it on first use. */
export function update(s: RunState, fn: (o: OutingState) => void) { const o = read(s); fn(o); s.sys[SYS] = o; }
