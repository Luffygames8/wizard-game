/**
 * S1 balance run (docs/S1_REPORT.md): opening children play whole seasons through the REAL actions and scenes. Positions are set directly instead of walking.
 *   npx vite-node scripts/balance-s1.ts [-- seeds seasonsForTheLongRun]
 */
import { boot } from '../src/core/boot';
import { advanceMinutes, calendar, character, choiceViews, choose, closeEvent, DAY, doAction, HOUR, type RunState } from '../src/core';
import { ensureSpatial, spatial } from '../src/systems/spatial';
import { newOpeningRun, awakeningState } from '../src/systems/awakening';
import { teacherId, voiceOf } from '../src/systems/morning';
import { ledgerOf } from '../src/systems/childhood/ledger';
import { metaFor } from '../src/sim/sim';

boot();
const META = metaFor('all');
const args = process.argv.slice(2).filter(a => /^\d+$/.test(a)).map(Number);
const SEEDS = args[0] ?? 24; const LONG = args[1] ?? 24;
const FAMILIES = ['destitute', 'peasant', 'commoner', 'burgher'];
type S = RunState;

const at = (s: S, x: number, y: number, map = 'millbrook') => { ensureSpatial(s); const t = spatial(s)!; t.map = map; t.x = x; t.y = y; };
const close = (s: S) => { if (s.pending?.result) closeEvent(s); };
/** take the first choice whose text starts with one of `wants`, else the first; follow the conversation to its end */
function answer(s: S, wants: string[]) {
  for (let i = 0; i < 8 && s.pending; i++) {
    if (s.pending.result) { closeEvent(s); continue; }
    const v = choiceViews(s); const c = wants.map(w => v.find(x => x.text.startsWith(w))).find(Boolean) ?? v[0];
    choose(s, c!.index);
  }
}
const until = (s: S, h: number) => advanceMinutes(s, ((h - calendar(s).hour + 24) % 24) * HOUR);
const talk = (s: S, id: string, wants: string[]) => { if (doAction(s, 'spatial_talk', { npc: id }).ok) answer(s, wants); };

function lesson(s: S) { at(s, 4, 6, 'millbrook_school'); if (doAction(s, 'child_lessons').ok) answer(s, ['No, not me']); }
type Act = 'wheel' | 'stone' | 'game' | 'tale';
function activity(s: S, a: Act, ids: { c: string; h: number | string }) {
  if (calendar(s).hour >= 19 || calendar(s).hour < 14) return;
  const who = a === 'wheel' || a === 'stone' ? ids.c : String(ids.h);
  talk(s, who, ['Go on', 'No. Keep', 'See you']); // the other day, or a first question
  if (a === 'stone') {
    talk(s, who, ['The marked stone', 'I will go']); if (s.flags['after:stone'] !== 'asked') return;
    at(s, 3, 18); if (doAction(s, 'spatial_look', { spot: 'marked_stone' }).ok) answer(s, ['Trace']);
    talk(s, who, ['Tell exactly']); return;
  }
  const first = a === 'wheel' ? 'The mill wheel' : a === 'game' ? 'A game' : 'A tall tale';
  if (doAction(s, 'spatial_talk', { npc: who }).ok) answer(s, [first, 'More water', 'I still', 'I will chase', 'Stop', 'A fox', 'And comes', 'Not today']);
  void close;
}

/** what a child does on one day; `d` counts days from the start */
const STRATEGIES: Record<string, (d: number) => { school: boolean; acts: Act[] }> = {
  'School only': () => ({ school: true, acts: [] }),
  'Focused (lesson daily + stone)': () => ({ school: true, acts: ['stone'] }),   // the closest thing to focused practice S1 has
  'Varied': d => ({ school: d % 7 < 3, acts: [(['wheel', 'game', 'stone', 'tale'] as const)[d % 4]] }),
  'Social': d => ({ school: false, acts: d % 2 ? ['wheel', 'game', 'tale'] : ['game', 'tale', 'wheel'] }),
  'Farm everything': d => ({ school: true, acts: d % 2 ? ['wheel', 'game', 'tale', 'stone'] : ['stone', 'game', 'tale', 'wheel'] }),
  'Minimal (lesson weekly)': d => ({ school: d % 7 === 0, acts: d % 28 === 3 ? ['game'] : [] }),
};

const practiceOf = (s: S) => ((s.sys.childhood as { practice?: Record<string, number> }).practice ?? {});
function run(name: string, seed: number, family: string, seasons: number, talent?: number) {
  const s = newOpeningRun({ seed, family }, META); at(s, 19, 8); doAction(s, 'opening_wait_awakening'); doAction(s, 'opening_go_home');
  if (talent !== undefined) for (const k of Object.keys(character(s).talent)) character(s).talent[k] = talent;
  const st = awakeningState(s)!; const ids = { c: st.peers.find(id => voiceOf(s, id) === 'curious')!, h: st.peers.find(id => voiceOf(s, id) === 'cheery')! };
  until(s, 8); talk(s, teacherId(s)!, ['Just say hello']);
  const start = { turn: s.clock.turn, gold: s.gold, attrs: Object.values(s.hero.attrs).reduce((a, b) => a + b, 0), c: s.relations[ids.c]?.value ?? 0, h: s.relations[ids.h]?.value ?? 0 };
  const caps: Record<string, number> = {}; let d = 0; let peak = { base: {} as Record<string, number>, xp: 0 };
  while (s.clock.turn < start.turn + seasons) {
    const day = calendar(s).dayOfSeason, turn = s.clock.turn; const plan = STRATEGIES[name](d);
    until(s, 8); if (plan.school) lesson(s);
    until(s, 14); for (const a of plan.acts) activity(s, a, ids);
    if (turn === start.turn && s.clock.turn === turn) {
      const L = ledgerOf(s, s.sys.childhood as object); peak = { base: { ...L.base }, xp: L.xp };
      const total = Object.values(L.base).reduce((a, b) => a + b, 0);
      for (const [k, hit] of [['xp117', L.xp >= 117], ['disc10', Object.values(L.base).some(v => v >= 9.999)], ['total16', total >= 15.999], ['attr', L.attr >= 1], ['rel25', Object.values(L.rel).some(v => v >= 25)]] as const) if (hit) caps[k] ??= day;
    }
    until(s, 6); d++;
  }
  const keys = Object.keys(s.stats).filter(k => k.startsWith('charxp:'));
  return {
    xp: keys.reduce((a, k) => a + s.stats[k], 0), sources: keys.map(k => k.slice(7)).join('+'), level: character(s).level, points: character(s).statPoints,
    base: Object.values(peak.base).reduce((a, b) => a + b, 0), best: Math.max(0, ...Object.values(peak.base)), practice: Math.max(0, ...Object.values(practiceOf(s))),
    attr: Object.values(s.hero.attrs).reduce((a, b) => a + b, 0) - start.attrs, gold: s.gold - start.gold,
    relC: (s.relations[ids.c]?.value ?? 0) - start.c, relH: (s.relations[ids.h]?.value ?? 0) - start.h, caps,
  };
}
const mean = (v: number[]) => +(v.reduce((a, b) => a + b, 0) / v.length).toFixed(1);
function row(rs: ReturnType<typeof run>[]) {
  const cap = (k: string) => { const days = rs.map(r => r.caps[k]).filter(x => x !== undefined) as number[]; return days.length ? `${days.length}/${rs.length} d${Math.round(mean(days))}` : '-'; };
  return { xp: mean(rs.map(r => r.xp)), level: mean(rs.map(r => r.level)), pts: mean(rs.map(r => r.points)), base: mean(rs.map(r => r.base)), bestBase: mean(rs.map(r => r.best)),
    practice: mean(rs.map(r => r.practice)), maxPractice: +Math.max(...rs.map(r => r.practice)).toFixed(1), attr: mean(rs.map(r => r.attr)), gold: mean(rs.map(r => r.gold)), relC: mean(rs.map(r => r.relC)), relH: mean(rs.map(r => r.relH)),
    xp117: cap('xp117'), disc10: cap('disc10'), total16: cap('total16'), attrDay: cap('attr'), rel25: cap('rel25') };
}

console.log(`\nOne season, ${SEEDS} seeds x ${FAMILIES.length} households (executed)`);
const all = new Set<string>();
const table: Record<string, object> = {};
for (const name of Object.keys(STRATEGIES)) {
  const rs = FAMILIES.flatMap(f => Array.from({ length: SEEDS }, (_, i) => run(name, 100 + i, f, 1)));
  rs.forEach(r => all.add(r.sources)); table[name] = row(rs);
}
console.table(table);
console.log('XP sources seen:', [...all]);
const byFamily: Record<string, object> = {};
for (const f of FAMILIES) byFamily[f] = row(Array.from({ length: SEEDS }, (_, i) => run('School only', 100 + i, f, 1)));
console.log('School only by household'); console.table(byFamily);
const byTalent: Record<string, object> = {};
for (const t of [0, 2, 4, 6]) byTalent[`talent ${t}`] = row(Array.from({ length: SEEDS }, (_, i) => run('School only', 100 + i, 'commoner', 1, t)));
console.log('School only by talent (every discipline forced)'); console.table(byTalent);
if (LONG > 1) {
  const long: Record<string, object> = {};
  for (const name of Object.keys(STRATEGIES)) long[name] = row(Array.from({ length: 1 }, (_, i) => run(name, 100 + i, 'commoner', LONG)));
  console.log(`\n${LONG} seasons of S1 content only, 1 seed (executed; NOT the finished game). Caps columns refer to the first season.`); console.table(long);
}
