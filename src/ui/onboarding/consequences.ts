/**
 * What one answer in a scene changed, said under its reply: gold, things, closeness, interests, what is newly open and who has something
 * new for you. Read by comparing the run before and after, so it needs nothing from the content. Not saved.
 */
import type { RunState } from '../../core';
import { customSaid } from '../../systems/outings/custom';
import { asks } from '../../systems/outings/rules';
import { read } from '../../systems/outings/state';
import { currentOpportunities } from '../rpg/opportunities/source';
import { changes, snapshot, type Snapshot } from './afterPlan';

export interface Before { was: Snapshot; rows: Map<string, string>; waiting: Set<string>; ended: Set<string> }

/** The world's sentence for how each story ends (data/outings/outcomes.ts). Looked up by glob so this builds before that file arrives. */
type Outcomes = Record<string, Record<string, string>>;
const OUTCOMES: Outcomes = Object.values(import.meta.glob<{ OUTCOMES: Outcomes }>('../../data/outings/outcomes.ts', { eager: true }))[0]?.OUTCOMES ?? {};
const ENDED = 'outing:sit:';
const ended = (s: RunState) => Object.keys(s.flags).filter(f => f.startsWith(ENDED) && s.flags[f]);

const safe = <T,>(f: () => T, or: T): T => { try { return f(); } catch { return or; } };
const rows = (s: RunState) => safe(() => currentOpportunities(s), []);
/** who has something to ask or bring up, by name */
function waiting(s: RunState): Set<string> {
  const out = new Set<string>();
  for (const n of Object.values(s.npcs)) {
    if (!n.alive || n.location !== s.location) continue;
    for (const a of safe(() => asks(s, n.id), [])) out.add(`${n.name}\t${a.id}`);
    const said = safe(() => customSaid(s, read(s), n.id), undefined); if (said) out.add(`${n.name}\t${said}`);
  }
  return out;
}

export function before(s: RunState): Before {
  return { was: snapshot(s), rows: new Map(rows(s).map(o => [o.id, o.state])), waiting: waiting(s), ended: new Set(ended(s)) };
}

const can = (state?: string) => state === 'open' || state === 'active';

/** `talking`: the person answered, whose next line needs no announcing */
export function consequences(b: Before, s: RunState, talking?: string, notes: string[] = []): string[] {
  // how a story came out goes first: it is the part that stays
  const out = ended(s).filter(f => !b.ended.has(f)).map(f => OUTCOMES[f.slice(ENDED.length)]?.[String(s.flags[f])]).filter((line): line is string => !!line);
  // whoever the reply's own notes already name is not named again
  const noted = new Set(notes.map(n => /^(.*): [+\u2212-]\d+$/.exec(n)?.[1]));
  out.push(...changes(b.was, s).flatMap(line => {
    if (line.startsWith('Gold ') && notes.some(n => /^[+\u2212-]\d+ gold$/.test(n))) return [];
    const near = /^(Closer to|Further from) (.*)\.$/.exec(line); if (!near) return notes.includes(line) ? [] : [line];
    const rest = near[2].split(', ').filter(name => !noted.has(name));
    return rest.length ? [`${near[1]} ${rest.join(', ')}.`] : [];
  }));
  const opened = rows(s).filter(o => can(o.state) && !can(b.rows.get(o.id)));
  if (opened.length) out.push(`New in Opportunities: ${opened.slice(0, 3).map(o => o.title).join(', ')}.`);
  const who = [...new Set([...waiting(s)].filter(w => !b.waiting.has(w)).map(w => w.split('\t')[0]))].filter(name => name !== talking).slice(0, 2);
  if (who.length) out.push(`${who.join(' and ')} ${who.length > 1 ? 'have' : 'has'} something new for you.`);
  return out;
}
