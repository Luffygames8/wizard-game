/**
 * "A careful hand": the first local operation (words in data/outings/thread.table.ts). Quiet until looked into: nothing is written, nobody appears
 * and nothing advances with time. Flags only: `org:*` is the town's and stays after a death; `outing:heard:thread_*` is this hero's own (D21).
 * Every step checks the saved state, so nothing pays twice. No dice, and the clerk is drawn from his own stream.
 */
import { ageYears, calendar, gainCharXp, isOpeningLife, withDerivedRng, type RunState } from '../../core';
import { ASK_CLUE, CLUES, ENDING_TEXT, ENDINGS, LOOK_CLUE, WAY_TEXT, WAYS, type Clue, type Ending, type Way } from '../../data/outings/thread.table';
import { generateNpc } from '../social/npcs';
import { canTake } from './wheel';
import type { Opportunity } from './types';

export const CLERK_AT = [[33, 8], [31, 8]] as const;
const NAMES = ['Tobiah Lisle', 'Matthias Lisle'];   // whoever holds the post, the words say “he”
const FROM_AGE = 11, LATER = 4;
const H = (k: string) => `outing:heard:thread_${k}`;
const HOLLIS = 'hl_reeve_hollis', ODO = 'hl_miller_odo', WREN = 'hl_herbalist_wren';
const here = (s: RunState, id: string) => !!s.npcs[id]?.alive && s.npcs[id].location === 'millbrook';
const ending = (s: RunState) => ENDINGS.find(e => s.flags['org:millbrook'] === e);
const clerk = (s: RunState) => (typeof s.flags['org:agent'] === 'string' ? (s.flags['org:agent'] as string) : undefined);
const clues = (s: RunState) => CLUES.filter(c => s.flags[H(c)]);
const ways = (s: RunState) => WAYS.filter(w => s.flags[H(`way_${w}`)]);
const may = (s: RunState) => isOpeningLife(s) && ageYears(s) >= FROM_AGE;
const social = (s: RunState) => s.sys.social as { companions?: string[] } | undefined;
/** travelling with the hero or learning from them: neither gone from the post nor free to be sent away */
const attached = (s: RunState, id: string) => !!social(s)?.companions?.includes(id) || s.npcs[id]?.mentor === 'hero';
const looking = (s: RunState) => may(s) && !ending(s);

/** what looking at this spot opens: a clue, the year after, or the account a successor hears */
export function threadLook(s: RunState, spot: string): string | undefined {
  if (!may(s)) return undefined;
  const e = ending(s);
  if (e) {
    if (spot !== 'road_lookout') return undefined;
    if (s.flags[H('by')]) {
      if (s.flags['org:millbrook:later'] || s.clock.turn < Number(s.flags['org:millbrook:at'] ?? 0) + LATER) return undefined;
      return e === 'turned' && !(clerk(s) && here(s, clerk(s)!)) ? 'ou_thread_later_turned_gone' : `ou_thread_later_${e}`;
    }
    return s.flags[H('before')] ? undefined : `ou_thread_before_${e}`;
  }
  const c = LOOK_CLUE[spot];
  return c && !s.flags[H(c)] ? (c === 'chalk' && ageYears(s) < 16 ? 'ou_thread_chalk_child' : `ou_thread_${c}`) : undefined;
}

/** what can be asked of this person about it */
export function threadAsks(s: RunState, npc: string): { id: string; label: string; scene: string }[] {
  if (!looking(s)) return [];
  const ask = ASK_CLUE[npc];
  // a townsperson only has something to say once the hero has seen something; three looks are enough without them
  if (ask) return !s.flags[H(ask.clue)] && clues(s).some(c => Object.values(LOOK_CLUE).includes(c)) ? [{ id: `thread_${ask.clue}`, label: ask.label, scene: `ou_thread_${ask.clue}` }] : [];
  if (npc !== clerk(s)) return [];
  const done = ways(s);
  return [
    ...WAYS.filter(w => !done.includes(w) && (w !== 'feel' || canTake(s, 'arcane'))).map(w => ({ id: `thread_way_${w}`, label: WAY_TEXT[w].label, scene: `ou_thread_way_${w}` })),
    ...(done.length && !attached(s, npc) ? [{ id: 'thread_settle', label: 'Settle it with him', scene: 'ou_thread_settle' }] : []),
  ];
}
export const threadTalk = (s: RunState, npc: string) => {
  const e = ending(s);
  return npc !== clerk(s) ? undefined : `ou_thread_talk_${e === 'asked' || e === 'turned' ? e : 'open'}`;
};

/** he keeps a table at the waystation by day, once there is anything to meet him about */
export function threadStanding(s: RunState): { at: typeof CLERK_AT; id: string } | undefined {
  const id = clerk(s), h = calendar(s).hour, e = ending(s);
  return id && may(s) && (!e || e === 'asked' || e === 'turned') && here(s, id) && h >= 8 && h < 19 ? { at: CLERK_AT, id } : undefined;
}

function newClerk(s: RunState) {
  const gen = Number(s.flags['org:agent:gen'] ?? -1) + 1;
  s.flags['org:agent'] = withDerivedRng(s, `org:agent:${gen}`, () => {
    const n = generateNpc(s, { role: 'scholar', location: 'millbrook', age: 41 });
    n.name = NAMES[gen % NAMES.length]; n.personality = ['kind', 'cautious']; n.class = undefined;
    return n.id;
  });
  s.flags['org:agent:gen'] = gen;
  // what was asked of the one before was not asked of this one
  if (gen) for (const w of WAYS) delete s.flags[H(`way_${w}`)];
}
/** Season hook: the post is filled again if he dies or goes while it is still open. Does nothing before anyone has looked. */
export function keepClerk(s: RunState) {
  const id = clerk(s), e = ending(s);
  if (!id || !isOpeningLife(s) || s.status !== 'active' || (e && e !== 'asked')) return;
  const n = s.npcs[id];
  if (social(s)?.companions?.includes(id) && n?.alive) return;
  const gone = !n || (n.alive ? n.location !== 'millbrook' || n.mentor === 'hero' : s.clock.turn >= (n.diedTurn ?? s.clock.turn) + 2);
  if (gone) newClerk(s);
}

export function threadRow(s: RunState): Omit<Opportunity, 'place' | 'person'> | undefined {
  if (!may(s)) return undefined;
  const e = ending(s), found = clues(s), title = 'A careful hand', base = { id: 'thread', kind: 'mystery' as const, title, reward: 'Your say in what is written down' };
  if (e) return s.flags[H('by')] ? { ...base, where: 'Settled', state: 'done', hint: ENDING_TEXT[e].note } : undefined;
  if (!found.length && !ways(s).length) return undefined;
  const id = clerk(s);
  if (!id) return { ...base, where: 'Around town', state: 'active', hint: found.length === 1 ? 'Somebody has been writing things down' : 'The trail runs out along the roads' };
  const standing = !!threadStanding(s), fresh = !ways(s).length;
  return { ...base, where: 'The waystation on the east road', state: 'active', hint: standing ? 'The clerk is at his table' : 'His table is empty just now',
    ...(standing && fresh && s.location === 'millbrook' ? { state: 'open' as const, lead: 'A clerk keeps a table on the east road', at: { npc: id } } : {}) };
}

export interface ThreadKit { bond: (npc: string, by: number) => void; grow: (n: number) => void; gold: (n: number) => void; note: (line: string) => void }
export function threadStep(s: RunState, what: string, pick: string | undefined, third: string | undefined, kit: ThreadKit) {
  if (!may(s)) return;
  const e = ending(s), id = clerk(s);
  if (what === 'far') { if (s.flags[H('known')] && !s.flags[H('far')] && pick) s.flags[H('far')] = pick; return; }
  if (what === 'before') { if (e && !s.flags[H('by')] && !s.flags[H('before')]) { s.flags[H('before')] = true; s.flags[H('known')] = true; } return; }
  if (what === 'later') {
    if (!e || pick !== e || !s.flags[H('by')] || s.flags['org:millbrook:later'] || s.clock.turn < Number(s.flags['org:millbrook:at'] ?? 0) + LATER || (third !== 'a' && third !== 'b')) return;
    s.flags['org:millbrook:later'] = third; kit.grow(40);
    const a = third === 'a';
    if (e === 'exposed' && a) { kit.gold(-Math.min(20, s.gold)); kit.bond(HOLLIS, 4); }
    if (e === 'asked') kit.bond(a ? WREN : ODO, 5);
    if (e === 'placed') kit.bond(WREN, a ? 5 : 2);
    if (e === 'turned' && id) kit.bond(id, a ? -5 : 8);
    if (e === 'blind') { if (a) { kit.gold(-Math.min(20, s.gold)); } kit.bond(HOLLIS, a ? 6 : 2); }
    return;
  }
  if (e) return;
  if (what === 'clue') {
    if (!CLUES.includes(pick as Clue) || s.flags[H(pick!)]) return;
    s.flags[H(pick!)] = true; gainCharXp(s, 10, 'exploration');
    if (clues(s).length >= 3 && !id) { newClerk(s); kit.note('Somebody keeps a table at the waystation on the east road.'); }
    return;
  }
  if (!id || !here(s, id)) return;
  if (what === 'way') {
    const w = pick as Way;
    if (!WAYS.includes(w) || s.flags[H(`way_${w}`)] || (w === 'feel' && !canTake(s, 'arcane'))) return;
    s.flags[H(`way_${w}`)] = true; if (w === 'read' || w === 'feel') s.flags[H('known')] = true; kit.grow(20);
    return;
  }
  if (what === 'end') {
    const end = pick as Ending, done = ways(s);
    if (!ENDINGS.includes(end) || !done.length || (end === 'turned' && !done.includes('ask')) || (end === 'blind' && !done.some(w => w !== 'ask')) || attached(s, id)) return;
    if (end === 'exposed') { kit.bond(HOLLIS, 8); kit.bond(ODO, -3); kit.bond(id, -15); }
    if (end === 'asked') { kit.bond(id, 8); kit.bond(HOLLIS, 4); }
    if (end === 'placed') { kit.gold(ageYears(s) < 16 ? 3 : 30); kit.bond(id, 10); kit.bond(WREN, -6); }
    if (end === 'turned') kit.bond(id, 15);
    // those who leave are gone from the town, not from the world
    if (end === 'exposed' || end === 'placed' || end === 'blind') s.npcs[id].location = 'aldermere';
    s.flags['org:millbrook'] = end; s.flags['org:millbrook:at'] = s.clock.turn; s.flags[`scenery:org_${end}`] = true;
    s.flags[H('by')] = true; s.flags[H('known')] = true;
    kit.grow(60); kit.note(ENDING_TEXT[end].note);
  }
}
