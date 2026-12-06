/** Arena (§19) private run state, constants and small helpers. Plain JSON only. */
import { find } from '../../core/db';
import { getMeter } from '../../core/meters';
import { sys, type RunState } from '../../core/state';

export const BRACKETS = ['bronze', 'silver', 'gold', 'champion'] as const;
export type Bracket = (typeof BRACKETS)[number];
export const bracketIndex = (b: string | undefined) => (b ? BRACKETS.indexOf(b as Bracket) : -1);

export const FIGHT_TYPES = ['duel', 'team', 'pit', 'death', 'exhibition', 'champion'] as const;
export type FightType = (typeof FIGHT_TYPES)[number];
export const BOUT_TYPES = ['duel', 'team', 'pit', 'champion', 'death', 'exhibition', 'special'] as const;
export type BoutType = (typeof BOUT_TYPES)[number];
export const METHODS = ['ko', 'yield', 'death'] as const;
export type Method = (typeof METHODS)[number];

// ------------------------------------------------------------------ tuning
/** Wins in the current bracket needed before advancing to the next one (index = current bracket). */
export const WINS_TO_ADVANCE = [3, 4, 5];
/** Minimum Fame to enter a bracket (index = bracket). */
export const FAME_TO_ENTER = [0, 20, 80, 250];
/** Base purse and Fame for a win, by bracket. Phase 4: was [15,40,100,250] / [3,6,12,25]; the arena paid a swordsman
 *  ~4,000 gold and ~1,100 Fame by 40, funding everything else (betting odds are unaffected). */
export const BRACKET_GOLD = [10, 30, 70, 160];
export const BRACKET_FAME = [2, 4, 8, 16];
/** Reward multiplier by fight type. */
export const TYPE_MULT: Record<FightType, number> = { duel: 1, team: 0.8, pit: 1, death: 3, exhibition: 0.4, champion: 2 };
/** Per-season sponsor income while ranked (index = bracket), plus a titleholder bonus. */
export const SPONSOR = [0, 8, 20, 50];   // Phase 4: was [0, 10, 30, 80]
export const TITLE_SPONSOR = 60;         // Phase 4: was 100
/** Champion-title defenses needed before "retire undefeated" wins the run. */
export const GRAND_CHAMPION_DEFENSES = 3;
/** Max fights (any type) per season, and bets per season. */
export const FIGHTS_PER_SEASON = 2;
export const BETS_PER_SEASON = 3;
/** Max single stake by Social Class (Destitute … Royal). */
export const BET_LIMIT = [10, 25, 60, 150, 400, 1000, 2500];
/** Loan sharks lend up to this × the bet limit in total; repay 130%. */
export const SHARK_LIMIT_MULT = 3;
export const SHARK_RATE = 1.3;
export const BAN_SEASONS = 8;
export const PERMANENT = 1e9;
/** Bribe cost by bracket of the bout. */
export const BRIBE_COST = [30, 80, 200, 500];

export interface Side {
  kind: 'fighter' | 'beast' | 'gen';
  /** content ids (arenaFighter or beast); generated fighters use "gen:<n>" */
  ids: string[];
  name: string;
  stats: { hp: number; atk: number; def: number; spd: number };
}
export interface Bout {
  i: number; type: BoutType; bracket: Bracket; event?: string; name: string;
  a: Side; b: Side;
  /** TRUE probability that side A wins (hidden) */
  p: number;
  /** the house's public estimate of p (hidden; the posted odds are derived from it) */
  pHat: number;
  odds: { a: number; b: number };
  /** true and posted method distribution; posted decimal odds per method (0 = not offered) */
  methodTrue: Record<Method, number>;
  methodOdds: Record<Method, number>;
  upset: { side: 'a' | 'b'; odds: number };
  seed: number;
  fix?: { side: 'a' | 'b'; kind: 'bribe' | 'poison' };
  result?: { winner: 'a' | 'b'; method: Method };
}
export interface Card { key: string; loc: string; turn: number; grand: boolean; bouts: Bout[]; intel: Record<string, number> }
export type BetKind = 'winner' | 'method' | 'upset';
export interface Bet { card: string; loc: string; turn: number; bout: number; kind: BetKind; pick: string; stake: number; odds: number }
export interface Fix { card: string; loc: string; turn: number; bout: number; kind: 'bribe' | 'poison' }

export interface ArenaState {
  /** -1 = not registered; else index into BRACKETS */
  bracket: number;
  winsInBracket: number; wins: number; losses: number;
  title: { held: boolean; defenses: number; lastBoutTurn: number; won: number };
  fightsThisSeason: number; lastFightTurn: number;
  betsThisSeason: number;
  cards: Record<string, Card>;
  bets: Bet[];
  fixes: Fix[];
  fixesTotal: number; caughtFixing: number;
  throwsTotal: number; throwsCaught: number;
  bannedUntil: number;
  streak: number; seasonNet: number; suspicionUntil: number;
  spareOffer?: { name: string; type: FightType; bracket: number; turn: number };
  current?: { type: FightType; style: 'showy' | 'efficient' };
  tournamentYear: number;
  sharkLent: number;
  deadFighters: string[];
}
export const init = (): ArenaState => ({
  bracket: -1, winsInBracket: 0, wins: 0, losses: 0,
  title: { held: false, defenses: 0, lastBoutTurn: -1, won: 0 },
  fightsThisSeason: 0, lastFightTurn: -99, betsThisSeason: 0,
  cards: {}, bets: [], fixes: [], fixesTotal: 0, caughtFixing: 0, throwsTotal: 0, throwsCaught: 0,
  bannedUntil: 0, streak: 0, seasonNet: 0, suspicionUntil: 0, tournamentYear: -1, sharkLent: 0, deadFighters: [],
});
export const ast = (s: RunState) => sys(s, 'arena', init);

/** 'grand' (capital's Grand Colosseum), 'arena', or null. */
export function arenaKind(s: RunState, loc = s.location): 'grand' | 'arena' | null {
  const l = find('location', loc);
  if (!l) return null;
  if (l.services.some(x => x === 'grand_arena' || x.startsWith('grand_arena:'))) return 'grand';
  if (l.services.some(x => x === 'arena' || x.startsWith('arena:'))) return 'arena';
  return null;
}
export const isBanned = (s: RunState) => ast(s).bannedUntil > s.clock.turn;
export function socialClass(s: RunState) { return find('meter', 'social_class') ? Math.round(getMeter(s, 'social_class')) : 2; }
export function meter(s: RunState, id: string) { return find('meter', id) ? getMeter(s, id) : 0; }
/** Gambling is allowed where the region's laws allow it, and always in the Underworld. */
export function gamblingAllowed(s: RunState) {
  const r = find('region', find('location', s.location)?.region ?? '');
  if (!r) return true;
  return r.laws.gambling || r.realm === 'underworld';
}
export function betLimit(s: RunState) {
  const a = ast(s);
  const base = BET_LIMIT[Math.max(0, Math.min(BET_LIMIT.length - 1, socialClass(s)))];
  return a.suspicionUntil > s.clock.turn ? Math.floor(base / 2) : base;
}
export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
