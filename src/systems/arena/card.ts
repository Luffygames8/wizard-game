/** Seasonal fight cards (§19.1): generation, information edge and what the player may see. */
import { all, find } from '../../core/db';
import { REG } from '../../core/registry';
import { hash, rand, type RngHolder } from '../../core/rng';
import { evalCond } from '../../core/conditions';
import { band } from '../../core/checks';
import { relTierOf, tierIndex } from '../../core/relations';
import type { CheckDef } from '../../data/schemas';
import type { RunState } from '../../core/state';
import { priceBout } from './odds';
import { arenaKind, ast, BRACKETS, clamp, type Bout, type BoutType, type Bracket, type Card, type Side } from './state';

const GEN_BASE: Record<Bracket, Side['stats']> = {
  bronze: { hp: 40, atk: 8, def: 6, spd: 6 }, silver: { hp: 60, atk: 12, def: 9, spd: 9 },
  gold: { hp: 85, atk: 18, def: 13, spd: 13 }, champion: { hp: 120, atk: 25, def: 18, spd: 17 },
};
const GEN_NAMES = ['Brakka', 'Old Tom', 'the Red Veil', 'Sella Ironjaw', 'Mudborn Kade', 'Tusk', 'Pale Ivo', 'Grim Hedda', 'the Masked Twin', 'Orla Swift'];
const BEAST_RARITY_BY_BRACKET: Record<Bracket, string[]> = {
  bronze: ['common', 'uncommon'], silver: ['uncommon', 'rare'], gold: ['rare', 'epic'], champion: ['epic', 'mythic', 'legendary'],
};

function pickN<T>(h: RngHolder, arr: T[], n: number): T[] {
  const a = [...arr], out: T[] = [];
  while (out.length < n && a.length) out.push(a.splice(Math.floor(rand(h) * a.length), 1)[0]);
  return out;
}
function genFighter(h: RngHolder, br: Bracket): Side {
  const b = GEN_BASE[br], j = () => 0.8 + rand(h) * 0.4;
  const n = Math.floor(rand(h) * 1e6);
  return { kind: 'gen', ids: [`gen:${n}`], name: GEN_NAMES[n % GEN_NAMES.length], stats: { hp: Math.round(b.hp * j()), atk: Math.round(b.atk * j()), def: Math.round(b.def * j()), spd: Math.round(b.spd * j()) } };
}
function fighterPool(s: RunState, br: Bracket) {
  const dead = new Set(ast(s).deadFighters);
  return all('arenaFighter').filter(f => f.bracket === br && !dead.has(f.id));
}
function fighterSide(fs: { id: string; name: string; stats: Side['stats'] }[]): Side {
  const st = { hp: 0, atk: 0, def: 0, spd: 0 };
  for (const f of fs) { st.hp += f.stats.hp; st.atk += f.stats.atk; st.def += f.stats.def; st.spd += f.stats.spd; }
  return { kind: 'fighter', ids: fs.map(f => f.id), name: fs.map(f => f.name).join(' & '), stats: st };
}
/** Two (or two pairs of) fighters from a bracket, topping up with generated ones if content runs short. */
function sides(s: RunState, h: RngHolder, br: Bracket, per: number): [Side, Side] {
  const pool = pickN(h, fighterPool(s, br), per * 2);
  const mk = (part: typeof pool): Side => {
    const gens: Side[] = [];
    while (part.length + gens.length < per) gens.push(genFighter(h, br));
    if (!gens.length) return fighterSide(part);
    const real = part.length ? fighterSide(part) : undefined;
    const all2 = [...(real ? [real] : []), ...gens];
    const st = all2.reduce((a, x) => ({ hp: a.hp + x.stats.hp, atk: a.atk + x.stats.atk, def: a.def + x.stats.def, spd: a.spd + x.stats.spd }), { hp: 0, atk: 0, def: 0, spd: 0 });
    return { kind: real ? 'fighter' : 'gen', ids: all2.flatMap(x => x.ids), name: all2.map(x => x.name).join(' & '), stats: st };
  };
  return [mk(pool.slice(0, per)), mk(pool.slice(per, per * 2))];
}
function beastSides(h: RngHolder, br: Bracket): [Side, Side] | null {
  const want = BEAST_RARITY_BY_BRACKET[br];
  let pool = all('beast').filter(b => want.includes(b.rarity));
  if (pool.length < 2) pool = all('beast');
  if (pool.length < 2) return null;
  const [x, y] = pickN(h, pool, 2);
  const side = (b: typeof x): Side => ({ kind: 'beast', ids: [b.id], name: b.name, stats: { ...b.stats } });
  return [side(x), side(y)];
}
function eventFor(s: RunState, h: RngHolder, type: BoutType, br: Bracket) {
  const evs = all('arenaEvent').filter(e => e.type === type && (!e.bracket || e.bracket === br) && evalCond(s, e.cond));
  return evs.length ? evs[Math.floor(rand(h) * evs.length)] : undefined;
}
const TYPE_LABEL: Record<BoutType, string> = { duel: 'Duel', team: 'Team fight', pit: 'Beast pit', champion: 'Champion bout', death: 'Death match', exhibition: 'Exhibition', special: 'Special event' };

/** Build the card for an arena and season. Seeded from the run seed + place + turn, so it never consumes the run RNG. */
export function generateCard(s: RunState, loc: string, turn: number): Card {
  const grand = arenaKind(s, loc) === 'grand';
  const h: RngHolder = { rng: (s.seed ^ hash(`arena:${loc}:${turn}`)) | 0 };
  const brW: Record<Bracket, number> = grand ? { bronze: 0, silver: 1, gold: 2, champion: 1 } : { bronze: 3, silver: 2, gold: 1, champion: 0 };
  const n = grand ? 6 : 4;
  const bouts: Bout[] = [];
  for (let i = 0; i < n; i++) {
    const types: [BoutType, number][] = [['duel', 5], ['team', 2], ['pit', 2], ['death', 1], ['exhibition', 1], ['special', 1], ['champion', grand ? 2 : 0]];
    let type = weightedPick(h, types);
    let br = weightedPick(h, Object.entries(brW) as [Bracket, number][]);
    if (type === 'champion') br = 'champion';
    if (type === 'death' && br === 'bronze') br = 'silver';
    const ev = eventFor(s, h, type, br);
    if (type === 'special' && !ev) type = 'duel';
    let pair: [Side, Side] | null = null;
    if (type === 'pit') { pair = beastSides(h, br); if (!pair) type = 'duel'; }
    if (!pair) pair = sides(s, h, br, type === 'team' ? 2 : 1);
    const name = ev?.name ?? `${TYPE_LABEL[type]}: ${pair[0].name} vs ${pair[1].name}`;
    bouts.push(priceBout(h, i, type, br, pair[0], pair[1], name, ev?.id));
  }
  return { key: `${loc}@${turn}`, loc, turn, grand, bouts, intel: {} };
}
function weightedPick<T>(h: RngHolder, items: [T, number][]): T {
  const tot = items.reduce((a, [, w]) => a + w, 0);
  let r = rand(h) * tot;
  for (const [t, w] of items) { if (w <= 0) continue; r -= w; if (r <= 0) return t; }
  return items.find(([, w]) => w > 0)![0];
}
/** This season's card at a location (created lazily; old cards are settled by the season hook). */
export function getCard(s: RunState, loc = s.location): Card | undefined {
  if (!arenaKind(s, loc)) return undefined;
  const a = ast(s);
  const c = a.cards[loc];
  if (c && c.turn === s.clock.turn) return c;
  const card = generateCard(s, loc, s.clock.turn);
  a.cards[loc] = card;
  return card;
}

// ------------------------------------------------------------------ information edge
export const INTEL = { none: 0, rumor: 1, scouted: 2, exact: 3 } as const;
/** half-width of the shown probability range by intel level */
export const RANGE = [0, 0.15, 0.06, 0];
const DIVINATION_CHECK: CheckDef = { dc: 10, using: [{ school: 'divination' }], label: 'arena:odds' };
const BEAST_SENSE_CHECK: CheckDef = { dc: 10, using: [{ tamer: true }], label: 'arena:pit' };

export function hasDivination(s: RunState) {
  if (s.flags.arena_divination) return true;
  if (REG.oddsRevealers.some(r => r(s, DIVINATION_CHECK) === 'exact')) return true;
  return REG.conditions.has('school') && evalCond(s, { school: { id: 'divination', rank: 2 } });
}
export function hasBeastSense(s: RunState) {
  return !!s.flags.beast_sense || REG.oddsRevealers.some(r => r(s, BEAST_SENSE_CHECK) === 'exact');
}
/** An NPC "in the fighter's camp": role or faction `camp:<fighterId>`, or a relation tagged so; must be Friend or better. */
export function campFriend(s: RunState, fighterIds: string[]): string | undefined {
  const tags = fighterIds.map(id => `camp:${id}`);
  for (const n of Object.values(s.npcs)) {
    if (!n.alive) continue;
    const rel = s.relations[n.id];
    const tagged = tags.includes(n.role) || (n.faction !== undefined && tags.includes(n.faction)) || !!rel?.tags.some(t => tags.includes(t));
    if (tagged && rel && tierIndex(relTierOf(rel.value)) >= tierIndex('friend')) return n.id;
  }
  return undefined;
}
export const sideKey = (bout: number, side: 'a' | 'b') => `${bout}:${side}`;

export function intelLevel(s: RunState, card: Card, b: Bout, side: 'a' | 'b'): { level: number; sources: string[] } {
  const sd = b[side];
  const sources: string[] = [];
  let level = card.intel[sideKey(b.i, side)] ?? 0;
  if (level >= INTEL.scouted) sources.push('scouted'); else if (level === INTEL.rumor) sources.push('rumor');
  if (sd.ids.some(id => s.flags[`arena_rumor:${id}`])) { level = Math.max(level, INTEL.rumor); sources.push('rumor'); }
  if (hasDivination(s)) { level = INTEL.exact; sources.push('divination'); }
  if (sd.kind === 'fighter' && campFriend(s, sd.ids)) { level = INTEL.exact; sources.push('friend in the camp'); }
  if (sd.kind === 'beast' && hasBeastSense(s)) { level = INTEL.exact; sources.push('beast-sense'); }
  return { level, sources: [...new Set(sources)] };
}

export interface SideView {
  name: string; kind: Side['kind']; odds: number; word: string;
  intel: number; sources: string[];
  /** what the player believes about this side's TRUE chance */
  text: string; lo?: number; hi?: number; exact?: number;
}
export interface BoutView {
  i: number; type: BoutType; bracket: Bracket; name: string; event?: string; fixed: boolean;
  a: SideView; b: SideView;
  methods: { method: string; odds: number; exact?: number }[];
  upset: { side: 'a' | 'b'; odds: number };
}
function sideView(s: RunState, card: Card, b: Bout, side: 'a' | 'b'): SideView {
  const { level, sources } = intelLevel(s, card, b, side);
  const p = side === 'a' ? b.p : 1 - b.p;
  const odds = b.odds[side];
  const v: SideView = { name: b[side].name, kind: b[side].kind, odds, word: band(1 / odds), intel: level, sources, text: band(1 / odds) };
  if (level >= INTEL.exact) { v.exact = p; v.text = `${Math.round(p * 100)}%`; }
  else if (level > 0) {
    const hw = RANGE[level];
    const u = rand({ rng: (b.seed ^ hash(`${side}:${level}`)) | 0 });
    const c = p + (u - 0.5) * hw; // |offset| ≤ hw/2: the range always contains p but isn't centred on it
    v.lo = clamp(c - hw, 0.01, 0.99); v.hi = clamp(c + hw, 0.01, 0.99);
    v.text = `${Math.round(v.lo * 100)}–${Math.round(v.hi * 100)}%`;
  }
  return v;
}
export function boutView(s: RunState, card: Card, b: Bout): BoutView {
  const a = sideView(s, card, b, 'a'), bb = sideView(s, card, b, 'b');
  const seeMethod = a.intel >= INTEL.exact || bb.intel >= INTEL.exact;
  return {
    i: b.i, type: b.type, bracket: b.bracket, name: b.name, event: b.event, fixed: !!b.fix, a, b: bb,
    methods: (['ko', 'yield', 'death'] as const).filter(m => b.methodOdds[m] > 0).map(m => ({ method: m, odds: b.methodOdds[m], exact: seeMethod ? b.methodTrue[m] : undefined })),
    upset: b.upset,
  };
}
/** Everything the UI needs for the current location's card. */
export function cardView(s: RunState, loc = s.location) {
  const card = getCard(s, loc);
  if (!card) return undefined;
  return { key: card.key, grand: card.grand, turn: card.turn, bouts: card.bouts.map(b => boutView(s, card, b)) };
}
export { BRACKETS };
