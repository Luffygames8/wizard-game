/**
 * Known-issue matching is EXACT: an entry names its atlas, its check and the frame ids it covers, and for measured problems the worst accepted value.
 * An issue outside the ids, with a different anchor, or worse than recorded is fresh (fails). An entry that no longer matches anything is STALE (also fails),
 * so a fixed problem has to be removed from the list and the list can never grow silently.
 */
const parseIssue = s => { const m = /^([^:]+): (.*)$/.exec(s); return m ? { id: m[1], text: m[2] } : { id: '', text: s }; };
export function matches(q, id, text) {
  if (q.check === 'anchor') { const m = /^anchor (\d+),(\d+) lies outside its (\d+)x(\d+) frame/.exec(text); return !!m && q.ids.includes(id) && +m[1] === (+m[3] >> 1) && +m[2] === +m[4]; }
  if (q.check === 'fringe') { const m = /^([0-9.]+)% of edge pixels look like red\/pink matte fringe/.exec(text); return !!m && q.max[id] !== undefined && +m[1] <= q.max[id] + 0.05; }
  if (q.check === 'spill') { const m = /^(\d+) saturated magenta key-spill pixel/.exec(text); return !!m && q.max[id] !== undefined && +m[1] <= q.max[id]; }
  if (q.check === 'group') { const m = /feet row spread (\d+), bbox spread (\d+)x(\d+), (\d+) anchors/.exec(text); return !!m && q.ids.includes(id) && +m[1] <= q.max.feetRowSpread && +m[2] <= q.max.bboxSpreadX && +m[3] <= q.max.bboxSpreadY && +m[4] <= q.max.anchors; }
  return false;
}
export function makeKnown(KNOWN) {
  const used = new Set();
  const split = (name, list) => {
    const known = [], fresh = [];
    for (const s of list) { const { id, text } = parseIssue(s); const k = KNOWN.find(q => q.atlas === name && matches(q, id, text)); if (k) { used.add(`${k.id}:${id}`); known.push(`${s} [accepted ${k.id}: ${k.reason.slice(0, 90)}...]`); } else fresh.push(s); }
    return { known, fresh };
  };
  /** Entries (or ids inside an entry) that matched nothing so far. Only meaningful after every atlas has been checked. */
  const staleKnown = () => KNOWN.filter(q => q.atlas).flatMap(q => (q.ids ?? Object.keys(q.max ?? {})).filter(id => !used.has(`${q.id}:${id}`)).map(id => `${q.id}: ${id}`));
  return { split, staleKnown };
}
